{
const E = EK;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mark = s => esc(s).replace(/\*(.+?)\*/g, '<mark>$1</mark>');
const plainStars = s => String(s).replace(/\*/g, '');
const NRX = /-\(?[a-zçğıöşü]*\)?[a-zçğıöşüAIDCK()]*[AIDCK][a-zçğıöşüAIDCK()]*/g;
const nt = s => esc(s).replace(NRX, m => `<span class="n">${m}</span>`);
const DAY = 864e5, MIN = 6e4;
const dkey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = a => a[Math.random() * a.length | 0];
const wait = ms => new Promise(r => setTimeout(r, ms));
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const ruleName = id => E.RULE[id]?.t || ({ mine: 'Sentences you saved', talk: 'From your conversations', word: 'My words', world: 'Picked up in the village' })[id] || id;
const str = v => typeof v === 'string' ? v : v == null ? '' : String(v);
const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
const SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';

/* ---------------- state ---------------- */
const FOCUS0 = ['glue', 'script', 'mak_ma', 'aorist', 'lazim', 'dik', 'ki', 'causative'];
/* a starter script anyone can say: no name, no city, no job. A player's own lines replace it from the Me view. */
const SCRIPT0 = [
  ['Merhaba, memnun oldum.', 'Hi, nice to meet you.'], ['Türkçe öğreniyorum.', 'I’m learning Turkish.'],
  ['Türkçem mükemmel değil ama her gün gelişiyor.', 'My Turkish isn’t perfect, but it gets better every day.'],
  ['Yavaş konuşursan her şeyi anlarım.', 'If you speak slowly, I understand everything.'],
  ['Tekrar eder misin?', 'Could you say that again?'], ['Bu kelime ne demek?', 'What does this word mean?'],
].map(([tr, en]) => ({ tr, en }));
const blankSave = () => ({ cards: {}, settings: { newPerDay: 10, focus: [...FOCUS0], interests: '', auto: 1, slow: 0, sfx: 1, goal: 100, showEn: 0, level: 'simple', script: SCRIPT0, v: 2, t: 0 }, log: {} });
let S = blankSave();
// Keep a framed session separate even in browsers that share local storage.
if (window.ekAccount && window.EK_STORAGE) PACK.storage = window.EK_STORAGE;
const localKey = PACK.storage + '.v1';
let frozen = false;
function backupLocal(raw) {
  try { if (raw) localStorage.setItem(localKey + '.bak', raw); } catch (e) {}
}
try {
  const raw = localStorage.getItem(localKey);
  const o = JSON.parse(raw || 'null');
  if (raw && (!o || !o.cards || typeof o.cards !== 'object')) backupLocal(raw);
  if (o && o.cards && typeof o.cards === 'object') {
    if (o.cloud) S.cloud = o.cloud;
    S.cards = o.cards; S.log = o.log || {};
    S.settings = { ...S.settings, ...o.settings };
    migrateSettings(o.settings);
  }
} catch (e) { try { backupLocal(localStorage.getItem(localKey)); } catch (_) {} }
/* old settings (v1) get the glue and script focus; runs on the local save and again on a save that came from the cloud */
function migrateSettings(raw) { if (!raw || raw.v !== 2) { S.settings.focus = [...new Set(['glue', 'script', ...(S.settings.focus || [])])]; S.settings.v = 2; S.settings.script = S.settings.script || SCRIPT0; } }
function saveLocal() {
  if (frozen) return;
  try {
    // Another tab may already have saved a newer snapshot in this same browser.
    let other;
    try { other = JSON.parse(localStorage.getItem(localKey))?.cloud; } catch (_) {}
    if (S.cloud && other && S.cloud.player === other.player && S.cloud.rev < other.rev) return;
    localStorage.setItem(localKey, JSON.stringify(S));
  } catch (e) {}
}
function saveConflict() {
  if (frozen) return;
  frozen = true; Q.clear(); SYNC = 'error';
  backupLocal(JSON.stringify(S));
  const box = document.createElement('dialog');
  box.id = 'saveConflict';
  box.style.cssText = 'width:min(90vw,420px);background:#fdf3dc;color:#3b2a20;border:3px solid #5b3a24;border-radius:12px';
  box.innerHTML = `<p class="sv-p"><b>Başka bir yerde oynadın. Son kaydı açalım.</b><small>Your save changed in another tab or device. This turn didn’t sync. Reload to continue from the latest save.</small></p><button class="btn co">Yenile · Reload</button>`;
  box.oncancel = e => e.preventDefault();
  box.querySelector('button').onclick = () => location.reload();
  window.addEventListener('keydown', e => { e.stopImmediatePropagation(); if (e.key === 'Enter') location.reload(); }, true);
  document.body.append(box); box.showModal(); sfx('no');
}

let DB = null, UID = null, SYNC = 'local', SAMPLE = null, SAMPLE_ST = 'wait', TTS = null, DICT = null;
const Q = new Map(); let qBusy = false;
function push(id, data) {
  if (!DB || frozen) return;
  Q.set(id, data);
  if (!qBusy) { qBusy = true; queueMicrotask(drain); }
}
async function drain() {
  if (DB.writeBatch) {
    // One user action can change settings, log and several cards. Commit them together.
    while (Q.size && !frozen) {
      const docs = Object.fromEntries(Q); Q.clear();
      try {
        const base = await DB.writeBatch(docs);
        if (frozen) break;
        S.cloud = { ...base, t: docs.settings?.t ?? S.cloud?.t ?? 0 };
        SYNC = 'cloud'; saveLocal();
      } catch (e) {
        SYNC = 'error';
        if (e.code === 'conflict') saveConflict();
        else for (const [k, data] of Object.entries(docs)) if (!Q.has(k)) Q.set(k, data);
        break;
      }
    }
    qBusy = false;
    return;
  }
  while (Q.size) { const [id, data] = Q.entries().next().value; Q.delete(id); try { await DB.doc(`data/users/${UID}/${id}`).set(data); SYNC = 'cloud'; } catch (e) { SYNC = 'error'; } }
  qBusy = false;
}
const cardDoc = id => 'c' + hash(id);
const persistCard = c => { saveLocal(); push(cardDoc(c.id), JSON.parse(JSON.stringify(c))); };
const persistSettings = () => { S.settings.t = Date.now(); saveLocal(); push('settings', JSON.parse(JSON.stringify(S.settings))); };
function persistLog() { const k = Object.keys(S.log).sort(); while (k.length > 120) delete S.log[k.shift()]; saveLocal(); push('log', { days: S.log, t: Date.now() }); }

/* how far a save has got: a save that hasn't finished the intro, or is clearly behind, never replaces one that has */
const qCount = g => Object.values((g && g.q) || {}).filter(v => v === 'done').length;
function saveBehind(a, b, aReset, bT) {
  if (!b || !b.intro) return false;
  if (aReset && aReset > (bT || 0)) return false; /* a deliberate “new game” made after b was saved */
  if (!a || !a.intro) return true;
  return qCount(a) < qCount(b) && (a.xp || 0) < (b.xp || 0);
}
/* merge the cloud docs into S. Returns whether the local settings should be pushed back. */
function mergeRemote(remote) {
  let pushSettings = !remote.settings, took = false;
  const r = remote.settings;
  if (r) {
    const lt = S.settings.t || 0, rt = r.t || 0, lg = S.settings.game, rg = r.game;
    const lBehind = saveBehind(lg, rg, S.settings.reset, rt), rBehind = saveBehind(rg, lg, r.reset, lt);
    if (rt > lt ? !rBehind : lBehind) { S.settings = { ...S.settings, ...r, game: r.game }; migrateSettings(r); took = true; }
    else if (rt > lt) { S.settings.t = Date.now(); pushSettings = true; } /* the cloud is newer but behind: keep this progress and put it back */
    else if (lt > rt) pushSettings = true;
  }
  for (const [id, r] of Object.entries(remote)) {
    if (!r || id === 'settings') continue;
    if (id === 'log') {
      for (const [k, v] of Object.entries(r.days || {})) {
        const l = S.log[k] || {}; const m = {};
        for (const f of new Set([...Object.keys(l), ...Object.keys(v || {})])) m[f] = Math.max(l[f] || 0, (v || {})[f] || 0);
        S.log[k] = m;
      }
    } else if (r.id) {
      const l = S.cards[r.id];
      if (r.del) { if (l && (r.t || 0) > (l.t || 0)) delete S.cards[r.id]; }
      else if (!l || (r.t || 0) > (l.t || 0)) S.cards[r.id] = { ...r };
    }
  }
  return { pushSettings, took };
}
/* after a merge: old-save fixes again, the player's name in the quests, and a world rebuilt from the merged save */
function afterMerge() {
  if (typeof migrateSave === 'function') migrateSave();
  if (typeof applyIdentity === 'function') applyIdentity();
  if (W) {
    if (W.ro) W.ro.disconnect();
    W = null; DLG = null; const gw = $('#gwrap'); if (gw) gw.remove();
    if (BOOTED && VIEW === 'world') render();
  }
}
/* one try at reading the cloud save; null means this runtime has no cloud save at all */
async function cloudRead(cl) {
  const [user, db] = await Promise.all([cl.use('user'), cl.use('db')]);
  if (!user || !db) return null;
  const uid = await user.id(); if (!uid) return null;
  const snap = await db.collection(`data/users/${uid}`).get();
  return { db, uid, snap };
}
const CLOUD_TRIES = [8000, 12000, 16000];
let BOOTED = false, BOOTST = { try: 0, skip: null };
function bootScreen() {
  const m = $('#main'); if (!m || BOOTED) return;
  document.body.classList.add('game', 'inworld');
  const n = BOOTST.try;
  m.innerHTML = `<div class="wrap boot"><div class="bootc"><p class="lead">${n ? 'Tekrar deniyoruz…' : 'Yükleniyor…'}</p><p class="note">${n ? `Your save is slow to load — trying again (${n + 1}/${CLOUD_TRIES.length}).` : 'Loading your save…'}</p>${n ? '<button class="btn line" id="bootLocal">Bu cihazda oyna <small>· Play on this device</small></button>' : ''}</div></div>`;
  const b = $('#bootLocal'); if (b) b.addEventListener('click', () => { if (BOOTST.skip) BOOTST.skip(); });
}
function bootWorld() { if (BOOTED) return; BOOTED = true; route(); }
async function initCloud() {
  const cl = window.claude;
  if (!cl || typeof cl.use !== 'function') { SAMPLE_ST = 'none'; bootWorld(); refresh(); return; }
  cl.use('sample').then(s => { SAMPLE = s; SAMPLE_ST = s ? 'ok' : 'none'; refresh(); }, () => { SAMPLE_ST = 'none'; refresh(); });
  cl.use('tts').then(t => { TTS = t; refresh(); }, () => {});
  cl.use('dictation').then(d => {
    if (!d) return; DICT = d;
    d.onPartial(({ text }) => dictText(text, false)); d.onFinal(({ text }) => dictText(text, true));
    d.onState(({ state }) => dictState(state)); refresh();
  }, () => {});
  /* standalone (shim.js): saves stay in this browser and the game starts right away, unless the server has
     accounts (account-shim.js sets window.ekAccount and provides `db`): then wait for the cloud read like the artifact */
  if (window.ekStandaloneBox && !window.ekAccount) { bootWorld(); return; }
  /* the world and the intro wait for the cloud save, so a fresh local save can't start (and win) first */
  const boot = setTimeout(bootScreen, 250);
  let got = null, failed = false;
  for (let i = 0; i < CLOUD_TRIES.length; i++) {
    BOOTST.try = i; if (i) bootScreen();
    let tm = null;
    const r = await Promise.race([
      cloudRead(cl).then(v => ({ v }), e => ({ e })),
      new Promise(res => { tm = setTimeout(() => res({ e: 'timeout' }), CLOUD_TRIES[i]); }),
      new Promise(res => { BOOTST.skip = () => res({ skip: 1 }); }),
    ]);
    clearTimeout(tm); BOOTST.skip = null;
    if (r.skip) { failed = true; break; }
    if (!r.e) { got = r.v; break; }
    if (i === CLOUD_TRIES.length - 1) failed = true;
    else await wait(1000 * (i + 1));
  }
  clearTimeout(boot);
  if (!got) {
    SYNC = failed ? 'error' : 'local';
    bootWorld();
    if (failed) setTimeout(() => toast('Couldn’t reach your account — playing on this device for now.'), 600);
    return;
  }
  try {
    const { db, uid, snap } = got;
    UID = uid; DB = db;
    const remote = {};
    for (const d of snap.docs || []) remote[d.id] = typeof d.data === 'function' ? d.data() : d.data;
    let divergent = false;
    if (snap.activate) {
      const base = snap.activate(), prev = S.cloud;
      // A revoked or deleted session may leave a copy on another device.
      // Never upload it into the new anonymous account without the player's knowledge.
      if (prev && prev.player !== base.player && !remote.settings) {
        DB = null; SYNC = 'error'; bootWorld();
        setTimeout(() => toast('Oturum kapandı · Local only. Restore with your code in Ayarlar.'), 600);
        return;
      }
      // A disconnected tab may have a *later clock* than a newer remote save.
      // Keep local-only play if the cloud didn't advance, including pre-revision saves.
      if (prev && remote.settings && (prev.player !== base.player || (prev.rev !== base.rev && prev.t !== remote.settings.t))) {
        divergent = S.settings.t !== prev.t && S.settings.t !== remote.settings.t;
        if (divergent) backupLocal(JSON.stringify(S));
        S.settings = { ...remote.settings }; S.cards = {}; S.log = {};
        migrateSettings(remote.settings);
      }
      S.cloud = { ...base, t: remote.settings?.t || 0 };
    }
    const { pushSettings } = mergeRemote(remote);
    SYNC = 'cloud'; saveLocal();
    afterMerge();
    if (!(snap.metadata && snap.metadata.fromCache)) {
      for (const c of Object.values(S.cards)) { const r = remote[cardDoc(c.id)]; if (!r || (c.t || 0) > (r.t || 0)) persistCard(c); }
      if (pushSettings) push('settings', JSON.parse(JSON.stringify(S.settings)));
      if (!snap.activate || JSON.stringify(remote.log?.days || {}) !== JSON.stringify(S.log)) persistLog();
    }
    if (divergent) setTimeout(() => toast('Son kayıt açıldı · Loaded newer cloud save. Local copy backed up.'), 600);
  } catch (e) { SYNC = DB ? 'cloud' : 'local'; }
  bootWorld(); refresh();
}

/* ---------------- audio ---------------- */
let SPGEN = 0;
// Browser fallback (outside the Claude app): the default voice is often a low-quality "compact" one,
// so pick the best installed voice for the language — neural/online/premium voices first.
const VOICE = {};
function bestVoice(lang) {
  if (lang in VOICE) return VOICE[lang];
  const all = ('speechSynthesis' in window && speechSynthesis.getVoices()) || []; if (!all.length) return null;
  const score = v => (/natural|neural/i.test(v.name) ? 8 : 0) + (/premium/i.test(v.name) ? 7 : 0) + (/enhanced/i.test(v.name) ? 5 : 0) + (/google/i.test(v.name) ? 4 : 0) + (/online/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1) - (/compact|eloquence/i.test(v.name) ? 6 : 0) + (v.default ? .5 : 0);
  const mine = all.filter(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(lang === 'tr' ? 'tr' : 'en-us'));
  return (VOICE[lang] = mine.sort((a, b) => score(b) - score(a))[0] || null);
}
try { speechSynthesis.addEventListener('voiceschanged', () => { for (const k in VOICE) delete VOICE[k]; }); } catch (e) {}
/* Drawn-out sounds ("Aa,", "Ooo!", "Hmm…", "Hıh") are read letter by letter by the voices and sound wrong, so the
   spoken copy drops them (the text on screen keeps whatever the line says, e.g. an AI reply). */
function spoken(text) {
  return String(text).replace(/(^|[\s"“‘(])(?:a{2,}h*|o{2,}h*|e{3,}|u{2,}|ı{2,}|i{3,}|h+m{2,}|m{2,}|hı+h+|ı+hı+)(?![\p{L}])[\s,!.…?]*/giu, '$1').replace(/^\s+/, '').trim();
}
function say(text, o = {}) {
  text = spoken(plainStars(text)); if (!text) return Promise.resolve();
  const lang = o.lang || 'tr', rate = (o.slow || S.settings.slow) ? .72 : .95, gen = ++SPGEN;
  return new Promise(res => {
    const fb = () => {
      if (!('speechSynthesis' in window)) return res();
      try { const u = new SpeechSynthesisUtterance(text); u.lang = lang === 'tr' ? 'tr-TR' : 'en-US'; u.rate = rate; const v = bestVoice(lang); if (v) u.voice = v; u.onend = u.onerror = () => res(); speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(res, 12000); } catch (e) { res(); }
    };
    const voice = lang === 'tr' && typeof voiceFor === 'function' ? voiceFor(o.who) : undefined;
    if (TTS) TTS.speak(text, { language: lang, rate, voice }).then(() => res(), e => { if (gen !== SPGEN) return res(); if (e && e.code === 'not_granted') TTS = null; if (e && ['busy', 'rate_limited', 'viewer_stopped'].includes(e.code)) return res(); fb(); });
    else fb();
  });
}
function stopSpeech() { SPGEN++; try { TTS && TTS.stop(); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} }
const canSpeak = () => !!(TTS || 'speechSynthesis' in window);
const spk = (t, lang) => canSpeak() ? `<button class="spk" data-say="${esc(plainStars(t))}" ${lang ? `data-lang="${lang}"` : ''} aria-label="Listen">${SPK}</button>` : '';
let AC = null;
function sfx(kind) {
  if (!S.settings.sfx) return;
  if (typeof chip === 'function') return chip(kind);
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime, notes = kind === 'ok' ? [660, 990] : [196, 147];
    notes.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = kind === 'ok' ? 'sine' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + i * .09); g.gain.exponentialRampToValueAtTime(.16, t + i * .09 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .24); o.connect(g); g.connect(AC.destination); o.start(t + i * .09); o.stop(t + i * .09 + .26); });
  } catch (e) {}
}

