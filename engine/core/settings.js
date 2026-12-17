/* ================= Ayarlar · Settings (bag pocket 6) and saving — docs/BAG_DESIGN.md, stage B2 ================= */
/* What lives here:
   - the save-code helpers (window.ekAccount from account-shim.js; absent on claude.ai and file://): format check, restore with
     friendly errors, copy, reload; the restore / new-game / show-code card bodies, shared by the bag and the title screen (game18.js)
   - freshStart(): "New game" — on the standalone server the browser first leaves its old player, so the save code still restores it
   - the Ayarlar pocket: three chips (Ses, Oyun, Kayıt) of setting rows (◀ value ▶; ← → or Enter change, the change applies at once)
     and its cards (save code, new code, restore, new game, studied before, backup, AI key)
   - "Save your progress?": once, after the first quest is done, a small card offers a save code (only with accounts)
   Saves: optional settings S.settings.big (text size) and S.settings.respawn (words come back every day, default off);
   g.saveAsk marks the save prompt as seen. */

/* ---- save codes ---- */
const ACCT = () => window.ekAccount || null;
/* the server's forgiving form (accounts.js normCode): any case, spaces or dots for hyphens, Turkish keyboard letters */
const codeNorm = s => String(s || '').toLowerCase().replace(/̇/g, '').replace(/ı/g, 'i').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u')
  .split(/[^a-z]+/).filter(Boolean).join('-');
const codeValid = s => { const w = codeNorm(s).split('-'); return w.length === 6 && w.every(x => /^[bcdfghklmnprstvyz][aeiou][bcdfghklmnprstvyz][aeiou]$/.test(x)); };
const CODE_ERR = {
  empty: ['Kodunu yaz.', 'Type your save code.'],
  format: ['Kod altı kısa kelimedir: kemo-tusa-bira-…', 'A save code is six short words, like kemo-tusa-bira-…'],
  invalid: ['Bu kod tanınmadı.', 'That code wasn’t recognised. Check each word.'],
  'slow down': ['Biraz bekle, sonra yine dene.', 'Too many tries. Wait a little, then try again.'],
  offline: ['Bağlantı yok.', 'No connection. Check your internet and try again.'],
};
const codeErrText = k => { const e = CODE_ERR[k] || CODE_ERR.invalid; return `<b>${esc(e[0])}</b><small>${esc(e[1])}</small>`; };
async function codeRestore(v) {
  if (!String(v || '').trim()) return { ok: false, msg: codeErrText('empty') };
  if (!codeValid(v)) return { ok: false, msg: codeErrText('format') };
  const a = ACCT(); if (!a) return { ok: false, msg: codeErrText('offline') };
  let r; try { r = await a.restore(codeNorm(v)); } catch (e) { r = { ok: false, error: 'offline' }; }
  return r && r.ok ? { ok: true } : { ok: false, msg: codeErrText(r && r.error) };
}
/* after a restore: this page still holds the old game, so drop it and load the restored one */
function codeReload() {
  const a = ACCT();
  frozen = true; Q.clear(); clearTimeout(gpT);
  if (!a?.transient) {
    setTimeout(() => {
      try { localStorage.removeItem(localKey); localStorage.removeItem(PACK.storage + '.gloss'); } catch (e) {}
      location.reload();
    }, 900);
    return;
  }
  // No localStorage or sessionStorage. A reload would lose the only copy of
  // the new session token. Rebuild from the server in this document instead.
  const load = async () => {
    let read;
    try { read = await cloudRead(window.claude); } catch (_) {
      toast('Tekrar deniyoruz · Reconnecting…'); setTimeout(load, 3000); return;
    }
    while (qBusy) await wait(50);
    Q.clear(); clearTimeout(gpT);
    const remote = Object.fromEntries(read.snap.docs.map(d => [d.id, d.data()]));
    S = blankSave(); S.cloud = { ...read.snap.activate(), t: remote.settings?.t || 0 };
    mergeRemote(remote);
    DB = read.db; UID = read.uid; SYNC = 'cloud'; a.resumeTransient(); frozen = false;
    TITLE_DONE = false; SCENEHOLD = null; TIPQ = [];
    if (W?.raf) cancelAnimationFrame(W.raf);
    afterMerge();
    toast('Kodunu sakla · Use your code each time you return.');
  };
  setTimeout(load, 900);
}
function codeCopy(code) {
  const ok = () => { toast('Kopyalandı · Copied'); sfx('select'); }, no = () => { toast('Kopyalanamadı — kodu bir yere yaz · Couldn’t copy, write it down'); sfx('no'); };
  try { navigator.clipboard.writeText(code).then(ok, no); } catch (e) { no(); }
}
const codeLines = c => { const w = String(c || '').split('-'); return w.length === 6 ? `${w.slice(0, 3).join('-')}-<br>${w.slice(3).join('-')}` : esc(c); };
function codeShowHtml(code) {
  return `<p class="bg-micro">KAYIT KODUN · YOUR SAVE CODE</p><div class="sv-code" data-code="${esc(code)}">${codeLines(code)}</div>
    <p class="sv-p"><b>Bu kodu bir yere yaz. Başka bir cihazda oyununa bununla dönersin.</b><small>Write this down. Use this code on another device to keep playing. It’s shown only once.</small></p>`;
}
/* pfx 'tt' = the title screen (data-tt), otherwise the bag (data-act="g-sv-…") */
const svBtn = (pfx, a) => pfx === 'tt' ? `data-tt="${a}"` : `data-act="g-sv-${a}"`;
function restoreCardHtml(T, pfx) {
  if (T.ok) return `<div class="sv-ok">${NAZAR}<b>Hoş geldin!</b><small>Welcome back. Loading your game…</small></div>`;
  return `${pfx === 'tt' ? '<h2 class="sv-h">Kodunla devam et<small>Restore with a code</small></h2>' : ''}
    <p class="sv-p"><b>Diğer cihazındaki kayıt kodunu yaz.</b><small>Paste your six-word save or transfer code. This replaces the game on this device.</small></p>
    <input id="${pfx === 'tt' ? 'ttCode' : 'svCode'}" class="sv-in" type="text" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="80" placeholder="kemo-tusa-bira-lugo-defi-nopa" value="${esc(T.input || '')}" aria-label="Kayıt kodu · Save code">
    ${T.err ? `<p class="sv-err" role="alert">${T.err}</p>` : ''}
    ${pfx === 'tt' ? `<div class="sv-btns"><button class="btn alt" ${svBtn(pfx, 'back')}>‹ Geri<small>Back</small></button><button class="btn co" ${svBtn(pfx, 'restore-go')} ${T.busy ? 'disabled' : ''}>${T.busy ? 'Bakıyorum…' : 'Devam et ▶<small>Restore</small>'}</button></div>` : ''}`;
}
/* T.saved: the account already has a save code (null = not known yet) */
function newGameCardHtml(acct, T, pfx) {
  const nocode = acct && T.saved === false;
  return `${pfx === 'tt' ? '<h2 class="sv-h">Yeni oyun başlasın mı?<small>Start a new game?</small></h2>' : ''}
    ${!acct ? '<p class="sv-p"><b>Her şey silinir: kelimeler, taşlar, arkadaşlıklar.</b><small>Everything on this device is erased: words, stones, friendships.</small></p>'
      : pfx === 'tt' ? '<p class="sv-p"><b>This replaces your current save on this device.</b><small>Your save code (if you made one) can still restore it.</small></p>'
      : '<p class="sv-p"><b>Bu cihazdaki oyunun silinir.</b><small>This replaces your current save on this device. Your save code (if you made one) can still restore it.</small></p>'}
    ${nocode ? `<p class="sv-note">Henüz kayıt kodun yok. <button class="sv-lnk" ${svBtn(pfx, 'getcode')} ${T.busy ? 'disabled' : ''}>Önce kayıt kodu al · Get a save code first</button></p>` : ''}
    ${pfx === 'tt' ? `<div class="sv-btns"><button class="btn bad" ${svBtn(pfx, 'erase')} ${T.busy ? 'disabled' : ''}>Sil ve baştan başla<small>Erase and start over</small></button><button class="btn co" ${svBtn(pfx, 'back')}>Vazgeç<small>Keep my game</small></button></div>` : ''}`;
}
/* "New game": with accounts, leave the old player first (its save stays on the server for the code), then erase here and start over */
async function freshStart(toTitle) {
  let fresh = false; const a = ACCT();
  if (a && a.newPlayer) { try { fresh = !!(await a.newPlayer()).ok; } catch (e) {} }
  if (a && !fresh) { toast('Bağlantı yok · Could not sign out. Your game is unchanged.'); return; }
  if (fresh && a.deletePlayer) {
    frozen = true; Q.clear();
    try { localStorage.removeItem(localKey); localStorage.removeItem(PACK.storage + '.gloss'); } catch (_) {}
    location.reload(); return;
  }
  newGame({ fresh });
  game().saveAsk = 0;
  sfx('close'); TITLE_DONE = !toTitle; CRED = null;
  const gw = $('#gwrap'); if (gw) gw.remove();
  render();
}

