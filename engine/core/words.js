/* ================= v4: careers, words, Ek stones, Tarçın, boss ================= */
const CAREERS = {
  ent: { t: 'Girişimci', en: 'Entrepreneur', blurb: 'Start a company and pitch investors in Istanbul.', goal: 'Pitch investors in Istanbul', look: { shirt: '#3b78d8', pack: '#e8833f' } },
  mus: { t: 'Müzisyen', en: 'Musician', blurb: 'Play your way from village weddings to a stage in Kadıköy.', goal: 'Play a concert in Kadıköy', look: { shirt: '#8e44ad', pack: '#9a6b42', hair: '#3a2418' } },
  chef: { t: 'Aşçı', en: 'Chef', blurb: 'Learn the recipes and open your own meyhane in Istanbul.', goal: 'Open a meyhane in Karaköy', look: { shirt: '#f4f1ea', apron: '#e05a47', pants: '#2f3546' } },
};
const careerLook = c => { const [k, gd] = String(c).split(':'), f = (gd || game().gender) === 'f'; return { ...PLAYER, ...(CAREERS[k] || CAREERS.ent).look, ...(k === 'chef' ? { pack: null } : {}), ...(f ? { long: 1, stache: null } : {}) }; };
// The bag on your back is Nermin's pouch, so only wear it once Ayşe has given it to you.
const myLook = () => { const l = careerLook(game().career || 'ent'); return game().pouch ? l : { ...l, pack: null }; };
const myId = () => 'me-' + (game().career || 'ent') + (game().gender === 'f' ? ':f' : '');
const CAREER_Q4 = { ent: ['Bir teknoloji şirketim var. Yazılım yapıyoruz.', 'I have a tech company. We make software.', 'Vay be! Ben de büyüyünce yazılımcı olmak istiyorum!', 'Wow! I want to be a programmer when I grow up!'],
  mus: ['Müzisyenim! Bağlama ve gitar çalıyorum.', 'I’m a musician! I play bağlama and guitar.', 'Vay be! Bana bir şarkı çalar mısın?', 'Wow! Will you play me a song?'],
  chef: ['Aşçıyım. Türk mutfağını öğreniyorum.', 'I’m a chef. I’m learning Turkish cooking.', 'Vay be! Bana bir şey pişirir misin?', 'Wow! Will you cook me something?'] };
QUESTS.splice(QUESTS.findIndex(q => q.id === 'q6'), 0,
  { id: 'qc_ent', career: 'ent', npc: 'huseyin', after: ['q5'], lv: 2, xp: 100, title: 'İşler nasıl?', goal: 'Ask Hüseyin how business is going, and suggest an idea.', success: 'the learner asked about his business (e.g. İşler nasıl?) and suggested something',
    open: ['Ah, işler bu ara biraz yavaş…', 'Ah, business is a bit slow these days…'], opts: [['İşler nasıl? İnternetten de satabilirsiniz!', 'How’s business? You could sell online too!', 1], ['Geçmiş olsun.', 'Sorry to hear that.', 0], ['Ekmek var mı?', 'Is there bread?', 0]],
    win: ['Vay, iyi fikir! Bana yardım eder misin?', 'Wow, good idea! Will you help me?'], nudge: ['Hıh… Peki sen ne düşünüyorsun?', 'Hmm… So what do you think?'],
    learn: [['İşler nasıl?', 'How’s business?'], ['İnternetten satabilirsiniz.', 'You could sell online.']], words: ['şirket'] },
  { id: 'qc_mus', career: 'mus', npc: 'ali', after: ['q4'], lv: 2, xp: 100, title: 'Doğum günü', goal: 'It’s Ali’s birthday. Wish him a happy birthday and offer to play a song.', success: 'the learner wished him a happy birthday (İyi ki doğdun) and offered a song',
    open: ['Abi, bugün benim doğum günüm!', 'Hey, today’s my birthday!'], opts: [['İyi ki doğdun Ali! Sana bir şarkı çalayım mı?', 'Happy birthday, Ali! Shall I play you a song?', 1], ['Geçmiş olsun!', 'Get well soon!', 0], ['Kaç yaşındasın?', 'How old are you?', 0]],
    win: ['Evet evet! Çal abi!', 'Yes, yes! Play!'], nudge: ['Hadi abi, bir şey söyle!', 'Come on, say something!'],
    learn: [['İyi ki doğdun!', 'Happy birthday! (glad you were born)'], ['Şarkı çalayım mı?', 'Shall I play a song?']], words: ['şarkı'] },
  { id: 'qc_chef', career: 'chef', npc: 'mehmet', after: ['q2'], lv: 2, xp: 100, title: 'Gizli tarif', goal: 'Ask Mehmet Usta for his secret recipe.', success: 'the learner politely asked for his recipe (tarif)',
    open: ['Bu börek köyün en iyisi, biliyor musun?', 'This börek is the best in the village, you know?'], opts: [['Tarifinizi öğrenebilir miyim?', 'May I learn your recipe?', 1], ['Afiyet olsun!', 'Enjoy your meal!', 0], ['Ne kadar?', 'How much?', 0]],
    win: ['Hmm… Sana söyleyeyim ama kimseye söyleme!', 'Hmm… I’ll tell you, but don’t tell anyone!'], nudge: ['Bir şey mi istiyorsun, evladım?', 'Do you want something, son?'],
    learn: [['Tarifinizi öğrenebilir miyim?', 'May I learn your recipe?'], ['Kimseye söyleme!', 'Don’t tell anyone!']], words: ['tarif'] });
