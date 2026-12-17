/* ================= "Ana ekrana ekle · Add to home screen": the game plays best installed ================= */
/* What lives here:
   - when the page is open in a phone browser (not the installed app, not desktop, not inside the claude.ai frame), one
     friendly card, at a quiet moment after the first quest (never over the opening), with steps for the platform:
     iOS Safari (Share › Add to Home Screen), iOS in another browser (its share menu, else open in Safari), Android
     Chrome (a one-tap Install button from beforeinstallprompt, else the ⋮ menu steps)
   - "Sonra · Later" asks again a few sessions on, "Tamam" a few more, "Bir daha sorma" never; installing ends it
   - Ayarlar › Kayıt › "Ana ekrana ekle" reopens the steps any time (on a phone that hasn't installed it)
   Saves: per device, not per game: localStorage <storage>.a2hs = { n: sessions, next: session to ask at, asks, never }. */

const INST_KEY = PACK.storage + '.a2hs';
const instLoad = () => { try { return JSON.parse(localStorage.getItem(INST_KEY) || '{}') || {}; } catch (e) { return {}; } };
const instSave = o => { try { localStorage.setItem(INST_KEY, JSON.stringify(o)); } catch (e) {} };
const INST = instLoad(); INST.n = (INST.n || 0) + 1; instSave(INST); /* one session per page load */
const INST_T0 = Date.now();
let INST_EVT = null, INST_QUIET = 0, INST_NUDGED = false, INST_WAIT = 30000; /* ms into the session before it may ask (tests shorten it) */
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); INST_EVT = e; });
window.addEventListener('appinstalled', () => { INST_EVT = null; INST.never = 1; instSave(INST); });

function instPlatform() {
  const ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser|DuckDuckGo|GSA\/|Instagram|FBAN|FBAV|Line\/|Snapchat|TikTok/.test(ua) ? 'ios' : 'ios-other';
  if (/Android/.test(ua)) return 'android';
  return null; /* desktop: no prompt */
}
const instInstalled = () => window.navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => window.matchMedia && matchMedia(`(display-mode: ${m})`).matches);
/* our own page on a phone, in a browser tab (the claude.ai artifact can't be installed as Nazar) */
const instCan = () => !!instPlatform() && !instInstalled() && !!window.ekStandaloneBox && window.top === window;

/* the auto card: once a quest is done, after 8 quiet seconds in the world, not in the session the save prompt showed */
function instDue() {
  const g = game();
  // An iOS home-screen app may start with a separate cookie jar. Never nudge
  // people out of their game there. Keep explicit instructions in Settings.
  return instPlatform() === 'android' && instCan() && !INST.never && (INST.asks || 0) < 4 && INST.n >= (INST.next || 1) && !INST_NUDGED && !!g.intro
    && Object.values(g.q || {}).includes('done') && Date.now() - INST_T0 > INST_WAIT;
}
setInterval(() => {
  if (typeof W === 'undefined' || !W || W.sbk || VIEW !== 'world' || DLG || $('#title') || sheetOpen() || document.hidden) { INST_QUIET = 0; return; }
  if (!instDue()) return;
  if ((INST_QUIET += 1) < 8) return;
  INST.asks = (INST.asks || 0) + 1; INST.next = INST.n + 3; instSave(INST); /* closed by a reload: ask again 3 sessions on */
  instOpen();
}, 1000);
hooks.on('dlg:before', () => { if (DLG && DLG.kind === 'savenudge') INST_NUDGED = true; }, { id: 'install:one-prompt' });

function instOpen(back) { DLG = { kind: 'install', p: instPlatform() || 'ios', back: back || null }; dlgRender(); sfx('menu'); }