/* ---------------- dictation ---------------- */
let DSTATE = 'idle', DTARGET = null, DBASE = '';
function micStart(target, base) {
  if (!DICT) return;
  if (DSTATE === 'listening') { DICT.stop().catch(() => {}); return; }
  DTARGET = target; DBASE = base || '';
  DICT.start().catch(e => { if (e && e.code === 'not_granted') { DICT = null; render(); toast('Mic is off for this page — tap a reply or use your keyboard’s mic.'); } });
}
function dictText(text, final) {
  const v = (DBASE ? DBASE + ' ' : '') + text;
  if (final) DBASE = v;
  if (DTARGET === 'conv') { CONV.draft = v; const el = $('#convIn'); if (el) el.value = v; }
  if (DTARGET === 'say' && SES) { SES.cur.heard = v; const el = $('#heard'); if (el) el.textContent = v; }
  if (DTARGET === 'dlg' && DLG) { DLG.draft = v; const el = $('#gIn'); if (el) el.value = v; }
  if (DTARGET === 'train' && DLG) { DLG.heard = v; const el = $('#trHeard'); if (el) el.textContent = v; }
}
function dictState(state) {
  DSTATE = state;
  document.querySelectorAll('.mic').forEach(b => b.classList.toggle('on', state === 'listening'));
  if (state === 'idle') {
    if (DTARGET === 'conv' && CONV && (CONV.draft || '').trim()) convSend();
    if (DTARGET === 'say' && SES && !SES.cur.fb && (SES.cur.heard || '').trim()) sayCheck();
    if (DTARGET === 'dlg' && DLG && (DLG.draft || '').trim()) npcTurn(DLG.draft.trim());
    if (DTARGET === 'train' && DLG && (DLG.heard || '').trim()) trainSaid(DLG.heard.trim());
    DTARGET = null;
  }
}

/* ---------------- progress: SRS, XP, streak ---------------- */
const day = () => S.log[dkey()] || (S.log[dkey()] = { r: 0, ok: 0, n: 0, xp: 0 });
function addXP(n) { day().xp = (day().xp || 0) + n; persistLog(); gainXP(n); }
function markStep(k) { if (!day()[k]) { day()[k] = 1; persistLog(); } }
function streak() {
  const d = new Date(), has = k => S.log[k] && (S.log[k].xp || S.log[k].r);
  if (!has(dkey(d))) d.setDate(d.getDate() - 1);
  let n = 0; while (has(dkey(d)) && n < 999) { n++; d.setDate(d.getDate() - 1); } return n;
}
function grade(c, g) {
  const now = Date.now(); c.reps = (c.reps || 0) + 1; c.ease = c.ease || 2.5;
  if (g === 'again') { c.lapses = (c.lapses || 0) + 1; c.ease = Math.max(1.3, c.ease - .2); c.ivl = 0; c.due = now + 10 * MIN; }
  else if (g === 'hard') { c.ease = Math.max(1.3, c.ease - .15); c.ivl = Math.max(1, (c.ivl || 0) * 1.2); c.due = now + c.ivl * DAY - 2 * 36e5; }
  else { c.ivl = !c.ivl ? 1 : c.ivl < 3 ? 3 : Math.round(c.ivl * c.ease); c.ease = Math.min(3, c.ease + .05); c.due = now + c.ivl * DAY - 2 * 36e5; }
  c.t = now;
}
function record(id, u, g) {
  let c = S.cards[id]; const isNew = !c;
  const zw = id.startsWith('z:') ? WDX[id.slice(2)] : null, zb = zw ? wstage(zw) : 0, lb = zw ? wordLv(zw.tr) : 0;
  if (!c) { c = S.cards[id] = { id, rule: u.rule, ease: 2.5, ivl: 0, reps: 0, lapses: 0, due: 0, created: Date.now() }; }
  grade(c, g);
  const L = day(); L.r++; if (g !== 'again') L.ok++; if (isNew) L.n++;
  persistCard(c); persistLog();
  if (zw) { const za = wstage(zw); if (za > zb) { const f = wforms(zw)[za]; toast(`${zw.tr} evolved into ${f}!`); sfx('ok'); setTimeout(() => sfx('ok'), 200); } }
  if (zw && g !== 'again') wordGain(zw.tr, lb, wordLv(zw.tr)); /* bag.js: "+XP", or "Lv up!" with a jingle */
}
function addCustom(id, rule, d) {
  if (S.cards[id]) return false;
  const c = S.cards[id] = { id, rule, ease: 2.5, ivl: 0, reps: 0, lapses: 0, due: Date.now(), created: Date.now(), t: Date.now(), d };
  persistCard(c); return true;
}
function mastery(rule) {
  const cs = Object.values(S.cards).filter(c => c.rule === rule);
  return cs.length ? Math.round(100 * cs.reduce((a, c) => a + Math.min(c.ivl || 0, 21) / 21, 0) / Math.max(8, cs.length)) : 0;
}
const scriptIds = () => (S.settings.script || []).map(l => 's:' + hash(l.tr));
const poolOf = r => r === 'script' ? scriptIds() : (E.UPOOL[r] || []);
function unitOf(id) {
  const u = E.UNITS.get(id); if (u) return u;
  if (id.startsWith('z:')) return zUnit(id);
  if (id.startsWith('v:') || id.startsWith('a:')) return vUnit(id); /* verbs and adjectives: a sentence with your own nouns (engine/activities/verbs.js) */
  if (id.startsWith('s:')) { const l = (S.settings.script || []).find(x => 's:' + hash(x.tr) === id); return l ? { id, rule: 'script', kind: 'sent', tr: l.tr, en: l.en, why: 'A line from your script.' } : null; }
  const c = S.cards[id]; if (!c || !c.d) return null;
  const d = c.d;
  const b = d.type === 'tr' ? { kind: 'sent', tr: d.model, en: d.en, why: d.note } : d.type === 'mined' ? { kind: 'sent', tr: d.tr, en: d.translation, why: d.literal } : d;
  return b.tr ? { ...b, id, rule: c.rule } : null;
}
const dueCards = rules => { const now = Date.now(); return Object.values(S.cards).filter(c => c.due <= now && (!rules || rules.includes(c.rule)) && unitOf(c.id)).sort((a, b) => a.due - b.due); };
const weakest = n => E.RULES.filter(r => !E.SOUNDS.includes(r.id)).sort((a, b) => mastery(a.id) - mastery(b.id)).slice(0, n).map(r => r.id);
const focusRules = () => S.settings.focus.length ? S.settings.focus : weakest(3);
const words = t => t.split(/\s+/).filter(Boolean);
const orderOK = u => u.kind === 'sent' && words(u.tr).length >= 3 && words(u.tr).length <= 8 && !/[—…]/.test(u.tr);
function canMode(u, m) {
  if (!u || u.kind === 'choice') return m === 'choice' || !m;
  return m === 'listen' ? u.kind === 'sent' : m === 'order' ? orderOK(u) : m === 'pick' ? !!(u.gap || u.kind !== 'sent') : true;
}
function modeFor(u, c) {
  if (u.kind === 'choice') return 'choice';
  const o = [], learning = !c || !c.reps || (c.ivl || 0) < 1;
  if (learning) { if (u.kind === 'sent') { o.push('listen', 'listen'); if (u.gap) o.push('pick', 'pick'); if (orderOK(u)) o.push('order'); } else o.push('pick'); }
  else { o.push('say', 'say', 'say'); if (orderOK(u)) o.push('order'); o.push(u.gap || u.kind !== 'sent' ? 'pick' : 'listen'); }
  return rnd(o);
}
function pickNew(rules, n, ok = () => true) {
  const pools = rules.map(r => {
    const ids = poolOf(r).filter(id => !S.cards[id] && ok(unitOf(id)));
    const a = shuffle(ids.filter(id => !id.startsWith('b:'))), b = shuffle(ids.filter(id => id.startsWith('b:')));
    const m = []; while (a.length || b.length) { if (a.length) m.push(a.pop()); if (a.length) m.push(a.pop()); if (b.length) m.push(b.pop()); }
    return m;
  });
  const out = []; let i = 0, g = 0;
  while (out.length < n && pools.some(p => p.length) && g++ < 999) { const p = pools[i++ % pools.length]; if (p.length) out.push(p.shift()); }
  return out;
}
function buildQueue(opt) {
  if (opt.ids) return opt.ids.filter(id => unitOf(id));
  const size = opt.size || 10, rules = opt.rules || null, ok = u => !!u && (!opt.mode || canMode(u, opt.mode));
  let due = dueCards(rules).map(c => c.id).filter(id => ok(unitOf(id)));
  if (opt.dueOnly) return due.slice(0, 15);
  if (opt.mode === 'say') {
    const learned = Object.values(S.cards).filter(c => c.reps > 0 && (!rules || rules.includes(c.rule)) && ok(unitOf(c.id))).sort((a, b) => a.due - b.due).map(c => c.id);
    const ids = [...new Set([...due, ...learned])].slice(0, size);
    return shuffle([...ids, ...pickNew(rules || ['glue', 'script'], size - ids.length, ok)]);
  }
  due = due.slice(0, Math.ceil(size * .6));
  let nNew = size - due.length;
  if (opt.daily) nNew = Math.min(nNew, Math.max(4, S.settings.newPerDay - (day().n || 0)));
  const fresh = pickNew(rules || focusRules(), nNew, ok);
  const q = [], d = [...due], f = [...fresh];
  while (d.length || f.length) { if (f.length) q.push(f.shift()); if (d.length) q.push(d.shift()); }
  return q;
}