const QW = { q1: ['ev'], q2: ['ekmek'], q3: ['çay'], q4: ['iş'], q5: ['telefon'], q6: ['otobüs', 'saat'], q7: ['mektup'], q8: ['bilet'] };
QUESTS.forEach(q => { if (QW[q.id]) q.words = QW[q.id]; });
const Q8 = QUESTS.find(q => q.id === 'q8');
const Q7 = QUESTS.find(q => q.id === 'q7'); Q7.boss = 1;
const Q5 = QUESTS.find(q => q.id === 'q5'); Q5.rune = 'lazim';
const ENCW = { mehmet: 'fırın', ayse: 'börek', hasan: 'sağlık', ali: 'top', huseyin: 'hafta', kemal: 'balık', muhtar: 'misafir', erol: 'kutu' };

/* words */
const Wd = (tr, en, pl, r, ch, o = {}) => ({ tr, en, pl, r, ch, ...o });
const WORDS = [
  Wd('ev', 'house', 'houses', 1, 'C'), Wd('ekmek', 'bread', 'loaves', 1, 'C', { soft: 1 }), Wd('çay', 'tea', 'teas', 1, 'M'), Wd('iş', 'job', 'jobs', 1, 'C'),
  Wd('telefon', 'phone', 'phones', 1, 'C'), Wd('otobüs', 'bus', 'buses', 1, 'C'), Wd('saat', 'clock', 'clocks', 2, 'C'), Wd('mektup', 'letter', 'letters', 2, 'C', { soft: 1 }),
  Wd('bilet', 'ticket', 'tickets', 1, 'C'), Wd('şirket', 'company', 'companies', 2, 'C', { career: 'ent' }), Wd('şarkı', 'song', 'songs', 2, 'C', { career: 'mus' }), Wd('tarif', 'recipe', 'recipes', 2, 'C', { career: 'chef' }),
  Wd('fırın', 'oven', 'ovens', 1, 'C'), Wd('börek', 'pastry', 'pastries', 1, 'C', { soft: 1 }), Wd('sağlık', 'health', '', 1, 'M', { soft: 1 }), Wd('top', 'ball', 'balls', 1, 'C'),
  Wd('hafta', 'week', 'weeks', 1, 'C'), Wd('balık', 'fish', 'fish', 1, 'C', { soft: 1 }), Wd('misafir', 'guest', 'guests', 2, 'C'), Wd('kutu', 'box', 'boxes', 1, 'C'),
  Wd('zeytin', 'olive', 'olives', 1, 'C'), Wd('deniz', 'sea', 'seas', 1, 'C'), Wd('çiçek', 'flower', 'flowers', 1, 'C', { soft: 1 }), Wd('bayrak', 'flag', 'flags', 2, 'C', { soft: 1 }),
  Wd('ışık', 'light', 'lights', 1, 'C', { soft: 1 }), Wd('çam', 'pine', 'pines', 1, 'C'), Wd('su', 'water', '', 1, 'M', { forms: ['su', 'suyum', 'suyu', 'suyumdan'] }), Wd('domates', 'tomato', 'tomatoes', 1, 'C'),
  Wd('kum', 'sand', '', 1, 'M'), Wd('kedi', 'cat', 'cats', 2, 'C'),
  Wd('elma', 'apple', 'apples', 1, 'C'), Wd('ördek', 'duck', 'ducks', 1, 'C', { soft: 1 }), Wd('köpek', 'dog', 'dogs', 1, 'C', { soft: 1 }), Wd('ağaç', 'tree', 'trees', 1, 'C', { soft: 1 }),
  Wd('keyif', 'joy, the pleasure of the moment', '', 3, 'L', { drop: 'keyf' }), Wd('yakamoz', 'moonlight shimmering on the sea', '', 3, 'L'),
  Wd('hüzün', 'a sweet, shared melancholy', '', 3, 'L', { drop: 'hüzn' }), Wd('gönül', 'heart, soul, the seat of feeling', '', 3, 'L', { drop: 'gönl' }),
];
const WDX = Object.fromEntries(WORDS.map(w => [w.tr, w]));
const CHAINS = {
  C: { keys: [[], ['p1s'], ['pl', 'p1p', 'loc'], ['p1s', 'loc', 'ki']], rune: [null, 'possessive', 'cases', 'ki'], en: w => [w.en, 'my ' + w.en, 'in our ' + (w.pl || w.en), 'the one in my ' + w.en] },
  M: { keys: [[], ['p1s'], ['acc'], ['p1s', 'abl']], rune: [null, 'possessive', 'accusative', 'cases'], en: w => [w.en, 'my ' + w.en, `the ${w.en} (as object)`, 'from my ' + w.en] },
  L: { keys: [[], ['p1s'], ['p1s', 'acc'], ['p1p', 'abl']], rune: [null, 'possessive', 'accusative', 'cases'], en: w => [w.en, 'my ' + w.en, `my ${w.en} (as object)`, 'from our ' + w.en] },
};
const wroot = w => E.findRoot(w.tr, 'noun') || { w: w.tr, en: w.en, kind: 'noun', soft: !!w.soft, drop: w.drop };
const wforms = w => w.forms || CHAINS[w.ch].keys.map(k => E.build(wroot(w), k).w);
const myWords = () => WORDS.filter(w => !w.career || w.career === (game().career || 'ent'));
const caught = tr => !!(game().words || {})[tr];
function strength(c) { if (!c || !c.reps) return 0; const i = c.ivl || 0; return i >= 14 ? 3 : i >= 4 ? 2 : i >= 1 ? 1 : 0; }
function runeCap(w) { const r = CHAINS[w.ch].rune; let k = 0; while (k < 3 && hasRune(r[k + 1])) k++; return k; }
const wstage = w => Math.min(strength(S.cards['z:' + w.tr]), runeCap(w));
function zUnit(id) {
  const w = WDX[id.slice(2)]; if (!w) return null;
  const s = wstage(w), f = wforms(w)[s], en = CHAINS[w.ch].en(w)[s];
  return { id, rule: 'word', kind: 'sent', tr: f, en, why: s ? `Evolved form (stage ${s + 1}) of ${w.tr}.` : `${w.tr} — from your words (Kelimelerim).`, mn: (game().mn || {})[w.tr] };
}
function catchWord(tr, src) {
  const w = WDX[tr], g = game(); if (!w || caught(tr)) return null;
  g.words = g.words || {}; g.words[tr] = { t: Date.now(), src };
  addCustom('z:' + tr, 'word', { kind: 'sent', tr: w.tr, en: w.en });
  /* words handed to you (quests, reactions, the cat, story) or that you already know from an import go in calm: no pouch slot */
  const known = knownImported(tr); if (known || !WILD_SRC.includes(src)) giftCalm(tr, known);
  addXP(known ? KNOWN_XP : [0, 10, 25, 60][w.r]); persistGame(); sfx('catch');
  return w;
}