/* ---- the setting rows ---- */
const ONOFF = [[1, 'Açık', 'On'], [0, 'Kapalı', 'Off']];
const TIER_TR = ['Çok kolay', 'Kolay', 'Orta', 'Doğal', 'Zor'];
const sset = (k, v) => { S.settings[k] = v; persistSettings(); };
const SETROWS = {
  sound: [
    { k: 'sfx', tr: 'Sesler', en: 'Sound effects', vals: ONOFF, get: () => S.settings.sfx ? 1 : 0, set: v => sset('sfx', v) },
    { k: 'music', tr: 'Müzik', en: 'Music (N)', vals: [[0, 'Kapalı', 'Off'], [1, 'Kısık', 'Quiet'], [2, 'Açık', 'On']],
      get: () => !musicPref() ? 0 : (S.settings.musicVol ?? 1) < .75 ? 1 : 2,
      set: v => { S.settings.music = v ? 1 : 0; if (v) S.settings.musicVol = v === 1 ? .5 : 1; persistSettings(); if (v) musicStart(); else if (MUS && AC) MUS.bus.gain.setTargetAtTime(0, AC.currentTime, .1); } },
    { k: 'auto', tr: 'Türkçeyi sesli oku', en: 'Read Turkish aloud', vals: ONOFF, get: () => S.settings.auto ? 1 : 0, set: v => sset('auto', v) },
    { k: 'slow', tr: 'Konuşma hızı', en: 'Voice speed', vals: [[0, 'Normal', 'Normal'], [1, 'Yavaş', 'Slow']], get: () => S.settings.slow ? 1 : 0, set: v => { sset('slow', v); say('Merhaba, nasılsın?'); } },
  ],
  play: [
    { k: 'showEn', tr: 'İngilizce', en: 'English help', vals: [[0, 'Dokununca', 'On tap'], [1, 'Hep açık', 'Always']], get: () => S.settings.showEn ? 1 : 0, set: v => sset('showEn', v) },
    { k: 'big', tr: 'Yazı boyu', en: 'Text size', vals: [[0, 'Normal', 'Normal'], [1, 'Büyük', 'Large']], get: () => S.settings.big ? 1 : 0, set: v => { sset('big', v); bigText(); } },
    { k: 'produce', tr: 'Cevap fikirleri', en: 'Reply ideas in talks', vals: [[1, 'Göster', 'Show'], [0, 'Gizle', 'Hide']], get: () => produce() ? 0 : 1, set: v => sset('produce', v ? 0 : 1) },
    { k: 'typeReact', tr: 'Tepkileri yaz', en: 'Type quick reactions', vals: [[0, 'Kapalı', 'Off'], [1, 'Açık', 'On']], get: () => S.settings.typeReact ? 1 : 0, set: v => sset('typeReact', v) },
    { k: 'tier', tr: 'İnsanlar nasıl konuşsun', en: 'How people talk to you', vals: TIER_TR.map((t, i) => [i, t, TIERS[i][0]]), clamp: 1,
      get: () => tier(), set: v => { const g = game(); g.sk = v * 20 + 10; persistGame(); } },
    { act: 'studied', tr: 'Daha önce çalıştın mı?', en: 'Studied before? Bring your words' },
    /* last, so the older rows keep their pages. Harvest respawn (engine/activities/harvest.js): searched spots get a new word each day, and words you have come back to be calmed */
    { k: 'respawn', tr: 'Kelimeler her gün geri gelsin', en: 'Words come back every day', vals: [[0, 'Kapalı', 'Off'], [1, 'Açık', 'On']], get: () => S.settings.respawn ? 1 : 0, set: v => sset('respawn', v) },
  ],
};
const setRow = k => [...SETROWS.sound, ...SETROWS.play].find(r => r.k === k);
function setRowHtml(r, i) {
  if (r.act) return `<div class="st-row"><button class="st-main act" data-act="g-sv-${r.act}" data-i="${i}"><b>${esc(r.tr)}</b><small>${esc(r.en)}</small><em class="st-go">▶</em></button></div>`;
  const cur = r.get(), j = Math.max(0, r.vals.findIndex(v => v[0] === cur)), v = r.vals[j], end = r.clamp;
  return `<div class="st-row" data-k="${r.k}"><button class="st-main" data-act="g-set-cyc" data-v="${r.k}" data-i="${i}" aria-label="${esc(r.tr)} · ${esc(r.en)}: ${esc(v[1])}"><b>${esc(r.tr)}</b><small>${esc(r.en)}</small></button>
    <span class="st-val"><button class="st-ar" data-act="g-set-step" data-v="${r.k}" data-d="-1" tabindex="-1" aria-label="Önceki · Previous" ${end && j === 0 ? 'disabled' : ''}>◀</button><em>${esc(v[1])}${v[2] && v[2] !== v[1] ? `<small>${esc(v[2])}</small>` : ''}</em><button class="st-ar" data-act="g-set-step" data-v="${r.k}" data-d="1" tabindex="-1" aria-label="Sonraki · Next" ${end && j === r.vals.length - 1 ? 'disabled' : ''}>▶</button></span></div>`;
}
/* d: +1 / -1 (arrows; wraps unless the row clamps), 0 = Enter (next, wrapping) */
function setStep(k, d) {
  const r = setRow(k); if (!r) return;
  const n = r.vals.length, j = Math.max(0, r.vals.findIndex(v => v[0] === r.get()));
  let to = j + (d || 1); if (r.clamp && d) { if (to < 0 || to >= n) { sfx('nav'); return; } } else to = (to + n) % n;
  r.set(r.vals[to][0]); sfx('select');
  if (DLG && DLG.kind === 'bag') { BAGF = { sel: `.st-row[data-k="${k}"] .st-main` }; dlgRender(); }
}
const bigText = () => document.body.classList.toggle('ek-big', !!S.settings.big);

