/* Whimsia portal: Whimsia (Whimia Town) opens Nazar in the same tab with ?from=whimia&return=<its town URL>.
   Session only: nothing goes into the save (ek.v1) or the cloud save. See games/nazar-tr/docs/WHIMIA_PORTAL.md.
   - the home origin is one setting, game.json integrations.whimia.origin (rename the domain there); alsoAllow lists older
     origins still accepted as return URLs (whimia.vandraventures.com, which now redirects to whimsia.vandraventures.com);
     a return URL is kept only when its origin matches one of them exactly (query and fragment dropped), else <origin>/town.html;
     http(s)://localhost and 127.0.0.1 are allowed only when Nazar itself runs locally (file:, localhost, 127.0.0.1)
   - a "Whimsia'ya dön · Back to Whimsia" button (key B) on the title screen and the bag's top level (outLinks hook),
     plus the Ayarlar › Kayıt rows (settingsSaveRows)
   - once per session, the title opens with an arrival card: Nermin's nazar bead glows (titleArrive) */
const WHIMIA_CFG = (PACK.integrations && PACK.integrations.whimia) || {};
const whimiaOrigin = s => { try { return new URL(s).origin; } catch (e) { return ''; } };
const WHIMIA_ORIGIN = whimiaOrigin(WHIMIA_CFG.origin || 'https://whimsia.vandraventures.com');
const WHIMIA_ORIGINS = [WHIMIA_ORIGIN].concat((WHIMIA_CFG.alsoAllow || []).map(whimiaOrigin)).filter(o => o && o !== 'null');
const WHIMIA_HOME = WHIMIA_ORIGIN + (WHIMIA_CFG.home || '/town.html');
const WHIMIA_FROM = (WHIMIA_CFG.from || ['whimia']).map(s => String(s).toLowerCase());
const WHIMIA_SS = { from: PACK.storage + '.whimia.from', ret: PACK.storage + '.whimia.return', seen: PACK.storage + '.whimia.seen' };
const WHIMIA_DEV = (() => { try { return location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname); } catch (e) { return false; } })();
const WHIMIA_LOCAL = /^(localhost|127\.0\.0\.1)$/;

/* the return URL Nazar keeps, or null: exact match of an allowed origin (or a local one in a dev build), no query, no fragment */
function whimiaCheck(raw, dev) {
  let u; try { u = new URL(String(raw || '')); } catch (e) { return null; }
  const ok = WHIMIA_ORIGINS.includes(u.origin) || (dev && /^https?:$/.test(u.protocol) && WHIMIA_LOCAL.test(u.hostname));
  return ok ? u.origin + u.pathname : null;
}
const whimiaAllowReturn = raw => whimiaCheck(raw, WHIMIA_DEV);
const ssGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const ssSet = (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} };

const WHIMIA_EMBED = typeof window !== 'undefined' && window.parent !== window &&
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('embed') === 'whimsia';
const whimiaPost = type => window.parent.postMessage({ type }, WHIMIA_ORIGIN);
let whimiaReady = false;
let WHIMIA_ENTRY = false; /* this page load came through the portal (?from=whimia or whimsia) */
function whimiaEntryConsume() {
  if (typeof location === 'undefined' || typeof URLSearchParams === 'undefined') return;
  const q = new URLSearchParams(location.search);
  if (!WHIMIA_FROM.includes(String(q.get('from') || '').toLowerCase())) return;
  WHIMIA_ENTRY = true;
  ssSet(WHIMIA_SS.from, '1');
  ssSet(WHIMIA_SS.ret, whimiaAllowReturn(q.get('return'))); /* a bad or missing return clears the old one: the fallback applies */
  q.delete('from'); q.delete('return');
  const rest = q.toString();
  try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + (location.hash || '')); } catch (e) {}
}
const whimiaFromTown = () => WHIMIA_EMBED || WHIMIA_ENTRY || ssGet(WHIMIA_SS.from) === '1';
/* where "Back" goes: the checked return URL, else Whimsia's town; null when you didn't come from Whimsia */
function whimiaReturnUrl() {
  if (!whimiaFromTown()) return null;
  return whimiaAllowReturn(ssGet(WHIMIA_SS.ret)) || WHIMIA_HOME;
}

whimiaEntryConsume();