const PHONE_PX = ['.#####.', '#ooooo#', '#ooooo#', '#ooooo#', '#ooooo#', '#ooooo#', '#ooooo#', '#oo#oo#', '.#####.'];
const SHARE_PX = ['...#...', '..###..', '.#.#.#.', '...#...', '##.#.##', '#.....#', '#.....#', '#######'];
const phoneIcon = (s = 16) => pxIcon2(PHONE_PX, { '#': '#5b3a24', o: '#9fd0f2' }, s);
const shareIcon = (s = 14) => pxIcon(SHARE_PX, '#1d6fd6', s);
const INST_STEPS = {
  ios: [[`${shareIcon()} <b>Paylaş</b>’a dokun`, 'Tap Share (at the bottom, or under ••• )'], ['<b>Ana Ekrana Ekle</b>’yi seç', 'Choose Add to Home Screen'], ['<b>Ekle</b>’ye dokun', 'Tap Add']],
  'ios-other': [[`${shareIcon()} <b>Paylaş</b> menüsünü aç`, 'Open this browser’s Share menu'], ['<b>Ana Ekrana Ekle</b>’yi seç', 'Choose Add to Home Screen'], ['Yoksa bu sayfayı <b>Safari</b>’de aç', 'Not there? Open this page in Safari']],
  android: [['<b>⋮</b> menüsüne dokun', 'Tap the ⋮ menu (top right)'], ['<b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b>', 'Add to Home screen, or Install app'], ['<b>Yükle</b>’ye dokun', 'Tap Install']],
};
// The home-screen app has its own storage on iPhone. The transfer is a
// single-use code, never a URL, and never replaces a player's recovery code.
const iosBrowser = () => instCan() && instPlatform().startsWith('ios');
async function installTransfer() {
  if (!ACCT()?.transfer || !DB?.writeBatch || frozen) throw new Error('offline');
  clearTimeout(gpT); persistSettings();
  for (let i = 0; qBusy && i < 100; i++) await new Promise(resolve => setTimeout(resolve, 50));
  if (qBusy || Q.size || frozen || SYNC !== 'cloud') throw new Error('unsynced');
  return ACCT().transfer();
}
function installBody(T, back, title) {
  const btn = (id, tr, en, cls = 'co') => `<button class="btn ${cls}" ${title ? 'data-tt' : 'data-act'}="${title ? id : 'g-inst-' + id}" ${T.busy ? 'disabled' : ''}>${tr}<small>${en}</small></button>`;
  if (back && !T.code) return `<p class="sv-p"><b>Oyununu da taşı.</b><small>Your home screen has separate storage. Get a private, one-use code first. Your regular save code stays valid.</small></p>
    ${T.err ? '<p class="sv-err">Önce kaydı eşitle · Reload online to sync, then try again.</p>' : ''}
    <div class="sv-btns">${btn('transfer', T.busy ? 'Kaydediliyor…' : 'Aktarım kodu al', 'Save and get a code')}</div>`;
  const tr = T.code ? `<div class="sv-code" data-code="${esc(T.code)}">${codeLines(T.code)}</div>
    <p class="sv-p"><b>Kodu kopyala. 15 dakika geçerli.</b><small>Copy this private code. Open the new app, choose “Devam et” and paste it within 15 minutes.</small></p>
    <div class="sv-btns">${btn('transfer-copy', 'Kopyala', 'Copy code')}</div>` :
    '<p class="sv-p"><b>İlk kez mi oynuyorsun?</b><small>Install first, then start your game from the new icon. Already playing? Get a code from the browser where you played.</small></p>';
  return tr + `<p class="sv-p"><b>${shareIcon()} Paylaş → Ana Ekrana Ekle → Ekle</b><small>Share → Add to Home Screen → Add. If missing, use Safari.</small></p>`;
}
function dlgInstall(D) {
  const one = D.p === 'android' && (INST_EVT || D.demoEvt), steps = INST_STEPS[D.p] || INST_STEPS.ios;
  const head = `<div class="dh"><span class="in-pt">${phoneIcon(28)}</span><div class="plate">Ana ekrana ekle<small>Plays best from your home screen</small></div><button class="x" data-act="g-close" aria-label="Kapat · Close">×</button></div>`;
  if (D.p.startsWith('ios') && ACCT()?.transfer && !W?.sbk) {
    return head + installBody(D, !!game().intro, false) + '<div class="row end"><button class="btn alt" data-act="g-close">‹ Geri · Back</button></div>';
  }
  const warning = D.p.startsWith('ios') ? `<p class="sv-p"><b>Önce kayıt kodunu sakla.</b><small>The app has separate storage. Keep a backup in Ayarlar › Kayıt. For a save code, choose Kodum var when you open the app.</small></p>` : '';
  const body = one ? `<p class="sv-p"><b>Tam ekran, tek dokunuşla açılır.</b><small>Full screen, no browser bars, one tap to open.</small></p>`
    : `${warning || '<p class="sv-p"><b>Tam ekran, tek dokunuşla açılır.</b><small>Full screen, no browser bars, one tap to open.</small></p>'}<ol class="in-steps">${steps.map(s => `<li><span>${s[0]}</span><small>${esc(s[1])}</small></li>`).join('')}</ol>`;
  const foot = D.back ? `<button class="btn alt" data-act="g-close">‹ Geri<span class="bg-dk"> · Back</span></button>${one ? '<button class="btn co" data-act="g-inst-go">Yükle ▶</button>' : ''}`
    : `<button class="btn link" data-act="g-inst-never">Bir daha sorma</button><button class="btn alt" data-act="g-inst-later" title="Later">Sonra</button>${one ? '<button class="btn co" data-act="g-inst-go">Yükle ▶</button>' : '<button class="btn co" data-act="g-inst-ok">Tamam ▶</button>'}`;
  return `${head}${body}<div class="row end in-foot">${foot}</div>`;
}
dialog('install', dlgInstall, { sbk: [
  ['Install · iPhone Safari', () => ({ kind: 'install', p: 'ios' })],
  ['Install · iPhone, other browser', () => ({ kind: 'install', p: 'ios-other' })],
  ['Install · Android, one tap', () => ({ kind: 'install', p: 'android', demoEvt: 1 })],
  ['Install · Android, menu steps', () => ({ kind: 'install', p: 'android' })],
  ['Install · from Ayarlar', () => ({ kind: 'install', p: 'ios', back: 'settings' })],
] });