/* ---- the Kayıt page: how the game is saved, the save code, restore, new game, write to us, today's talk allowance ---- */
let CRED = null; /* { left: 0..1, saved, t } from ekAccount.me(), refreshed when the page opens */
function credFetch(force) {
  const a = ACCT(); if (!a || (CRED && CRED.busy) || (!force && CRED && Date.now() - CRED.t < 30e3)) return;
  CRED = Object.assign(CRED || {}, { busy: 1 });
  a.me().then(m => { CRED = { left: Math.max(0, Math.min(1, +(m && m.creditsLeft) || 0)), saved: !!(m && m.saved), t: Date.now() }; },
    () => { CRED = { err: 1, t: Date.now() }; }).then(() => { if (DLG && DLG.kind === 'bag' && DLG.pocket === 'settings' && DLG.chip === 'save' && !DLG.card) dlgRender(); });
}
const acctOn = D => D && D.demoAcct != null ? !!D.demoAcct : !!ACCT();
function syncLine(D) {
  const st = D && D.demoSync || SYNC, acct = acctOn(D);
  const [tr, en, c] = st === 'error' ? ['Hesabına ulaşılamadı; bu cihazda duruyor.', 'Couldn’t reach your account. Your game is safe on this device for now.', 'warn']
    : st === 'cloud' ? ['Kaydedildi · bu cihazda ve hesabında', acct ? 'Saved here and on the server. A save code takes it to another device.' : 'Saved here and in your Claude account.', 'ok']
    : ['Kaydedildi · bu cihazda', acct ? 'Saved on this device.' : 'Saved on this device only (this browser).', 'ok'];
  return `<div class="st-sync ${c}"><i></i><span><b>${tr}</b><small>${en}</small></span></div>`;
}
function credHtml(D) {
  if (!acctOn(D)) return '';
  const c = D.demoCred != null ? { left: D.demoCred } : CRED;
  if (!c || c.left == null) return `<div class="st-cred"><span><b>Bugünkü sohbet hakkın</b><small>${c && c.err ? 'Couldn’t check right now.' : 'Checking…'}</small></span></div>`;
  const n = c.left <= 0 ? 0 : Math.max(1, Math.ceil(c.left * 4));
  return `<div class="st-cred ${n ? '' : 'out'}"><span><b>Bugünkü sohbet hakkın</b><small>${n ? 'Today’s free talks with villagers. It refills every day.' : 'Bugünlük bitti. Yarın dolar; köylüler hazır cümlelerle konuşur. · Used up for today; villagers use ready lines until tomorrow.'}</small></span><span class="st-tea" aria-label="${n} / 4">${[0, 1, 2, 3].map(i => teaGlass(i < n)).join('')}</span></div>`;
}
function saveRows(D) {
  const acct = acctOn(D), rows = [];
  if (acct) {
    rows.push(['g-sv-code', pxIcon2(LOCK_PX, { '#': '#5b3a24', o: '#fdf3dc' }, 16), 'Kayıt kodu', 'Save code · play on another device']);
    rows.push(['g-sv-restore', NAZAR.replace('class="nazar"', 'class="nazar sv-nz"'), 'Kodla devam et', 'Continue with a code']);
  } else rows.push(['g-sv-backup', journalIcon(16), 'Yedek', 'Backup · copy or paste your game']);
  if (instCan() || D.demo) rows.push(['g-inst', phoneIcon(16), 'Ana ekrana ekle', 'Add to home screen · full screen, one tap']);
  rows.push(['g-sv-new', pageIcon(16), 'Yeni oyun', 'New game · start over']);
  if (fbOn() || D.demo) rows.push(['g-sv-fb', journalIcon(16), 'Bize yaz', 'Write to us · what to fix or keep']);
  if (window.ekStandaloneBox && !window.EK_PROXY && !acct) rows.push(['g-sv-aikey', gearIcon(16), 'Yapay zekâ anahtarı', 'AI key · villagers talk freely']);
  return hooks.filter('settingsSaveRows', rows, D);
}
const buildLine = () => `<button class="st-build" data-act="g-sv-build" title="Sürüm · Build">Sürüm · Build ${esc(typeof EK_BUILD === 'string' ? EK_BUILD : 'dev')}${window.EK_DEPLOY ? ` · live ${esc(window.EK_DEPLOY)}` : ''}</button>`;

