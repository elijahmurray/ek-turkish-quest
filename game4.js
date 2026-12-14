/* ================= v6: a real game — story, pouch, energy, wild words, no tabs ================= */
/* ---- story ---- */
const STORY = [
  { id: 'pouch', n: 'ayse', when: () => qDone('q1'), pages: [
    ['n', 'Bir dakika… Bu nazar… Nermin’in nazarı!', 'Wait a minute… This nazar… it’s Nermin’s!'],
    ['n', 'Sen Nermin’in torunusun, değil mi? Gözlerin aynı.', 'You’re Nermin’s grandchild, aren’t you? Same eyes.'],
    ['n', 'Nermin bu köyün masalcısıydı. Bütün kelimeleri bir kitapta toplardı.', 'Nermin was this village’s storyteller. She gathered every word in a book.'],
    ['n', 'Ama o büyük fırtınada kitabın sayfaları uçtu. Kelimeler her yere dağıldı.', 'But in the great storm, the book’s pages flew away. The words scattered everywhere.'],
    ['n', 'Al, bu onun kesesi. Kelimeleri bununla toplardı. Artık senin.', 'Here, this is her pouch. She gathered words with it. Now it’s yours.'],
    ['nar', 'You got <b>Nermin’s pouch</b>! It holds <b>5 wild words</b>. Words hide in tall grass, under rocks, in pots and bushes. Search them, then catch what jumps out.'] ],
    after: () => { const g = game(); g.pouch = Math.max(g.pouch || 0, 5); SPR.clear(); setTimeout(() => tip('pouch'), 600); } },
  { id: 'tame', n: 'hasan', when: () => qDone('q3'), pages: [
    ['n', 'Nermin’in torunu ha? Biz onunla aynı okula giderdik.', 'Nermin’s grandchild, eh? We went to the same school, she and I.'],
    ['n', 'Yakaladığın kelimeler yabani. Onları evcilleştirmen lazım.', 'The words you catch are wild. You need to tame them.'],
    ['n', 'Buraya gel, çayını iç, birlikte çalışalım. Evcil kelimeler kesede yer kaplamaz.', 'Come here, drink your tea, and we’ll practice together. Tame words don’t take up space in the pouch.'],
    ['nar', 'Train with Hasan Amca to <b>tame</b> wild words and free up pouch space. His tea also restores your <b>energy</b>.'] ] },
  { id: 'selim', n: 'muhtar', when: () => qDone('q7'), pages: [
    ['n', 'Bir şey daha… Nermin Hanım’ın kardeşi İstanbul’da yaşıyor. Adı Selim.', 'One more thing… Nermin Hanım’s brother lives in Istanbul. His name is Selim.'],
    ['n', 'Fırtınadan beri o kitabın haberini bekliyor. Kelimeleri toplarsan, kitabı ona götür.', 'Ever since the storm he’s been waiting for news of that book. If you gather the words, take the book to him.'],
    ['nar', 'New goal: restore <b>Nermin’s Book of Words</b> and bring it to <b>Selim</b> in Istanbul.'] ] },
  { id: 'necati', n: 'necati', when: () => qDone('l6') && CURMAP === 'liman', after: () => setTimeout(() => { if (!DLG) { DLG = { kind: 'chapter2' }; dlgRender(); } }, 450), pages: [
    ['n', 'Nermin… Gençken bu vapurla İstanbul’a giderdi. Elinde hep o kitap.', 'Nermin… When she was young, she rode this ferry to Istanbul. Always with that book in her hands.'],
    ['n', 'Selim Bey’e selamımı söyle. Yarın sabah yedide, unutma!', 'Give Selim Bey my regards. Tomorrow at seven, don’t forget!'] ] },
];
function storyNext() { const g = game(), seen = g.seen || {}; return STORY.find(b => !seen[b.id] && b.when()) || null; }
function dlgCut(D) {
  const b = D.b, p = b.pages[D.i], n = NPC[b.n], last = D.i === b.pages.length - 1;
  const btn = `<div class="row end"><button class="btn co" data-act="g-cut">${last ? 'Tamam ▶' : 'Devam ▶'}</button></div>`;
  if (p[0] === 'nar') return `<div class="plate solo">${sparkIcon()}</div><p class="story">${p[1]}</p>${btn}`;
  return `${dhead(n)}${line(p[1], p[2], !!S.settings.showEn)}${btn}`;
}