const instLater = gap => { INST.next = INST.n + gap; instSave(INST); };
action('g-inst-later', () => { instLater(3); sfx('select'); closeDlg(); });
action('g-inst-ok', () => { instLater(5); sfx('select'); closeDlg(); });
action('g-inst-never', () => { INST.never = 1; instSave(INST); sfx('select'); closeDlg(); });
action('g-inst-go', () => {
  const e = INST_EVT; if (!e) { if (DLG && DLG.kind === 'install') { DLG.demoEvt = 0; dlgRender(); } return; }
  INST_EVT = null; e.prompt();
  Promise.resolve(e.userChoice).then(r => { if (r && r.outcome === 'accepted') { INST.never = 1; instSave(INST); toast('Ana ekranda! · On your home screen'); sfx('quest'); } else instLater(5); }, () => {});
  closeDlg();
});
action('g-inst-transfer-copy', () => { if (DLG?.code) codeCopy(DLG.code); });
action('g-inst-transfer', async () => {
  const D = DLG; if (D?.kind !== 'install' || D.busy || W?.sbk) return;
  D.busy = 1; D.err = ''; dlgRender(); sfx('select');
  try { D.code = await installTransfer(); sfx('quest'); }
  catch (_) { D.err = 1; sfx('no'); }
  D.busy = 0; if (DLG === D) dlgRender();
});
action('g-inst', () => { instOpen('settings'); });
/* × on the card: the same as Later (from Ayarlar: back to the bag) */
action('g-close', () => {
  if (!DLG || DLG.kind !== 'install') return false;
  if (DLG.back) { bagOpen('settings', 'save', { focus: '[data-act="g-inst"]' }); return; }
  instLater(3); return false;
});

(() => {
  const st = document.createElement('style');
  st.textContent = `
#dlg .dbox.install .in-pt svg{width:34px;height:auto;display:block}
#dlg .in-steps{list-style:none;counter-reset:in;margin:4px 0 12px;padding:0;display:flex;flex-direction:column;gap:6px}
#dlg .in-steps li{counter-increment:in;position:relative;padding:6px 10px 6px 40px;background:#f3e2bd;border:2px solid #e0c896;border-radius:8px}
#dlg .in-steps li::before{content:counter(in);position:absolute;left:8px;top:50%;transform:translateY(-50%);width:22px;height:22px;border-radius:50%;background:#5b3a24;color:#fdf3dc;font-family:var(--px);font-weight:800;font-size:13px;display:grid;place-items:center}
#dlg .in-steps li span{display:block;font-size:16px;font-weight:600;color:#3b2a20;line-height:1.3}
#dlg .in-steps li span b{font-weight:800}
#dlg .in-steps li span svg{vertical-align:-2px}
#dlg .in-steps li small{display:block;font-size:14px;font-weight:500;color:#735a44;line-height:1.3}
#dlg .in-foot{flex-wrap:nowrap;gap:8px;align-items:center}#dlg .in-foot .btn{white-space:nowrap}
#dlg .in-foot .btn.link{background:none;border:0;box-shadow:none;color:#735a44;font-size:14px;font-weight:600;text-decoration:underline;padding:0 4px;margin-right:auto;min-height:44px}
`;
  document.head.append(st);
})();
