/* ================= Tarçın, the village cat: she sits somewhere new each day, takes three days to trust you, then follows you and
   points at words. Nazar-only: a pack activity (defineActivity: tap/Space → onInteract, her dialogs and actions), plus hooks
   for her place, steps and sprite (npcAt, frame, walked, drawSpots, dlg:shown).
   Loaded right after engine/core/words.js, before the chapters' story files (story.js fills CAT_LINES / CATSAY) ================= */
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
const CAT_LINES = [['Miyav. Sıkıldım. Hadi bir şey yapalım.', 'Meow. I’m bored. Let’s do something.'], ['Hasan Amca’nın çayı güzel ama ben süt isterim.', 'Hasan Amca’s tea is nice, but I’d prefer milk.'], ['Köpekler mi? Onlardan korkmam. Pek.', 'Dogs? I’m not afraid of them. Much.'], ['Bir taş daha bulursan sana bir sır söylerim.', 'Find one more stone and I’ll tell you a secret.']];
function dlgCatJoin(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  return `<div class="dh"><canvas class="pt cat" width="18" height="12" data-cat="1"></canvas><div><b>Tarçın</b><small>a ginger street cat</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    <p class="story">The cat opens one eye. Your nazar glows — and somehow you understand her.</p>${line('Miyav! Nazarın parlıyor… Seninle geliyorum. Ben Tarçın.', 'Meow! Your nazar is glowing… I’m coming with you. I’m Tarçın.', showEn)}
    <div class="opts"><button data-act="g-catjoin"><b>Hoş geldin, Tarçın!</b><small>Welcome, Tarçın!</small></button></div>`;
}
function dlgCat(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHead2(n);
  const h = nearestOrbHint(), l = rnd(CAT_LINES); return `<div class="dh"><canvas class="pt cat" width="18" height="12" data-cat="1"></canvas><div><b>Tarçın</b><small>your guide</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    ${line(...(h || l), showEn)}<p class="note">Next: ${esc(objective().text)}</p><div class="opts"><button data-act="g-sozdex"><b>Kelimelerim · My words</b><small>${Object.keys(game().words || {}).length}/${myWords().length} caught</small></button><button data-act="g-stones"><b>Ek stones</b><small>${runeCount()} grammar stones</small></button><button data-act="g-close"><b>Hadi gidelim</b><small>Let’s go</small></button></div>`;
}
function paintCats() { document.querySelectorAll('canvas[data-cat]').forEach(c => { const x = c.getContext('2d'); x.clearRect(0, 0, 18, 12); x.drawImage(catSprite('right', 0), 0, 0); }); }
let CATD = '';
/* Tarçın: a different spot each day, and she takes three days to trust you */
const CATSPOTS = [[6, 14], [12, 20], [9, 9], [20, 16], [24, 8], [32, 16], [3, 19]];
function catPlace() {
  CATD = dkey(); if (game().cat) return;
  const V = MAPS.village, ok = CATSPOTS.filter(([x, y]) => x < (V.w || 22) && !V.SOLID[y][x] && 'gfp'.includes(V.TER[y][x]) && !V.NPCS.some(n => n.x === x && n.y === y));
  const [x, y] = ok[hash(CATD) % ok.length] || [6, 14]; CATHOME.x = x; CATHOME.y = y; CATNPC.x = x; CATNPC.y = y;
}
const CATSAY = [['Pisi pisi, gel!', 'Here kitty, come!'], ['Merhaba, güzel kedi!', 'Hello, pretty cat!'], ['Korkma, gel buraya.', 'Don’t be scared — come here.']];
const CATBAD = [['Git buradan!', 'Go away!'], ['Bir çay, lütfen.', 'A tea, please.'], ['Ne kadar?', 'How much?']];
/* winning the cat over (dlgCatTrust); once she trusts you, her welcome card (dlgCatJoin): the `catjoin` dialog */
function dlgCatTrust(D) {
  if (D.kind !== 'catjoin') return '';
  const g = game(), t = g.catT || 0; if (t >= 3 && !D.res) return '';
  const head = `<div class="dh"><canvas class="pt cat" width="18" height="12" data-cat="1"></canvas><div><b>Kedi</b><small>a ginger street cat · trust ${[0, 1, 2].map(i => heartIcon(i < t)).join('')}</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>`;
  if (D.res) return `${head}${D.res}<div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  if (g.catDay === dkey()) return `${head}${line('Uyuyor. Yarın gel.', 'She’s curled up asleep in the sun. Come back tomorrow.', true)}${catTomorrow()}<div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  const situ = ['A ginger cat watches you from a safe distance. Her tail twitches.', 'The ginger cat is back. She remembers you — and doesn’t run.', 'The cat trots over and sniffs your shoes.'][t];
  const good = CATSAY[t], opts = D.order || (D.order = shuffle([good, CATBAD[t]]));
  const typed = S.settings.typeReact && SAMPLE;
  return `${head}<p class="story">${situ}</p><p class="lead">Ne dersin? · What do you say?</p>${typed ? typedBox(D, 'g-catsay') : `<div class="opts">${opts.map(o => `<button data-act="g-catsay" data-v="${esc(o[0])}"><b>${esc(o[0])}</b></button>`).join('')}</div>`}`;
}
async function catSay(text) {
  const D = DLG, g = game(), t = g.catT || 0, good = CATSAY[t];
  let ok = E.loose(text) === E.loose(good[0]);
  if (!ok && S.settings.typeReact && SAMPLE) { D.busy = 1; dlgRender(); ok = (await judgeReply(`You meet a shy street cat and want her to come closer.`, '', good[0], text)).ok; D.busy = 0; }
  else if (!ok && !CATBAD.some(b => E.loose(b[0]) === E.loose(text))) ok = E.sim ? E.sim(text, good[0]) > .7 : false;
  g.catDay = dkey(); sfx(ok ? 'ok' : 'no');
  if (ok) { g.catT = t + 1; say(good[0]); }
  persistGame();
  if (ok && g.catT >= 3) { DLG = { kind: 'catjoin' }; dlgRender(); say('Miyav!'); return; }
  D.res = ok ? `${line('Sana yavaşça göz kırpıyor. Yarın gel!', `She blinks at you slowly — cat for “I like you” — then pads away. Trust ${g.catT}/3. Come back tomorrow.`, true)}${catTomorrow()}`
    : `${line('Kaçtı! Yarın tekrar dene.', `She flattens her ears and bolts. “${good[0]}” would have worked better. Try again tomorrow.`, true)}${catTomorrow()}`;
  dlgRender();
}
/* ---- the cat: where she'll be tomorrow (her spot is picked from the day, so we know it) ---- */
function catSpot(dk) {
  const V = MAPS.village, ok = CATSPOTS.filter(([x, y]) => x < (V.w || 22) && !V.SOLID[y][x] && 'gfp'.includes(V.TER[y][x]) && !V.NPCS.some(n => n.x === x && n.y === y));
  return ok[hash(dk) % ok.length] || [6, 14];
}
function catTomorrow() {
  if (game().cat) return '';
  const d = new Date(); d.setDate(d.getDate() + 1);
  const [x, y] = catSpot(dkey(d)), near = (MAPS.village.NPCS || []).filter(n => NPC[n.id]).sort((a, b) => (Math.abs(a.x - x) + Math.abs(a.y - y)) - (Math.abs(b.x - x) + Math.abs(b.y - y)))[0];
  return near ? `<p class="note">Yarın ${esc(trGen(near.name))} yanında olur · Tomorrow she’ll be near ${esc(near.name)}.</p>` : '';
}
const CATNPC = { id: 'tarcin', x: 6, y: 14, cat: 1, name: 'Tarçın' };