/* ---- the cards ---- */
/* the pack's credits (game.json branding.credits: [[tr, en], …]), behind a small link next to the build line */
const CREDITS = () => (PACK.branding && PACK.branding.credits) || [];
const creditsLink = () => CREDITS().length ? `<button class="st-build st-cred" data-act="g-sv-credits" title="Emeği geçenler · Credits">Emeği geçenler · Credits</button>` : '';
const SV_TITLE = { privacy: 'Gizlilik · Privacy', remove: 'Verilerimi sil', code: 'Kayıt kodu', have: 'Kayıt kodu', rotate: 'Yeni kod', restore: 'Kodla devam et', new: 'Yeni oyun', studied: 'Daha önce çalıştın mı?', backup: 'Yedek', aikey: 'Yapay zekâ anahtarı' };
function setCard(D) {
  const c = D.card, back = `<button class="btn alt" data-act="g-bag-back">‹ Geri<span class="bg-dk"> · Back</span></button>`;
  switch (c.t) {
    case 'privacy': return { html: `
      <p class="sv-p"><b>Adın, şehrin ve oyunun kaydedilir.</b><small>This device and our server store your name, town, answers and progress. We record visits, daily usage and IP limits.</small></p>
      <p class="sv-p"><b>Yazdıkların ve sesli okuma</b><small>Chat text and context go to Anthropic. Lines read aloud go to Google Text-to-Speech. Google also supplies fonts.</small></p>
      <p class="sv-p"><b>Silme</b><small>Delete your account and this copy below. Clear other devices separately. Backups, voice cache, IP limits and feedback logs may remain.</small></p>`,
      foot: `${back}<button class="btn bad" data-act="g-sv-remove">Verilerimi sil · Delete</button>` };
    case 'remove': return { html: `<p class="sv-p"><b>Hesabın ve bu cihazdaki kayıt silinsin mi?</b><small>Delete this account, its game and this device’s copy? This is permanent. All devices will sign out and your code will stop working.</small></p>${c.err ? '<p class="sv-err">Silinemedi · Could not delete. Reload and try again.</p>' : ''}`,
      foot: `<button class="btn co" data-act="g-bag-back">Vazgeç · Keep</button><button class="btn bad" data-act="g-sv-remove-go" ${c.busy ? 'disabled' : ''}>Kalıcı sil · Delete</button>` };
    case 'code': return { html: codeShowHtml(c.code), foot: `<button class="btn alt" data-act="g-sv-copy" data-v="${esc(c.code)}">Kopyala<span class="bg-dk"> · Copy</span></button><button class="btn co" data-act="g-bag-back">Tamam ▶</button>` };
    case 'have': return { html: `<p class="sv-p"><b>Kodun var.</b><small>You already have a save code. For safety it’s shown only once. If you lost it, get a new one.</small></p>`,
      foot: `<button class="btn alt" data-act="g-sv-rotate">Yeni kod al<span class="bg-dk"> · Get a new code</span></button><button class="btn co" data-act="g-bag-back">Tamam ▶</button>` };
    case 'rotate': return { html: `<p class="sv-p"><b>Yeni kod alınsın mı?</b><small>Get a new code? The old code stops working and other devices sign out.</small><small class="tr2">Eski kod çalışmaz olur, diğer cihazlar çıkar.</small></p>`,
      foot: `<button class="btn bad" data-act="g-sv-rotate-go" ${c.busy ? 'disabled' : ''}>${c.busy ? 'Bekle…' : 'Yeni kod al'}</button><button class="btn co" data-act="g-bag-back">Vazgeç<span class="bg-dk"> · Keep it</span></button>` };
    case 'restore': return { html: restoreCardHtml(c, 'bag'), foot: c.ok ? '' : `${back}<button class="btn co" data-act="g-sv-restore-go" ${c.busy ? 'disabled' : ''}>${c.busy ? 'Bakıyorum…' : 'Devam ▶'}</button>` };
    case 'new': return { html: newGameCardHtml(acctOn(D), c, 'bag'), foot: `<button class="btn bad" data-act="g-sv-erase" ${c.busy ? 'disabled' : ''}>Sil ve baştan başla<span class="bg-dk"> · Erase</span></button><button class="btn co" data-act="g-bag-back">Vazgeç<span class="bg-dk"> · Keep my game</span></button>` };
    case 'studied': return { html: `<p class="sv-p"><b>Türkçe çalıştıysan, buradan başla.</b><small>If you’ve studied Turkish before, start from where you are.</small></p>${bagRows([
        ['g-import', cardIcon(16), 'Kelimelerimi getir', 'Bring my words · paste a Duolingo or Anki list'],
        ['g-place-test', gem('cases', 16, true), 'Bildiklerimi atla', 'Skip what I know · a short test']])}`, foot: back };
    case 'backup': return { html: `<p class="sv-p"><b>Oyununu kopyala ya da geri yükle.</b><small>Copy your game as text, or paste a copy back here.</small></p><textarea id="svBak" class="sv-ta" placeholder="Yedeği buraya yapıştır · Paste a backup here"></textarea>`,
      foot: `<button class="btn alt" data-act="g-sv-bakcopy">Kopyala<span class="bg-dk"> · Copy</span></button><button class="btn co" data-act="g-sv-bakload">Geri yükle<span class="bg-dk"> · Restore</span></button>` };
    case 'aikey': return { html: `<div class="sv-ai">${window.ekStandaloneBox ? window.ekStandaloneBox() : ''}</div>`, foot: back };
  }
  D.card = null; return null;
}

