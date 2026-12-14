/* ================= battle mode: boss interviews get their own Pokémon-style screen and music ================= */
/* the muhtar only asks what the village taught you: name and home (Ayşe), Nermin (Hasan), work (Ali), tea, the village and Istanbul (asking around) */
const BOSS2 = [
  ['Adınız ne?', 'What’s your name?', ['Benim adım …', 'My name is …'], ['Ben iyiyim.', 'Adınız güzel.']],
  ['Nerelisiniz?', 'Where are you from?', ['Çok uzaktan geliyorum.', 'I come from far away.'], ['Ekmek, lütfen.', 'İstanbul’a gidiyorum.']],
  ['Ne iş yapıyorsunuz?', 'What do you do?', { ent: ['Ben girişimciyim. Bir şirket kuruyorum.', 'I’m an entrepreneur. I’m starting a company.'], mus: ['Ben müzisyenim. Bağlama çalıyorum.', 'I’m a musician. I play the bağlama.'], chef: ['Ben aşçıyım. Türk yemekleri yapıyorum.', 'I’m a chef. I cook Turkish food.'] }, ['Ne iş yapıyorsun?', 'Çay içiyorum.']],
  ['Nermin Hanım sizin neyiniz olur?', 'How are you related to Nermin Hanım?', ['O benim babaannem.', 'She’s my grandmother.'], ['Teşekkürler!', 'Bir çay, lütfen.']],
  ['Çay ister misiniz?', 'Would you like some tea?', ['Çay, lütfen. Şekersiz.', 'Tea, please. No sugar.'], ['Benim adım çay.', 'Ne kadar?']],
  ['Köyümüzü sevdiniz mi?', 'Do you like our village?', ['Köyünüz çok güzel.', 'Your village is very beautiful.'], ['Hayır, teşekkürler.', 'İki ekmek, lütfen.']],
  ['Neden İstanbul’a gitmek istiyorsunuz?', 'Why do you want to go to Istanbul?', ['Çünkü Nermin’in sayfaları orada.', 'Because Nermin’s pages are there.'], ['İstanbul’dan geldim.', 'Ne kadar?']],
];
const bossRight = b => { const car = game().career || 'ent'; return Array.isArray(b[2]) ? b[2] : b[2][car] || b[2].ent; };
/* “Adınız ne?” only once the game knows your name */
const bossSet = () => BOSS2.filter(b => b !== BOSS2[0] || !!game().name);
const bossFocus = () => [...bossSet().map(b => bossRight(b)[0]), ...['q1', 'q3', 'q4', 'q7'].flatMap(id => (teachFor(QMAP[id]) || []).map(x => x[0]))];
/* how hard the fight is: beginners pick with English help, then pick on a timer, then answer in your own words */
const bossMode = () => isNewbie() || tier() === 0 ? 'easy' : tier() >= 2 ? 'type' : 'pick';
let MUSX = null;
function musicSwitch(id) { MUSX = id; if (MUS) { MUS.step = 0; if (AC) MUS.next = Math.max(MUS.next, AC.currentTime + .05); } }
function battleEl() {
  let b = $('#battle'); if (b) return b;
  b = document.createElement('div'); b.id = 'battle'; b.hidden = true; $('#gwrap').append(b); return b;
}
function battleOff() { const b = $('#battle'); if (b) { b.hidden = true; b.innerHTML = ''; } document.body.classList.remove('inbattle'); if (MUSX === 'battle') musicSwitch(null); }
function renderBattle(D) {
  const b = battleEl(), first = b.hidden, c = D.cur || {}, mode = c.pick ? 'pick' : D.mode || bossMode();
  if (first) { b.classList.remove('intro'); void b.offsetWidth; b.classList.add('intro'); document.body.classList.add('inbattle'); musicSwitch('battle'); sfx('wild'); }
  b.hidden = false;
  const conv = Math.round(100 * (D.max - D.hp) / D.max), hearts = [0, 1, 2].map(i => heartIcon(i < D.hearts, 16)).join('');
  let box = '';
  if (D.phase === 'start') box = `<p class="bt-say"><b>${esc(D.n.name)}</b> seni sorguya çekiyor! <span>${esc(D.n.name)} starts the interview — convince him.</span></p><div class="bt-row"><button class="btn co" data-act="g-bgo">Başla ▶</button></div>`;
  else if (D.phase === 'lost') box = `<p class="bt-say">Hmm… Henüz ikna olmadım. <span>I’m not convinced yet. Study a bit more, then come back.</span></p><div class="bt-row"><button class="btn alt" data-act="g-close">Sonra</button><button class="btn alt" data-act="g-train">Practice his questions</button><button class="btn co" data-act="g-boss">Tekrar ▶</button></div>`;
  else if (D.phase === 'won') box = `<p class="bt-say good">İkna oldu! <span>He’s convinced.</span></p>`;
  else if (D.phase === 'victory') box = `<p class="bt-win">Kazandın!</p><p class="bt-say" style="text-align:center">Tamam, ikna oldum! Mektubunuzu hemen yazıyorum. <span>All right, I’m convinced! I’m writing your letter right away.</span></p><div class="bt-loot"><span class="xp">+${D.gain} XP</span><span>${D.left} heart${D.left === 1 ? '' : 's'} left · +${50 * D.left} bonus</span><span>Muhtar’ın mektubu · the letter</span>${D.rune ? `<span>Ek taşı · ${esc(RUNES[D.rune])}</span>` : ''}</div><div class="bt-row"><button class="btn co" data-act="${isFinale(D.q) ? 'g-chapter' : 'g-close'}">Devam ▶</button></div>`; /* the chapter card only if this fight ends the chapter */
  else {
    const q = `<div class="bt-q">${spk(c.q)}<div><b class="trl">${esc(c.q)}</b>${mode === 'easy' ? `<small>${esc(c.en)}</small>` : ''}</div></div>`;
    const timer = mode === 'easy' ? '' : `<div class="timer bt-timer" ${D.phase === 'ask' ? '' : 'data-off'}><i style="animation-name:${D.k % 2 ? 'tdrain' : 'tdrain2'};animation-duration:${mode === 'type' ? 30 : 14}s"></i></div>`;
    const fb = D.phase === 'hit' ? `<p class="bt-fb good">Etkili! <span>He’s more convinced.</span></p>` : D.phase === 'miss' ? `<p class="bt-fb bad">Anlamadım… <span>Better: <b>${esc(c.right)}</b> — ${esc(c.rightEn || '')}</span></p><div class="bt-row"><button class="btn co" data-act="g-bnext">Devam ▶</button></div>` : '';
    const answer = mode === 'type' && D.phase === 'ask'
      ? `<div class="inrow"><input type="text" id="gBt" placeholder="Answer in Turkish" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"><button class="send" data-act="g-btype" aria-label="Answer">${SEND}</button></div>`
      : mode === 'type' ? (D.typed ? `<div class="me1"><span>Sen</span><em>${esc(D.typed)}</em></div>` : '')
        : `<div class="opts bt-opts">${c.opts.map(o => `<button data-act="g-bpick" data-v="${esc(o)}" class="${D.phase !== 'ask' ? (o === c.right ? 'ok' : o === D.pick ? 'no' : '') : ''}" ${D.phase !== 'ask' ? 'disabled' : ''}><b>${esc(o)}</b></button>`).join('')}</div>`;
    box = `${timer}${q}${fb || answer}`;
  }
  b.innerHTML = `<div class="bt-stage ${D.phase === 'hit' ? 'hit' : D.phase === 'miss' ? 'miss' : ''}">
    <div class="bt-card foe"><b>${esc(D.n.name)}</b><div class="bt-hp"><span>İKNA</span><i><b style="width:${conv}%"></b></i></div><small>convinced — fill it to get your letter</small></div>
    <div class="bt-plat foe"></div><canvas class="bt-spr foe" width="80" height="100"></canvas>
    <div class="bt-plat me"></div><canvas class="bt-spr me" width="80" height="100"></canvas>
    <div class="bt-card me"><b>Sen <small style="display:inline;margin:0">· Lv ${level()}</small></b><div class="bt-hearts">${hearts}</div><small>a wrong answer costs a heart</small></div>
  </div><div class="bt-box dbox">${box}</div>`;
  const draw = (cv, id, look, face) => { if (!cv) return; const s = sprite(id, look, face, 0); cv.width = s.width * 5; cv.height = s.height * 5; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, s.width, s.height, 0, 0, cv.width, cv.height); };
  draw(b.querySelector('.bt-spr.foe'), D.n.id, D.n.look, 'down'); draw(b.querySelector('.bt-spr.me'), myId(), myLook(), 'up');
  if (D.phase === 'ask' && mode === 'type') setTimeout(() => { const i = $('#gBt'); if (i) i.focus(); }, 50);
}
/* the fight itself — same rules as before, now with modes */
function bossStart2() {
  const mode = bossMode(), set = bossSet();
  if (DLG && DLG.timer) clearTimeout(DLG.timer);
  DLG = { kind: 'boss', n: NPC.muhtar, q: Q7, set, mode, order: shuffle(set.map((_, i) => i)), i: 0, hp: mode === 'easy' ? 5 : 6, max: mode === 'easy' ? 5 : 6, hearts: 3, phase: 'start' };
  dlgRender();
}
function bossAsk2() {
  const D = DLG, b = D.set[D.order[D.i % D.order.length]], r = bossRight(b);
  D.cur = { q: b[0], en: b[1], right: r[0], rightEn: r[1], opts: shuffle([r[0], ...b[3]]) }; D.phase = 'ask'; D.pick = null; D.typed = ''; D.k = (D.k || 0) + 1;
  dlgRender(); say(b[0]);
  if (D.mode !== 'easy') bossTimer(D, D.mode === 'type' ? 30000 : 14000);
}
/* the answer clock: runs out into a miss, and stops while the tab is hidden */
function bossTimer(D, ms) {
  clearTimeout(D.timer); const k = D.k;
  D.tFn = () => { if (DLG === D && D.k === k && D.phase === 'ask') bossPick2(null); };
  D.tEnd = Date.now() + ms; D.tLeft = null; D.timer = setTimeout(D.tFn, ms);
}
document.addEventListener('visibilitychange', () => {
  const D = DLG; if (!D || D.kind !== 'boss' || !D.tFn) return;
  const bar = document.querySelector('#battle .bt-timer i');
  if (document.hidden) { if (D.phase !== 'ask' || D.tLeft != null) return; clearTimeout(D.timer); D.tLeft = Math.max(0, D.tEnd - Date.now()); if (bar) bar.style.animationPlayState = 'paused'; }
  else if (D.tLeft != null) { const ms = D.tLeft; D.tLeft = null; D.tEnd = Date.now() + ms; if (D.phase === 'ask') D.timer = setTimeout(D.tFn, ms); if (bar) bar.style.animationPlayState = 'running'; }
});
function bossPick2(v) {
  const D = DLG; if (!D || D.kind !== 'boss' || D.phase !== 'ask') return; clearTimeout(D.timer);
  D.pick = v; const ok = v === D.cur.right;
  if (ok) { D.hp--; D.phase = 'hit'; sfx('catch'); } else { D.hearts--; D.phase = 'miss'; sfx('flee'); }
  dlgRender(); if (!ok) { say(D.cur.right); learnPhrases([[D.cur.right, D.cur.rightEn]]); }
  if (!ok) return;
  setTimeout(() => bossNext(D), 1000);
}
/* after a miss you read the right answer, then press Devam when you're ready */
function bossNext(D) {
  {
    if (DLG !== D) return;
    if (D.hp <= 0) {
      /* a boss pays like a boss: the quest, a bonus for every heart left, an Ek stone and the letter */
      const before = game().xp, won = grantRune('mak_ma'), left = D.hearts;
      questWin(['Tamam, ikna oldum! Mektubunuzu hemen yazıyorum. Yolunuz açık olsun!', 'All right, I’m convinced! I’m writing your letter right away. Safe travels!']);
      addXP(50 * left);
      Object.assign(D, { kind: 'boss', phase: 'victory', gain: game().xp - before, left, rune: won ? 'mak_ma' : null });
      DLG = D; dlgRender(); sfx('quest'); setTimeout(() => sfx('level'), 600); return;
    }
    if (D.hearts <= 0) { D.phase = 'lost'; addXP(10); learnPhrases(bossSet().map(b => bossRight(b))); dlgRender(); return; }
    D.i++; bossAsk2();
  }
}
async function bossType(v) {
  const D = DLG; v = (v || '').trim(); if (!D || D.kind !== 'boss' || D.phase !== 'ask' || !v) return;
  D.typed = v; D.phase = 'judging'; clearTimeout(D.timer); dlgRender();
  const j = E.loose(v) === E.loose(D.cur.right) ? { ok: true } : await judgeReply(`The village head is interviewing them before writing a letter of recommendation. He asked: "${D.cur.q}" (${D.cur.en}).`, D.cur.q, D.cur.right, v);
  if (DLG !== D) return; D.phase = 'ask';
  /* the judge couldn't be reached (limit or offline): no heart lost for a rewording, pick from the answers instead */
  if (j.err && !j.ok) { D.cur.pick = 1; D.typed = ''; D.k++; toast('Seçeneklerden seç · AI is unavailable, pick an answer'); dlgRender(); bossTimer(D, 14000); return; }
  bossPick2(j.ok ? D.cur.right : '__miss__');
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'gBt') { e.preventDefault(); bossType(e.target.value); } }, true);