const WHIMIA_PORT_IC = pxIcon2(['.###.', '#...#', '#.#.#', '#...#', '.###.'], { '.': '#5ce4d2', '#': '#163d46' }, 16);
const WHIMIA_BACK = { act: 'g-whimia-return', tr: 'Whimsia’ya dön', en: 'Back to Whimsia', key: 'b', icon: WHIMIA_PORT_IC };

/* the button: title screen and the bag's top level, only for players who came from Whimsia (or a storybook state that asks) */
hooks.on('outLinks', (list, ctx) => {
  if (WHIMIA_EMBED) return list;
  const demo = ctx.where === 'bag' ? ctx.D && ctx.D.demoWhimia : ctx.opt && ctx.opt.demoWhimia;
  return demo || whimiaFromTown() ? list.concat(WHIMIA_BACK) : list;
}, { id: 'whimia:out' });

/* the arrival card, once per session; the title's own button under it (Başla → the letter, Devam et → your save) */
function whimiaArriveHtml(back, again = false) {
  const welcome = again ? 'Yine hoş geldin!' : 'Hoş geldin!';
  const scene = again ? 'Nazar boncuğu yeniden parlıyor.' : 'Nermin’in boncuğundan bir ses geliyor.';
  const gloss = again ? 'The bead glows again. “Welcome back!”' : 'A voice calls from Nermin’s bead. “Welcome!”';
  const restore = !back && ACCT() ? `<p class="sv-p">Daha önce oynadın mı?<small>Played before? Bring your code from Nazar · Ayarlar › Kayıt.</small></p>
    <button class="btn alt" data-tt="restore">Kodum var<small>Continue with a code</small></button>` : '';
  const warning = ACCT()?.transient ? '<p class="sv-p">Kodunu sakla.<small>Storage is blocked. Keep your save code for every visit.</small></p>' : '';
  return `<div class="wp-arr"><div class="wp-nz">${NAZAR}</div>
    <h2 class="sv-h">Kapıdan geçtin!<small>Through the portal</small></h2>
    <p class="wp-p">${scene} “${welcome}”<small>${gloss}</small></p>
    <p class="wp-answer">“Hoş bulduk!”<small>Glad to be here!</small></p>${restore}${warning}</div>
    <div class="sv-btns">${WHIMIA_EMBED ? '' : `<button class="btn alt wp-back" data-act="g-whimia-return" aria-keyshortcuts="B">${WHIMIA_PORT_IC}<span>Whimsia’ya dön<small>Back to Whimsia</small></span></button>` }<button class="btn co" data-tt="go">${back ? 'Devam et ▶<small>Continue</small>' : 'Başla ▶<small>Start</small>'}</button></div>`;
}
/* a portal entry always shows the title (its card and the Back button), even in automated runs that skip it otherwise */
hooks.on('titleWanted', () => WHIMIA_ENTRY || WHIMIA_EMBED || null, { id: 'whimia:title' });
hooks.on('titleArrive', ({ back }) => {
  if (WHIMIA_EMBED && !whimiaReady) {
    whimiaReady = true;
    requestAnimationFrame(() => whimiaPost('nazar:ready'));
  }
  const seen = ssGet(WHIMIA_SS.seen);
  if (!whimiaFromTown() || (seen && !(WHIMIA_ENTRY && seen === 'away'))) return null;
  ssSet(WHIMIA_SS.seen, '1'); try { sfx('quest'); } catch (e) {}
  return whimiaArriveHtml(back, seen === 'away');
}, { id: 'whimia:arrive' });

hooks.on('settingsSaveRows', (rows) => {
  if (WHIMIA_EMBED || !whimiaFromTown()) return rows;
  const out = rows.slice();
  const noteAt = out.findIndex(r => r[0] === 'g-sv-new');
  const insert = noteAt >= 0 ? noteAt : out.length;
  out.splice(insert, 0, ['', WHIMIA_PORT_IC, 'Whimsia’dan geldin', 'Your game stays in Nazar when you go back'],
    ['g-whimia-return', WHIMIA_PORT_IC, 'Whimsia’ya dön', 'Back to Whimsia']);
  return out;
}, { id: 'whimia:save' });