/* ---- pocket 6 ---- */
definePocket({
  id: 'settings', name: ['Ayarlar', 'Settings'], icon: () => gearIcon(18), order: 90,
  title: D => [D.card && SV_TITLE[D.card.t] || 'Ayarlar', 'Settings'],
  chips: () => [{ id: 'sound', tr: 'Ses', en: 'Sound' }, { id: 'play', tr: 'Oyun', en: 'Play' }, { id: 'save', tr: 'Kayıt', en: 'Save' }],
  render: D => {
    if (D.card) { const r = setCard(D); if (r) return Object.assign({ pages: 1 }, r); }
    if (D.chip === 'save') {
      if (!D.demo) credFetch();
      return { html: `${syncLine(D)}${bagRows(saveRows(D))}${credHtml(D)}`, pages: 1, foot: buildLine() + (acctOn(D) ? '<button class="st-build" style="flex:none;color:#5b3a24" data-act="g-sv-privacy">Gizlilik · Privacy</button>' : '') + creditsLink() };
    }
    const rows = SETROWS[D.chip] || SETROWS.sound, per = Math.max(3, rowsPer('st', 56, 214)), pages = Math.ceil(rows.length / per), p = Math.min(D.page || 0, pages - 1);
    return { html: `<div class="st-rows">${rows.slice(p * per, p * per + per).map(setRowHtml).join('')}</div>`, pages };
  },
});

/* ---- actions ---- */
async function svAct(a, t) {
  const D = DLG && DLG.kind === 'bag' ? DLG : null, v = t && t.dataset ? t.dataset.v : undefined;
  const card = (c, extra) => { if (!D) return bagOpen('settings', 'save', { card: Object.assign({ t: c }, extra || {}) }); D.card = Object.assign({ t: c }, extra || {}); sfx('select'); dlgRender(); };
  switch (a) {
    case 'g-set-cyc': setStep(v, 0); return;
    case 'g-set-step': setStep(v, +t.dataset.d); return;
    case 'g-sv-privacy': card('privacy'); return;
    case 'g-sv-remove': card('remove'); return;
    case 'g-sv-remove-go': {
      if (!D || D.demo || D.card?.t !== 'remove' || D.card.busy || !ACCT()?.deletePlayer) return;
      D.card.busy = 1; dlgRender();
      let ok = false;
      try { ok = await ACCT().deletePlayer(); } catch (e) {}
      if (!ok) { if (DLG === D) card('remove', { err: 1 }); return; }
      frozen = true; Q.clear(); clearTimeout(gpT);
      for (const k of ['.v1', '.v1.bak', '.gloss', '.a2hs', '.ai']) {
        try { localStorage.removeItem(PACK.storage + k); } catch (e) {}
      }
      sfx('close'); location.reload(); return;
    }
    case 'g-sv-code': {
      if (!D || D.demo || !ACCT()) return card('have');
      if (t) t.disabled = true;
      try { const r = await ACCT().saveCode(); if (DLG !== D) return; if (CRED) CRED.saved = true; if (r && r.code) { card('code', { code: r.code }); sfx('quest'); } else card('have'); }
      catch (e) { if (t) t.disabled = false; toast('Bağlantı yok · No connection'); sfx('no'); }
      return;
    }
    case 'g-sv-rotate': card('rotate'); return;
    case 'g-sv-rotate-go': {
      if (!D || !D.card || D.card.busy) return; if (D.demo || !ACCT()) return;
      D.card.busy = 1; dlgRender();
      try { const r = await ACCT().rotate(); if (DLG !== D) return; D.card = { t: 'code', code: r.code }; sfx('quest'); dlgRender(); }
      catch (e) { if (DLG !== D) return; D.card.busy = 0; dlgRender(); toast('Bağlantı yok · No connection'); sfx('no'); }
      return;
    }
    case 'g-sv-copy': codeCopy(v); return;
    case 'g-sv-restore': card('restore'); setTimeout(() => { const i = $('#svCode'); if (i) focusEl(i); }, 60); return;
    case 'g-sv-restore-go': {
      if (!D || !D.card || D.card.busy || D.card.ok) return;
      const inp = $('#svCode'), val = inp ? inp.value : ''; D.card.input = val;
      if (D.demo) { D.card.err = codeErrText('invalid'); sfx('no'); dlgRender(); return; }
      D.card.busy = 1; D.card.err = ''; dlgRender();
      const r = await codeRestore(val); if (DLG !== D || !D.card) return; D.card.busy = 0;
      if (!r.ok) { D.card.err = r.msg; sfx('no'); dlgRender(); const i = $('#svCode'); if (i) focusEl(i); return; }
      D.card.ok = 1; sfx('quest'); dlgRender(); codeReload(); return;
    }
    case 'g-sv-new': {
      card('new', { saved: CRED && CRED.saved != null ? CRED.saved : null });
      if (D && !D.demo && ACCT() && (!CRED || CRED.saved == null)) ACCT().me().then(m => { if (DLG === D && D.card && D.card.t === 'new') { D.card.saved = !!(m && m.saved); dlgRender(); } }, () => {});
      return;
    }
    case 'g-sv-getcode': {
      if (!D || D.demo || !ACCT() || !D.card) return; D.card.busy = 1; dlgRender();
      try { const r = await ACCT().saveCode(); if (DLG !== D) return; if (CRED) CRED.saved = true; if (r && r.code) { D.card = { t: 'code', code: r.code }; sfx('quest'); } else { D.card.busy = 0; D.card.saved = true; } dlgRender(); }
      catch (e) { if (DLG === D && D.card) { D.card.busy = 0; dlgRender(); } toast('Bağlantı yok · No connection'); sfx('no'); }
      return;
    }
    case 'g-sv-erase': if (!D || D.demo || !D.card || D.card.busy) return; D.card.busy = 1; dlgRender(); await freshStart(true); return;
    case 'g-sv-studied': card('studied'); return;
    case 'g-sv-backup': card('backup'); return;
    case 'g-sv-bakcopy': backupCopy(); sfx('select'); return;
    case 'g-sv-bakload': { const ta = $('#svBak'); if (!ta || !ta.value.trim()) { toast('Önce bir yedek yapıştır · Paste a backup first'); sfx('no'); return; } if (backupRestore(ta.value)) { sfx('quest'); bagOpen('settings', 'save'); } else sfx('no'); return; }
    case 'g-sv-aikey': card('aikey'); return;
    case 'g-sv-fb': openFeedback(); if (DLG && DLG.kind === 'fb') DLG.back = 'settings'; return;
    case 'g-sv-credits': { const c = CREDITS(); DLG = { kind: 'note', t: 'Emeği geçenler · Credits', tr: c.map(x => x[0]).join(' · '), tx: c.map(x => x[1]).join(' · '), license: PACK.branding.creditsLicense }; sfx('select'); dlgRender(); return; }
    case 'g-sv-build': { SVTAP = Date.now() - SVTAPT < 1500 ? SVTAP + 1 : 1; SVTAPT = Date.now(); if (SVTAP >= 5) { SVTAP = 0; closeDlg(); openStorybook(); } return; }
  }
}
let SVTAP = 0, SVTAPT = 0;

