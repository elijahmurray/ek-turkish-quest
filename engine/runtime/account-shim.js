/* Standalone accounts: when the server has a database (it sets window.EK_ACCOUNTS), give the game the same
   `user` and `db` capabilities the Claude app provides, backed by /api/save, so app.js's cloud sync (initCloud,
   push/drain) saves to and loads from our server with no changes. The player is anonymous: an httpOnly cookie
   the server sets on first need. Also exposes window.ekAccount for the save-code dialogs:
     me()          -> { saved, creditsLeft }      creditsLeft is 0..1 of today's free allowance
     saveCode()    -> { saved:true, code? }       `code` only the first time (show it once)
     rotate()      -> { saved:true, code }        new code; the old one stops working, other browsers sign out
     restore(code) -> { ok:true } | { ok:false, error:'invalid'|'slow down'|'offline' }
                      On success the local copy (localStorage ek.v1) is cleared so the restored save wins;
                      call location.reload() afterwards.
     newPlayer()   -> { ok }                     "New game": this browser stops being that player (the old save
                      stays on the server, reachable with its save code); the next save makes a new player.
   When an AI call is refused with 429 {"error":"credits"}, shim.js throws { code:'rate_limited', credits:true }
   (claudeErr shows "Bugünlük kredin bitti…"); this file also fires a window event 'ek:credits' for any extra UI. */
(function () {
  if (!window.EK_ACCOUNTS || !window.claude || typeof window.claude.use !== 'function') return;
  // A third-party frame may have no cookie jar. Keep its own credential
  // separate from first-party saves, backups and all parent messages.
  const framed = window.parent !== window && !!new URLSearchParams(location.search).get('embed');
  if (framed) window.EK_STORAGE = (window.EK_STORAGE || 'ek') + '.frame';
  const key = window.EK_STORAGE + '.session';
  let token = '', store = null;
  if (framed) {
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        const s = window[name];
        s.setItem(key + '.probe', '1'); s.removeItem(key + '.probe');
        token = s.getItem(key) || ''; store = s; break;
      } catch (_) {}
    }
  }
  function remember(t) {
    if (!framed) return;
    token = t;
    try { if (t) store?.setItem(key, t); else store?.removeItem(key); } catch (_) { store = null; }
  }
  function options(url, init = {}) {
    if (!framed || !/^\/api\/(sample|tts|session|me|restore|account|signout|transfer|save-code|save)(?:[?]|$)/.test(url)) return init;
    return { ...init, credentials: 'omit', redirect: 'error', headers: { ...init.headers, 'x-ek-session': token || 'new' } };
  }
  const J = { 'content-type': 'application/json' };
  const api = async (method, url, body) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const r = await fetch(url, options(url, {
      method, credentials: 'same-origin', headers: data ? J : {}, body: data,
      keepalive: framed && method === 'PATCH' && data.length < 15000,
    }));
    let j = {}; try { j = await r.json(); } catch (e) {}
    return { status: r.status, ok: r.ok, j };
  };
  // One player row per browser: make sure the cookie exists before the first write or paid call,
  // so parallel first requests don't each create a player.
  let sess = null, player = null, rev = 0;
  // after a restore this page still holds the old player's game: don't let its queued writes reach the restored save
  let switched = false;
  const ensure = () => sess || (sess = api('POST', '/api/session').then(r => { if (!r.ok) throw 0; if (r.j.token) remember(r.j.token); return r.j.player; }).catch(e => { sess = null; throw { code: 'error' }; }));

  const docId = path => String(path).split('/').filter(Boolean).pop();
  const db = {
    async writeBatch(docs) {
      if (switched) throw { code: 'error' };
      const r = await api('PATCH', '/api/save?player=' + player + '&rev=' + rev, docs);
      if (r.status === 409) { switched = true; throw { code: 'conflict' }; }
      if (!r.ok || !Number.isInteger(r.j.rev)) throw { code: 'error' };
      rev = r.j.rev;
      return { player, rev };
    },
    collection() {
      return { async get() {
        await ensure();
        const r = await api('GET', '/api/save'); if (!r.ok || !r.j.player) throw { code: 'error' };
        // Only activate a read selected by initCloud (a timed-out retry can arrive late).
        return { activate() { player = r.j.player; rev = r.j.rev; return { player, rev }; }, docs: Object.entries(r.j.docs || {}).map(([id, data]) => ({ id, data: () => data })), metadata: { fromCache: false } };
      } };
    },
    doc(path) {
      const id = docId(path);
      return {
        set(data) { return db.writeBatch({ [id]: data }); },
        async get() { const r = await api('GET', '/api/save'); if (!r.ok) throw { code: 'error' }; const d = (r.j.docs || {})[id]; return { id, exists: d !== undefined, data: () => d }; },
      };
    },
  };
  const user = { id: async () => 'me' }; // the server knows who you are from the cookie; the path segment is ignored

  const use = window.claude.use;
  window.claude.use = async name => {
    if (name === 'db') return db;
    if (name === 'user') return user;
    const cap = await use(name);
    if (name === 'sample' && typeof cap === 'function') {
      const f = async (prompt, opts) => {
        await ensure().catch(() => {});
        try { return await cap(prompt, opts); } catch (e) { if (e && e.credits) window.dispatchEvent(new CustomEvent('ek:credits')); throw e; }
      };
      if (cap.json) f.json = cap.json;
      return f;
    }
    if (name === 'tts' && cap && cap.speak) {
      return { ...cap, speak: async (t, o) => { await ensure().catch(() => {}); return cap.speak(t, o); } };
    }
    return cap;
  };

  window.ekAccount = {
    options,
    get transient() { return framed && !store; },
    resumeTransient() { if (framed && !store) switched = false; },
    async me() { const r = await api('GET', '/api/me'); if (!r.ok) throw { code: 'error' }; return r.j; },
    async saveCode() { await ensure(); const r = await api('POST', '/api/save-code'); if (!r.ok) throw { code: 'error' }; return r.j; },
    async rotate() { await ensure(); const r = await api('POST', '/api/save-code?rotate=1'); if (!r.ok) throw { code: 'error' }; return r.j; },
    async transfer() {
      if (switched || !player) throw { code: 'offline' };
      const r = await api('POST', '/api/transfer', { player, rev });
      if (!r.ok || !r.j.code) throw { code: r.status === 409 ? 'conflict' : 'offline' };
      return r.j.code;
    },
    async deletePlayer() {
      if (switched || !player) return false;
      const r = await api('DELETE', '/api/account', { player, rev, confirm: 'delete' });
      if (r.ok && r.j.ok) { switched = true; remember(''); return true; }
      return false;
    },
    async newPlayer() {
      let r; try { r = await api('POST', '/api/signout', {}); } catch (e) { return { ok: false }; }
      if (r.ok) { switched = true; remember(''); }
      sess = null; return { ok: r.ok };
    },
    async restore(code) {
      let r; try { r = await api('POST', '/api/restore', { code: String(code || '') }); } catch (e) { return { ok: false, error: 'offline' }; }
      if (!r.ok) return { ok: false, error: r.status === 429 ? 'slow down' : 'invalid' };
      if (framed && !r.j.token) return { ok: false, error: 'offline' };
      switched = true;
      remember(r.j.token);
      try { const P = window.EK_STORAGE || 'ek'; localStorage.removeItem(P + '.v1'); localStorage.removeItem(P + '.gloss'); } catch (e) {}
      sess = null;
      return { ok: true };
    },
  };
})();