/* ---------------- views & routing ---------------- */
const TABS = ['world', 'today', 'talk', 'drill', 'rules', 'me', 'lab'], FULL = ['session', 'hands', 'conv'];
let VIEW = 'world', SES = null, HF = null, CONV = null, RULEV = null, toastT = null, sayTimer = null;
function toast(m) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2800); }
function setView(v) {
  if (FULL.includes(VIEW) && VIEW !== v) leaving(VIEW);
  VIEW = v; document.body.classList.toggle('ses', FULL.includes(v)); document.body.classList.add('game'); document.body.classList.toggle('inworld', v === 'world');
  const tab = v === 'lab' ? 'rules' : v === 'today' ? 'world' : v;
  document.querySelectorAll('#tabs a').forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  render(true);
}
function leaving(v) { clearTimeout(sayTimer); stopSpeech(); if (v === 'hands' && HF) HF.tok = null; if (DSTATE === 'listening') DICT?.stop().catch(() => {}); }
function go(v) { if (!BOOTED) return; if (location.hash !== '#' + v) location.hash = v; else setView(v); }
function route() { const h = location.hash.slice(1); setView(TABS.includes(h) ? h : 'world'); }
function refresh() { if (VIEW === 'world') { hud(); return; } if (!FULL.includes(VIEW) || VIEW === 'conv') { const m = $('#main'), y = m.scrollTop; render(); m.scrollTop = y; } }
function render(top) {
  const m = $('#main');
  m.classList.toggle('world', VIEW === 'world');
  if (VIEW === 'world') worldMount();
  else { const f = { session: vSession, hands: vHands, conv: vConv, talk: vTalk, drill: vDrill, rules: vRules, lab: vLab, me: vMe, today: vToday }[VIEW] || vToday; m.innerHTML = f(); }
  if (top) m.scrollTop = 0;
  const st = streak(), p = $('#duePill'); p.textContent = st ? `${st}-day streak` : 'Day 1'; p.classList.toggle('on', !!(day().xp));
  postRender();
}
function postRender() {
  if (VIEW === 'session' && SES && !SES.done) {
    const c = SES.cur;
    if (c.mode === 'listen' && !c.played) { c.played = true; say(c.u.tr); }
    if (c.mode === 'say' && !c.reveal && !c.timerSet && !DICT) { c.timerSet = true; clearTimeout(sayTimer); sayTimer = setTimeout(() => { if (SES && SES.cur === c && !c.reveal) reveal(); }, 6000); }
  }
  if (VIEW === 'conv') { const m = $('#main'); m.scrollTop = m.scrollHeight; }
}