/* same tab; a short beat so the sound plays first. The storybook never leaves the page. */
action('g-whimia-return', () => {
  const u = whimiaReturnUrl() || (typeof W !== 'undefined' && W && W.sbk ? WHIMIA_HOME : null);
  if (!u) { toast('Geri dönüş bağlantısı yok · No return link'); sfx('no'); return; }
  sfx('select');
  if (typeof W !== 'undefined' && W && W.sbk) { toast('Whimsia’ya dönülecek · Would go back to Whimsia'); return; }
  if ($('#wp-away') || frozen) return;
  const veil = document.createElement('div');
  veil.id = 'wp-away'; veil.setAttribute('role', 'status');
  veil.innerHTML = `<div>${NAZAR}<b>Görüşürüz!</b><small>See you soon!</small><p>Whimsia’ya dönüyorsun.</p></div>`;
  document.body.append(veil);
  sfx('door');
  // A quest can still be in the normal save debounce window when B is pressed.
  // Wait briefly for sync and keep a local copy if the player is offline.
  const sent = DB?.writeBatch ? flushGameSave() : Promise.resolve();
  Promise.all([wait(1150), Promise.race([sent, wait(2400)])]).then(() => {
    if (frozen) { veil.remove(); return; }
    ssSet(WHIMIA_SS.seen, 'away');
    if (WHIMIA_EMBED) { veil.remove(); whimiaPost('nazar:exit'); }
    else location.href = u;
  });
  // A browser may restore this page without reloading it when going Back.
  window.addEventListener('pageshow', () => veil.remove(), { once: true });
});

// Keep the keyboard shortcut in the frame, where Town supplies the touch control.
if (WHIMIA_EMBED) window.addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'b' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (!$('#title .tt-arrive, #title .tt-go') && !(DLG?.kind === 'bag' && !DLG.card)) return;
  e.preventDefault(); e.stopPropagation(); actRun('g-whimia-return', document.body);
}, true);

/* storybook: the arrival card (new and returning player), the button on the title and in the bag */
{
  const at = SBK.findIndex(s => s[0] === 'Title · restore with a code');
  const title = o => [null, () => { if ($('#gwrap')) showTitle(() => {}, Object.assign({ demoWhimia: 1 }, o)); }];
  SBK.splice(at < 0 ? SBK.length : at + 1, 0,
    ['Whimsia · arrival, returning player', ...title({ demo: 'back', card: 'arrive', arrive: whimiaArriveHtml(true) })],
    ['Whimsia · arrival, new player', ...title({ demo: 'new', card: 'arrive', arrive: whimiaArriveHtml(false) })],
    ['Whimsia · title with Back button', ...title({ demo: 'back' })],
    ['Whimsia · bag with Back button', () => Object.assign(bagState('words', 'words'), { demo: 1, area: 'all', demoWhimia: 1 })],
  );
}

{
  const st = document.createElement('style');
  st.textContent = `
#title .tt-arrive{text-align:center}
#title .wp-answer{color:#2c6747;font-size:20px;font-weight:800;margin:12px auto 16px}
#title .wp-answer small,#wp-away small{display:block;font-size:14px;font-weight:500;margin-top:4px}
#wp-away{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;text-align:center;color:#fdf3dc;background:#0b1222ed}
#wp-away svg{display:block;width:72px;height:72px;margin:0 auto 20px;border-radius:50%}
#wp-away b{font-size:24px}
#wp-away p{font-size:14px;color:#e0c896}
@media (prefers-reduced-motion:no-preference){#wp-away svg{animation:wpglow 1s ease-in-out}}
#title .tt-arrive .wp-nz{display:inline-block;margin:4px 0 10px;border-radius:50%;animation:wpglow 1.6s ease-in-out infinite}
#title .tt-arrive .wp-nz svg{display:block;width:56px;height:56px}
#title .tt-arrive .wp-p{margin:0 0 4px;font-size:16px;font-weight:800;color:#3b2a20;line-height:1.3}
#title .tt-arrive .wp-p small{display:block;margin-top:4px;font-size:14px;font-weight:500;color:#735a44}
#title .tt-arrive .sv-btns{justify-content:center}
#title .tt-arrive .wp-back{flex-direction:row;gap:8px;text-align:left}
#title .tt-arrive .wp-back svg{width:18px;height:18px;flex:none;image-rendering:pixelated}
#title .tt-arrive .wp-back small{display:block}
@keyframes wpglow{0%,100%{box-shadow:0 0 0 0 rgba(92,228,210,.0),0 0 6px 2px rgba(92,228,210,.45)}50%{box-shadow:0 0 0 6px rgba(92,228,210,.25),0 0 18px 8px rgba(92,228,210,.7)}}
@media (prefers-reduced-motion:reduce){#title .tt-arrive .wp-nz{animation:none;box-shadow:0 0 12px 4px rgba(92,228,210,.6)}}
`;
  document.head.append(st);
}