/* Ek stones (grammar runes) */
const RUNES = { glue: 'Sohbet Taşı', possessive: 'İyelik Taşı', cases: 'Hâl Taşı', accusative: 'Belirtme Taşı', ki: 'Ki Taşı', iyor: 'Şimdiki Zaman Taşı', aorist: 'Geniş Zaman Taşı', past: 'Geçmiş Taşı', future: 'Gelecek Taşı', abil: 'Yeterlik Taşı', causative: 'Ettirgen Taşı', lazim: 'Gereklilik Taşı', mak_ma: 'Mastar Taşı', dik: 'Sıfat-Fiil Taşı', an: '-(y)An Taşı', ken_inca: 'Zarf-Fiil Taşı', conditional: 'Şart Taşı' };
const RCOL = { talk: '#f3b742', nouns: '#3d7be0', verbs: '#e0533a', sentences: '#9b59b6' };
const TRIALS = ['glue', 'possessive', 'cases', 'accusative', 'ki', 'iyor', 'aorist', 'mak_ma'];
const hasRune = id => !id || !!(game().runes || {})[id];
const runeCount = () => Object.keys(game().runes || {}).length;
function grantRune(id) { const g = game(); g.runes = g.runes || {}; if (g.runes[id]) return false; g.runes[id] = Date.now(); addXP(50); persistGame(); return true; }
function gem(id, size = 28, own = true) {
  const col = own ? RCOL[E.RULE[id].g] || '#3d7be0' : '#9aa3b5';
  return `<svg class="gem" width="${size}" height="${size}" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path d="M5 1h6l4 4v6l-4 4H5l-4-4V5z" fill="${shade(col, .55)}"/><path d="M5 2h6l3 3v6l-3 3H5l-3-3V5z" fill="${col}"/><path d="M5 3h3v2H5zM4 5h2v3H4z" fill="${shade(col, 1.6)}"/><path d="M10 10h2v2h-2z" fill="${shade(col, .75)}"/></svg>`;
}
function trialDone() {
  const id = SES.opt.trial, ok = SES.res.filter(x => x.g !== 'again').length, need = Math.min(5, SES.res.length);
  SES.trialOk = ok >= need && SES.res.length >= 5;
  if (SES.trialOk && grantRune(id)) game().pendingRune = id;
}
const trialLine = () => SES.trialOk ? `<div class="reward" style="margin-top:14px">${gem(SES.opt.trial, 40)}<b>You earned the ${esc(RUNES[SES.opt.trial])}!</b><span>${esc(ruleName(SES.opt.trial))} is now yours. Words that need it can evolve.</span></div>` : `<p class="note" style="margin-top:12px">Stone trials need 5 of 6 right on the first try. Hasan Amca says: “Bir daha!” — once more!</p>`;
function startTrial(id) { closeDlg(); startDrill({ rules: [id], size: 6, trial: id, back: 'world' }); }

/* orbs */
const ORBS = [
  { w: 'zeytin', x: 19, y: 22 }, { w: 'deniz', x: 5, y: 23 }, { w: 'çiçek', x: 6, y: 5 }, { w: 'bayrak', x: 14, y: 5 }, { w: 'ışık', x: 5, y: 9 },
  { w: 'çam', x: 2, y: 2 }, { w: 'su', x: 13, y: 16 }, { w: 'domates', x: 20, y: 12 }, { w: 'kum', x: 12, y: 23 },
  { w: 'keyif', x: 10, y: 12, c: () => qDone('q3'), hint: 'after you’ve shared a tea' }, { w: 'yakamoz', x: 15, y: 26, c: () => level() >= 3, hint: 'when your nazar is stronger (Lv 3)' },
  { w: 'hüzün', x: 1, y: 23, c: () => qDone('q6'), hint: 'once you know the bus is leaving' }, { w: 'gönül', x: 13, y: 2, c: () => Object.keys(game().words || {}).length >= 20, hint: 'when you’ve caught 20 words' },
];
const orbOpen = o => (o.m || 'village') === CURMAP && !caught(o.w) && (!o.c || o.c());
function drawOrbs(x, cx, cy) {
  for (const o of ORBS) {
    if (!orbOpen(o)) continue;
    const w = WDX[o.w], X = o.x * 16 + 8 - cx, Y = o.y * 16 + 6 - cy + Math.round(Math.sin(W.t * 3 + o.x) * 2);
    const col = ['', '#7fe3d2', '#8fb8ff', '#ffd36b'][w.r], r = 3 + (Math.sin(W.t * 5 + o.y) > 0 ? 1 : 0);
    x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(X - 3, o.y * 16 + 13 - cy, 7, 2);
    x.fillStyle = col + '55'; x.fillRect(X - r - 1, Y - 1, 2 * r + 3, 3); x.fillRect(X - 1, Y - r - 1, 3, 2 * r + 3);
    x.fillStyle = col; x.fillRect(X - 2, Y - 2, 5, 5); x.fillStyle = '#ffffff'; x.fillRect(X - 1, Y - 1, 2, 2);
    if (w.r === 3) { const s = (W.t * 6 | 0) % 4; x.fillStyle = '#fff6c9'; [[-6, -5], [6, -3], [-4, 6], [5, 5]].forEach(([a, b], i) => { if (i === s) x.fillRect(X + a, Y + b, 1, 1); }); }
  }
}
function checkOrb(px, py) {
  const o = ORBS.find(o => o.x === px && o.y === py && orbOpen(o));
  if (!o) return false;
  const w = catchWord(o.w, 'orb'); if (!w) return false;
  DLG = { kind: 'catch', w }; dlgRender(); say(w.tr); return true;
}