/* ---- the activity (engine/core/activities.js) and the engine's hooks ---- */
const catOpen = () => { DLG = { kind: 'cat' }; dlgRender(); say('Miyav?'); return true; };
defineActivity({
  id: 'cat', name: ['Tarçın', 'Tarçın the cat'], areas: '*', /* she lives in the village, but follows you everywhere once she trusts you */ legacy: ['cat', 'catT', 'catDay'],
  /* tap her, face her and press Space, or stand next to her and press Space (the `poke` hook) */
  onInteract: (tx, ty, how) => {
    const c = game().cat && W.cat; if (!c) return;
    if (how === 'tap' && Math.abs(c.x - tx) + Math.abs(c.y - ty) <= 0) return catOpen();
    if (how === 'face' && Math.round(c.x) === tx && Math.round(c.y) === ty) return catOpen();
    if (how === 'near' && Math.abs(Math.round(c.x) - tx) + Math.abs(Math.round(c.y) - ty) === 1) return catOpen();
  },
  dialogs: { cat: dlgCat, catjoin: [D => dlgCatTrust(D) || dlgCatJoin(D), { sbk: [['Cat · winning her over', () => ({ kind: 'catjoin', order: [CATSAY[0], CATBAD[0]] })]] }] },
  actions: {
    'g-catsay': (a, t) => { catSay(t.dataset.v || ($('#gRe')?.value || '').trim()); },
    'g-catjoin': () => { const g2 = game(); g2.cat = 1; persistGame(); W.cat = null; const w = catchWord('kedi', 'cat'); DLG = w ? { kind: 'catch', w } : null; if (DLG) dlgRender(); else closeDlg(); },
  },
  resources: m => m === 'village' ? ['kedi'] : [],
});
/* her place, steps, trail, sprite and portrait: plain hooks (no activity field for these) */
hooks.on('npcAt', (x, y) => CURMAP === 'village' && !game().cat && x === CATHOME.x && y === CATHOME.y ? CATNPC : undefined, { id: 'cat:home' });
hooks.on('frame', dt => { if (CATD !== dkey()) catPlace(); catStep(dt); }, { id: 'cat:step' });
hooks.on('walked', (x, y) => catTrail(x, y), { id: 'cat:trail' });
/* her draw item goes first in the spots' list, where game.js's draw() had it */
hooks.on('drawSpots', (list, x, cx, cy) => [{ y: game().cat && W.cat ? W.cat.py - 1 : CATHOME.y * 16 - 1, draw: () => drawCat(x, cx, cy) }, ...list], { order: 100, id: 'cat:draw' });
hooks.on('dlg:shown', () => paintCats(), { id: 'cat:portrait' });