/* battle music: A minor, faster, a little tense — never shrill */
SONGS.battle = { bpm: 132, root: 57, prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], tunes: [[12, 0, 15, 12, 10, 0, 7, 0, 8, 7, 5, 0, 7, 0, 3, 0], [7, 8, 10, 12, 15, 0, 12, 10, 8, 0, 7, 0, 5, 3, 2, 0], [12, 12, 0, 15, 14, 12, 10, 0, 12, 0, 10, 8, 7, 0, 0, 0]], form: [0, 1, 0, 2, -1, 1, 0, 2] };

/* old saves: the bread hand-off and the bus ticket are part of the quests they follow now.
   Runs on the local save at load and again after a cloud save is merged in (app.js afterMerge). */
function migrateSave() {
  const g = game(); if (g.q && !g.m2b) { g.m2b = 1; if (g.q.q2 === 'done') g.q.q2b = 'done'; if (g.q.q7 === 'done') g.q.q8 = 'done'; } /* only saves from before these scenes came back skip them */
  migrateArrived(g); /* g.arrived2 → g.arrived.liman (chapters.js; also runs on every read, since the chapters load after this file) */
  migrationsRun(g); /* g.v and the versioned steps (saves.js) */
}
migrateSave();

/* the player's own name and home in the lines they practise: Ayşe's welcome (q1) and the muhtar's first questions.
   “Where from” uses the engine's ablative on a proper noun: Berlin’den, Paris’ten, New York’tan.
   With no place given, “Çok uzaktan geliyorum” needs no suffix at all. */