/* Tarçın the cat */
const CATROWS = ['...........o..o.', '...........oooo.', '.o.........oeoeo', '.o.........ooWoo', '..o.....ooooooo.', '..oooooooooWWo..', '..oDoooDoooWWo..', '..oooooooooooo..'];
const CATLEG = ['...o.o....o.o...', '....o.o..o.o....'];
const CATC = new Map();
function catSprite(dir, f, sleep) {
  const key = dir + f + (sleep ? 'z' : ''); if (CATC.has(key)) return CATC.get(key);
  const pal = { o: '#e8913a', D: '#c06a22', W: '#fff3e3', e: sleep ? '#c06a22' : '#2b2230' };
  let rows = [...CATROWS, CATLEG[f % 2]]; if (dir === 'left') rows = rows.map(r => [...r].reverse().join(''));
  const G = [...Array(12)].map(() => Array(18).fill(null));
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') G[j + 2][i + 1] = pal[ch]; }));
  const cv = document.createElement('canvas'); cv.width = 18; cv.height = 12; const x = cv.getContext('2d');
  for (let y = 0; y < 12; y++) for (let i = 0; i < 18; i++) { let c = G[y][i]; if (!c) { const n = (G[y + 1] || [])[i] || G[y][i - 1] || G[y][i + 1] || (G[y - 1] || [])[i]; if (n) c = shade(n, .45); } if (c) { x.fillStyle = c; x.fillRect(i, y, 1, 1); } }
  CATC.set(key, cv); return cv;
}
const CATHOME = { x: 6, y: 14 };
function catStep(dt) {
  const g = game(); if (!g.cat || !W) return;
  const c = W.cat || (W.cat = { px: W.pl.px, py: W.pl.py, x: W.pl.x, y: W.pl.y, dir: 'right', anim: 0, trail: [] });
  const tgt = c.trail.length > 1 ? c.trail[0] : null;
  if (tgt) {
    const gx = tgt[0] * 16, gy = tgt[1] * 16, dx = gx - c.px, dy = gy - c.py, d = Math.hypot(dx, dy), sp = 80 * dt;
    if (d <= sp) { c.px = gx; c.py = gy; c.x = tgt[0]; c.y = tgt[1]; c.trail.shift(); } else { c.px += dx / d * sp; c.py += dy / d * sp; if (Math.abs(dx) > .5) c.dir = dx < 0 ? 'left' : 'right'; }
    c.anim += dt; c.moving = true;
  } else c.moving = false;
}
function catTrail(x, y) { if (!W || !W.cat) return; const t = W.cat.trail, l = t[t.length - 1]; if (!l || l[0] !== x || l[1] !== y) t.push([x, y]); if (t.length > 4) t.shift(); }
function drawCat(x, cx, cy) {
  const g = game();
  if (!g.cat) { if (CURMAP !== 'village') return; const X = CATHOME.x * 16 - cx, Y = CATHOME.y * 16 - cy; x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X + 3, Y + 13, 11, 2); x.drawImage(catSprite('right', 0, true), X - 1, Y + 3); if ((W.t * 1.5 | 0) % 3 === 0) { x.fillStyle = '#ffffff'; x.fillRect(X + 13, Y - 2, 2, 1); x.fillRect(X + 15, Y - 5, 3, 1); } return; }
  const c = W.cat; if (!c) return;
  const X = Math.round(c.px) - cx, Y = Math.round(c.py) - cy;
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X + 3, Y + 13, 11, 2);
  x.drawImage(catSprite(c.dir, c.moving ? (c.anim * 8 | 0) % CATLEG.length : 0), X - 1, Y + 3);
}
function nearestOrbHint() {
  const p = W.pl, open = SPOTS.filter(s => s.m === CURMAP && spotLive(s)); if (!open.length) return null;
  const o = open.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], dx = o.x - p.x, dy = o.y - p.y;
  const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? ['doğuda', 'to the east'] : ['batıda', 'to the west']) : (dy > 0 ? ['güneyde', 'to the south'] : ['kuzeyde', 'to the north']);
  return [`Nazarın titriyor… ${dir[0]} bir kelime var!`, `Your nazar is trembling… there’s a word ${dir[1]}!`];
}
const CAT_LINES = [['Miyav. Sıkıldım. Hadi bir şey yapalım.', 'Meow. I’m bored. Let’s do something.'], ['Hasan Amca’nın çayı güzel ama ben süt isterim.', 'Hasan Amca’s tea is nice, but I’d prefer milk.'], ['Köpekler mi? Onlardan korkmam. Pek.', 'Dogs? I’m not afraid of them. Much.'], ['Bir taş daha bulursan sana bir sır söylerim.', 'Find one more stone and I’ll tell you a secret.']];