/* ---- "Save your progress?": once, a while after the first quest is done, when nothing else is on screen. Never blocks. ---- */
let SVQUIET = 0, SVASKING = false;
function saveAskDue() {
  const g = game();
  return !!ACCT() && !g.saveAsk && !!g.intro && (Object.values(g.q || {}).includes('done') || (Array.isArray(g.pages) && g.pages.length > 0));
}
setInterval(() => {
  if (typeof W === 'undefined' || !W || W.sbk || VIEW !== 'world' || DLG || $('#title') || sheetOpen() || document.hidden || SVASKING) { SVQUIET = 0; return; }
  if (!saveAskDue()) return;
  if ((SVQUIET += 1) < 4) return; /* four quiet seconds after the reward card and whatever came with it */
  SVASKING = true;
  ACCT().me().then(m => {
    SVASKING = false; const g = game(); if (!saveAskDue()) return;
    if (m && m.saved) { g.saveAsk = 1; persistGame(); return; }
    if (DLG || $('#title') || VIEW !== 'world') return; /* busy again: next quiet moment */
    g.saveAsk = 1; persistGame();
    DLG = { kind: 'savenudge' }; dlgRender(); sfx('menu');
  }, () => { SVASKING = false; SVQUIET = -30; });
}, 1000);
function dlgSaveNudge(D) {
  const head = `<div class="dh"><span class="sv-pt">${NAZAR}</span><div class="plate">${D.code ? 'Kayıt kodun' : 'Kaydet?'}<small>${D.code ? 'Your save code' : 'Save your progress?'}</small></div><button class="x" data-act="g-close" aria-label="Kapat · Close">×</button></div>`;
  if (D.code) return `${head}<div class="sv">${codeShowHtml(D.code)}</div><div class="row end"><button class="btn alt" data-act="g-sv-copy" data-v="${esc(D.code)}">Kopyala · Copy</button><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  if (D.had) return `${head}<p class="sv-p"><b>Kodun zaten var.</b><small>You already have a save code. Find it in the bag › Ayarlar › Kayıt.</small></p><div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  return `${head}<p class="sv-p"><b>İlerlemeni bir kayıt koduyla sakla.</b><small>Use this code on another device to keep playing.</small></p>
    <div class="row end"><button class="btn alt" data-act="g-close">Sonra<span class="bg-dk"> · Later</span></button><button class="btn co" data-act="g-svn-code" ${D.busy ? 'disabled' : ''}>${D.busy ? 'Bekle…' : 'Kod al ▶'}</button></div>`;
}

/* ---- hooks (hooks.js) ---- */
dialog('savenudge', dlgSaveNudge);
actionPrefix('g-set-', (a, t) => { svAct(a, t); });
actionPrefix('g-sv-', (a, t) => { svAct(a, t); });
action('g-settings', () => { bagOpen('settings'); });
action('g-svn-code', () => {
  const D = DLG; if (!D || D.kind !== 'savenudge' || D.busy || !ACCT()) return; D.busy = 1; dlgRender();
  ACCT().saveCode().then(r => { if (DLG !== D) return; D.busy = 0; if (r && r.code) { D.code = r.code; sfx('quest'); } else D.had = 1; dlgRender(); },
    () => { if (DLG !== D) return; D.busy = 0; dlgRender(); toast('Bağlantı yok · No connection'); sfx('no'); });
});
action('g-close', () => { if (DLG && DLG.kind === 'fb' && DLG.back) { bagOpen('settings', 'save', { focus: '[data-act="g-sv-fb"]' }); return; } return false; });
hooks.on('dlg:before', () => bigText(), { order: -20, id: 'settings:bigtext' });
bigText();

/* ---- keys: ← → change the highlighted setting; Esc from "Bize yaz" goes back to the bag ---- */
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || !DLG) return;
  const inText = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if (DLG.kind === 'fb' && DLG.back && e.key === 'Escape' && !inText) { e.preventDefault(); e.stopImmediatePropagation(); bagOpen('settings', 'save', { focus: '[data-act="g-sv-fb"]' }); return; }
  if (DLG.kind !== 'bag' || DLG.pocket !== 'settings' || (W && W.sbk)) return;
  if (e.target.id === 'svCode' && e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); svAct('g-sv-restore-go'); return; }
  if (inText) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const row = e.target.closest && e.target.closest('.st-row[data-k]'); if (!row) return;
  e.preventDefault(); e.stopImmediatePropagation(); setStep(row.dataset.k, e.key === 'ArrowRight' ? 1 : -1);
}, true);

