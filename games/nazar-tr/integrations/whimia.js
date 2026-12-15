/* Whimia Town portal (prototype): session-only entry marker and an optional allowlisted return link.
   No passport, identity sync, or save changes. See games/nazar-tr/docs/WHIMIA_PORTAL.md. */
const WHIMIA_SS_RETURN = 'ek.whimia.return';
const WHIMIA_SS_FROM = 'ek.whimia.from';
/* HTTPS Whimia Home/Town origins allowed for return. Loopback http is dev-only. No other hosts. */
const WHIMIA_RETURN_HOSTS = new Set(['whimia.vandraventures.com']);

function whimiaAllowReturn(raw) {
  let u;
  try { u = new URL(String(raw || '')); } catch (e) { return null; }
  const host = u.hostname.toLowerCase();
  const local = host === 'localhost' || host === '127.0.0.1';
  if (u.protocol === 'http:' && !local) return null;
  if (u.protocol === 'https:' && !local && !WHIMIA_RETURN_HOSTS.has(host)) return null;
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) return null;
  const path = u.pathname || '/';
  if (!(/\/town\.html$/i.test(path) || path === '/' || path === '')) return null;
  u.search = '';
  u.hash = '';
  return u.href;
}

function whimiaEntryConsume() {
  if (typeof location === 'undefined' || typeof URLSearchParams === 'undefined') return;
  const q = new URLSearchParams(location.search);
  if (q.get('from') !== 'whimia') return;
  try {
    const ret = q.get('return');
    if (ret) {
      const ok = whimiaAllowReturn(ret);
      if (ok) sessionStorage.setItem(WHIMIA_SS_RETURN, ok);
    }
    sessionStorage.setItem(WHIMIA_SS_FROM, '1');
  } catch (e) {}
  q.delete('from');
  q.delete('return');
  const rest = q.toString();
  const clean = location.pathname + (rest ? '?' + rest : '') + (location.hash || '');
  try { history.replaceState(null, '', clean); } catch (e2) {}
}

function whimiaFromTown() {
  try { return sessionStorage.getItem(WHIMIA_SS_FROM) === '1'; } catch (e) { return false; }
}
function whimiaReturnUrl() {
  try {
    const u = sessionStorage.getItem(WHIMIA_SS_RETURN);
    return u ? whimiaAllowReturn(u) : null;
  } catch (e) { return null; }
}

whimiaEntryConsume();

const WHIMIA_PORT_IC = pxIcon2(['.###.', '#...#', '#.#.#', '#...#', '.###.'], { '.': '#5ce4d2', '#': '#163d46' }, 16);

hooks.on('settingsSaveRows', (rows, D) => {
  if (!whimiaFromTown()) return rows;
  const out = rows.slice();
  const noteAt = out.findIndex(r => r[0] === 'g-sv-new');
  const insert = noteAt >= 0 ? noteAt : out.length;
  out.splice(insert, 0, ['', WHIMIA_PORT_IC, 'Whimia Town\'dan geldin', 'Came from Whimia Town · Nazar save stays here on this device']);
  const back = whimiaReturnUrl();
  if (back) out.splice(insert + 1, 0, ['g-whimia-return', WHIMIA_PORT_IC, 'Whimia Town\'a dön', 'Return to Whimia Town ↗']);
  return out;
}, { id: 'whimia:save' });

action('g-whimia-return', () => {
  const u = whimiaReturnUrl();
  if (!u) { toast('Geri dönüş bağlantısı yok · No return link'); sfx('no'); return; }
  sfx('select');
  location.href = u;
});