/* ---------------- Today ---------------- */
const SCENES = [
  { id: 'cafe', t: 'Ordering coffee', tr: 'Kafede', role: 'a friendly barista in a café in Kadıköy, Istanbul', setup: 'The learner walks up to order a drink and maybe something to eat. Ask what they’d like, the size, for here or to go.' },
  { id: 'neighbor', t: 'Neighbor small talk', tr: 'Komşuyla', role: 'a chatty neighbor in the elevator', setup: 'You bump into the learner in your building and make small talk: the weekend, the weather, work, family.' },
  { id: 'weekend', t: 'Weekend plans', tr: 'Hafta sonu', role: 'a close Turkish friend', setup: 'You are making weekend plans together: what to do, where to eat, when and where to meet.' },
  { id: 'work', t: 'Talk about your work', tr: 'İşin ne?', role: 'a curious new acquaintance at a dinner party', setup: 'You ask what the learner does, about their company, what a normal day looks like and whether they like it.' },
  { id: 'family', t: 'Family dinner', tr: 'Aile yemeği', role: 'a warm Turkish aunt hosting dinner', setup: 'The learner is a guest at a family dinner. Offer food, ask about their life, and how their Turkish is going.' },
  { id: 'yesterday', t: 'What did you do?', tr: 'Dün ne yaptın?', role: 'a friend catching up', setup: 'Ask what the learner did yesterday and last weekend, and react with interest. Practice the past tenses.' },
  { id: 'taxi', t: 'Taxi in Istanbul', tr: 'Taksi', role: 'a talkative Istanbul taxi driver', setup: 'The learner gets into your taxi. Ask where to, chat about traffic, where they’re from and what they think of Istanbul.' },
  { id: 'free', t: 'Free chat', tr: 'Sohbet', role: 'a friendly Turkish conversation partner', setup: 'Open conversation. Follow the learner’s lead and what they’re interested in.' },
];
const doy = () => { const d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / DAY); };
const sceneOfDay = () => SCENES[doy() % (SCENES.length - 1)];
function steps() {
  const L = day(), due = dueCards().length;
  return [
    { k: 'warm', t: 'Warm up', s: 'Listen & speak · 10', act: 'step-warm' },
    { k: 'talk', t: 'Talk', s: sceneOfDay().t, act: 'step-talk' },
    { k: 'rev', t: 'Review', s: due ? `${due} due` : 'Your script', act: 'step-rev' },
  ].map(x => ({ ...x, done: !!L[x.k] }));
}
function ring(v, max, size = 92) {
  const r = size / 2 - 7, c = 2 * Math.PI * r, p = Math.min(1, v / max);
  return `<svg class="xpring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="8"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}
function vToday() {
  const st = steps(), next = st.find(x => !x.done), L = day(), xp = L.xp || 0;
  const g = E.GLUE[doy() % E.GLUE.length];
  const fw = E.FEATURED[doy() % E.FEATURED.length], fr = E.ROOTS.find(r => r.w === fw[0]), fst = E.build(fr, fw[1]);
  return `<section class="hero"><div class="in">
    <div class="htop"><div><p class="lead">${streak() ? `${streak()}-day streak` : 'Day one'}</p><h1>Hadi başlayalım</h1><p class="sub">Let’s get started — about 15 minutes.</p></div>
      <div class="ringbox">${ring(xp, S.settings.goal)}<div><b>${xp}</b><small>/ ${S.settings.goal} XP</small></div></div></div>
    <div class="path">${st.map((x, i) => `<button class="node ${x.done ? 'done' : ''} ${x === next ? 'next' : ''}" data-act="${x.act}"><span class="dot">${x.done ? CHECK : i + 1}</span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></button>`).join('')}</div>
  </div></section>
  <div class="wrap">
    <div class="go"><button class="btn co wide" data-act="${next ? next.act : 'drill-mix'}">${next ? `Next: ${esc(next.t)}` : 'All done — one more round?'}</button></div>
    <div class="pcard"><p class="lead">Phrase of the day</p><div class="row" style="flex-wrap:nowrap"><div style="flex:1"><div class="trl">${esc(g[0])}</div><div>${esc(g[1])}</div><p class="note" style="margin:4px 0 0">${esc(g[2])}</p></div>${spk(g[0])}</div></div>
    <div class="sec"><h3>Quick rounds</h3><div class="themes">
      <button data-act="hands">Hands-free audio<small>Hear English, say Turkish, hear the answer</small></button>
      <button data-act="drill-rule" data-id="glue">Conversation glue<small>Fillers, reactions, polite phrases</small></button>
      <button data-act="drill-rule" data-id="script">Your script<small>The intro you’ll give a hundred times</small></button>
      <button data-act="drill-rules" data-ids="mak_ma,lazim">Want, need, must<small>-mAk, -mA + possessive, lazım</small></button>
    </div></div>
    <div class="sec"><h3>Word of the day</h3><div class="pcard">${tiles(fst.parts, 'sm')}<p style="margin:10px 0 0"><b>${esc(fst.w)}</b> — ${esc(fw[2])}</p><div class="row" style="margin-top:6px">${spk(fst.w)}<a href="#lab" data-act="lab-load" data-w="${esc(fr.w)}" data-k="${fr.kind}" data-keys="${fw[1].join('.')}">Take it apart in the Lab →</a></div></div></div>
  </div>`;
}
const tiles = (parts, cls = '') => `<div class="tiles ${cls}">${parts.map(p => `<span class="tile k-${esc(p.c)}"><b>${esc(p.m)}</b><i>${esc(p.g || '')}</i></span>`).join('')}</div>`;

/* ---------------- Drill hub ---------------- */
function vDrill() {
  const due = dueCards().length, learned = Object.values(S.cards).filter(c => c.reps > 0).length;
  const modes = [
    ['hands', 'Hands-free audio', 'Pimsleur-style: you hear English, say the Turkish out loud, then hear it. For walks and the car.'],
    ['drill-mode', 'Speaking', learned ? `Say it in Turkish — ${learned} things you’ve met so far.` : 'Say it in Turkish — starts with glue phrases and your script.', 'say'],
    ['drill-mode', 'Listening', 'Hear a sentence, pick what it means. Replay it slow.', 'listen'],
    ['drill-mode', 'Word order', 'Tap the words into a Turkish sentence.', 'order'],
  ];
  return `<div class="wrap"><h1 class="pg">Drill</h1><p class="mute">No typing. New things show up as listening and tapping; once you know them, they come back as speaking.</p>
    <button class="big co" data-act="drill-mix"><b>Mixed round</b><span>10 items · ${due ? `${due} due + new` : 'new from your focus rules'}</span></button>
    <div class="modes">${modes.map(([a, t, s, m]) => `<button data-act="${a}" ${m ? `data-m="${m}"` : ''}><b>${esc(t)}</b><span>${esc(s)}</span></button>`).join('')}</div>
    ${due ? `<button class="btn alt wide" style="margin-top:12px" data-act="drill-due">Review only · ${due} due</button>` : ''}
    <div class="sec"><h3>One rule at a time</h3><div class="chips">${E.RULES.filter(r => !E.SOUNDS.includes(r.id)).map(r => `<button data-act="drill-rule" data-id="${r.id}">${esc(r.t)}</button>`).join('')}</div></div>
  </div>`;
}

/* ---------------- Session ---------------- */
function startDrill(opt = {}) {
  const ids = buildQueue(opt);
  if (!ids.length) { toast(opt.mode === 'say' ? 'Nothing to speak yet — do a mixed round first.' : 'Nothing new left here.'); return; }
  stopSpeech();
  SES = { ids, i: 0, res: [], requeued: new Set(), opt, done: false, combo: 0, best: 0, xp: 0 };
  loadItem(); if (VIEW === 'session') render(true); else setView('session');
}
/* wrong answers that look like the right one: a word against words, a short line against short lines — never one that quotes the Turkish */
function listenOpts(u) {
  const nw = s => String(s).trim().split(/\s+/).length, n = nw(u.en), lt = E.loose(u.tr);
  const ok = x => x && x !== u.en && !E.loose(x).includes(lt) && !/[“"«]/.test(x) && Math.abs(nw(x) - n) <= Math.max(1, Math.round(n * .35));
  let p = [...new Set(poolOf(u.rule).map(unitOf).filter(x => x && x.en).map(x => x.en))].filter(ok);
  /* next: lines the player has already met in the world (a beginner shouldn't face “moonlight on the sea” as a distractor) */
  if (p.length < 3 && typeof phrEn === 'function' && typeof game === 'function') { try { p = p.concat(shuffle([...new Set((game().phr || []).map(phrEn))].filter(ok)).slice(0, 8)); } catch (e) {} }
  if (p.length < 3) { const all = [...E.UNITS.values()].filter(x => x.kind === 'sent').map(x => x.en); if (typeof WORDS !== 'undefined') all.push(...WORDS.map(w => w.en)); p = p.concat(shuffle([...new Set(all)].filter(ok)).slice(0, 8)); }
  return shuffle([...new Set(p)]).slice(0, 3);
}
function loadItem() {
  while (SES.i < SES.ids.length && !unitOf(SES.ids[SES.i])) SES.i++;
  if (SES.i >= SES.ids.length) { SES.done = true; return; }
  const id = SES.ids[SES.i], u = unitOf(id), c = S.cards[id];
  const mode = SES.opt.mode && canMode(u, SES.opt.mode) ? SES.opt.mode : modeFor(u, c);
  const cur = { id, u, mode, fb: null, heard: '' };
  if (mode === 'listen') { cur.ans = u.en; cur.opts = shuffle([u.en, ...listenOpts(u)]); }
  if (mode === 'pick') {
    const right = u.gap ? u.gap.ans : u.tr;
    const alts = shuffle(u.gap ? u.gap.d : u.kind === 'caus' ? E.causAlts(u.a, u.b) : E.formAlts(u)).filter(a => a !== right).slice(0, 3);
    cur.ans = right; cur.opts = shuffle([right, ...alts]);
  }
  if (mode === 'order') { cur.w = words(u.tr); let b; do { b = shuffle(cur.w.map((_, i) => i)); } while (cur.w.length > 1 && b.every((x, i) => cur.w[x] === cur.w[i])); cur.bank = b; cur.placed = []; }
  if (mode === 'choice') cur.order = shuffle(u.opts.map((_, i) => i));
  SES.cur = cur;
}
function nextItem() { clearTimeout(sayTimer); if (!SES) return; SES.i++; loadItem(); if (SES.done) finishSession(); render(true); }
function finishSession() {
  if (SES.opt.step) markStep(SES.opt.step);
  if (SES.opt.trial) trialDone();
  if (SES.opt.placement) placementDone();
  trainDone();
  adaptDrill();
}
const LEADS = { listen: 'Listen — what does it mean?', pick: 'Pick the right one', order: 'Put it in order', say: 'Say it in Turkish', choice: 'Choose' };
function vSession() {
  if (SES.done) return vSummary();
  const c = SES.cur, u = c.u, n = SES.ids.length, fb = c.fb;
  const top = `<div class="ses-top"><button class="ghost" data-act="end">End</button><div class="bar"><i style="width:${Math.round(100 * SES.i / n)}%"></i></div>${SES.combo >= 2 ? `<span class="combo">${SES.combo} in a row</span>` : `<span>${SES.i + 1}/${n}</span>`}</div>`;
  let body = '';
  if (c.mode === 'listen') {
    body = `<div class="listen"><button class="play" data-act="play" aria-label="Play">${PLAY}</button><button class="btn alt sm" data-act="play-slow">Slower</button>
      ${c.showText || fb ? `<p class="trl" style="margin:0">${esc(u.tr)}</p>` : `<button class="ghost" data-act="showtext">Show text</button>`}</div>
      ${opts(c.opts, c.ans)}`;
  } else if (c.mode === 'pick') {
    const head = u.gap ? `<h2 class="q tr">${esc(u.gap.tr.split('___')[0])}<span class="blank">${fb ? esc(c.ans) : '?'}</span>${esc(u.gap.tr.split('___')[1] || '')}</h2><p class="mute" style="margin:0 0 6px">${esc(u.en)}</p>`
      : `<h2 class="q">${esc(u.en)}</h2>${u.hint ? `<p class="mute" style="margin:0 0 6px">${esc(u.hint)}</p>` : ''}`;
    body = head + opts(c.opts, c.ans, true);
  } else if (c.mode === 'order') {
    body = `<h2 class="q">${esc(u.en)}</h2>
      <div class="slots ${fb ? fb.res : ''}">${c.placed.map((wi, k) => `<button class="wt" data-act="unplace" data-k="${k}" ${fb ? 'disabled' : ''}>${esc(c.w[wi])}</button>`).join('') || '<span class="note">Tap the words below</span>'}</div>
      <div class="bank">${c.bank.map(wi => c.placed.includes(wi) ? `<span class="wt ghostw">${esc(c.w[wi])}</span>` : `<button class="wt" data-act="place" data-wi="${wi}" ${fb ? 'disabled' : ''}>${esc(c.w[wi])}</button>`).join('')}</div>`;
  } else if (c.mode === 'choice') {
    body = `<h2 class="q" style="font-size:clamp(22px,5.4vw,28px)">${esc(u.q)}</h2><div class="opts">${c.order.map(i => `<button data-act="pick" data-v="${esc(u.opts[i])}" class="${fb ? (i === u.a ? 'ok' : u.opts[i] === fb.pick ? 'no' : '') : ''}" ${fb ? 'disabled' : ''}>${esc(u.opts[i])}</button>`).join('')}</div>`;
  } else if (c.mode === 'say') {
    body = `<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><h2 class="q" style="flex:1">${esc(u.en)}</h2>${spk(u.en, 'en')}</div>${u.hint ? `<p class="mute" style="margin:0">${esc(u.hint)}</p>` : ''}
      ${c.reveal ? sayReveal() : `<div class="sayzone">
        ${DICT ? `<button class="mic big ${DSTATE === 'listening' ? 'on' : ''}" data-act="mic-say" aria-label="Speak">${MIC}</button><p class="note" id="heard">${esc(c.heard) || 'Tap the mic, say it, tap again.'}</p>`
          : `<div class="count"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="run" cx="60" cy="60" r="52"/></svg><span>Say it<br>out loud</span></div>`}
        <button class="btn alt wide" data-act="reveal">Show me</button></div>`}`;
  }
  const idk = !fb && ['listen', 'pick', 'choice'].includes(c.mode) ? '<button class="idk" data-act="idk">Bilmiyorum — I don’t know</button>' : '';
  return `<div class="wrap">${top}<button class="tag" data-act="rule-peek" data-id="${esc(u.rule)}">${esc(ruleName(u.rule))}</button><p class="lead">${LEADS[c.mode]}</p>${body}${idk}${fb && c.mode !== 'say' ? feedback() : ''}</div>`;
}
function opts(list, ans, tr) {
  const fb = SES.cur.fb;
  return `<div class="opts ${tr ? 'tro' : ''}">${list.map(o => `<button data-act="pick" data-v="${esc(o)}" class="${fb ? (o === ans ? 'ok' : o === fb.pick ? 'no' : '') : ''}" ${fb ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
}
function sayReveal() {
  const c = SES.cur, u = c.u, fb = c.fb;
  return `<div class="fb ${fb ? fb.res : ''}">${fb ? `<div class="v">${fb.res === 'right' ? 'Doğru!' : fb.res === 'close' ? 'Close' : 'Not quite'}${fb.xp ? ` <span class="xp">+${fb.xp}</span>` : ''}</div>` : ''}
    <div class="answ"><b class="trl">${esc(u.tr)}</b>${spk(u.tr)}<button class="btn alt sm" data-act="play-slow">Slower</button></div>
    ${c.heard ? `<p class="note">I heard: ${esc(c.heard)}</p>` : ''}${u.mn ? `<p class="note">Memory hook: ${esc(u.mn)}</p>` : ''}
    ${fb ? `<div class="row" style="margin-top:12px"><button class="btn wide" id="cont" data-act="next">Continue</button></div>`
      : `<p class="lead" style="margin-top:14px">How did it go?</p><div class="grade3"><button class="btn line" data-act="sg" data-g="again">Blanked</button><button class="btn line" data-act="sg" data-g="hard">Close</button><button class="btn" data-act="sg" data-g="good">Said it</button></div>`}</div>`;
}
function traceHTML(u) {
  const st = E.build(u.root, u.keys);
  const chip = k => { const s = E.SUF[k]; return `<span class="chip k-${s.c}"><b class="n">${esc(E.PERS.includes(k) ? s.g : s.l)}</b>${E.PERS.includes(k) ? '' : ' ' + esc(s.g)}</span>`; };
  return `${tiles(st.parts, 'sm')}<ol class="trace">${st.steps.map(s => `<li>${chip(s.k)} → <b>${esc(s.piece || '—')}</b>${s.notes.length ? `<ul>${s.notes.map(([r, t]) => `<li><b>${esc(ruleName(r))}:</b> ${nt(t)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>`;
}
function feedback() {
  const c = SES.cur, u = c.u, fb = c.fb, ok = fb.res === 'right';
  const why = u.kind === 'choice' ? u.why : u.why || (u.kind === 'form' ? `${ruleName(u.rule)}.` : '');
  return `<div class="fb ${fb.res}"><div class="v">${ok ? 'Doğru!' : fb.idk ? 'Here’s the answer' : 'Not quite'}${fb.xp ? ` <span class="xp">+${fb.xp}</span>` : ''}</div>
    ${u.kind !== 'choice' ? `<div class="answ"><b class="trl">${esc(u.tr)}</b>${spk(u.tr)}</div><p style="margin:0 0 6px">${esc(u.en)}</p>` : ''}
    ${why && (!ok || u.kind === 'choice') ? `<p class="mute" style="margin:6px 0 0">${nt(why)}</p>` : ''}
    ${u.kind === 'form' && !ok ? `<details><summary>How it’s built</summary>${traceHTML(u)}</details>` : ''}
    <div id="moreOut">${c.more ? `<div class="claude-out">${esc(c.more)}</div>` : ''}</div>
    <div class="row" style="margin-top:12px"><button class="btn wide" id="cont" data-act="next">${ok ? 'Next' : 'Continue'}</button>${!ok && SAMPLE && !c.more ? `<button class="btn alt sm" data-act="more">Ask Claude why</button>` : ''}</div></div>`;
}
function answer(res, extra = {}) {
  const c = SES.cur; if (c.fb) return;
  c.fb = { res, ...extra };
  const g = res === 'right' ? 'good' : res === 'close' ? 'hard' : 'again';
  record(c.id, c.u, g);
  if (res === 'right') { const gs = game().stats; if (c.mode === 'say') gs.say++; if (c.mode === 'listen') gs.listen++; persistGame(); }
  if (res === 'right') { SES.combo++; SES.best = Math.max(SES.best, SES.combo); c.fb.xp = 10 + Math.min(SES.combo - 1, 5) * 2; sfx('ok'); }
  else if (res === 'close') { c.fb.xp = 5; }
  else { SES.combo = 0; sfx('no'); if (!SES.opt.placement && !SES.requeued.has(c.id)) { SES.requeued.add(c.id); SES.ids.splice(Math.min(SES.ids.length, SES.i + 4), 0, c.id); } }
  if (c.fb.xp) { SES.xp += c.fb.xp; addXP(c.fb.xp); }
  if (!SES.res.some(x => x.id === c.id)) SES.res.push({ id: c.id, g });
  render();
  setTimeout(() => $('#cont')?.focus({ preventScroll: true }), 30);
  const p = c.mode !== 'choice' && c.mode !== 'say' && S.settings.auto ? say(c.u.tr) : wait(c.mode === 'say' ? 0 : 700);
  if (res === 'right' && c.mode !== 'say') p.then(() => wait(500)).then(() => { if (SES && SES.cur === c && VIEW === 'session') nextItem(); });
}
function reveal() { const c = SES.cur; clearTimeout(sayTimer); c.reveal = true; render(); say(c.u.tr); }
function sayCheck() {
  const c = SES.cur, a = E.loose(c.heard), b = E.loose(c.u.tr);
  const d = lev(a, b), sim = 1 - d / Math.max(a.length, b.length, 1);
  c.reveal = true; answer(sim >= .85 ? 'right' : sim >= .6 ? 'close' : 'wrong'); say(c.u.tr);
}
function vSummary() {
  const r = SES.res, ok = r.filter(x => x.g !== 'again').length, rules = [...new Set(r.map(x => unitOf(x.id)?.rule).filter(Boolean))];
  return `<div class="wrap"><p class="lead">Round done</p><h1 class="pg">${ok} of ${r.length} on the first try</h1>
    <div class="stats" style="margin-top:18px"><div><b>+${SES.xp}</b><span>XP</span></div><div><b>${SES.best}</b><span>best streak in a row</span></div><div><b>${day().xp || 0}</b><span>of ${S.settings.goal} XP today</span></div></div>
    ${SES.opt.trial ? trialLine() : ''}${SES.opt.placement ? placementLine() : ''}<p class="note" style="margin-top:12px">Misses are already back in your queue — they’ll return in a few minutes, then tomorrow.</p>
    ${rules.length ? `<div class="sec"><h3>Rules you touched</h3>${rules.map(id => { const m = mastery(id); return `<div class="mrow"><span>${esc(ruleName(id))}</span><span class="mb"><i style="width:${m}%"></i></span><span>${m}%</span></div>`; }).join('')}</div>` : ''}
    <div class="row sec"><button class="btn co" data-act="home">${SES.opt.back === 'today' ? 'Back to today’s path' : 'Back to the village'}</button><button class="btn alt" data-act="again-round">Another round</button></div></div>`;
}

/* ---------------- Hands-free ---------------- */
function startHands() {
  if (!canSpeak()) { toast('Audio isn’t available in this view.'); return; }
  const ids = buildQueue({ size: 15, mode: 'say' }).filter(id => { const u = unitOf(id); return u && u.kind !== 'choice'; });
  if (!ids.length) { toast('Do a round or two first so there’s something to practice.'); return; }
  HF = { ids, i: 0, phase: 'ready', paused: false, tok: Math.random() };
  setView('hands'); hfLoop(HF.tok);
}
async function hfLoop(tok) {
  const alive = () => HF && HF.tok === tok;
  const hold = async () => { while (alive() && HF.paused) await wait(250); };
  while (alive() && HF.i < HF.ids.length) {
    const u = unitOf(HF.ids[HF.i]);
    HF.u = u; HF.phase = 'en'; render(); await say(u.en, { lang: 'en' }); if (!alive()) return;
    HF.phase = 'think'; render(); await wait(5000); await hold(); if (!alive()) return;
    HF.phase = 'tr'; render(); await say(u.tr); if (!alive()) return; await wait(1000);
    await say(u.tr, { slow: 1 }); if (!alive()) return; await wait(1600); await hold(); if (!alive()) return;
    HF.i++; addXP(2);
  }
  if (alive()) { HF.phase = 'done'; markStep('warm'); render(); }
}
function vHands() {
  const h = HF, u = h.u;
  if (h.phase === 'done') return `<div class="wrap"><p class="lead">Hands-free</p><h1 class="pg">Nice — ${h.ids.length} phrases spoken</h1><p class="mute">Your ears and mouth did the work. Lines you stumbled on are worth a speaking round.</p><div class="row sec"><button class="btn co" data-act="home">Back to today</button><button class="btn alt" data-act="hands">Go again</button></div></div>`;
  const lab = { ready: 'Starting…', en: 'Listen to the English', think: 'Your turn — say it in Turkish', tr: 'Here’s how it sounds' }[h.phase];
  return `<div class="wrap hands"><div class="ses-top"><button class="ghost" data-act="hands-stop">Stop</button><div class="bar"><i style="width:${Math.round(100 * h.i / h.ids.length)}%"></i></div><span>${h.i + 1}/${h.ids.length}</span></div>
    <p class="lead">${lab}</p>
    <div class="hcard ${h.phase}">${u ? `<p class="en">${esc(u.en)}</p>${h.phase === 'tr' ? `<p class="trl">${esc(u.tr)}</p>` : h.phase === 'think' ? '<div class="pulse"></div>' : ''}` : ''}</div>
    <div class="row" style="justify-content:center;margin-top:18px"><button class="btn line" data-act="hands-pause">${h.paused ? 'Resume' : 'Pause'}</button><button class="btn line" data-act="hands-skip">Skip</button></div>
    <p class="note" style="text-align:center;margin-top:16px">Keep the screen on. Say each line out loud in the pause — that’s the part that builds speaking.</p></div>`;
}

/* ---------------- Talk ---------------- */
let TALKMODE = 'chat';
const TOOLS = { brText: '', br: null, askQ: '', askA: '', busy: '', err: '', saved: '' };
function vTalk() {
  const off = SAMPLE_ST !== 'ok';
  const seg = `<div class="seg" role="group">${[['chat', 'Conversation'], ['break', 'Break down'], ['ask', 'Ask']].map(([k, t]) => `<button data-act="talk-mode" data-m="${k}" aria-pressed="${TALKMODE === k}">${t}</button>`).join('')}</div>`;
  const status = SAMPLE_ST === 'wait' ? '<p class="note">Connecting to Claude…</p>' : off ? '<p class="note">Claude isn’t available in this view, so conversations are off. Open the page on claude.ai to talk.</p>' : '';
  let body = '';
  if (TALKMODE === 'chat') {
    const steer = S.settings.steer ?? '';
    body = `<p class="mute">Claude plays a character and talks with you in Turkish. Reply by speaking (your keyboard’s mic works), a few typed words, or tapping a suggested reply — then say it out loud.</p>
      ${CONV && !CONV.done ? `<button class="big" data-act="conv-resume"><b>Continue: ${esc(CONV.scene.t)}</b><span>${CONV.turns} turns so far</span></button>` : ''}
      <div class="optrow"><div><p class="lead">Level</p><div class="seg sm" role="group"><button data-act="level" data-v="simple" aria-pressed="${S.settings.level !== 'natural'}">Simple</button><button data-act="level" data-v="natural" aria-pressed="${S.settings.level === 'natural'}">Natural</button></div></div>
        <div><p class="lead"><label for="steer">Work in</label></p><select id="steer"><option value="">Anything</option>${E.RULES.filter(r => !E.SOUNDS.includes(r.id) && r.id !== 'script').map(r => `<option value="${r.id}" ${steer === r.id ? 'selected' : ''}>${esc(r.t)}</option>`).join('')}</select></div></div>
      <div class="scenes">${SCENES.map(s => `<button data-act="scene" data-id="${s.id}" ${off ? 'disabled' : ''}><b>${esc(s.tr)}</b><span>${esc(s.t)}</span></button>`).join('')}</div>`;
  } else if (TALKMODE === 'break') {
    body = `<p class="mute">Paste or dictate something you heard — a show, a message, a conversation — and get every word split into its pieces.</p>
      <textarea id="brText" placeholder="e.g. Gittiğimiz restoranı hatırlıyor musun?">${esc(TOOLS.brText)}</textarea>
      <button class="btn co wide" style="margin-top:12px" data-act="tut-break" ${off || TOOLS.busy ? 'disabled' : ''}>Break it down</button>${TOOLS.busy ? `<p class="note">${esc(TOOLS.busy)}</p>` : ''}${TOOLS.err ? `<p class="err">${esc(TOOLS.err)}</p>` : ''}
      ${TOOLS.br ? `<div class="sec" id="tutRes"><div class="row" style="flex-wrap:nowrap"><h2 class="q tr" style="flex:1">${esc(TOOLS.br.src)}</h2>${spk(TOOLS.br.src)}</div><p style="font-size:19px;font-weight:700;margin:8px 0 4px">${esc(TOOLS.br.translation)}</p><p class="note">${esc(TOOLS.br.literal)}</p>
        ${wordsHTML(TOOLS.br.words)}${TOOLS.br.notes.length ? `<ul>${TOOLS.br.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
        <button class="btn alt wide" style="margin-top:14px" data-act="tut-save-br" ${TOOLS.saved === 'br' ? 'disabled' : ''}>${TOOLS.saved === 'br' ? 'Saved — it’ll show up in your drills' : 'Save it to my drills'}</button></div>` : ''}`;
  } else {
    body = `<p class="mute">Ask anything about Turkish. Answers come plain-English first, with an analogy where it helps.</p>
      <textarea id="askQ" placeholder="e.g. When do I use -DIğI için vs -mAk için?">${esc(TOOLS.askQ)}</textarea>
      <button class="btn co wide" style="margin-top:12px" data-act="tut-ask" ${off || TOOLS.busy ? 'disabled' : ''}>Ask</button>${TOOLS.err ? `<p class="err">${esc(TOOLS.err)}</p>` : ''}
      <div id="askOut">${TOOLS.askA ? `<div class="claude-out">${esc(TOOLS.askA)}</div>` : ''}</div>`;
  }
  return `<div class="wrap"><h1 class="pg">Talk</h1>${status}${seg}${body}</div>`;
}
const CAT = { root: 'root', plural: 'num', possessive: 'poss', case: 'case', verb: 'verb', person: 'pers', derivation: 'der' };
const wordsHTML = ws => `<div class="wordbreak">${(ws || []).map(w => `<div>${tiles((w.parts || []).map(p => ({ m: p.m, g: p.g, c: CAT[p.t] || 'der' })), 'sm')}</div>`).join('')}</div>`;

function startConv(id) {
  const scene = SCENES.find(s => s.id === id);
  stopSpeech();
  CONV = { scene, msgs: [], opts: [], draft: '', busy: false, err: '', turns: 0, helpMode: false, saved: [], steer: S.settings.steer || '', level: S.settings.level || 'simple' };
  setView('conv'); claudeTurn();
}
function transcript() {
  return CONV.msgs.slice(-18).map(m => m.who === 'ai' ? `You: ${m.tr}` : `Learner: ${m.text}`).join('\n') || '(no messages yet — you open the conversation)';
}
async function claudeTurn() {
  CONV.busy = true; CONV.err = ''; render();
  const sc = CONV.scene, r = E.RULE[CONV.steer];
  const prompt = `${persona()}
You are role-playing to give them speaking practice. You play ${sc.role}. Scene: ${sc.setup}
Speak natural, everyday Turkish. ${CONV.level === 'natural' ? 'Level B1: natural but clear, normal everyday speed.' : 'Level A2–B1: short, simple sentences and common words.'} Keep each turn to one or two short sentences, then hand the turn back with a question or prompt. Stay in character and keep it friendly.
${r ? `When it fits naturally, use and invite this grammar: ${r.t} (${r.r})` : ''}
Things the learner likes talking about: ${S.settings.interests || 'everyday life'}.
The learner speaks through speech-to-text or types quickly: ignore spelling, missing Turkish letters, capitals and punctuation. Only correct grammar, word choice or meaning, and only the single most useful fix. If they used English words, the fix gives the full Turkish.
Conversation so far:
${transcript()}
Reply with JSON only:
{"fix": null or {"better": "their last message, corrected and natural", "en": "its English meaning", "note": "one short plain-English line on why"},
 "reply": {"tr": "your next line in Turkish", "en": "its English"},
 "options": [{"tr": "...", "en": "..."}, {"tr": "...", "en": "..."}, {"tr": "...", "en": "..."}],
 "words": [{"tr": "...", "en": "..."}]}
"options" are three different, short things the learner could say next (A2–B1). "words" are up to 3 useful words or chunks from your line.`;
  try {
    const v = await askJSON(prompt);
    const last = [...CONV.msgs].reverse().find(m => m.who === 'me');
    if (v.fix && v.fix.better && last && E.loose(v.fix.better) !== E.loose(last.text)) {
      last.fix = { better: str(v.fix.better), en: str(v.fix.en), note: str(v.fix.note) };
      const id = 'f:' + hash(last.fix.better);
      if (addCustom(id, 'talk', { kind: 'sent', tr: last.fix.better, en: last.fix.en || last.text, why: last.fix.note })) CONV.saved.push(id);
    }
    const rp = v.reply || {};
    CONV.msgs.push({ who: 'ai', tr: str(rp.tr), en: str(rp.en), words: (Array.isArray(v.words) ? v.words : []).slice(0, 3).map(w => ({ tr: str(w && w.tr), en: str(w && w.en) })).filter(w => w.tr) });
    CONV.opts = (Array.isArray(v.options) ? v.options : []).slice(0, 3).map(o => ({ tr: str(o && o.tr), en: str(o && o.en) })).filter(o => o.tr);
    CONV.pickI = null;
    if (S.settings.auto) say(rp.tr);
  } catch (e) { CONV.err = claudeErr(e); }
  CONV.busy = false; if (VIEW === 'conv') render();
}
function convSend() {
  const el = $('#convIn'); const text = ((el ? el.value : CONV.draft) || '').trim();
  if (!text || CONV.busy) return;
  if (CONV.helpMode) return helpSay(text);
  stopSpeech();
  CONV.msgs.push({ who: 'me', text }); CONV.draft = ''; CONV.turns++; CONV.opts = []; game().stats.talk++;
  addXP(15); if (CONV.turns >= 4) markStep('talk');
  claudeTurn();
}
async function helpSay(en) {
  CONV.busy = true; CONV.err = ''; render();
  try {
    const v = await askJSON(`${persona()}\nThey’re in this conversation (${CONV.scene.setup}):\n${transcript()}\nThey want to say this next but don’t know how: "${en}"\nGive the most natural, simple way to say it in Turkish (A2–B1). Reply with JSON only: {"tr": "...", "en": "...", "note": "one short tip, or empty"}`);
    CONV.draft = str(v.tr); CONV.helpMode = false; CONV.help = { tr: str(v.tr), note: str(v.note) };
    say(CONV.draft);
  } catch (e) { CONV.err = claudeErr(e); }
  CONV.busy = false; render();
}
function vConv() {
  const c = CONV;
  if (c.done) return vConvSum();
  const msgs = c.msgs.map((m, i) => m.who === 'ai'
    ? `<div class="b ai"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><div class="trl" style="flex:1">${esc(m.tr)}</div>${spk(m.tr)}</div>
        ${S.settings.showEn || m.showEn ? `<div class="en">${esc(m.en)}</div>` : `<button class="mini" data-act="msg-en" data-i="${i}">Show English</button>`}
        ${m.words.length ? `<div class="wrow">${m.words.map((w, j) => `<button class="wchip" data-act="word" data-i="${i}" data-j="${j}">${esc(w.tr)}</button>`).join('')}</div>` : ''}</div>`
    : `<div class="b me">${esc(m.text)}</div>${m.fix ? `<div class="fix"><p class="lead">A smoother way</p><div class="row" style="flex-wrap:nowrap"><b class="trl" style="flex:1">${esc(m.fix.better)}</b>${spk(m.fix.better)}</div>${m.fix.note ? `<p class="note">${nt(m.fix.note)}</p>` : ''}</div>` : ''}`).join('');
  const busy = c.busy ? '<div class="b ai typing"><i></i><i></i><i></i></div>' : '';
  const err = c.err ? `<p class="err">${esc(c.err)} <button class="mini" data-act="conv-retry">Try again</button></p>` : '';
  return `<div class="conv"><div class="conv-top"><button class="ghost" data-act="conv-end">Finish</button><div class="ct"><b>${esc(c.scene.tr)}</b><small>${esc(c.scene.t)}</small></div>
      <button class="tog" data-act="conv-en" aria-pressed="${!!S.settings.showEn}">EN</button><button class="tog" data-act="conv-slow" aria-pressed="${!!S.settings.slow}">Slow</button></div>
    <div class="msgs">${msgs}${busy}${err}</div>
    <div class="dock">
      ${c.opts.length && !c.busy && !c.helpMode ? `<p class="note" style="margin:0 0 6px">Tap a reply to hear it, say it out loud, then send.</p><div class="sugg">${c.opts.map((o, i) => `<button class="sg ${c.pickI === i ? 'sel' : ''}" data-act="sugg" data-i="${i}"><b>${esc(o.tr)}</b><small>${esc(o.en)}</small></button>`).join('')}</div>` : ''}
      ${c.help && c.draft === c.help.tr && c.help.note ? `<p class="note" style="margin:6px 0 0">${esc(c.help.note)}</p>` : ''}
      <div class="inrow">${DICT ? `<button class="mic ${DSTATE === 'listening' ? 'on' : ''}" data-act="mic-conv" aria-label="Speak">${MIC}</button>` : ''}
        <input type="text" id="convIn" value="${esc(c.draft)}" placeholder="${c.helpMode ? 'Say it in English — I’ll give you the Turkish' : 'Reply in Turkish'}" autocomplete="off" autocapitalize="sentences" enterkeyhint="send">
        <button class="send" data-act="conv-send" aria-label="Send" ${c.busy ? 'disabled' : ''}>${SEND}</button></div>
      <div class="row" style="margin-top:6px"><button class="mini" data-act="help-mode">${c.helpMode ? '← Back to Turkish' : 'Help me say something…'}</button>${!DICT ? '<span class="note">Your keyboard’s mic works here — add the Turkish keyboard for best results.</span>' : ''}</div>
    </div></div>`;
}
function vConvSum() {
  const c = CONV, fixes = c.msgs.filter(m => m.fix);
  return `<div class="wrap"><p class="lead">${esc(c.scene.tr)}</p><h1 class="pg">${c.turns} turns in Turkish</h1>
    <div class="stats" style="margin-top:16px"><div><b>+${c.turns * 15}</b><span>XP</span></div><div><b>${fixes.length}</b><span>smoother ways</span></div><div><b>${c.saved.length}</b><span>saved to drills</span></div></div>
    ${fixes.length ? `<div class="sec"><h3>Say these again</h3>${fixes.map(m => `<div class="pcard" style="margin-bottom:10px"><p class="note" style="margin:0">You said: ${esc(m.text)}</p><div class="row" style="flex-wrap:nowrap"><b class="trl" style="flex:1">${esc(m.fix.better)}</b>${spk(m.fix.better)}</div>${m.fix.note ? `<p class="note" style="margin:4px 0 0">${nt(m.fix.note)}</p>` : ''}</div>`).join('')}</div>` : '<p class="mute sec">No corrections this time. Try the Natural level next.</p>'}
    <div class="row sec">${c.saved.length ? `<button class="btn co" data-act="conv-drill">Practice these now</button>` : ''}<button class="btn alt" data-act="talk-home">New conversation</button><button class="btn line" data-act="home">Today</button></div></div>`;
}
function wordSheet(w) {
  let s = $('#sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.append(s); }
  const id = 'w:' + hash(w.tr), have = !!S.cards[id];
  s.innerHTML = `<div class="sh-bg" data-act="peek-close"></div><div class="sh" role="dialog" aria-modal="true" aria-label="${esc(w.tr)}">
    <div class="row" style="flex-wrap:nowrap"><h2 style="font-size:30px;flex:1">${esc(w.tr)}</h2>${spk(w.tr)}</div><p style="font-size:18px">${esc(w.en)}</p>
    <div id="mnOut">${w.mn ? `<div class="claude-out">${esc(w.mn)}</div>` : ''}</div>
    <div class="row" style="margin-top:14px"><button class="btn alt" data-act="mnemonic" ${SAMPLE ? '' : 'disabled'}>Make it stick</button><button class="btn" data-act="save-word" ${have ? 'disabled' : ''}>${have ? 'Saved' : 'Save to drills'}</button></div>
    <p class="note">“Make it stick” builds a memory hook — a sound-alike plus a vivid image, the trick memory champions use.</p>
    <button class="btn line wide" style="margin-top:10px" data-act="peek-close">Close</button></div>`;
  s.hidden = false; WORD = w;
}
let WORD = null;
async function mnemonic() {
  const w = WORD, box = $('#mnOut'); box.innerHTML = '<div class="claude-out">Thinking…</div>';
  try {
    const v = await askJSON(`Create a keyword mnemonic for the Turkish word or phrase "${w.tr}" (${w.en}) for an English speaker. Find an English word or phrase that sounds like it, then one vivid, slightly absurd image that links that sound to the meaning. Reply with JSON only: {"sounds_like": "...", "image": "one sentence"}`);
    w.mn = `Sounds like “${str(v.sounds_like)}”. ${str(v.image)}`;
  } catch (e) { w.mn = claudeErr(e); }
  if (box.isConnected) box.innerHTML = `<div class="claude-out">${esc(w.mn)}</div>`;
  const c = S.cards['w:' + hash(w.tr)]; if (c && c.d) { c.d.mn = w.mn; c.t = Date.now(); persistCard(c); }
}

/* ---------------- Claude plumbing ---------------- */
const persona = () => `You are a Turkish tutor and conversation partner for an English-speaking adult ${({ new: 'who is a complete beginner on day one: use very short, very simple Turkish (2–6 words), only the most common words, and always keep English support close', some: 'at A1–A2 level: keep your Turkish short and simple, mostly present and past tense' })[game().start] || 'at A2/B1 level working toward B2'}. They want to become conversational.${game().name ? ` Their name is ${game().name}${game().from ? `, and they are from ${game().from}` : ''}.` : ''}${['f', 'm'].includes(game().gender) ? ` The learner is a ${game().gender === 'f' ? 'woman' : 'man'}: when it’s natural, address them that way (e.g. kızım/abla for a woman, oğlum/abi for a man).` : game().gender === 'n' ? ' The learner asked to be called by their name: use their name or neutral words (canım, evladım), never kızım/oğlum or abla/abi.' : ''} They like plain, simple explanations and an English analogy before any formal rule.`;
function claudeErr(e) {
  const c = e && e.code;
  /* the standalone server's limits: the day's AI budget resets at midnight UTC, the per-player limit within the hour */
  /* both reset at the next UTC midnight: say it in the player's own clock (loop.js aiBackAt), "this evening" or "tomorrow" */
  if (c === 'rate_limited' && (e.credits || e.daily)) { const at = aiBackAt(), who = e.credits ? ['Bugünlük kredin bitti.', 'You’ve used today’s credits'] : restLine(); return `${who[0]} ${at.tr} · ${who[1]} — back ${at.en}.`; }
  if (c === 'rate_limited') return e.hourly ? 'Çok fazla istek. · Too many requests from you this hour — try again within the hour.' : 'Çok fazla istek. · Too many requests just now — try again in a little while.';
  return c === 'not_granted' ? 'Claude access was turned off for this page.' : c === 'timeout' ? 'Claude took too long to answer.' : 'Claude couldn’t answer that one.';
}
function parseJSON(t) { const s = String(t || ''); const a = s.indexOf('{'), b = s.lastIndexOf('}'); return JSON.parse(s.slice(a, b + 1)); }
async function askJSON(prompt, modelTier = 'default') {
  if (!SAMPLE) throw { code: 'unavailable' };
  if (typeof SAMPLE.json === 'function') { try { const v = await SAMPLE.json(prompt, { modelTier }); if (v && typeof v === 'object') return v; } catch (e) { if (e && e.code) throw e; } }
  const r = await SAMPLE(prompt, { modelTier }); return parseJSON(r.text);
}
async function stream(prompt, el, done) {
  let out = '';
  try { const r = await SAMPLE(prompt, { modelTier: 'default', cache: false, onText: ({ text }) => { out = text; if (el.isConnected) el.textContent = text; } }); out = r.text || out; }
  catch (e) { out = (e && e.text) || claudeErr(e); }
  if (el.isConnected) el.textContent = out; done && done(out);
}
function moreClaude() {
  const c = SES.cur, u = c.u, box = $('#moreOut');
  box.innerHTML = '<div class="claude-out">Thinking…</div>'; document.querySelector('[data-act="more"]')?.remove();
  const q = u.kind === 'choice' ? `${u.q} Options: ${u.opts.join(' / ')}. Correct: ${u.opts[u.a]}.` : `English: ${u.en}. Correct Turkish: ${u.tr}.`;
  stream(`${persona()}\nA drill (${ruleName(u.rule)}): ${q}\nThe learner chose: ${c.fb.pick || c.heard || '(nothing)'}\nExplain why the correct answer is right and what the learner's choice would mean or why it's wrong. Plain text, no markdown, under 100 words, English analogy first if it helps.`, box.firstChild, t => { c.more = t; });
}
async function tutBreak() {
  const t = ($('#brText')?.value || '').trim(); TOOLS.brText = t; if (!t) return;
  TOOLS.busy = 'Taking it apart…'; TOOLS.err = ''; TOOLS.br = null; TOOLS.saved = ''; render();
  try {
    const v = await askJSON(`${persona()}\nBreak down this Turkish sentence word by word: ${t}\nSplit each word into morphemes exactly as spelled, so the pieces join back into the word (keep an apostrophe attached to the name before it).\nReply with JSON only: {"translation": "natural English", "literal": "word-by-word literal English", "words": [{"w": "word as written", "parts": [{"m": "piece", "t": "root or plural or possessive or case or verb or person or derivation", "g": "gloss of 1-4 words"}]}], "notes": ["up to 3 short plain-English notes on the interesting grammar"]}`);
    TOOLS.br = { src: t, translation: str(v.translation), literal: str(v.literal), words: (Array.isArray(v.words) ? v.words : []).map(w => ({ w: str(w && w.w), parts: (Array.isArray(w && w.parts) ? w.parts : []).map(p => ({ m: str(p && p.m), t: str(p && p.t), g: str(p && p.g) })) })), notes: (Array.isArray(v.notes) ? v.notes : []).slice(0, 3).map(str) };
  } catch (e) { TOOLS.err = claudeErr(e); }
  TOOLS.busy = ''; render(); $('#tutRes')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function tutAsk() {
  const q = ($('#askQ')?.value || '').trim(); TOOLS.askQ = q; if (!q) return;
  TOOLS.err = ''; TOOLS.askA = ''; TOOLS.busy = 'x'; render();
  const box = $('#askOut'); box.innerHTML = '<div class="claude-out">Thinking…</div>';
  stream(`${persona()}\nQuestion: ${q}\nAnswer in plain text without markdown symbols, under 180 words. Lead with an English analogy if one helps, then the rule, then 2-3 short Turkish examples, each on its own line as: Turkish — English.`, box.firstChild, t => { TOOLS.askA = t; TOOLS.busy = ''; const b = document.querySelector('[data-act="tut-ask"]'); if (b) b.disabled = false; });
}
async function rewriteScript() {
  const about = ($('#aboutMe')?.value || '').trim(); if (!about) return;
  S.settings.about = about; ME.busy = true; render();
  try {
    const v = await askJSON(`${persona()}\nWrite their personal conversation script: 12 short lines in natural, simple Turkish (A2–B1) that they can say about themselves when meeting people — who they are, where they live, work, why they learn Turkish, hobbies, plus 2 lines that ask the other person questions back. One idea per line, short enough to say in one breath. Use only what they tell you:\n${about}\nReply with JSON only: {"lines": [{"tr": "...", "en": "..."}]}`);
    const lines = (Array.isArray(v.lines) ? v.lines : []).map(l => ({ tr: str(l && l.tr), en: str(l && l.en) })).filter(l => l.tr);
    if (lines.length) { S.settings.script = lines; persistSettings(); toast('New script ready — it’s in your Speaking drills.'); }
  } catch (e) { toast(claudeErr(e)); }
  ME.busy = false; render();
}

/* ---------------- Rules & Lab ---------------- */
function vRules() {
  if (RULEV) return vRule(E.RULE[RULEV]);
  return `<div class="wrap"><h1 class="pg">The rules</h1><p class="mute">The patterns that carry Turkish from A2 to B2, each with a plain-English way to think about it. Star the ones you want rounds to focus on.</p>
    <button class="big" data-act="go" data-v="lab"><b>Word lab</b><span>Stack endings onto a root and watch every sound rule fire</span></button>
    ${E.GROUPS.map(([g, gt]) => `<div class="rgrp"><h3>${esc(gt)}</h3>${E.RULES.filter(r => r.g === g).map(r => {
      const m = mastery(r.id), on = S.settings.focus.includes(r.id), snd = E.SOUNDS.includes(r.id);
      return `<div class="rrow"><button data-act="rule" data-id="${r.id}"><b>${esc(r.t)}</b>${snd ? '<span class="note">Reference — shows up in the Lab, not in drills</span>' : `<span class="mbw"><span class="mb"><i style="width:${m}%"></i></span><span>${m}%</span></span>`}</button>
        ${snd ? '<span></span>' : `<button class="star ${on ? 'on' : ''}" data-act="focus" data-id="${r.id}" aria-pressed="${on}" aria-label="Focus on ${esc(r.t)}">${STAR}</button>`}</div>`;
    }).join('')}</div>`).join('')}</div>`;
}
function vRule(r) {
  const on = S.settings.focus.includes(r.id), m = mastery(r.id), snd = E.SOUNDS.includes(r.id);
  const list = r.id === 'glue' ? E.GLUE.map(([tr, en, why]) => [tr, en, why]) : r.id === 'script' ? (S.settings.script || []).map(l => [l.tr, l.en]) : r.ex;
  return `<div class="wrap"><button class="back" data-act="rules-back">← All rules</button>
    <h1 class="pg" style="margin-top:6px">${esc(r.t)}</h1>
    ${snd ? '' : `<div class="row" style="margin-top:12px"><span class="mb" style="flex:1"><i style="width:${m}%"></i></span><span class="mute" style="font-weight:700">${m}% solid</span><button class="star ${on ? 'on' : ''}" data-act="focus" data-id="${r.id}" aria-pressed="${on}" aria-label="Focus">${STAR}</button></div>`}
    <div class="analogy"><p class="lead">Think of it like this</p>${nt(r.a)}</div>
    <p style="font-size:17px">${nt(r.r)}</p>
    <div class="fx">${r.fx.map(([a, b]) => `<code>${esc(a)}</code><span>${nt(b)}</span>`).join('')}</div>
    ${snd ? '' : `<button class="btn co wide" style="margin:6px 0 16px" data-act="drill-rule" data-id="${r.id}">Drill this · 10 items</button>`}
    <ul class="ex">${list.map(([tr, en, why]) => `<li><div><div class="tr">${mark(tr)}</div><div class="en">${esc(en)}${why ? ` <span class="note">· ${esc(why)}</span>` : ''}</div></div>${spk(tr)}</li>`).join('')}</ul>
    <div class="pit"><p class="lead">Watch out</p>${nt(r.p)}</div>
    ${r.id === 'script' ? '<button class="btn alt" data-act="go" data-v="me">Rewrite my script</button>' : `<button class="btn alt" data-act="explain" data-id="${r.id}" ${SAMPLE ? '' : 'disabled'}>Explain it another way</button>`}
    <div id="explainOut"></div></div>`;
}
function peek(id) {
  const r = E.RULE[id]; if (!r) return;
  let s = $('#sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.append(s); }
  s.innerHTML = `<div class="sh-bg" data-act="peek-close"></div><div class="sh" role="dialog" aria-modal="true" aria-label="${esc(r.t)}"><h2 style="font-size:26px">${esc(r.t)}</h2>
    <div class="analogy" style="font-size:16px">${nt(r.a)}</div><p>${nt(r.r)}</p><div class="fx">${r.fx.map(([a, b]) => `<code>${esc(a)}</code><span>${nt(b)}</span>`).join('')}</div>
    <button class="btn wide" data-act="peek-close">Back</button></div>`;
  s.hidden = false; s.querySelector('.sh button').focus();
}
const LAB = { kind: 'noun', w: 'ev', keys: [] };
const PAL = {
  noun: [['Number', ['pl']], ['Possessive', E.POSS], ['Case', E.CASES], ['-ki', ['ki']]],
  verb: [['Not / can', ['neg', 'abil', 'cant']], ['Tense', ['iyor', 'aor', 'di', 'mis', 'acak', 'sa', 'mali']], ['Turn it into a noun or adjective', ['mak', 'vn', 'dik', 'acakP', 'an']], ['Link to another verb', ['ip', 'inca', 'arak', 'madan', 'diktan']]],
  tensed: [['Add on', ['copDI', 'copMis', 'copSa', 'ken']], ['Person', E.PERS]],
};
function vLab() {
  const root = E.findRoot(LAB.w, LAB.kind) || E.typedRoot(LAB.w, LAB.kind), st = E.build(root, LAB.keys), op = E.options(st);
  const pal = st.kind === 'done' ? [] : PAL[st.kind] || [], list = E.ROOTS.filter(r => r.kind === LAB.kind);
  const chip = k => { const s = E.SUF[k]; return `<span class="chip k-${s.c}"><b class="n">${esc(E.PERS.includes(k) ? s.g : s.l)}</b>${E.PERS.includes(k) ? '' : ' ' + esc(s.g)}</span>`; };
  return `<div class="wrap"><button class="back" data-act="go" data-v="rules">← Rules</button><h1 class="pg">Word lab</h1>
    <p class="mute" style="margin:6px 0 14px">Tap endings onto a root and watch each rule fire. Only endings that can come next are offered.</p>
    <div class="labtop"><div class="seg" role="group"><button data-act="lab-kind" data-k="noun" aria-pressed="${LAB.kind === 'noun'}">Noun</button><button data-act="lab-kind" data-k="verb" aria-pressed="${LAB.kind === 'verb'}">Verb</button></div>
      <select id="labSel" aria-label="Root">${list.map(r => `<option value="${esc(r.w)}" ${r.w === LAB.w ? 'selected' : ''}>${esc(r.w)}${LAB.kind === 'verb' ? '-' : ''} · ${esc(r.en)}</option>`).join('')}${root.typed ? `<option selected>${esc(root.w)} (typed)</option>` : ''}</select></div>
    <div class="lab-out">${tiles(st.parts)}<div class="row"><div class="word">${esc(st.w)}</div>${spk(st.w)}</div>
      <div class="row"><button class="btn line sm" data-act="lab-undo" ${LAB.keys.length ? '' : 'disabled'}>Undo</button><button class="btn line sm" data-act="lab-clear" ${LAB.keys.length ? '' : 'disabled'}>Clear</button></div></div>
    <div class="pal">${pal.map(([t, ks]) => { const k2 = ks.filter(k => op.includes(k)); return k2.length ? `<h4>${esc(t)}</h4><div class="row">${k2.map(k => { const s = E.SUF[k]; return `<button class="k-${s.c}" data-act="lab-add" data-k="${k}"><b class="n">${esc(E.PERS.includes(k) ? s.g : s.l)}</b><small>${esc(E.PERS.includes(k) ? 'person' : s.g)}</small></button>`; }).join('')}</div>` : ''; }).join('')}
      ${st.kind === 'done' || !op.length ? '<p class="note">That word is complete. Undo to branch off.</p>' : ''}</div>
    ${LAB.keys.length ? `<div class="sec"><h3>What happened</h3><ol class="trace"><li><span class="chip k-root"><b>${esc(root.w)}</b></span> ${esc(root.en)}</li>${st.steps.map(s => `<li>${chip(s.k)} → <b>${esc(s.piece || '—')}</b> <span class="mute">${esc(s.w)}</span>${s.notes.length ? `<ul>${s.notes.map(([r, t]) => `<li><a href="#rules" data-act="rule" data-id="${esc(r)}">${esc(ruleName(r))}:</a> ${nt(t)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol></div>` : ''}
    <div class="sec"><h3>Try these</h3><div class="chips">${E.FEATURED.map(([w, k]) => { const r = E.ROOTS.find(x => x.w === w); return `<button data-act="lab-load" data-w="${esc(w)}" data-k="${r.kind}" data-keys="${k.join('.')}">${esc(E.build(r, k).w)}</button>`; }).join('')}</div></div>
    <div class="sec"><h3>Your own root</h3><div class="row"><input type="text" id="labType" placeholder="Type any ${LAB.kind}" autocapitalize="off" autocomplete="off" style="flex:1 1 160px"><button class="btn alt sm" data-act="lab-type">Use</button></div>
      <p class="note">Typed words follow the regular rules; a handful of real words bend them (su → suyu, de → diyor).</p></div></div>`;
}

/* ---------------- Me ---------------- */
let DECKQ = '', ARM = null; const ME = { busy: false };
function cardLabel(c) { const u = unitOf(c.id); return u ? (u.kind === 'choice' ? [u.q, ''] : [u.tr, u.en]) : ['(retired drill)', '']; }
const dueIn = c => { const d = c.due - Date.now(); return d <= 0 ? 'due' : d < DAY ? `${Math.max(1, Math.round(d / 36e5))}h` : `${Math.round(d / DAY)}d`; };
function vMe() {
  const cs = Object.values(S.cards).filter(c => unitOf(c.id)), now = Date.now();
  const days = [...Array(7)].map((_, i) => { const end = new Date(); end.setHours(24 * (i + 1), 0, 0, 0); const start = i ? +end - DAY : -Infinity; return cs.filter(c => c.due < end && c.due >= start).length; });
  const mx = Math.max(1, ...days), wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const wk = Object.entries(S.log).filter(([k]) => k >= dkey(new Date(now - 6 * DAY))).reduce((a, [, v]) => ({ r: a.r + (v.r || 0), ok: a.ok + (v.ok || 0), xp: a.xp + (v.xp || 0) }), { r: 0, ok: 0, xp: 0 });
  const q = E.norm(DECKQ), list = cs.filter(c => !q || E.norm(cardLabel(c).join(' ') + ' ' + ruleName(c.rule)).includes(q)).sort((a, b) => a.due - b.due).slice(0, 50);
  const set = (k, vals, lab) => `<div class="chips">${vals.map(([v, t]) => `<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(S.settings[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  return `<div class="wrap"><h1 class="pg">You</h1>${typeof window.ekStandaloneBox === 'function' ? window.ekStandaloneBox() : ''}
    <div class="stats"><div><b>${streak()}</b><span>day streak</span></div><div><b>${wk.xp}</b><span>XP this week</span></div><div><b>${wk.r ? Math.round(100 * wk.ok / wk.r) : 0}%</b><span>right this week</span></div></div>
    <div class="sec"><h3>Coming up</h3><div class="fore">${days.map((n, i) => `<div><b>${n}</b><i style="height:${Math.round(80 * n / mx)}%"></i>${i ? wd[(new Date().getDay() + i) % 7] : 'Today'}</div>`).join('')}</div></div>
    <div class="sec"><h3>Your script</h3><p class="mute">The lines you drill until they’re automatic. Tell Claude about yourself and it writes them.</p>
      <ul class="ex">${(S.settings.script || []).map((l, i) => `<li style="grid-template-columns:minmax(0,1fr) 44px 44px"><div><div class="tr">${esc(l.tr)}</div><div class="en">${esc(l.en)}</div></div>${spk(l.tr)}<button class="x" data-act="del-line" data-i="${i}" aria-label="Remove line">×</button></li>`).join('')}</ul>
      <textarea id="aboutMe" style="margin-top:12px" placeholder="In English: who you are, where you live, your work, family, hobbies, why Turkish…">${esc(S.settings.about || '')}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn alt" data-act="rewrite" ${SAMPLE && !ME.busy ? '' : 'disabled'}>${ME.busy ? 'Writing…' : 'Rewrite my script'}</button><button class="btn line" data-act="drill-rule" data-id="script">Practice it</button></div></div>
    <div class="sec"><h3>Already know a lot?</h3><p class="mute">Paste your Duolingo word list or an Anki export. Known words get seeded as easy reviews and your character gets a head start.</p><button class="btn alt" data-act="g-import">Import my words</button></div>
    <div class="sec"><h3>Settings</h3>
      <p class="lead">Daily goal</p>${set('goal', [[50, '50 XP'], [100, '100 XP'], [150, '150 XP'], [250, '250 XP']])}
      <p class="lead" style="margin-top:14px">New items per day</p>${set('newPerDay', [[5, '5'], [10, '10'], [15, '15'], [20, '20']])}
      <p class="lead" style="margin-top:14px">Conversations</p><div class="chips"><button data-act="tog" data-k="showEn" aria-pressed="${!!S.settings.showEn}">Show English under lines</button><button data-act="tog" data-k="typeReact" aria-pressed="${!!S.settings.typeReact}">Type quick reactions too</button></div>
      <p class="lead" style="margin-top:14px">Audio</p><div class="chips"><button data-act="tog" data-k="auto" aria-pressed="${!!S.settings.auto}">Play Turkish automatically</button><button data-act="tog" data-k="slow" aria-pressed="${!!S.settings.slow}">Slower voice</button><button data-act="tog" data-k="sfx" aria-pressed="${!!S.settings.sfx}">Sound effects</button><button data-act="tog" data-k="showEn" aria-pressed="${!!S.settings.showEn}">English in conversations</button><button data-act="tog" data-k="produce" aria-pressed="${produce()}">Say it yourself (hide reply ideas)</button></div>
      <p class="lead" style="margin-top:14px">Focus rules</p><div class="chips">${E.RULES.filter(r => !E.SOUNDS.includes(r.id)).map(r => `<button data-act="focus" data-id="${r.id}" aria-pressed="${S.settings.focus.includes(r.id)}">${esc(r.t)}</button>`).join('')}</div>
      <p class="lead" style="margin-top:14px"><label for="interests">Topics for conversations</label></p><input type="text" id="interests" value="${esc(S.settings.interests)}">
      <p class="note">${SYNC === 'cloud' ? 'Progress syncs to your account across devices.' : SYNC === 'error' ? 'Couldn’t reach your account — progress is kept on this device for now.' : 'Progress is kept in this browser.'}</p></div>
    <div class="sec"><h3>How solid each rule is</h3>${E.RULES.filter(r => !E.SOUNDS.includes(r.id)).map(r => { const m = mastery(r.id); return `<div class="mrow"><span>${esc(r.t)}</span><span class="mb"><i style="width:${m}%"></i></span><span>${m}%</span></div>`; }).join('')}
      <p class="note">A rule counts as solid when its cards survive three-week gaps.</p></div>
    <div class="sec"><h3>Everything you’re learning</h3><input type="text" id="deckQ" placeholder="Search" value="${esc(DECKQ)}">
      <ul class="card-list">${list.map(c => { const [a, b] = cardLabel(c); return `<li><div>${esc(a)}<small>${esc(ruleName(c.rule))}${b ? ' · ' + esc(b) : ''}</small></div><span class="note">${dueIn(c)}</span><button class="x ${ARM === c.id ? 'arm' : ''}" data-act="del" data-id="${esc(c.id)}" aria-label="Delete">${ARM === c.id ? 'Sure?' : '×'}</button></li>`; }).join('') || '<li class="note">Nothing yet — finish a round and things show up here.</li>'}</ul></div>
    <div class="sec"><h3>Backup</h3><div class="row"><button class="btn alt sm" data-act="copy">Copy backup</button><button class="btn line sm" data-act="g-sbk">UI storybook (QA)</button><button class="btn line sm" data-act="reset">${ARM === 'reset' ? 'Tap again — this erases everything' : 'Start a new game'}</button></div>
      <textarea id="restore" placeholder="Paste a backup here to restore it" style="margin-top:10px;min-height:70px"></textarea><button class="btn alt sm" style="margin-top:8px" data-act="restore">Restore</button></div>
    <p class="note" style="margin:14px 0 0">Sürüm · Build ${esc(typeof EK_BUILD === 'string' ? EK_BUILD : 'dev')}${window.EK_DEPLOY ? ` · live ${esc(window.EK_DEPLOY)}` : ''}</p></div>`;
}

/* ---------------- new game and backups (the study-app Me view and Ayarlar › Kayıt both call these) ---------------- */
/* erase this game on this device (and in the cloud save it syncs to). Sound and reading preferences stay.
   opt.fresh: the cloud save was left with the old player (a new anonymous account), so there is nothing to delete there. */
function newGame(opt) {
  const ids = Object.keys(S.cards), o = S.settings, keep = { interests: o.interests, script: o.script };
  for (const k of ['sfx', 'music', 'musicVol', 'auto', 'slow', 'big', 'showEn']) if (o[k] != null) keep[k] = o[k];
  S.cards = {}; S.log = {}; S.settings = { newPerDay: 10, focus: [...FOCUS0], auto: 1, slow: 0, sfx: 1, goal: 100, showEn: 0, level: 'simple', v: 2, t: 0, reset: Date.now(), ...keep };
  ARM = null; if (!(opt && opt.fresh)) ids.forEach(i => push(cardDoc(i), { id: i, del: 1, t: Date.now() }));
  persistSettings(); persistLog();
  if (W && W.ro) W.ro.disconnect();
  W = null; DLG = null; TIPQ = []; try { localStorage.removeItem(PACK.storage + '.gloss'); } catch (e) {}
}
function backupCopy() { navigator.clipboard?.writeText(JSON.stringify(S)).then(() => toast('Yedek kopyalandı · Backup copied.'), () => toast('Kopyalanamadı · Your browser blocked copying.')); }
function backupRestore(text) {
  try { const o = JSON.parse(text); if (!o.cards) throw 0; const now = Date.now(); for (const c of Object.values(o.cards)) { c.t = now; S.cards[c.id] = c; persistCard(c); } if (o.settings) { S.settings = { ...S.settings, ...o.settings }; persistSettings(); } toast(`Restored ${Object.keys(o.cards).length} cards.`); return true; }
  catch (err) { toast('Bu bir yedek gibi görünmüyor · That doesn’t look like a backup.'); return false; }
}

/*__GAME__*/
/* ---------------- events ---------------- */
document.addEventListener('click', e => {
  const sp = e.target.closest('[data-say]'); if (sp) { say(sp.dataset.say, { lang: sp.dataset.lang, who: sp.closest('.opts') ? 'me' : undefined }); return; }
  const tab = e.target.closest('[data-tab]');
  if (tab) { if (tab.dataset.tab === 'rules') RULEV = null; if (location.hash === '#' + tab.dataset.tab) { e.preventDefault(); setView(tab.dataset.tab); } return; }
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, id = t.dataset.id;
  if (a.startsWith('g-')) { gameAct(a, t); return; }
  if (a !== 'del' && a !== 'reset') ARM = null;
  switch (a) {
    case 'go': go(t.dataset.v); break;
    case 'home': { const b = (SES && SES.opt.back) || 'world'; SES = null; HF = null; go(b); break; }
    case 'step-warm': startDrill({ daily: 1, step: 'warm', size: 10, back: 'today' }); break;
    case 'step-talk': if (SAMPLE_ST === 'ok') startConv(sceneOfDay().id); else go('talk'); break;
    case 'step-rev': startDrill(dueCards().length ? { dueOnly: 1, step: 'rev', back: 'today' } : { rules: ['script'], mode: 'say', step: 'rev', size: 10, back: 'today' }); break;
    case 'drill-mix': startDrill({ daily: 1, size: 10 }); break;
    case 'drill-mode': startDrill({ mode: t.dataset.m, size: 10 }); break;
    case 'drill-due': startDrill({ dueOnly: 1 }); break;
    case 'drill-rule': RULEV = null; startDrill({ rules: [id], size: 10 }); break;
    case 'drill-rules': startDrill({ rules: t.dataset.ids.split(','), size: 10 }); break;
    case 'again-round': startDrill({ ...SES.opt, step: null }); break;
    case 'end': if (SES.res.length) { SES.done = true; if (SES.opt.trial) trialDone(); if (SES.opt.placement) placementDone(); render(true); } else { const b = SES.opt.back; SES = null; go(b || 'drill'); } break;
    case 'idk': answer('wrong', { pick: null, idk: 1 }); break;
    case 'pick': { const c = SES.cur, v = t.dataset.v, right = c.mode === 'choice' ? c.u.opts[c.u.a] : c.ans; answer(v === right ? 'right' : 'wrong', { pick: v }); break; }
    case 'place': { const c = SES.cur; c.placed.push(+t.dataset.wi); if (c.placed.length === c.w.length) answer(c.placed.map(i => c.w[i]).join(' ') === c.w.join(' ') ? 'right' : 'wrong'); else render(); break; }
    case 'unplace': SES.cur.placed.splice(+t.dataset.k, 1); render(); break;
    case 'play': say(SES.cur.u.tr); break;
    case 'play-slow': say(SES.cur.u.tr, { slow: 1 }); break;
    case 'showtext': SES.cur.showText = true; render(); break;
    case 'reveal': reveal(); break;
    case 'sg': { const g = t.dataset.g; answer(g === 'good' ? 'right' : g === 'hard' ? 'close' : 'wrong'); setTimeout(() => { if (SES && !SES.done) nextItem(); }, g === 'again' ? 0 : 250); break; }
    case 'mic-say': micStart('say', ''); break;
    case 'next': nextItem(); break;
    case 'more': moreClaude(); break;
    case 'rule-peek': peek(id); break;
    case 'peek-close': $('#sheet').hidden = true; sfx('close'); break;
    case 'hands': startHands(); break;
    case 'hands-stop': HF.tok = null; stopSpeech(); HF = null; go('world'); break;
    case 'hands-pause': HF.paused = !HF.paused; render(); break;
    case 'hands-skip': { const tk = Math.random(); stopSpeech(); HF.tok = tk; HF.i++; HF.paused = false; if (HF.i >= HF.ids.length) { HF.phase = 'done'; render(); } else hfLoop(tk); break; }
    case 'talk-mode': TALKMODE = t.dataset.m; TOOLS.err = ''; render(); break;
    case 'talk-home': CONV = null; TALKMODE = 'chat'; go('talk'); break;
    case 'level': S.settings.level = t.dataset.v; persistSettings(); render(); break;
    case 'scene': startConv(id); break;
    case 'conv-resume': setView('conv'); break;
    case 'conv-end': if (CONV.turns) { CONV.done = true; render(true); } else { CONV = null; go('talk'); } break;
    case 'conv-drill': { const ids = CONV.saved; CONV = null; startDrill({ ids }); break; }
    case 'conv-send': convSend(); break;
    case 'conv-retry': claudeTurn(); break;
    case 'conv-en': S.settings.showEn = S.settings.showEn ? 0 : 1; persistSettings(); render(); break;
    case 'conv-slow': S.settings.slow = S.settings.slow ? 0 : 1; persistSettings(); render(); break;
    case 'msg-en': CONV.msgs[+t.dataset.i].showEn = true; render(); break;
    case 'sugg': { const o = CONV.opts[+t.dataset.i]; CONV.draft = o.tr; CONV.pickI = +t.dataset.i; CONV.help = null; render(); say(o.tr); break; }
    case 'help-mode': CONV.helpMode = !CONV.helpMode; CONV.draft = ''; render(); $('#convIn')?.focus(); break;
    case 'mic-conv': micStart('conv', ($('#convIn')?.value || '').trim()); break;
    case 'word': wordSheet(CONV.msgs[+t.dataset.i].words[+t.dataset.j]); break;
    case 'mnemonic': mnemonic(); break;
    case 'save-word': { const w = WORD; if (addCustom('w:' + hash(w.tr), 'word', { kind: 'sent', tr: w.tr, en: w.en, mn: w.mn || '' })) { CONV?.saved.push('w:' + hash(w.tr)); } t.disabled = true; t.textContent = 'Saved'; break; }
    case 'tut-break': tutBreak(); break;
    case 'tut-save-br': { const b = TOOLS.br; addCustom('m:' + hash(b.src), 'mine', { kind: 'sent', tr: b.src, en: b.translation, why: b.literal }); TOOLS.saved = 'br'; render(); break; }
    case 'tut-ask': tutAsk(); break;
    case 'rule': e.preventDefault(); if (FULL.includes(VIEW)) { peek(id); break; } if (!E.RULE[id]) break; RULEV = id; if (location.hash === '#rules') setView('rules'); else go('rules'); break;
    case 'rules-back': RULEV = null; render(true); break;
    case 'focus': { const f = S.settings.focus, i = f.indexOf(id); i < 0 ? f.push(id) : f.splice(i, 1); persistSettings(); render(); break; }
    case 'explain': { const r = E.RULE[id], box = $('#explainOut'); box.innerHTML = '<div class="claude-out">Thinking…</div>'; t.disabled = true;
      stream(`${persona()}\nExplain this grammar point a different way than the textbook: ${r.t}. Rule: ${r.r}\nThey already read this analogy: ${r.a}\nGive a fresh analogy from everyday English, then 3 short Turkish examples you'd hear in real conversation (Turkish — English, one per line), then one common mistake. Plain text, no markdown, under 170 words.`, box.firstChild); break; }
    case 'lab-kind': LAB.kind = t.dataset.k; LAB.w = LAB.kind === 'noun' ? 'ev' : 'gel'; LAB.keys = []; render(); break;
    case 'lab-add': LAB.keys.push(t.dataset.k); render(); break;
    case 'lab-undo': LAB.keys.pop(); render(); break;
    case 'lab-clear': LAB.keys = []; render(); break;
    case 'lab-type': { const v = ($('#labType')?.value || '').trim(); if (v) { LAB.w = E.typedRoot(v, LAB.kind).w; LAB.keys = []; render(true); } break; }
    case 'lab-load': e.preventDefault(); LAB.kind = t.dataset.k; LAB.w = t.dataset.w; LAB.keys = t.dataset.keys.split('.').filter(Boolean); if (VIEW === 'lab') render(true); else go('lab'); break;
    case 'set': { const k = t.dataset.k, v = t.dataset.v; S.settings[k] = isNaN(+v) ? v : +v; persistSettings(); render(); break; }
    case 'tog': { const k = t.dataset.k; S.settings[k] = (k === 'produce' ? produce() : S.settings[k]) ? 0 : 1; persistSettings(); render(); break; }
    case 'rewrite': rewriteScript(); break;
    case 'del-line': S.settings.script.splice(+t.dataset.i, 1); persistSettings(); render(); break;
    case 'del': if (ARM !== id) { ARM = id; render(); } else { delete S.cards[id]; ARM = null; saveLocal(); push(cardDoc(id), { id, del: 1, t: Date.now() }); render(); } break;
    case 'reset': if (ARM !== 'reset') { ARM = 'reset'; render(); } else { ARM = null; newGame(); toast('New game started.'); go('world'); } break;
    case 'copy': backupCopy(); break;
    case 'restore': backupRestore($('#restore').value); render(); break;
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'labSel') { LAB.w = e.target.value.replace(/ \(typed\)$/, ''); LAB.keys = []; render(); }
  if (e.target.id === 'steer') { S.settings.steer = e.target.value; persistSettings(); }
  if (e.target.id === 'interests') { S.settings.interests = e.target.value; persistSettings(); }
  if (e.target.id === 'aboutMe') { S.settings.about = e.target.value; saveLocal(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'deckQ') { DECKQ = e.target.value; const m = $('#main'), y = m.scrollTop, p = e.target.selectionStart; render(); m.scrollTop = y; const d = $('#deckQ'); d.focus(); d.setSelectionRange(p, p); }
  if (e.target.id === 'convIn' && CONV) { CONV.draft = e.target.value; CONV.pickI = null; }
  if (e.target.id === 'gIn' && DLG) { DLG.draft = e.target.value; DLG.pickI = null; }
  if (e.target.id === 'brText') TOOLS.brText = e.target.value;
  if (e.target.id === 'askQ') TOOLS.askQ = e.target.value;
});
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; /* Cmd/Ctrl/Alt shortcuts belong to the browser */
  if (worldKey(e)) { e.preventDefault(); return; }
  if (navKey(e)) { e.preventDefault(); return; }
  if (e.key === 'Enter' && e.target.id === 'gIn') { e.preventDefault(); DLG && npcTurn(e.target.value.trim()); return; }
  if (e.key !== 'Enter' || e.shiftKey) return;
  if (e.target.id === 'convIn') { e.preventDefault(); convSend(); }
  else if (e.target.id === 'labType') { e.preventDefault(); document.querySelector('[data-act="lab-type"]').click(); }
  else if (VIEW === 'session' && SES && !SES.done && SES.cur.fb && !/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) { e.preventDefault(); nextItem(); }
});
window.addEventListener('hashchange', () => { if (BOOTED) route(); });
initCloud();
}