/* boss: the muhtar's interview */
const BOSS = [
  ['Adınız ne?', 'What’s your name?', ['Memnun oldum.', 'Ben iyiyim.', 'Adınız çok güzel.']],
  ['Nerelisiniz?', 'Where are you from?', ['Çok uzaktan geliyorum.', 'İstanbul’a gidiyorum.', 'Evet, öyleyim.']],
  ['Ne iş yapıyorsunuz?', 'What do you do?', { ent: ['Kendi şirketimi kuruyorum.', 'Müzisyenim, gitar çalarım.', 'İşim yok, teşekkürler.'], mus: ['Müzisyenim, bağlama çalarım.', 'Kendi şirketimi kuruyorum.', 'İşim yok, teşekkürler.'], chef: ['Aşçıyım, yemek yaparım.', 'Müzisyenim, bağlama çalarım.', 'İşim yok, teşekkürler.'] }],
  ['Ne zamandır Türkçe öğreniyorsunuz?', 'How long have you been learning Turkish?', ['İki yıldan fazladır.', 'Yarın başlayacağım.', 'Türkçe çok güzel bir dil.']],
  ['İstanbul’da nerede kalacaksınız?', 'Where will you stay in Istanbul?', ['Bir arkadaşımın evinde kalacağım.', 'Dün orada kaldım.', 'Kalmak istemiyorum.']],
  ['Neden İstanbul’a gitmek istiyorsunuz?', 'Why do you want to go to Istanbul?', { ent: ['Orada bir şirket kurmak istiyorum.', 'İstanbul’dan geldim.', 'Gitmeni istiyorum.'], mus: ['Orada konser vermek istiyorum.', 'İstanbul’dan geldim.', 'Gitmeni istiyorum.'], chef: ['Orada bir restoran açmak istiyorum.', 'İstanbul’dan geldim.', 'Gitmeni istiyorum.'] }],
  ['Köyümüzü beğendiniz mi?', 'Did you like our village?', ['Çok beğendim, herkes çok sıcak.', 'Beğenmeyeceğim.', 'Köyde yaşıyorsunuz.']],
  ['Kahvenizi nasıl içersiniz?', 'How do you take your coffee?', ['Orta şekerli, lütfen.', 'Şimdi kahve içiyorum.', 'Kahveyi seviyorsun.']],
  ['Mektubu ne zaman istiyorsunuz?', 'When do you want the letter?', ['Mümkünse bugün, lütfen.', 'Dün istedim.', 'Mektup yazıyorum.']],
];
function bossStart() {
  const order = shuffle(BOSS.map((_, i) => i));
  DLG = { kind: 'boss', n: NPC.muhtar, q: Q7, order, i: 0, hp: 6, hearts: 3, phase: 'ask' };
  bossAsk();
}
function bossAsk() {
  const D = DLG, b = BOSS[D.order[D.i % D.order.length]], car = game().career || 'ent';
  const a = Array.isArray(b[2]) ? b[2] : b[2][car];
  D.cur = { q: b[0], en: b[1], right: a[0], opts: shuffle(a) }; D.phase = 'ask'; D.pick = null; D.k = (D.k || 0) + 1;
  dlgRender(); say(b[0]);
  clearTimeout(D.timer); const k = D.k; D.timer = setTimeout(() => { if (DLG === D && D.k === k && D.phase === 'ask') bossPick(null); }, 14000);
}
function bossPick(v) {
  const D = DLG; if (D.phase !== 'ask') return; clearTimeout(D.timer);
  D.pick = v; const ok = v === D.cur.right;
  if (ok) { D.hp--; D.phase = 'hit'; sfx('ok'); } else { D.hearts--; D.phase = 'miss'; sfx('no'); }
  dlgRender(); if (!ok) say(D.cur.right);
  setTimeout(() => {
    if (DLG !== D) return;
    if (D.hp <= 0) { const won = grantRune('mak_ma'); questWin(['Tamam, ikna oldum! Mektubunuzu hemen yazıyorum. Yolunuz açık olsun!', 'All right, I’m convinced! I’m writing your letter right away. Safe travels!']); if (won) DLG.rune = 'mak_ma'; dlgRender(); return; }
    if (D.hearts <= 0) { D.phase = 'lost'; addXP(20); dlgRender(); return; }
    D.i++; bossAsk();
  }, ok ? 900 : 1600);
}