/* ---- energy ---- */
const EMAX = 5;
function energy() { const g = game(); if (g.enDay !== dkey()) { g.enDay = dkey(); g.en = EMAX; g.rest = {}; persistGame(); } return g.en; }
function spendEnergy(n) { energy(); const g = game(); g.en = Math.max(0, g.en - n); persistGame(); hud(); if (g.en <= 2) tip('energy'); }
function restEnergy(id, n) { energy(); const g = game(); g.rest = g.rest || {}; if (g.rest[id]) return false; g.rest[id] = 1; g.en = Math.min(EMAX, g.en + n); persistGame(); hud(); return true; }
const REST = { hasan: ['Bir çay iç', 'Have a tea', 3], nuri: ['Bir çay iç', 'Have a tea', 3], cem: ['Bir kahve iç', 'Have a coffee', 3], mehmet: ['Sıcak börek ye', 'Eat a warm börek', 2], ayse: ['Biraz dinlen', 'Rest a little', 2], zeynep: ['Odanda dinlen', 'Rest in your room', 3] };

/* ---- pouch: wild vs tame ---- */
const pouchCap = () => game().pouch || 0;
/* taming follows spaced repetition: wild → calm → tame → loyal; a calm word that’s due gets restless again */
const TAME = [['Yabani', 'Wild'], ['Sakin', 'Calm'], ['Evcil', 'Tame'], ['Sadık', 'Loyal']];
function mood(tr) { const c = S.cards['z:' + tr], s = strength(c); return { s, restless: s > 0 && s < 3 && c.due <= Date.now() }; }
const wildWords = () => Object.keys(game().words || {}).filter(tr => { const m = mood(tr); return m.s < 1 || m.restless; });
const restlessWords = () => Object.keys(game().words || {}).filter(tr => mood(tr).restless);
/* only truly wild words take a pouch slot; restless ones are old friends that missed you (calming them is a bonus, never a block) */
const pouchWords = () => Object.keys(game().words || {}).filter(tr => mood(tr).s < 1);
const pouchFull = () => pouchWords().length >= pouchCap();