const EXONYM = { london: 'Londra', england: 'İngiltere', uk: 'İngiltere', 'united kingdom': 'İngiltere', germany: 'Almanya', deutschland: 'Almanya', france: 'Fransa', spain: 'İspanya', italy: 'İtalya', rome: 'Roma', vienna: 'Viyana', wien: 'Viyana', munich: 'Münih', münchen: 'Münih', cologne: 'Köln', athens: 'Atina', moscow: 'Moskova', warsaw: 'Varşova', prague: 'Prag', brussels: 'Brüksel', lisbon: 'Lizbon', copenhagen: 'Kopenhag', stockholm: 'Stokholm', netherlands: 'Hollanda', holland: 'Hollanda', belgium: 'Belçika', switzerland: 'İsviçre', austria: 'Avusturya', greece: 'Yunanistan', russia: 'Rusya', usa: 'Amerika', 'united states': 'Amerika', america: 'Amerika', us: 'Amerika', canada: 'Kanada', mexico: 'Meksika', brazil: 'Brezilya', japan: 'Japonya', china: 'Çin', india: 'Hindistan', egypt: 'Mısır', ireland: 'İrlanda', scotland: 'İskoçya', wales: 'Galler', poland: 'Polonya', sweden: 'İsveç', norway: 'Norveç', denmark: 'Danimarka', finland: 'Finlandiya', portugal: 'Portekiz', australia: 'Avustralya', 'new zealand': 'Yeni Zelanda', korea: 'Kore', 'south korea': 'Güney Kore', iran: 'İran', israel: 'İsrail', lebanon: 'Lübnan', syria: 'Suriye', iraq: 'Irak', ukraine: 'Ukrayna', hungary: 'Macaristan', romania: 'Romanya', bulgaria: 'Bulgaristan', serbia: 'Sırbistan', croatia: 'Hırvatistan', 'new york city': 'New York', nyc: 'New York' };
const trPlace = p => EXONYM[String(p || '').trim().toLowerCase()] || String(p || '').trim();
function fromAbl(place) {
  const w = trPlace(place); if (!w) return '';
  try { return E.build({ w, en: w, kind: 'noun', proper: 1 }, ['abl']).w.replace(/'/g, '’'); } catch (e) { return ''; }
}
function identityLines() {
  const g = game(), nm = String(g.name || '').trim(), fr = String(g.from || '').trim(), abl = fromAbl(fr);
  const from = abl ? [`${abl} geliyorum.`, `I’m from ${fr}.`] : ['Çok uzaktan geliyorum.', 'I come from far away.'];
  return { nm, from,
    intro: nm ? [`Benim adım ${nm}. ${from[0]}`, `My name is ${nm}. ${from[1]}`] : [`Merhaba! ${from[0]}`, `Hello! ${from[1]}`],
    win: nm ? [`Ne güzel! Hoş geldin ${nm}. Evimiz senin evin.`, `How lovely! Welcome, ${nm}. Our home is your home.`] : ['Ne güzel! Hoş geldin. Evimiz senin evin.', 'How lovely! Welcome. Our home is your home.'],
    name: nm ? [`Benim adım ${nm}.`, `My name is ${nm}.`] : ['Benim adım …', 'My name is …'] };
}
function applyIdentity() {
  const L = identityLines(), q1 = QMAP.q1;
  q1.opts[0] = [L.intro[0], L.intro[1], 1]; q1.win = L.win; q1.learn[1] = L.from;
  BOSS2[0][2] = L.name; BOSS2[1][2] = L.from;
  BOSS[0][2][0] = L.name[0]; BOSS[1][2][0] = L.from[0];
}
applyIdentity();