/* dialog kinds (dialog() in hooks.js) */
dialog('cut', D => dlgCut(D)); dialog('wild', D => dlgWild(D)); dialog('note', D => dlgNote(D));
dialog('pmenu', () => dlgPMenu()); dialog('imap', () => dlgIMap()); dialog('import', D => dlgImport(D));
const dlgHead2 = n => n ? `<div class="dh">${portrait(n)}<div><b>${esc(n.name)}</b><small>${esc(n.sub)}</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>` : '';
dialog('career', D => {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  return `<p class="lead">Choose your path</p><h2 style="font-size:26px;margin:2px 0 8px">Who are you in Turkey?</h2><p class="note" style="margin:0 0 10px">Hikâyeni biraz değiştirir · It changes some quests and the words you find.</p>
    <div class="careers">${Object.entries(CAREERS).map(([k, c]) => `<button data-act="g-career" data-v="${k}"><canvas class="pt" width="16" height="20" data-npc="me-${k}"></canvas><b>${esc(c.t)}</b><small>${esc(c.en)}</small><span>${esc(c.blurb)}</span></button>`).join('')}</div>`;
});
function dlgCatJoin(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  return `<div class="dh"><canvas class="pt cat" width="18" height="12" data-cat="1"></canvas><div><b>Tarçın</b><small>a ginger street cat</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    <p class="story">The cat opens one eye. Your nazar glows — and somehow you understand her.</p>${line('Miyav! Nazarın parlıyor… Seninle geliyorum. Ben Tarçın.', 'Meow! Your nazar is glowing… I’m coming with you. I’m Tarçın.', showEn)}
    <div class="opts"><button data-act="g-catjoin"><b>Hoş geldin, Tarçın!</b><small>Welcome, Tarçın!</small></button></div>`;
}
dialog('cat', D => {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  const h = nearestOrbHint(), l = rnd(CAT_LINES); return `<div class="dh"><canvas class="pt cat" width="18" height="12" data-cat="1"></canvas><div><b>Tarçın</b><small>your guide</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    ${line(...(h || l), showEn)}<p class="note">Next: ${esc(objective().text)}</p><div class="opts"><button data-act="g-sozdex"><b>Kelimelerim · My words</b><small>${Object.keys(game().words || {}).length}/${myWords().length} caught</small></button><button data-act="g-stones"><b>Ek stones</b><small>${runeCount()} grammar stones</small></button><button data-act="g-close"><b>Hadi gidelim</b><small>Let’s go</small></button></div>`;
});
dialog('catch', D => {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  const w = D.w; return `<div class="catch r${w.r}"><p class="lead">${['', 'Your nazar glows', 'A rare word!', 'A legendary word!'][w.r]}</p><div class="cw">${esc(w.tr)}</div>${spk(w.tr)}<p style="margin:6px 0">${esc(w.en)}</p>
    <p class="note">+${[0, 10, 25, 60][w.r]} XP · it joins your drills. Practice it to tame it, and win Ek stones to make it evolve.</p><div class="row"><button class="btn co" data-act="g-close">Harika!</button><button class="btn alt" data-act="g-sozdex">Word index</button></div></div>`;
});
dialog('bossintro', D => {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  return `${head}${line('Mektup mu? Önce sizi biraz tanımam lazım. Hazır mısınız?', 'A letter? First I need to get to know you a little. Are you ready?', showEn)}
    <p class="note">He’ll ask about you — your name, where you’re from, your work, Nermin, and why Istanbul: everything the village taught you. Wrong answers cost a heart. Win him over — fill his İKNA bar — and he writes your letter.</p><div class="row"><button class="btn co" data-act="g-boss">Hazırım!</button><button class="btn alt" data-act="g-close">Henüz değil <small>Not yet</small></button></div>`;
});
dialog('boss', D => {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  const c = D.cur, bar = `<div class="bossbar"><span>Şüphe</span><i>${[...Array(6)].map((_, i) => `<b class="${i < D.hp ? 'on' : ''}"></b>`).join('')}</i></div><div class="hearts">${[...Array(3)].map((_, i) => `<b class="${i < D.hearts ? 'on' : ''}"></b>`).join('')}</div>`;
    if (D.phase === 'lost') return `${head}${bar}${line('Hmm… Henüz ikna olmadım. Biraz daha çalışın, sonra gelin.', 'Hmm… I’m not convinced yet. Study a bit more, then come back.', showEn)}<div class="row"><button class="btn co" data-act="g-boss">Try again</button><button class="btn alt" data-act="g-train">Train first</button></div>`;
    return `${head}${bar}<div class="timer" ${D.phase === 'ask' ? '' : 'data-off'}><i style="animation-name:${D.k % 2 ? 'tdrain' : 'tdrain2'}"></i></div>${line(c.q, c.en, showEn)}
      <div class="opts">${c.opts.map(o => `<button data-act="g-bpick" data-v="${esc(o)}" class="${D.phase !== 'ask' ? (o === c.right ? 'ok' : o === D.pick ? 'no' : '') : ''} ${D.phase === 'hit' && o === c.right ? 'hit' : ''}" ${D.phase !== 'ask' ? 'disabled' : ''}><b>${esc(o)}</b></button>`).join('')}</div>`;
});
dialog('rune', D => {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  const id = D.id; return `<div class="catch r3">${gem(id, 64)}<p class="lead">Ek stone earned</p><div class="cw" style="font-size:26px">${esc(RUNES[id])}</div><p style="margin:6px 0">${esc(ruleName(id))}</p><p class="note">${esc(E.RULE[id].a)}</p><button class="btn co wide" data-act="g-close">Harika!</button></div>`;
});
function paintCats() { document.querySelectorAll('canvas[data-cat]').forEach(c => { const x = c.getContext('2d'); x.clearRect(0, 0, 18, 12); x.drawImage(catSprite('right', 0), 0, 0); }); }