/* ---- storybook states ---- */
{
  const at = SBK.findIndex(s => s[0] === 'HUD · chips');
  const st = (o, card) => () => Object.assign(bagState('settings', o.chip), { demo: 1 }, o, card ? { card } : {});
  const title = (demo, card, err) => [null, () => { const w = $('#gwrap'); if (w) showTitle(() => {}, { demo, card, err, input: err ? 'kemo-tusa-bira-lugo-defi-nopx' : '' }); }];
  SBK.splice(at < 0 ? SBK.length : at, 0,
    ['Settings · sound', st({ chip: 'sound' })],
    ['Settings · play', st({ chip: 'play' })],
    ['Settings · save (account)', st({ chip: 'save', demoAcct: 1, demoSync: 'cloud', demoCred: .6 })],
    ['Settings · save (talks used up)', st({ chip: 'save', demoAcct: 1, demoSync: 'cloud', demoCred: 0 })],
    ['Settings · save (no account)', st({ chip: 'save', demoAcct: 0, demoSync: 'local' })],
    ['Save code · first time', st({ chip: 'save', demoAcct: 1 }, { t: 'code', code: 'kemo-tusa-bira-lugo-defi-nopa' })],
    ['Save code · already have one', st({ chip: 'save', demoAcct: 1 }, { t: 'have' })],
    ['Save code · new code confirm', st({ chip: 'save', demoAcct: 1 }, { t: 'rotate' })],
    ['Restore · input', st({ chip: 'save', demoAcct: 1 }, { t: 'restore' })],
    ['Restore · wrong code', st({ chip: 'save', demoAcct: 1 }, { t: 'restore', input: 'kemo-tusa-bira', err: codeErrText('format') })],
    ['Restore · welcome back', st({ chip: 'save', demoAcct: 1 }, { t: 'restore', ok: 1 })],
    ['New game · confirm', st({ chip: 'save', demoAcct: 1 }, { t: 'new', saved: false })],
    ['Settings · studied before', st({ chip: 'play' }, { t: 'studied' })],
    ['Settings · backup (no account)', st({ chip: 'save', demoAcct: 0 }, { t: 'backup' })],
    ['Save prompt · ask', () => ({ kind: 'savenudge' })],
    ['Save prompt · the code', () => ({ kind: 'savenudge', code: 'kemo-tusa-bira-lugo-defi-nopa' })],
    ['Title · returning player', ...title('back')],
    ['Title · new player with code link', ...title('new')],
    ['Title · restore with a code', ...title('back', 'restore')],
    ['Title · restore, wrong code', ...title('back', 'restore', 'invalid')],
    ['Title · new game confirm', ...title('back', 'new')],
  );
}