/* ---- spots and grass ---- */
const SPOTS = [
  { m: 'village', k: 'bush', x: 8, y: 2, w: 'çiçek' }, { m: 'village', k: 'pot', x: 1, y: 6, w: 'su' }, { m: 'village', k: 'rock', x: 20, y: 4, w: 'çam' },
  { m: 'village', k: 'basket', x: 20, y: 12, w: 'domates' }, { m: 'village', k: 'rock', x: 5, y: 23, w: 'kum' }, { m: 'village', k: 'pot', x: 19, y: 21, w: 'zeytin' },
  { m: 'village', k: 'glow', x: 9, y: 10, w: 'keyif', c: () => qDone('q3'), hint: 'after you’ve shared a tea with Hasan Amca' },
  { m: 'village', k: 'glow', x: 15, y: 25, w: 'yakamoz', c: () => level() >= 3, hint: 'by the sea, once you reach Lv 3' },
  { m: 'village', k: 'glow', x: 1, y: 22, w: 'hüzün', c: () => qDone('q6'), hint: 'on the beach, once you know when the bus leaves' },
  { m: 'village', k: 'glow', x: 13, y: 2, w: 'gönül', c: () => Object.keys(game().words || {}).length >= 20, hint: 'when you’ve caught 20 words' },
  { m: 'liman', k: 'basket', x: 12, y: 9, w: 'simit' }, { m: 'liman', k: 'barrel', x: 20, y: 20, w: 'halat' }, { m: 'liman', k: 'barrel', x: 1, y: 20, w: 'gemi' },
  { m: 'liman', k: 'basket', x: 19, y: 15, w: 'çarşı' }, { m: 'liman', k: 'rock', x: 21, y: 19, w: 'fener' },
  { m: 'liman', k: 'glow', x: 20, y: 9, w: 'imbat', c: () => qDone('l3'), hint: 'in Limanlı, once you’ve told Burak about your day' },
  { m: 'liman', k: 'glow', x: 1, y: 17, w: 'gurbet', c: () => Object.keys(game().words || {}).length >= 30, hint: 'in Limanlı, when you’ve caught 30 words' },
];
const GRASS = {
  village: [[6, 9, 2, 3], [7, 12, 1, 1], [13, 9, 2, 3], [15, 9, 1, 1], [11, 19, 3, 1], [11, 20, 2, 1], [2, 2, 4, 1], [4, 1, 2, 1], [19, 8, 2, 1]],
  liman: [[3, 1, 4, 2], [1, 2, 2, 1], [9, 1, 4, 1], [1, 8, 6, 1], [11, 8, 2, 1], [19, 7, 2, 2]],
};
const GPOOL = { village: ['deniz', 'bayrak', 'ışık'], liman: ['martı', 'dalga', 'liman'] };
(function placeSpots() {
  for (const [id, rects] of Object.entries(GRASS)) { const T = MAPS[id].TER; for (const [x, y, w, h] of rects) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if ('gf'.includes(T[j][i])) T[j][i] = 'h'; }
  for (const s of SPOTS) if (s.k !== 'glow') MAPS[s.m].SOLID[s.y][s.x] = true;
})();
const fledToday = tr => (game().fled || {})[tr] === dkey();
const spotAt = (x, y) => SPOTS.find(s => s.m === CURMAP && s.x === x && s.y === y && (s.k !== 'glow' || (!caught(s.w) && !fledToday(s.w) && (!s.c || s.c()))));
const spotLive = s => !caught(s.w) && !fledToday(s.w) && (!s.c || s.c());
function drawSpots(x, cx, cy) {
  const out = [];
  for (const s of SPOTS) {
    if (s.m !== CURMAP) continue;
    const live = spotLive(s), X = s.x * 16 - cx, Y = s.y * 16 - cy;
    if (s.k === 'glow') { if (live) out.push({ y: s.y * 16 - 2, draw: () => drawGlow(x, X, Y, s) }); continue; }
    out.push({ y: s.y * 16 - 1, draw: () => { drawSpotObj(x, X, Y, s.k); if (live && W.pl && Math.abs(W.pl.x - s.x) + Math.abs(W.pl.y - s.y) <= 4 && pouchCap()) { sparkle(x, X, Y); if (!DLG) tip('sparkle'); } } });
  }
  return out;
}
function sparkle(x, X, Y) { const t = (W.t * 4 | 0) % 4; x.fillStyle = '#fff6c9'; [[3, 1], [12, 3], [5, 9], [13, 10]].forEach(([a, b], i) => { if (i === t) { x.fillRect(X + a, Y + b, 1, 3); x.fillRect(X + a - 1, Y + b + 1, 3, 1); } }); }
function drawGlow(x, X, Y, s) {
  const r = 3 + (Math.sin(W.t * 4 + s.x) > 0 ? 1 : 0), cx = X + 8, cy = Y + 6 + Math.round(Math.sin(W.t * 3 + s.y) * 2);
  x.fillStyle = 'rgba(255,211,107,.35)'; x.fillRect(cx - r - 2, cy - 1, 2 * r + 5, 3); x.fillRect(cx - 1, cy - r - 2, 3, 2 * r + 5);
  x.fillStyle = '#ffd36b'; x.fillRect(cx - 2, cy - 2, 5, 5); x.fillStyle = '#fff'; x.fillRect(cx - 1, cy - 1, 2, 2);
}
function drawSpotObj(x, X, Y, k) {
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(X + a, Y + b, w, h); };
  x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 2, Y + 12, 12, 3);
  if (k === 'rock') { R(3, 5, 10, 8, '#8d939c'); R(2, 7, 12, 5, '#8d939c'); R(4, 4, 7, 2, '#a7adb5'); R(4, 6, 3, 2, '#c3c8ce'); R(9, 10, 4, 2, '#6f747c'); R(2, 12, 12, 1, '#5d6168'); }
  if (k === 'pot') { R(5, 2, 6, 2, '#8a4a2a'); R(4, 4, 8, 1, '#b5653a'); R(3, 5, 10, 7, '#c8773f'); R(4, 12, 8, 1, '#8a4a2a'); R(4, 6, 2, 4, '#e09a5e'); R(3, 8, 10, 1, '#8a4a2a'); }
  if (k === 'bush') { R(2, 4, 12, 8, '#3f8a3a'); R(3, 3, 10, 10, '#3f8a3a'); R(4, 4, 5, 3, '#5aa74e'); R(10, 9, 3, 3, '#2f6b2c'); [[4, 8], [9, 5], [7, 10]].forEach(([a, b]) => R(a, b, 2, 2, '#d9465a')); }
  if (k === 'basket') { R(2, 6, 12, 7, '#b88452'); R(2, 6, 12, 1, '#d8a873'); for (let i = 3; i < 14; i += 3) R(i, 7, 1, 6, '#8f623a'); [[3, 3, '#e74c3c'], [7, 2, '#f1c40f'], [10, 4, '#e67e22']].forEach(([a, b, c]) => R(a, b, 4, 4, c)); }
  if (k === 'barrel') { R(3, 2, 10, 11, '#8f623a'); R(2, 4, 12, 7, '#8f623a'); R(2, 4, 12, 1, '#5d4128'); R(2, 10, 12, 1, '#5d4128'); R(4, 3, 2, 9, '#b88452'); R(5, 1, 6, 2, '#6b4a33'); }
}
function drawTallGrass(x, cx, cy) {
  const p = W.pl; if (!p || (TER[p.y] || [])[p.x] !== 'h') return;
  const X = Math.round(p.px) - cx, Y = Math.round(p.py) - cy + 10;
  x.fillStyle = '#3b8a35'; for (let i = 1; i < 16; i += 2) x.fillRect(X + i, Y + (i % 4 ? 1 : 0), 1, 5);
  x.fillStyle = '#58ad4c'; for (let i = 2; i < 16; i += 4) x.fillRect(X + i, Y - 1, 1, 4);
}
function onTile(px, py) {
  const t = (TER[py] || [])[px];
  if (t !== 'h' || !pouchCap() || DLG) return false;
  tip('grass');
  if (energy() <= 0) { if (Math.random() < .15) toast('Çok yorgunsun… Have a tea to get your energy back.'); return false; }
  if (W.grassCD > 0) { W.grassCD--; return false; }
  const pool = (GPOOL[CURMAP] || []).filter(w => !caught(w) && !fledToday(w) && !knownImported(w));
  /* your first words come quickly and are everyday things (duck, apple, dog); the rarer ones once you have a few */
  const first = firstWordsLeft() > 0, easy = pool.filter(w => STARTER.includes(w));
  if (pool.length && Math.random() < (first ? .35 : .1)) { W.grassCD = first ? 2 : 6; startWild(WDX[rnd(easy.length ? easy : pool)], 'grass'); return true; }
  return false;
}
function searchSpot(s) {
  if (s.k === 'glow') return startWild(WDX[s.w], 'glow');
  if (!pouchCap()) { DLG = { kind: 'note', t: 'Nazarın parlıyor…', tx: 'Your nazar glows — but you have nowhere to put a word yet. Maybe Ayşe Teyze can help.' }; dlgRender(); return; }
  if (!spotLive(s)) { showLook(s.k === 'rock' ? 'rock' : s.k === 'pot' ? 'pot2' : s.k === 'bush' ? 'bush2' : s.k === 'basket' ? 'basket' : 'barrel', s.x, s.y); return; }
  if (energy() <= 0) { DLG = { kind: 'note', t: 'Çok yorgunsun', tx: 'You’re out of energy. Have a tea or a börek, or come back tomorrow.' }; dlgRender(); return; }
  spendEnergy(1); startWild(WDX[s.w], 'spot');
}
Object.assign(LOOK, { rock: ['taş', 'rock', '', ''], pot2: ['küp', 'clay pot', '', ''], bush2: ['çalı', 'bush', '', ''], basket: ['sepet', 'basket', '', ''], barrel: ['fıçı', 'barrel', '', ''] });
function startWild(w, src) {
  if (!w) return;
  if (src !== 'review' && caught(w.tr)) return;
  if (src !== 'review' && knownImported(w.tr)) { catchWord(w.tr, src); DLG = { kind: 'wild', w, src, phase: 'caught', knew: 1 }; if (W && W.pl) { W.pl.path = []; W.pl.pend = null; } sfx('ok'); dlgRender(); say(w.tr); return; }
  if (src !== 'review' && pouchFull()) { DLG = { kind: 'wild', w, src, phase: 'full' }; dlgRender(); say(w.tr); return; }
  if (src === 'review' && mood(w.tr).restless) tip('restless');
  DLG = { kind: 'wild', w, src, phase: 'ask', seen: !!(game().seenW || {})[w.tr] };
  if (W && W.pl) { W.pl.path = []; W.pl.pend = null; }
  sfx('wild'); dlgRender();
}
function wildPick(v) {
  const D = DLG; if (!D || D.kind !== 'wild' || D.phase !== 'ask') return;
  D.pick = v;
  if (v === D.w.en) {
    D.got++;
    if (D.got < D.need) { const w = D.w; D.opts = shuffle([w.tr, ...shuffle(WORDS.filter(x => x.tr !== w.tr)).slice(0, 2).map(x => x.tr)]); D.stage2 = 1; D.pick = null; dlgRender(); say(w.tr); return; }
    if (D.src === 'review') { const id = 'z:' + D.w.tr, before = mood(D.w.tr).s; record(id, zUnit(id), 'good'); D.after = mood(D.w.tr).s; D.up = D.after > before; D.phase = 'known'; addXP(8); hud(); } else { catchWord(D.w.tr, D.src); D.phase = 'caught'; adapt(.5); tip('catch'); }
    sfx('ok'); setTimeout(() => sfx('ok'), 150);
  } else { if (D.src === 'review') { const id = 'z:' + D.w.tr; record(id, zUnit(id), 'again'); } D.phase = 'fled'; spendEnergy(1); sfx('no'); adapt(-.5); }
  dlgRender(); hud();
}
function wildPick2(v) { const D = DLG; if (v === D.w.tr) { D.stage2 = 0; D.got = D.need - 1; wildPick(D.w.en); } else { D.phase = 'fled'; spendEnergy(1); sfx('no'); dlgRender(); hud(); } }
/* catching = recall: you see the English and type the Turkish; a miss shows you the word, then it escapes until tomorrow */
function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
function wildType(v) {
  const D = DLG; if (!D || D.kind !== 'wild' || D.phase !== 'ask') return; v = (v || '').trim(); if (!v) return;
  const a = E.loose(v), b = E.loose(D.w.tr), dist = lev(a, b), ok = a === b || (b.length >= 5 && dist <= 1);
  D.tried = v; D.typo = ok && a !== b;
  if (ok) {
    if (D.src === 'review') { const id = 'z:' + D.w.tr, before = mood(D.w.tr).s; record(id, zUnit(id), 'good'); D.after = mood(D.w.tr).s; D.up = D.after > before; D.phase = 'known'; addXP(8); hud(); sfx('calm'); }
    else { catchWord(D.w.tr, D.src); D.phase = 'caught'; adapt(.5); tip('catch'); }
    say(D.w.tr);
  } else { D.close = dist <= 2 && b.length >= 4; wildMiss(D, true); }
  dlgRender(); hud();
}
function wildMiss(D, guessed) {
  const g = game(), tr = D.w.tr;
  if (D.src === 'review') { const id = 'z:' + tr; record(id, zUnit(id), 'again'); }
  else { g.fled = g.fled || {}; g.fled[tr] = dkey(); g.seenW = g.seenW || {}; g.seenW[tr] = 1; addCustom('n:' + tr, 'word', { kind: 'sent', tr, en: D.w.en, why: 'Seen in the wild — type it next time to catch it.' }); }
  if (guessed) spendEnergy(1);
  adapt(-.5); persistGame(); D.phase = guessed ? 'fled' : 'idk'; sfx('flee'); say(tr);
}
function dlgWild(D) {
  const w = D.w, title = D.src === 'review' ? (mood(w.tr).s < 1 ? 'Yabani kelimen kaçmak istiyor!' : 'Kelimen seni özledi!') : w.r === 3 ? 'Efsanevi bir kelime!' : w.r === 2 ? 'Nadir bir kelime!' : 'Yabani bir kelime!';
  const card = `<div class="wcard r${w.r}"><div class="cw">${esc(w.tr)}</div>${spk(w.tr)}</div>`;
  if (D.phase === 'full') return `<div class="plate solo">Kesen dolu!</div>${card}<p class="story">Your pouch is full of wild words (${pouchWords().length}/${pouchCap()}). Calm them by practicing at ${esc(trainerPlace())} — or open your bag (☰) → Nazar — to make room. This one will still be here.</p><div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  const blanks = `<div class="wcard hide r${w.r}"><div class="blk">${[...w.tr].map(c => c === ' ' ? '<i class="sp"></i>' : '<i></i>').join('')}</div></div>`;
  const reveal = `<div class="wcard r${w.r}"><div><div class="cw">${esc(w.tr)}</div><small class="cwe">${esc(w.en)} <span class="pos">noun</span></small></div>${spk(w.tr)}</div>`;
  /* a brand-new player meets a word before being asked for it: see it, hear it, then pick it out of two */
  if (D.phase === 'ask' && D.src !== 'review' && !D.seen && ((typeof isNewbie === 'function' && isNewbie()) || firstWordsLeft() > 0)) {
    if (!D.two) { const others = (typeof myWords === 'function' ? myWords() : []).map(x => x.tr).filter(t => t && t !== w.tr); D.two = shuffle([w.tr, others[Math.floor(Math.random() * others.length)] || 'kapı']); setTimeout(() => say(w.tr), 80); }
    return `<div class="plate solo">${title}</div><p class="note" style="text-align:center;margin:4px 0 0">Bak! · Look — a new word.</p>${reveal}<p class="wq">Hangisi <b>“${esc(w.en)}”</b>? <span class="pos">Which one is it?</span></p><div class="opts">${D.two.map(t => `<button data-act="g-wsay" data-v="${esc(t)}"><b>${esc(t)}</b></button>`).join('')}</div>`;
  }
  if (D.phase === 'ask') return `<div class="plate solo">${title}</div>${D.src === 'review' ? '<p class="note" style="text-align:center;margin:4px 0 0">Seni özledi · One of yours missed you — calm it for +8 XP.</p>' : ''}${blanks}<p class="wq">How do you say <b>“${esc(w.en)}”</b>? <span class="pos">noun</span></p>${D.seen ? '<p class="note" style="text-align:center;margin:0 0 4px">You’ve seen this one before.</p>' : ''}<div class="inrow"><input type="text" id="gWi" placeholder="Type it in Turkish" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="send" data-act="g-wtype" aria-label="Catch">${SEND}</button></div><div class="row wrow"><button class="btn alt" data-act="g-widk">Bilmiyorum</button><button class="btn alt" data-act="g-close">Kaç</button></div>`;
  if (D.phase === 'caught' && D.knew) return `<div class="wtop"><div class="plate solo">Zaten biliyorsun!</div><div class="wgain"><span>+${KNOWN_XP} XP</span></div></div>${reveal}<p class="note" style="text-align:center;margin:4px 0 0">You already know this one — it goes straight in as calm, no pouch slot.</p><div class="row end"><button class="btn co" data-act="g-close">Devam ▶</button></div>`;
  if (D.phase === 'caught') return `<div class="wtop"><div class="plate solo">Yakaladın!</div><div class="wgain"><span>+1 kelime</span><span>+${[0, 10, 25, 60][w.r]} XP</span></div></div>${reveal}${D.typo ? `<p class="note" style="text-align:center;margin:4px 0 0">Close enough — it’s spelled <b>${esc(w.tr)}</b>.</p>` : ''}<div class="row end"><button class="btn co" data-act="g-close">Devam ▶</button></div>`;
  if (D.phase === 'known') { const c = S.cards['z:' + w.tr], days = c ? Math.max(1, Math.round((c.due - Date.now()) / 864e5)) : 1;
    return `<div class="wtop"><div class="plate solo">Sakinleşti!</div><div class="wgain"><span>+8 XP</span></div></div>${reveal}<div class="qd-r"><span>${esc(TAME[D.after][0])} · ${esc(TAME[D.after][1])}</span><span>next check in ${days} day${days > 1 ? 's' : ''}</span></div><p class="note" style="text-align:center;margin:6px 0 0">${D.up ? 'It trusts you more now.' : 'Keep showing you know it and it’ll settle for longer.'}</p><div class="row end"><button class="btn co" data-act="g-close">Devam ▶</button></div>`; }
  const said = D.tried ? `<div class="me1"><span>Sen</span><em><mark class="wx">${esc(D.tried)}</mark></em></div>` : '';
  const after = D.src === 'review' ? 'It’s still restless — it’ll be back soon.' : 'It slipped away. It’ll be back tomorrow — it’s in your practice now, so you’ll be ready.';
  if (D.phase === 'idk') return `<div class="plate solo">Şimdi biliyorsun</div>${reveal}<p class="story" style="text-align:center">${after}</p><div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  return `<div class="wtop"><div class="plate solo">${D.close ? 'Çok yakın!' : 'Kaçtı!'}</div><div class="wgain lost"><span>−1 energy</span></div></div>${said}${reveal}<p class="story" style="text-align:center">${D.close ? 'So close! ' : ''}${after}</p><div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
}
function dlgNote(D) { return `<div class="plate solo">${esc(D.t)}</div><p class="story">${esc(D.tx)}</p><div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`; }

/* ---- training (taming) and the nazar ---- */
function startTraining() { return trainStart();
  closeDlg();
  const wild = shuffle(wildWords()).slice(0, 8), ids = wild.map(w => 'z:' + w);
  const rest = buildQueue({ size: Math.max(4, 10 - ids.length) }).filter(id => !ids.includes(id));
  startDrill({ ids: shuffle([...ids, ...rest]).slice(0, 12), back: 'world', train: wild });
}
function nazarPractice() { return trainStart();
  closeDlg();
  const due = [...wildWords().map(w => 'z:' + w), ...dueCards(null).map(c => c.id)].filter((id, i, a) => a.indexOf(id) === i && unitOf(id)).slice(0, 8);
  if (!due.length) { toast('Nothing to review right now — your nazar is calm.'); return; }
  startDrill({ ids: due, back: 'world' });
}
function trainDone() { const t = SES.opt.train || (SES.ids || []).filter(id => id.startsWith('z:')).map(id => id.slice(2)); if (!t.length) return; game().pendingTame = t.filter(tr => !wildWords().includes(tr)).length; persistGame(); }

/* ---- pause menu ---- */
function dlgPMenu() {
  const g = game(), tiles = [
    ['g-sozdex', 'Kese', `${pouchWords().length}/${pouchCap()} wild${restlessWords().length ? ` · ${restlessWords().length} missed you` : ''} · ${Object.keys(g.words || {}).length} found`],
    ['g-phr', 'Sözlerim', `${(g.phr || []).length} phrases you’ve learned`],
    ['g-book', 'Nermin’in Kitabı', bookTileSub()],
    ['g-stones', 'Ek Taşları', `${runeCount()} stones`],
    ['g-bag', 'Günlük', 'Quests, people, level'],
    ['g-nazar', 'Nazar', 'Review what’s due'],
    ['g-talkp', 'Hayal', 'Practice talks (café, dinner…)'],
    ['g-music', 'Müzik', S.settings.music === 0 ? 'Off · press N' : 'On · press N'],
    ['g-settings', 'Ayarlar', 'Settings & backup'],
    ...(fbOn() ? [['g-fb', 'Geri bildirim', 'Tell us what to fix or keep']] : []),
  ];
  if (g.newPhr) { g.newPhr = 0; persistGame(); setTimeout(hud, 0); } // opening the bag clears the +N badge
  return `<div class="dh"><div class="plate">Çanta<small>Lv ${level()} · ${energy()}/${EMAX} energy</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div><div class="pm">${tiles.map(([a, t, s]) => `<button data-act="${a}"><b>${esc(t)}</b><small>${esc(s)}</small></button>`).join('')}</div>`;
}
function bookHtml() { const all = myWords().length, n = myWords().filter(w => caught(w.tr)).length; return `<h3 class="bh">Nermin’s Book of Words</h3><div class="pcard" style="padding:12px 14px"><b>${n} of ${all} words restored</b><span class="xpb lvlb"><i style="width:${Math.round(100 * n / all)}%"></i></span></div>`; }

/* ---- structured chats: one topic a day per person, then they’re busy ---- */
const CHATS = [
  ['Ask about their family', 'the learner asked about their family and responded to the answer'],
  ['Tell them what you did yesterday', 'the learner described at least one thing they did yesterday, in the past tense'],
  ['Ask them to recommend a place or a dish', 'the learner asked for a recommendation and reacted to it'],
  ['Tell them about your work', 'the learner explained what they do for work in at least one sentence'],
  ['Ask what they did last weekend', 'the learner asked about their weekend and reacted'],
  ['Tell them your plans for tomorrow', 'the learner described a plan for tomorrow (future tense or -AcAk)'],
  ['Ask how long they have lived here', 'the learner asked how long they have lived here (ne zamandır / kaç yıldır) and reacted'],
  ['Compliment something and ask about it', 'the learner complimented something of theirs and asked a question about it'],
];
/* topics that fit the person — a fisherman talks fish, a baker talks bread */
const MYCHATS = {
  ayse: ['Ask how she makes her famous dolma', 'Ask what Nermin was like when they were young', 'Tell her about the place you come from'],
  muhtar: ['Ask what the village needs most', 'Ask how long he has been the muhtar', 'Tell him why you came to Turkey'],
  erol: ['Ask about the busiest day on his route', 'Ask where he would go on holiday', 'Tell him where you would love to travel'],
  mehmet: ['Ask what time he starts baking', 'Ask which bread is his favorite', 'Tell him what you ate for breakfast'],
  hasan: ['Ask how the village has changed over the years', 'Ask how to make good Turkish tea', 'Tell him about your family'],
  huseyin: ['Ask what sells best in his shop', 'Ask what he does on his day off', 'Tell him what you need to buy this week'],
  ali: ['Ask which football team he supports', 'Ask what he wants to be when he grows up', 'Tell him about a sport you like'],
  kemal: ['Ask what he caught today', 'Ask where the best fishing spot is', 'Tell him about the sea or a lake near your home'],
  fadime: ['Ask what she grows in her garden', 'Ask for one of her recipes', 'Tell her about something you cooked recently'],
  yusuf: ['Ask how bees make honey', 'Ask if he has ever been stung', 'Tell him about a food you love'],
};
function chatTopic(id) {
  let h = 0; for (const c of dkey() + id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const mine = MYCHATS[id];
  const [goal, success] = mine ? (g => [g, `the learner did this in Turkish: "${g}", and reacted to the answer`])(mine[h % mine.length]) : CHATS[h % CHATS.length];
  return { id: 'chat:' + id, chat: 1, daily: 1, npc: id, title: 'Sohbet', goal, success, xp: 25, opts: [], win: ['', ''], nudge: ['', ''] };
}
const chatDone = id => { const g = game(); return !!(g.daily && g.daily.k === dkey() && g.daily.done.includes('chat:' + id)); };