/* sheets: word index and stones */
function sheet(html) { let s = $('#sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.append(s); } s.innerHTML = `<div class="sh-bg" data-act="peek-close"></div><div class="sh" role="dialog" aria-modal="true">${html}<button class="btn line wide" style="margin-top:16px" data-act="peek-close">Close</button></div>`; s.hidden = false; paintPortraits(); if (VIEW === 'world') sfx('menu'); }
function openSozdex() {
  const ws = myWords(), n = ws.filter(w => caught(w.tr)).length;
  const wl = wildWords();
  sheet(`<h2 style="font-size:28px">Kese</h2><p class="mute" style="margin:2px 0 8px">${pouchWords().length}/${pouchCap()} wild words in your pouch${restlessWords().length ? ` · ${restlessWords().length} missed you (calm them for +XP; they don’t take a slot)` : ''}. Words calm down each time you show you know them — then come back days later to check. Show them often enough and they turn loyal. ${n} of ${ws.length} words of Nermin’s book found.</p>${seenList()}${wl.length ? `<div class="wildl">${wl.map(w => `<span class="${mood(w).s ? 'rs' : ''}">${esc(w)} <i>${mood(w).s ? 'restless' : 'wild'}</i></span>`).join('')}</div>` : ''}
    <div class="dex">${ws.map((w, i) => { const c = caught(w.tr), s = c ? wstage(w) : 0; return `<button class="dx r${w.r} ${c ? '' : 'un'}" data-act="g-word" data-w="${esc(w.tr)}"><small>#${String(i + 1).padStart(2, '0')}</small><b>${c ? esc(wforms(w)[s]) : '? ? ?'}</b><span class="st">${c ? [...Array(4)].map((_, k) => `<i class="${k <= s ? 'on' : ''}"></i>`).join('') : ''}</span>${c ? `<em class="tm t${mood(w.tr).restless ? 'r' : mood(w.tr).s}">${mood(w.tr).restless ? 'Huzursuz' : TAME[mood(w.tr).s][0]}</em>` : ''}</button>`; }).join('')}</div>`);
}
function openWord(tr) {
  const w = WDX[tr], g = game(); if (!caught(tr)) { const o = ORBS.find(o => o.w === tr); sheet(`<h2 style="font-size:26px">? ? ?</h2><p class="mute">Not caught yet.${o && o.hint ? ` Your nazar says it appears ${esc(o.hint)}.` : ''}</p>`); return; }
  const s = wstage(w), forms = wforms(w), ens = CHAINS[w.ch].en(w), rr = CHAINS[w.ch].rune, str = strength(S.cards['z:' + tr]);
  sheet(`<p class="lead">${['', 'Common', 'Rare', 'Legendary'][w.r]} word</p><div class="row" style="flex-wrap:nowrap"><h2 style="font-size:34px;flex:1">${esc(w.tr)}</h2>${spk(w.tr)}</div><p style="margin:2px 0 12px">${esc(w.en)}</p>
    <h3 class="bh">Evolution</h3><ol class="evo">${forms.map((f, k) => { const unlocked = k <= s; const needR = rr[k] && !hasRune(rr[k]), needS = str < k; return `<li class="${unlocked ? 'on' : ''}"><div><b>${unlocked ? esc(f) : '? ? ?'}</b><small>${unlocked ? esc(ens[k]) : needR ? `Needs the ${esc(RUNES[rr[k]])}` : needS ? 'Keep practicing it in drills' : ''}</small></div>${unlocked ? spk(f) : rr[k] ? gem(rr[k], 22, hasRune(rr[k])) : ''}</li>`; }).join('')}</ol>
    <div id="mnOut">${(g.mn || {})[tr] ? `<div class="claude-out">${esc(g.mn[tr])}</div>` : ''}</div>
    <div class="row" style="margin-top:12px"><button class="btn alt" data-act="g-wmn" data-w="${esc(tr)}" ${SAMPLE ? '' : 'disabled'}>Make it stick</button><button class="btn" data-act="g-wdrill">Practice my words</button></div>`);
}
function openStones() {
  const g = game();
  sheet(`<h2 style="font-size:28px">Ek stones</h2><p class="mute" style="margin:2px 0 12px">Every grammar rule is a stone. Win them in stone trials (Hasan Amca in Çamlıköy, Nuri Hoca in Limanlı) — they make your words evolve and open new paths. You have ${runeCount()}.</p><button class="btn alt wide" style="margin-bottom:12px" data-act="g-place-test">Already know some? Test out (~3 min)</button>
    <div class="stones">${Object.keys(RUNES).map(id => { const own = hasRune(id), tri = trialList().includes(id); return `<button class="sto ${own ? 'own' : ''}" data-act="${own ? 'g-peekrule' : tri && qDone('q3') ? 'g-trial' : 'g-peekrule'}" data-id="${id}">${gem(id, 34, own)}<b>${esc(RUNES[id])}</b><small>${own ? esc(ruleName(id)) : tri ? (qDone('q3') ? 'Trial available' : 'Unlocks after tea with Hasan Amca') : 'Found further along the journey'}</small></button>`; }).join('')}</div>`);
}
function openTrials() {
  sheet(`<h2 style="font-size:26px">Stone trials</h2><p class="mute">Six questions on one rule. Get five right on the first try and the stone is yours.</p>
    <div class="stones">${trialList().map(id => `<button class="sto ${hasRune(id) ? 'own' : ''}" data-act="${hasRune(id) ? 'g-peekrule' : 'g-trial'}" data-id="${id}">${gem(id, 34, hasRune(id))}<b>${esc(RUNES[id])}</b><small>${hasRune(id) ? 'Yours' : esc(ruleName(id))}</small></button>`).join('')}</div>`);
}
async function wordMnemonic(tr) {
  const w = WDX[tr], box = $('#mnOut'); if (box) box.innerHTML = '<div class="claude-out">Thinking…</div>';
  let mn;
  try { const v = await askJSON(`Create a keyword mnemonic for the Turkish word "${w.tr}" (${w.en}) for an English speaker. Find an English word or phrase that sounds like it, then one vivid, slightly magical image linking that sound to the meaning. Reply with JSON only: {"sounds_like": "...", "image": "one sentence"}`); mn = `Sounds like “${str(v.sounds_like)}”. ${str(v.image)}`; }
  catch (e) { mn = claudeErr(e); }
  const g = game(); g.mn = g.mn || {}; g.mn[tr] = mn; persistGame();
  if (box && box.isConnected) box.innerHTML = `<div class="claude-out">${esc(mn)}</div>`;
}

/* onboarding: where are you starting from */
const STARTS = {
  new: { t: 'Brand new', d: 'Day one — start from merhaba.', focus: ['glue', 'script', 'possessive', 'iyor'], showEn: 1, slow: 1, npd: 6 },
  some: { t: 'Some basics', d: 'Greetings, numbers, a few hundred words.', focus: ['glue', 'script', 'possessive', 'cases', 'iyor', 'past'], showEn: 1, slow: 0, npd: 8 },
  lots: { t: 'Quite a lot', d: 'Thousands of words, but conversation is still hard.', focus: null, showEn: 0, slow: 0, npd: 10 },
};
function nextSetup() {
  const g = game(); if (DLG || !$('#gwrap') || !g.intro || (W && W.sbk)) return;
  if (hooks.first('nextSetup')) return; /* the book's ending (book.js), the morning card (loop.js) */
  const sb = storyNext();
  // No setup screens: who you are and your level come from the first conversation (game18.js); your path after the first quest.
  if (sb) { DLG = { kind: 'cut', b: sb, i: 0 }; dlgRender(); const p = sb.pages[0]; if (p[0] !== 'nar') say(p[1]); return; } else if (!g.career && qDone('q2b')) DLG = { kind: 'career' }; /* after the bread, back at Ayşe's table: not in the middle of the first visit */ else { tip('move'); return; }
  dlgRender();
}
const qlv = q => game().start === 'lots' && !q.map ? Math.min(q.lv, 3) : q.lv;
const produce = () => S.settings.produce != null ? !!S.settings.produce : tier() >= 1;
const npcLevel = () => LVTXT[tier()] + ' If they seem lost (they ask you to repeat, or answer off-topic), make your next turn simpler.';
function setStart(k) {
  const g = game(), s = S.settings, o = STARTS[k]; g.start = k; s.level = k === 'lots' ? 'natural' : 'simple';
  if (o.focus) s.focus = o.focus.slice();
  s.showEn = o.showEn; s.slow = o.slow; s.newPerDay = o.npd;
  persistGame();
}
const PLACE = ['possessive', 'cases', 'accusative', 'iyor', 'past', 'aorist', 'future', 'abil', 'mak_ma', 'ki', 'lazim', 'conditional', 'dik'];
function startPlacement() {
  if (DLG && DLG.timer) clearTimeout(DLG.timer); DLG = null; const sh = $('#sheet'); if (sh) sh.hidden = true;
  const ok = u => !!u && (u.kind === 'choice' || canMode(u, 'pick')), ids = [];
  PLACE.forEach(r => { let a = pickNew([r], 2, ok); if (a.length < 2) a = [...a, ...shuffle(poolOf(r).filter(id => !a.includes(id) && ok(unitOf(id))))].slice(0, 2); ids.push(...a); });
  if (!ids.length) { toast('Couldn’t build a placement round.'); return; }
  startDrill({ ids, mode: 'pick', placement: 1, back: 'world' });
}
function placementDone() {
  const by = {};
  SES.res.forEach(r => { const u = unitOf(r.id); if (u && RUNES[u.rule]) (by[u.rule] = by[u.rule] || []).push(r.g !== 'again'); });
  const pass = [], miss = [];
  Object.entries(by).forEach(([k, a]) => (a.length >= 2 && a.every(Boolean) ? pass : miss).push(k));
  pass.forEach(k => grantRune(k));
  if (miss.length) S.settings.focus = [...new Set(['glue', 'script', ...miss])].slice(0, 6);
  game().placed = { pass, miss, t: Date.now() }; persistGame();
  SES.place = { pass, miss };
}
const placementLine = () => { const p = SES.place; if (!p) return ''; return `<div class="reward" style="margin-top:14px"><b>${p.pass.length} Ek stone${p.pass.length === 1 ? '' : 's'} earned</b>${p.pass.length ? `<div class="row" style="gap:4px;margin:6px 0">${p.pass.map(k => gem(k, 26)).join('')}</div><span>You already know: ${p.pass.map(k => esc(ruleName(k))).join(', ')}.</span>` : ''}<span>${p.miss.length ? `Training now targets <b>${p.miss.slice(0, 4).map(k => esc(ruleName(k))).join(' · ')}</b>${p.miss.length > 4 ? `, then ${p.miss.length - 4} more` : ''}. Win those stones in the stone trials.` : 'You aced everything. Talk to people — that’s your edge now.'}</span></div>`; };
dialog('start', () => `<p class="lead">Before you set off</p><h2 style="font-size:26px;margin:2px 0 8px">How much Turkish do you know?</h2><p class="note" style="margin:0 0 10px">This sets how villagers talk to you and where training starts. You can change it later.</p>
    <div class="opts">${Object.entries(STARTS).filter(([k]) => !(game().imported && k === 'new')).map(([k, o]) => `<button data-act="g-start" data-v="${k}"><b>${esc(o.t)}</b><small>${esc(o.d)}</small></button>`).join('')}</div>`);
dialog('place', () => `<p class="lead">Skip what you know</p><h2 style="font-size:26px;margin:2px 0 8px">Let’s find your level</h2><p class="note" style="margin:0 0 10px">Two quick ways to start where you actually are. Do one, both, or neither.</p>
    <div class="opts"><button data-act="g-place-test"><b>Test out of grammar</b><small>~3 min, 26 quick taps. Every rule you pass becomes an Ek stone, and training skips it.</small></button>
    <button data-act="g-import"><b>Import my words</b><small>Paste your Duolingo or Anki list. Words you know go straight to review, not lessons.</small></button>
    <button data-act="g-close"><b>Just play</b><small>Start the story now. You can test out later from the Ek stones screen.</small></button></div>`);

function seenList() { const g = game(), s = Object.keys(g.seenW || {}).filter(tr => !caught(tr) && WDX[tr]); return s.length ? `<p class="lead" style="margin:8px 0 4px">Seen — catch these next time</p><div class="wildl">${s.map(tr => `<span>${esc(tr)} <i>${esc(WDX[tr].en)}</i></span>`).join('')}</div>` : ''; }