/* ---- styles ---- */
(() => {
  const st = document.createElement('style');
  st.textContent = `
#dlg .bag .st-rows{display:flex;flex-direction:column;gap:6px}
#dlg .bag .st-row{display:flex;align-items:center;gap:8px;min-height:50px;padding:0 4px 0 0;background:#f3e2bd;border:2px solid #e0c896;border-radius:8px}
#dlg .bag .st-main{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;min-height:46px;padding:4px 10px;border:0;background:none;text-align:left;color:#3b2a20;border-radius:6px}
#dlg .bag .st-main.act{flex-direction:row;flex-wrap:wrap;align-items:center;column-gap:8px}
#dlg .bag .st-main.act>b{flex:1 0 60%}#dlg .bag .st-main.act>small{order:3;flex:1 0 100%}
#dlg .bag .st-main b{font-size:16px;font-weight:800;line-height:1.2}
#dlg .bag .st-main small{font-size:14px;font-weight:500;color:#735a44;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#dlg .bag .st-go{font-style:normal;font-size:14px;color:#c8442c}
#dlg .bag .st-val{flex:none;display:flex;align-items:center;gap:2px}
#dlg .bag .st-val em{min-width:84px;text-align:center;font-style:normal;font-size:16px;font-weight:800;color:#3b2a20;line-height:1.1}
@media (max-width:370px){#dlg .bag .st-val em{min-width:66px}#dlg .bag .st-ar{width:28px}}
#dlg .bag .st-val em small{display:none;font-size:14px;font-weight:500;color:#735a44}
#dlg .bag .en-on .st-val em small{display:block}
#dlg .bag .st-ar{width:34px;height:40px;border:0;border-radius:6px;background:none;color:#5b3a24;font-size:14px}
#dlg .bag .st-ar:hover{background:#fffaf0}
#dlg .bag .st-ar[disabled]{opacity:.25}
#dlg .bag .st-row:focus-within{border-color:#5b3a24}
#dlg .bag .st-row:has(.st-main.kf){outline:3px solid #ffd84a;outline-offset:2px;box-shadow:0 0 0 6px rgba(255,216,74,.28)}
#dlg .bag .st-main.kf{outline:0!important;box-shadow:none!important}
#dlg .bag .st-sync{flex:none;display:flex;align-items:flex-start;gap:8px;margin:0 2px 8px}
#dlg .bag .st-sync i{flex:none;width:10px;height:10px;margin-top:5px;border-radius:2px;background:#2a7a4f}
#dlg .bag .st-sync.warn i{background:#c8352a}
#dlg .bag .st-sync b{display:block;font-size:16px;font-weight:800;color:#3b2a20;line-height:1.2}
#dlg .bag .st-sync small{display:block;font-size:14px;font-weight:500;color:#735a44;line-height:1.25}
#dlg .bag .st-cred{flex:none;display:flex;align-items:center;gap:10px;margin-top:8px;padding:6px 2px 0}
#dlg .bag .st-cred>span:first-child{flex:1;min-width:0}
#dlg .bag .st-cred b{display:block;font-size:16px;font-weight:800;color:#3b2a20;line-height:1.2}
#dlg .bag .st-cred small{display:block;font-size:14px;font-weight:500;color:#735a44;line-height:1.25}
#dlg .bag .st-tea{flex:none;display:flex;gap:2px}
#dlg .bag .bg-rows.list .bg-row{min-height:48px;padding:4px 10px}
#dlg .bag .bg-ic svg.nazar{width:18px;height:18px}
#dlg .bag .bg-foot [data-act=g-sv-privacy]{min-height:40px}
#dlg .bag .bg-foot>.btn:first-child{margin-left:auto}
#dlg .bag .bg-foot .st-build{margin:0 auto 0 0;padding:4px 2px;border:0;background:none;font-size:14px;font-weight:500;color:#8a6e55;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}#dlg .bag .bg-foot .st-cred{margin:0;flex:none;color:#5b3a24;text-decoration:underline}
.sv-code{margin:4px 0 10px;padding:12px 14px;background:#fffaf0;border:3px dashed #5b3a24;border-radius:8px;font-size:20px;font-weight:800;letter-spacing:.08em;line-height:1.4;color:#3b2a20;text-align:center;user-select:all;-webkit-user-select:all}
.sv-p{margin:4px 0 10px}.sv-p b{display:block;font-size:16px;font-weight:800;color:#3b2a20;line-height:1.3}
.sv-p small{display:block;font-size:14px;font-weight:500;color:#735a44;line-height:1.35;margin-top:2px}
.sv-p small.tr2{color:#8a6e55}
.sv-in{display:block;width:100%;box-sizing:border-box;min-height:48px;padding:0 12px;border:2px solid #5b3a24;border-radius:8px;background:#fffaf0;color:#3b2a20;font-family:inherit;font-size:16px;font-weight:800;letter-spacing:.04em}
.sv-err{margin:8px 0 0;padding:6px 10px;border-left:4px solid #c8352a;background:#fbe3dc;border-radius:4px}
.sv-err b{display:block;font-size:16px;font-weight:800;color:#c8352a}.sv-err small{display:block;font-size:14px;font-weight:500;color:#735a44}
.sv-note{margin:0 0 8px;font-size:14px;font-weight:500;color:#735a44}
.sv-lnk{display:inline;padding:0;border:0;background:none;font:inherit;font-weight:800;color:#c8442c;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.sv-ok{display:flex;flex-direction:column;align-items:center;gap:6px;margin:auto;padding:20px 0;text-align:center}
.sv-ok svg{width:44px;height:44px}.sv-ok b{font-size:20px;font-weight:800;color:#3b2a20}.sv-ok small{font-size:14px;font-weight:500;color:#735a44}
.btn.bad,.dbox .btn.bad{background:#fdf3dc;color:#c8352a;border:2px solid #c8352a}
.sv-btns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}
.sv-btns .btn{min-height:46px;flex-direction:column;gap:0;line-height:1.1;padding:4px 14px;font-size:16px}
.sv-btns .btn small{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.8}
#dlg .bag .sv-ta{flex:1;min-height:80px;width:100%;box-sizing:border-box;padding:8px;border:2px solid #e0c896;border-radius:8px;background:#fffaf0;font-size:14px;resize:none}
#dlg .bag .sv-ai .pcard{margin:0!important;padding:0;background:none;border:0;box-shadow:none}
#dlg .bag .sv-ai .lead{font-size:16px;font-weight:800;color:#3b2a20;margin:0}
#dlg .bag .sv-ai .note{font-size:14px;color:#735a44}
#dlg .bag .sv-ai input{border:2px solid #5b3a24;background:#fffaf0;font-size:16px;box-sizing:border-box}
#dlg .bag .sv-ai .btn{min-height:40px;font-size:16px}
#dlg .dbox.savenudge .sv-pt svg{width:32px;height:32px}
#dlg .dbox.savenudge .sv-p{margin:10px 2px 12px}
#title.demo{z-index:11}
#title .tt-go{flex-direction:column;gap:0;line-height:1.05}
#title .tt-go small{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.85}
#title .tt-prog{margin:14px auto 0;max-width:320px;text-align:center}
#title .tt-prog b{display:block;font-size:16px;font-weight:800;color:#fdf3dc}
#title .tt-prog span{display:block;margin-top:2px;font-size:14px;font-weight:500;color:#e0c896}
#title .tt-bar{display:block;height:6px;margin:8px auto 0;width:200px;background:#0b1222;border:1px solid #e0c896;border-radius:3px;overflow:hidden}
#title .tt-bar i{display:block;height:100%;background:#4f9a3a}
#title .tt-links{display:flex;flex-direction:column;align-items:center;gap:4px;margin-top:18px}
#title .tt-links button{min-height:40px;padding:4px 14px;border:0;border-radius:8px;background:none;color:#f3e2bd;font-size:16px;font-weight:800;cursor:pointer}
#title .tt-links button u{text-decoration:underline;text-decoration-color:rgba(224,200,150,.55);text-underline-offset:4px}
#title .tt-links button small{margin-left:8px;font-size:14px;font-weight:500;color:#cdb892}
#title .tt-links button:hover,#title .tt-links button.kf,#title .tt-links button:focus-visible{background:rgba(253,243,220,.1)}
#title .tt-out{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:14px}
#title .tt-ob{min-height:44px;padding:4px 14px;gap:8px;background:#f3e2bd;color:#3b2a20;border:2px solid #5b3a24;box-shadow:0 3px 0 rgba(0,0,0,.4);font-size:16px;line-height:1.1;text-align:left}
#title .tt-ob svg{width:18px;height:18px;flex:none;image-rendering:pixelated}
#title .tt-ob small{display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.8}
#title .tt-ob .tt-kh{margin-left:4px;font-size:11px;font-weight:800;text-decoration:none;color:#8a6e55}
#title .tt-in.tt-c{width:min(420px,calc(100vw - 32px));max-width:none;padding:0}
#title .tt-card{background:#fdf3dc;border:4px solid #5b3a24;border-radius:10px;padding:16px;text-align:left;color:#3b2a20;box-shadow:0 6px 0 rgba(0,0,0,.4);cursor:default}
#title .sv-h{margin:0 0 8px;font-family:var(--px);font-size:20px;font-weight:800;color:#3b2a20;line-height:1.15}
#title .sv-h small{display:block;font-family:inherit;font-size:14px;font-weight:500;color:#735a44}
#title .tt-card{position:relative}
#title .tt-card .tt-x{position:absolute;top:4px;right:4px;width:44px;height:44px;border:0;border-radius:8px;background:none;color:#5b3a24;font-size:26px;font-weight:800;line-height:1;cursor:pointer}
#title .tt-card .tt-x:hover,#title .tt-card .tt-x:focus-visible,#title .tt-card .tt-x.kf{background:rgba(91,58,36,.1)}
#title .tt-card .btn.co{background:#c8442c;color:#fff}
#title .tt-card .btn.alt{background:#f3e2bd;color:#3b2a20;border:2px solid #5b3a24}
body.ek-big #dlg .dbox:not(.bag){zoom:1.12}
body.ek-big #dlg .bag .st-main b,body.ek-big #dlg .bag .bg-row b,body.ek-big #dlg .bag .bg-t b,body.ek-big #dlg .bag .bg-ph b{font-size:18px}
body.ek-big #dlg .bag .st-main small,body.ek-big #dlg .bag .bg-row small,body.ek-big #dlg .bag .bg-ph small{font-size:16px!important}
`;
  document.head.append(st);
})();
