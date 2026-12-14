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
  const J = { 'content-type': 'application/json' };
  const api = async (method, url, body) => {
    const r = await fetch(url, { method, credentials: 'same-origin', headers: body === undefined ? {} : J, body: body === undefined ? undefined : JSON.stringify(body) });
    let j = {}; try { j = await r.json(); } catch (e) {}
    return { status: r.status, ok: r.ok, j };
  };
  // One player row per browser: make sure the cookie exists before the first write or paid call,
  // so parallel first requests don't each create a player.
  let sess = null;
  // after a restore this page still holds the old player's game: don't let its queued writes reach the restored save
  let switched = false;
  const ensure = () => sess || (sess = api('POST', '/api/session').then(r => { if (!r.ok) throw 0; }).catch(e => { sess = null; throw { code: 'error' }; }));

  const docId = path => String(path).split('/').filter(Boolean).pop();
  const db = {
    collection() {
      return { async get() {
        const r = await api('GET', '/api/save'); if (!r.ok) throw { code: 'error' };
        return { docs: Object.entries(r.j.docs || {}).map(([id, data]) => ({ id, data: () => data })), metadata: { fromCache: false } };
      } };
    },
    doc(path) {
      const id = docId(path);
      return {
        async set(data) { if (switched) throw { code: 'error' }; await ensure(); const r = await api('PUT', '/api/save/doc/' + encodeURIComponent(id), data); if (!r.ok) throw { code: r.status === 413 ? 'too_big' : 'error' }; },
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
    async me() { const r = await api('GET', '/api/me'); if (!r.ok) throw { code: 'error' }; return r.j; },
    async saveCode() { await ensure(); const r = await api('POST', '/api/save-code'); if (!r.ok) throw { code: 'error' }; return r.j; },
    async rotate() { await ensure(); const r = await api('POST', '/api/save-code?rotate=1'); if (!r.ok) throw { code: 'error' }; return r.j; },
    async newPlayer() {
      let r; try { r = await api('POST', '/api/signout', {}); } catch (e) { return { ok: false }; }
      sess = null; return { ok: r.ok };
    },
    async restore(code) {
      let r; try { r = await api('POST', '/api/restore', { code: String(code || '') }); } catch (e) { return { ok: false, error: 'offline' }; }
      if (!r.ok) return { ok: false, error: r.status === 429 ? 'slow down' : 'invalid' };
      switched = true;
      try { const P = window.EK_STORAGE || 'ek'; localStorage.removeItem(P + '.v1'); localStorage.removeItem(P + '.gloss'); } catch (e) {}
      sess = null;
      return { ok: true };
    },
  };
})();
