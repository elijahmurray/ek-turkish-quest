/* ================= the coast road (Sahil yolu): a walkable route between Çamlıköy and Limanlı =================
   Content (people, quests, pages, lines) is in story_road.js; this is the engine side. Loaded after book.js, so every
   wrapper here sits on top of the final versions of objective / teachNext / openThing / paintStatic / drawSpots.
   - MAPS.road, 48×28: pines on the hills (north), olive groves, a winding dirt road, the beach and the sea (south);
     a çay stand under a plane tree, a çeşme, a bus stop, Davut's goats, a cove with cliffs, a bench on the hilltop.
   - Walking between maps: the village lane's east end (35,7) ↔ the road's west end; the road's east end ↔ Limanlı's
     lane (0,7). A short fade, a footstep jingle, the right spawn and facing, the camera snapped and clamped.
   - The dolmuş is fast travel once you've walked into Limanlı (or reached it before the road existed): dolmusOk().
     Until then, after q8 the objective pill, the nazar hint and an arrow at the lane's end send you walking.
   - Before q8 the road is open for a stroll, but the Limanlı end is "not yet".
   - Secrets: the hidden page on the hilltop (step in front of the bench), a glow word in the cove's far corner.
   Save fields: g.walked (walked into Limanlı on foot), g.walkOld (had already been there by dolmuş), g.rsec (found the
   hill page). Tile 'K' is a cliff rock (solid), painted here. */

/* ---- words ---- */
WORDS.push(
  Wd('yol', 'road, way', 'roads', 1, 'C'), Wd('tepe', 'hill', 'hills', 1, 'C'),
  Wd('rüzgâr', 'wind', 'winds', 1, 'C', { forms: ['rüzgâr', 'rüzgârım', 'rüzgârlarımızda', 'rüzgârımdaki'] }),
  Wd('koy', 'cove, small bay', 'coves', 1, 'C'), Wd('kaya', 'rock', 'rocks', 1, 'C'), Wd('çoban', 'shepherd', 'shepherds', 1, 'C'),
  Wd('incir', 'fig', 'figs', 1, 'C'), Wd('çınar', 'plane tree', 'plane trees', 2, 'C'), Wd('çeşme', 'village fountain', 'fountains', 2, 'C'),
  Wd('harita', 'map', 'maps', 1, 'C'), Wd('olta', 'fishing rod', 'fishing rods', 2, 'C'), Wd('turist', 'tourist', 'tourists', 1, 'C'),
  Wd('ufuk', 'the horizon, where the sea ends', '', 3, 'L', { drop: 'ufk' }), Wd('sıla', 'home, and the joy of coming back to your people', '', 3, 'L'));
['yol', 'tepe', 'rüzgâr', 'koy', 'kaya', 'çoban', 'incir', 'çınar', 'çeşme', 'harita', 'olta', 'turist', 'ufuk', 'sıla'].forEach(t => { WDX[t] = WORDS.find(w => w.tr === t); });

/* ---- the map ---- */
const RW = 48, RH = 28;
const ROAD = {
  cinar: [15, 11], stall: [18, 11], cesme: [22, 12], durak: [10, 12], figs: [12, 12], trough: [29, 11], hay: [29, 10],
  herd: [[24, 10, 'r'], [25, 9, 'l'], [28, 10, 'l'], [27, 11, 'r']], goatHill: [29, 3], bench: [32, 2], page: [32, 3],
  signW: [2, 6], signE: [45, 6],
};
(function buildRoad() {
  const T = [...Array(RH)].map((_, j) => [...Array(RW)].map((_, i) => hrand(i, j, 23) < .07 ? 'f' : 'g'));
  const set = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && j < RH && i >= 0 && i < RW) T[j][i] = c; };
  const at = (x, y, c) => set(x, y, 1, 1, c);
  /* hills: pines thick at the top, thinning out toward the road; olives on the lower slopes */
  set(0, 0, RW, 1, 'T');
  const dens = [1, .8, .66, .5, .3, .12];
  for (let j = 1; j <= 5; j++) for (let i = 0; i < RW; i++) if (hrand(i, j, 31) < dens[j]) T[j][i] = 'T';
  for (let j = 6; j <= 11; j++) for (let i = 0; i < RW; i++) if (hrand(i, j, 37) < .08) T[j][i] = 'o';
  /* hilltop clearing with a path down to the road */
  set(27, 1, 9, 4, 'g'); [[28, 1, 'f'], [33, 1, 'f'], [27, 3, 'f'], [35, 4, 'f'], [30, 1, 'f']].forEach(([x, y, c]) => at(x, y, c));
  set(29, 5, 5, 7, 'g'); set(31, 4, 1, 9, 'p');
  /* landmarks along the road: cleared ground */
  set(9, 9, 30, 4, 'g'); set(0, 9, 8, 4, 'g'); set(40, 9, 8, 4, 'g');
  [[1, 9], [4, 9], [7, 10], [1, 12], [6, 12], [40, 9], [46, 10], [43, 12], [13, 6], [21, 9], [36, 9], [9, 10], [33, 12]].forEach(([x, y]) => at(x, y, 'o'));
  at(...ROAD.signW, 'g'); at(...ROAD.signE, 'g'); set(0, 6, 3, 1, 'g'); set(45, 6, 3, 1, 'g');
  /* the road: in at the west (y 7–8), down to the coast, along it (y 13–14), up the bend and out east (y 7–8) */
  set(0, 7, 10, 2, 'p'); set(8, 7, 2, 8, 'p'); set(8, 13, 32, 2, 'p'); set(38, 7, 2, 8, 'p'); set(38, 7, 10, 2, 'p');
  /* the coast: a grass verge, a beach, the sea */
  set(0, 15, RW, 1, 'g'); set(0, 16, RW, 3, 's'); set(0, 19, RW, RH - 19, 'w');
  /* the cove: cliffs all round, stone steps down, a hidden corner behind a rock */
  set(20, 15, 1, 5, 'K'); set(29, 15, 1, 5, 'K'); set(21, 15, 8, 1, 'K'); at(24, 15, 'q'); set(21, 16, 8, 3, 's'); at(23, 16, 'K'); at(23, 17, 'K');
  /* the çay garden: two tea tables in the plane tree's shade */
  set(13, 11, 7, 2, 'q'); at(14, 12, 't'); at(16, 12, 't');
  const S = T.map(r => r.map(c => 'TowtFK'.includes(c)));
  const solid = (x, y) => { if (S[y] && x >= 0 && x < RW) S[y][x] = true; };
  for (let j = 9; j <= 10; j++) for (let i = 13; i <= 17; i++) solid(i, j); /* under the plane tree's crown */
  [ROAD.cinar, ROAD.stall, [19, 11], [18, 10], [19, 10], ROAD.cesme, ROAD.durak, ROAD.figs, ROAD.trough, ROAD.hay, ROAD.goatHill, ROAD.signW, ROAD.signE, ...ROAD.herd].forEach(([x, y]) => solid(x, y));
  const D = [{ k: 'bench', x: ROAD.bench[0], y: ROAD.bench[1] }, { k: 'boat', x: 25, y: 21 }];
  solid(...ROAD.bench);
  MAPS.road = { TER: T, BLD: [], SOLID: S, NPCS: RNPCS, DECOR: D, name: 'Sahil yolu', w: RW, h: RH, bus: false, spawn: [1, 7],
    desc: 'the coast road (Sahil yolu) between the village of Çamlıköy and the harbor town of Limanlı on the Aegean: pines and olive groves on the hills, goats on the slope, a çay stand under a big plane tree, an old stone çeşme, a quiet cove with fishing rocks, the sea all along' };
})();
/* tall grass, things to search, a glow in the cove */
GRASS.road = [[2, 10, 4, 2], [33, 9, 3, 2], [41, 10, 4, 2], [29, 6, 2, 3]];
GPOOL.road = ['yol', 'tepe', 'rüzgâr', 'keçi', 'zeytin'];
{
  const T = MAPS.road.TER; for (const [x, y, w, h] of GRASS.road) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if ('gf'.includes(T[j][i])) T[j][i] = 'h';
  const RS = [{ m: 'road', k: 'rock', x: 34, y: 2, w: 'kaya' }, { m: 'road', k: 'rock', x: 26, y: 16, w: 'koy' }, { m: 'road', k: 'pot', x: 23, y: 12, w: 'çeşme' },
    { m: 'road', k: 'glow', x: 21, y: 16, w: 'sıla', hint: 'in the far corner of the cove on the coast road' }];
  SPOTS.push(...RS); RS.forEach(s => { if (s.k !== 'glow') MAPS.road.SOLID[s.y][s.x] = true; });
  ORBS.push({ w: 'sıla', x: 21, y: 16, m: 'road', hint: 'in the far corner of the cove on the coast road' }, { w: 'ufuk', x: 32, y: 3, m: 'road', hint: 'on top of the hill above the coast road' });
}
/* open the village lane's east end and Limanlı's west lane onto the road */
{
  const V = MAPS.village; for (let i = 30; i <= 35; i++) { V.TER[7][i] = 'p'; V.SOLID[7][i] = false; }
  V.SOLID[8][34] = true; /* signpost */
  const L = MAPS.liman; L.TER[7][0] = 'p'; L.SOLID[7][0] = false; L.SOLID[6][1] = true; if (L.TER[6][1] !== 'g') L.TER[6][1] = 'g';
}
BK_CH.splice(1, 0, 'road'); /* the book: Çamlıköy, the coast road, Limanlı, Kadıköy */

/* ---- walking between maps ---- */
const RX = {
  village: [{ at: (x, y) => x === 35 && y === 7, to: 'road', pos: [1, 7], face: 'right', gate: () => qDone('q1'), note: () => ROAD_TXT.tooEarly }],
  road: [{ at: (x, y) => x === 0 && (y === 7 || y === 8), to: 'village', pos: [34, 7], face: 'left' }, { at: (x, y) => x === RW - 1 && (y === 7 || y === 8), to: 'liman', pos: [1, 7], face: 'right', gate: () => qDone('q8'), note: () => ROAD_TXT.notYet }],
  liman: [{ at: (x, y) => x === 0 && y === 7, to: 'road', pos: [RW - 2, 7], face: 'left' }],
};
function dolmusOk() { const g = game(); return !!(g.walked || g.arrived2 || qDone('l1')); }
function roadExitAt(x, y) { return (RX[CURMAP] || []).find(e => e.at(x, y)) || null; }
function roadGo(to, pos, face) {
  if (!W || W.mapGo) return; W.mapGo = 1;
  const g = game(), from = CURMAP, p = W.pl; p.path = []; p.pend = null; W.spotGo = null; W.doorGo = null; hideLook();
  const fade = $('#fade') || (() => { const f = document.createElement('div'); f.id = 'fade'; $('#gwrap').append(f); return f; })();
  fade.classList.add('on'); sfx('path');
  setTimeout(() => {
    g.map = to; g.pos = { x: pos[0], y: pos[1] }; useMap(to);
    if (W) {
      W.st = paintStatic(); W.cat = null; W.camHold = null; W.camFor = null;
      Object.assign(W.pl, { x: pos[0], y: pos[1], px: pos[0] * 16, py: pos[1] * 16, path: [], pend: null, face: face || 'down', moving: false });
      const cl = (v, m) => m < 0 ? m / 2 : Math.min(m, Math.max(0, v));
      W.cam = { x: cl(pos[0] * 16 + 8 - W.vw / 2, MW * 16 - W.vw), y: cl(pos[1] * 16 + 8 - W.vh / 2, MH * 16 - W.vh) };
    }
    persistGame(); hud(); W.mapGo = 0;
    setTimeout(() => fade.classList.remove('on'), 60);
    roadArrived(from, to);
  }, 180);
}
function roadArrived(from, to) {
  const g = game();
  if (to === 'liman' && from === 'road') {
    if (!g.walked) { g.walked = 1; g.walkOld = g.arrived2 ? 1 : 0; persistGame(); }
    if (!g.arrived2) { g.arrived2 = 1; persistGame(); DLG = { kind: 'arrive' }; setTimeout(() => dlgRender(), 300); return; }
  }
  toast(MAPS[to].name + (to === 'road' ? ' · the coast road' : ''));
  setTimeout(nextSetup, 350);
}
{
  const mx0 = mapExit;
  mapExit = function (x, y) {
    const e = roadExitAt(x, y);
    if (e) {
      if (e.gate && !e.gate()) { /* too early (the road before Ayşe, Limanlı before q8): a note, one step back */
        const p = W.pl, bx = x === 0 ? 1 : x - 1, n = e.note(); Object.assign(p, { x: bx, y, px: bx * 16, py: y * 16, path: [], pend: null, face: x === 0 ? 'right' : 'left' }); HELD = [];
        DLG = { kind: 'note', t: n[0], tx: n[1] }; dlgRender(); sfx('no'); return true;
      }
      roadGo(e.to, e.pos, e.face); return true;
    }
    return mx0(x, y);
  };
}
/* holding a key against the map edge on an exit row also takes you through */
{
  const ks0 = keyStep;
  keyStep = function (p) {
    const r = ks0(p); if (r || !W || W.mapGo || DLG) return r;
    const k = HELD[HELD.length - 1], v = k && KDIR[k]; if (!v) return r;
    const e = roadExitAt(p.x, p.y); if (e && (p.x + v[0] < 0 || p.x + v[0] >= MW)) { mapExit(p.x, p.y); return false; }
    return r;
  };
}

/* ---- where to go: walk the road until you've done it once; the dolmuş after that ---- */
{
  const nh0 = nextHop;
  nextHop = (from, to) => from === to ? null : from === 'road' ? (to === 'village' ? 'village' : 'liman') : nh0(from, to);
  const ob0 = objective;
  objective = function () {
    const o = ob0(); if (!o || !o.travel) return o;
    const here = (MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP;
    if (here === 'road') { const west = o.to === 'village'; return Object.assign({}, o, { text: west ? 'Köye yürü · Walk west, back to Çamlıköy' : 'Limanlı’ya yürü · Walk east to Limanlı, up the bend', npc: null, exit: west ? [0, 7] : [RW - 1, 7], walk: 1 }); }
    if (here === 'village' && o.to === 'liman' && !dolmusOk()) return Object.assign({}, o, { text: 'Limanlı’ya yürü · Walk the coast road to Limanlı (east, past the beehives)', npc: null, exit: [35, 7], walk: 1 });
    return o;
  };
}
/* Erol until you've walked: the dolmuş is full, the coast road is beautiful, he takes your bag */
BLOCK.walk = ROAD_TXT.busFull;
{
  const ot0 = openThing;
  openThing = function (k) {
    if (k === 'bus' && CURMAP === 'village' && qDone('q8') && !dolmusOk()) { hideLook(); DLG = { kind: 'blocked', what: 'walk', n: NPC.erol }; dlgRender(); say(BLOCK.walk[0]); return; }
    return ot0(k);
  };
  const d = Object.getOwnPropertyDescriptor(AMB, 'erol'), get0 = d && d.get ? d.get : () => d && d.value;
  Object.defineProperty(AMB, 'erol', { configurable: true, enumerable: true, get: () => qDone('q8') && !dolmusOk() ? ROAD_TXT.erolWalk : get0() });
}
/* the nazar hint: "Beni götür" walks you to the end of the lane */
{
  const dh0 = dlgHint;
  dlgHint = function (D) {
    if (D.kind !== 'nhint' || !D.o || !D.o.exit || D.o.npc) return dh0(D);
    return `<div class="nzrow">${NAZAR}<div><p class="story" style="margin:0"><b>Nazarın parlıyor…</b> Your nazar glows.</p><p class="story" style="margin:6px 0 0">${esc(D.o.text)}</p></div></div><div class="row end"><button class="btn alt" data-act="g-hintexit">Beni götür</button><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  };
  const ga0 = gameAct;
  gameAct = function (a, t) {
    if (a === 'g-hintexit') {
      const o = DLG && DLG.o; closeDlg(); if (!o || !o.exit || !W) return;
      const p = W.pl, [ex, ey] = o.exit, path = pathTo(p.x, p.y, (x, y) => x === ex && y === ey);
      if (path && path.length) { p.path = path; p.pend = null; W.tap = { x: ex, y: ey, t: W.t }; }
      return;
    }
    return ga0(a, t);
  };
}

/* ---- lesson pieces for the road's side quests: taught by the other people on the road ---- */
function roadPiece(n) {
  const g = game();
  for (const q of QUESTS) {
    if (q.map !== 'road' || !PIECES[q.id] || q.npc === n.id || questState(q) !== 'open') continue;
    const P = PIECES[q.id], have = taughtOf(q), i = P.findIndex((p, k) => !have.includes(k) && (p.by || []).includes(n.id));
    if (i < 0) continue;
    g.taught = g.taught || {}; g.taught[q.id] = [...have, i]; persistGame();
    const p = P[i], tr = storyTok(p.tr), en = storyTok(p.en); learnPhrases([[tr, en]]);
    return { tr, en, who: NPC[q.npc].name, k: have.length + 1, total: P.length, hook: p.hook && p.hook[n.id] ? fillDeep(p.hook[n.id]) : null };
  }
  return null;
}
{
  const dt0 = dlgTeach; /* "others in town know the rest" — on the road it's the people along the road */
  dlgTeach = D => { const h = dt0(D); return CURMAP === 'road' && h ? h.replace('others in town know the rest', 'others on the road know the rest') : h; };
  const tn0 = teachNext;
  teachNext = function (n) {
    if (n && CURMAP === 'road' && !(tier() >= 2 || game().imported)) { const t = roadPiece(n); if (t) return t; }
    return tn0(n);
  };
}

/* ---- secrets ---- */
function roadSecretFound() {
  catchWord('ufuk', 'story');
  if (addPage('rsec')) pageFx('rsec');
  hud();
}
{
  const onT0 = onTile;
  onTile = function (x, y) {
    if (CURMAP === 'road' && x === ROAD.page[0] && y === ROAD.page[1] && !game().rsec && !DLG) { const g = game(); g.rsec = 1; persistGame(); nextSetup(); return true; }
    return onT0(x, y);
  };
}

/* ---- look tags ---- */
Object.assign(LOOK, {
  cinar: ['çınar', 'plane tree', 'Bu çınar yüz yaşında, belki daha yaşlı.', 'This plane tree is a hundred years old, maybe older.'],
  ocak: ['çay ocağı', 'tea stand', 'Çaydanlık hep kaynıyor.', 'The teapot is always on the boil.'],
  cesme: ['çeşme', 'village fountain', 'Çeşmenin suyu buz gibi.', 'The fountain’s water is ice cold.'],
  durak: ['durak', 'bus stop', 'Dolmuş burada durur. Bazen.', 'The dolmuş stops here. Sometimes.'],
  keci: ['keçi', 'goat', 'Keçi sana bakıyor. Meee!', 'The goat is looking at you. Meh-eh-eh!'],
  tabela: ['tabela', 'signpost', 'Tabelada ne yazıyor?', 'What does the sign say?'],
  incirs: ['incir sepeti', 'basket of figs', 'İncirler bal gibi kokuyor.', 'The figs smell like honey.'],
  cliff: ['kaya', 'rock', 'Kayalar sıcak ve tuzlu.', 'The rocks are warm and salty.'],
  yalak: ['yalak', 'water trough', 'Keçiler buradan su içer.', 'The goats drink here.'],
});
{
  const oa0 = objAt;
  objAt = function (x, y) {
    if (CURMAP === 'road') {
      const eq = (a, b) => a && b && a[0] === b[0] && a[1] === b[1], xy = [x, y];
      if (x >= 13 && x <= 17 && y >= 9 && y <= 11 && !(y === 11 && x !== 15)) return 'cinar';
      if ((x === 18 || x === 19) && (y === 10 || y === 11)) return 'ocak';
      if (eq(xy, ROAD.cesme)) return 'cesme';
      if (eq(xy, ROAD.durak)) return 'durak';
      if (eq(xy, ROAD.figs)) return 'incirs';
      if (eq(xy, ROAD.signW) || eq(xy, ROAD.signE)) return 'tabela';
      if (eq(xy, ROAD.trough)) return 'yalak';
      if (ROAD.herd.some(h => h[0] === x && h[1] === y) || (eq(xy, ROAD.goatHill) && !qDone('rq3')) || (eq(xy, ROAD.hay) && qDone('rq3'))) return 'keci';
      if ((TER[y] || [])[x] === 'K') return 'cliff';
    }
    if ((CURMAP === 'village' && x === 34 && y === 8) || (CURMAP === 'liman' && x === 1 && y === 6)) return 'tabela';
    return oa0(x, y);
  };
}

/* ---- painting: cliffs and landmarks on top of the normal static layer ---- */
function rpaint(x) {
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  return R;
}
function paintSignpost(x, i, j, dir) {
  const R = rpaint(x), X = i * 16, Y = j * 16;
  x.fillStyle = 'rgba(30,40,20,.22)'; x.fillRect(X + 4, Y + 13, 9, 2);
  R(X + 7, Y - 2, 2, 16, '#6b4a2e'); R(X + 7, Y - 2, 1, 16, '#8a6440');
  const bx = X + 1, by = Y - 6;
  R(bx, by, 14, 7, '#c99766'); R(bx, by, 14, 1, '#e0b685'); R(bx, by + 6, 14, 1, '#8a6440');
  if (dir > 0) { R(bx + 14, by + 1, 1, 5, '#c99766'); R(bx + 15, by + 2, 1, 3, '#c99766'); R(bx + 16, by + 3, 1, 1, '#c99766'); }
  else { R(bx - 1, by + 1, 1, 5, '#c99766'); R(bx - 2, by + 2, 1, 3, '#c99766'); R(bx - 3, by + 3, 1, 1, '#c99766'); }
  R(bx + 3, by + 2, 8, 1, '#5b3a24'); R(bx + 3, by + 4, 5, 1, '#5b3a24');
}
function paintRoad(x) {
  const R = rpaint(x), T = MAPS.road.TER, h = (a, b, s) => hrand(a, b, s);
  /* cliffs */
  for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
    if (T[j][i] !== 'K') continue;
    const X = i * 16, Y = j * 16, sea = (T[j + 1] || [])[i] === 'w' || j >= 19;
    R(X, Y, 16, 16, sea ? '#3f91d2' : '#dcc285');
    R(X + 1, Y + 1, 14, 14, '#8d8579'); R(X, Y + 3, 16, 10, '#8d8579');
    R(X + 2, Y + 1, 9, 3, '#b5ad9f'); R(X + 1, Y + 4, 4, 2, '#a59d8f'); R(X + 9, Y + 6, 5, 2, '#a59d8f');
    R(X + 4, Y + 8, 1, 4, '#6d665b'); R(X + 5, Y + 11, 3, 1, '#6d665b'); R(X + 11, Y + 3, 1, 3, '#6d665b');
    R(X + 1, Y + 13, 14, 2, '#6d665b');
    if (h(i, j, 5) < .5) { R(X + 10, Y + 1, 3, 2, '#6f8d5c'); R(X + 11, Y, 1, 1, '#93b07a'); }
    if (sea) { R(X, Y + 14, 16, 2, '#e9f6ff'); R(X + 3, Y + 15, 4, 1, '#86c7f0'); }
  }
  /* the plane tree: a wide mottled trunk, a huge crown over the tea tables */
  { const X = ROAD.cinar[0] * 16, Y = ROAD.cinar[1] * 16;
    x.fillStyle = 'rgba(30,50,20,.2)'; for (let k = -34; k <= 42; k++) { const hh = Math.round(4 * Math.sqrt(Math.max(0, 1 - ((k - 4) / 38) ** 2))); x.fillRect(X + k, Y + 13 - hh, 1, hh * 2 + 1); }
    R(X + 4, Y - 6, 8, 22, '#9a8a70'); R(X + 4, Y - 6, 2, 22, '#b8a888'); R(X + 10, Y - 6, 2, 22, '#7a6a52');
    [[5, 0, '#c9bea0'], [8, 4, '#d8cfb4'], [6, 9, '#c9bea0'], [9, 12, '#7a6a52']].forEach(([a, b, c]) => R(X + a, Y + b, 3, 2, c));
    R(X + 2, Y + 14, 12, 2, '#7a6a52'); R(X + 1, Y - 10, 4, 6, '#9a8a70'); R(X + 11, Y - 12, 4, 7, '#9a8a70');
    /* the crown: overlapping leaf clusters, lit from the top left */
    const blobs = [[-26, -14, 15], [-12, -24, 17], [8, -28, 18], [26, -20, 16], [32, -6, 13], [-28, -2, 12], [-10, -6, 16], [14, -8, 17], [2, -16, 19]];
    for (const [ox, oy, r] of blobs) { const cx = X + 8 + ox, cy = Y - 14 + oy;
      for (let dy = -r; dy <= r; dy++) { const hw = Math.round(Math.sqrt(r * r - dy * dy)); for (let dx = -hw; dx <= hw; dx++) { const d = dx + dy; R(cx + dx, cy + dy, 1, 1, Math.abs(dx) >= hw - 1 || dy >= r - 1 ? GP.leafD : d > r * .5 ? GP.leafD : d < -r * .55 ? GP.leafL : GP.leaf); } } }
    for (const [ox, oy, r] of blobs) { const cx = X + 8 + ox, cy = Y - 14 + oy; for (let k = 0; k < 5; k++) R(cx - r / 2 + (h(ox + k, oy, 7) * r | 0), cy - r / 2 + (h(oy, ox + k, 7) * r * .6 | 0), 3, 2, GP.leafH); for (let k = 0; k < 3; k++) R(cx - r / 2 + (h(k, ox, 3) * r | 0), cy + (h(ox, k, 3) * r * .6 | 0), 3, 1, GP.leafD); }
  }
  /* the çay ocağı: a wooden counter, a striped awning, the double teapot steaming */
  { const X = ROAD.stall[0] * 16, Y = ROAD.stall[1] * 16;
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1, Y + 14, 31, 2);
    R(X + 2, Y - 14, 2, 28, '#6b4a2e'); R(X + 28, Y - 14, 2, 28, '#6b4a2e');
    for (let k = 0; k < 34; k++) { const c = ((k / 4 | 0) % 2) ? '#f6f1e6' : '#c8442c'; R(X - 1 + k, Y - 18, 1, 6, c); R(X - 1 + k, Y - 12, 1, 1, shade(c, .8)); }
    R(X - 1, Y - 19, 34, 1, '#8a2e1e');
    for (let k = 1; k < 33; k += 4) R(X - 1 + k, Y - 11, 2, 2, ((k / 4 | 0) % 2) ? '#f6f1e6' : '#c8442c');
    R(X + 1, Y + 1, 30, 13, '#9b6a40'); R(X + 1, Y + 1, 30, 2, '#b88452'); for (let k = 4; k < 30; k += 6) R(X + 1 + k, Y + 4, 1, 10, '#7c5333');
    R(X + 5, Y - 6, 9, 7, '#c84b31'); R(X + 6, Y - 5, 3, 2, '#e07a5a'); R(X + 14, Y - 4, 2, 2, '#c84b31'); R(X + 7, Y - 10, 5, 4, '#f6f1e6'); R(X + 8, Y - 11, 3, 1, '#d8d0c0'); R(X + 12, Y - 9, 2, 1, '#f6f1e6');
    R(X + 9, Y - 14, 1, 2, 'rgba(255,255,255,.7)'); R(X + 10, Y - 16, 1, 2, 'rgba(255,255,255,.5)');
    [[18, '#c4391f'], [22, '#c4391f'], [26, '#b8321a']].forEach(([a, c]) => { R(X + a, Y - 3, 3, 4, c); R(X + a, Y - 4, 3, 1, '#f6c7a0'); R(X + a - 1, Y + 1, 5, 1, '#ffffff'); });
  }
  /* the çeşme: a stone slab with an arch, a brass tap, a basin */
  { const X = ROAD.cesme[0] * 16, Y = ROAD.cesme[1] * 16;
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1, Y + 13, 15, 3);
    R(X + 1, Y - 8, 14, 20, '#cfc5b0'); R(X + 3, Y - 10, 10, 2, '#cfc5b0'); R(X + 5, Y - 11, 6, 1, '#cfc5b0'); R(X + 1, Y - 8, 14, 1, '#e8e2d2');
    R(X + 4, Y - 5, 8, 9, '#b5ab94'); R(X + 5, Y - 6, 6, 1, '#b5ab94'); R(X + 7, Y - 3, 2, 3, '#d9a520'); R(X + 7, Y, 1, 2, '#86c7f0');
    R(X, Y + 7, 16, 6, '#a89e88'); R(X + 2, Y + 8, 12, 3, GP.w); R(X + 3, Y + 8, 4, 1, GP.wL); R(X, Y + 12, 16, 1, '#8a8070');
  }
  /* the bus stop: a pole and a blue sign with a little bus */
  { const X = ROAD.durak[0] * 16, Y = ROAD.durak[1] * 16;
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 4, Y + 13, 8, 2);
    R(X + 7, Y - 6, 2, 20, '#8a8a8a'); R(X + 2, Y - 13, 12, 9, '#1f5aa6'); R(X + 3, Y - 12, 10, 7, '#2f8fc2');
    R(X + 4, Y - 11, 8, 4, '#ffffff'); R(X + 5, Y - 10, 2, 1, '#2f8fc2'); R(X + 8, Y - 10, 2, 1, '#2f8fc2'); R(X + 5, Y - 7, 2, 1, '#ffffff'); R(X + 9, Y - 7, 2, 1, '#ffffff');
  }
  /* Elif's basket of figs */
  { const X = ROAD.figs[0] * 16, Y = ROAD.figs[1] * 16;
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 2, Y + 12, 12, 3);
    R(X + 2, Y + 6, 12, 7, '#b88452'); R(X + 2, Y + 6, 12, 1, '#d8a873'); for (let k = 3; k < 14; k += 3) R(X + k, Y + 7, 1, 6, '#8f623a');
    [[3, 3], [6, 2], [9, 3], [5, 4], [8, 4], [11, 4]].forEach(([a, b]) => { R(X + a, Y + b, 3, 3, '#6b3a5a'); R(X + a, Y + b, 1, 1, '#9a5a82'); });
    R(X + 10, Y + 1, 4, 2, '#4f9a3a'); R(X + 2, Y + 2, 2, 2, '#4f9a3a');
  }
  /* the goats' trough and a hay pile where the white goat sleeps */
  { const X = ROAD.trough[0] * 16, Y = ROAD.trough[1] * 16;
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1, Y + 12, 14, 3);
    R(X + 1, Y + 6, 14, 6, '#8f623a'); R(X + 2, Y + 7, 12, 2, GP.w); R(X + 3, Y + 7, 3, 1, GP.wL); R(X + 2, Y + 12, 2, 2, '#6b4a2e'); R(X + 12, Y + 12, 2, 2, '#6b4a2e');
    const HX = ROAD.hay[0] * 16, HY = ROAD.hay[1] * 16;
    R(HX + 2, HY + 8, 12, 6, '#d9b45a'); R(HX + 3, HY + 7, 10, 1, '#e8c870'); for (let k = 3; k < 14; k += 2) R(HX + k, HY + 9 + (k % 3), 1, 3, '#b8923a');
  }
  paintSignpost(x, ...ROAD.signW, -1); paintSignpost(x, ...ROAD.signE, 1);
}
{
  const ps0 = paintStatic;
  paintStatic = function (only) {
    const c = ps0(only);
    if (!only) { const x = c.getContext('2d'); if (CURMAP === 'road') paintRoad(x); else if (CURMAP === 'village') paintSignpost(x, 34, 8, 1); else if (CURMAP === 'liman') paintSignpost(x, 1, 6, -1); }
    return c;
  };
}

/* ---- moving things: the goats, and an arrow where the objective leaves the map ---- */
function drawGoat(x, X, Y, c, face, t, k) {
  const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(X + (face === 'l' ? 15 - a - w + 1 : a), Y + b, w, h); };
  const dark = c === 'w' ? '#d8d2c4' : '#1b1715', body = c === 'w' ? '#f4f1e8' : '#2b2522', horn = c === 'w' ? '#a89878' : '#8a7a62';
  const chew = Math.sin(t * 3 + k) > .6 ? 1 : 0, lift = Math.sin(t * 1.3 + k * 2) > .85 ? -1 : 0;
  x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 2, Y + 13, 12, 2);
  R(3, 6, 9, 5, body); R(2, 7, 1, 3, body); R(4, 11, 2, 3, dark); R(10, 11, 2, 3, dark); R(3, 6, 9, 1, c === 'w' ? '#ffffff' : '#3d3532');
  R(11, 3 + lift, 4, 4, body); R(12, 2 + lift, 1, 1, horn); R(14, 2 + lift, 1, 1, horn); R(12, 1 + lift, 1, 1, horn);
  R(13, 4 + lift, 1, 1, c === 'w' ? '#2b2230' : '#e9c46a'); R(14, 7 + lift + chew, 1, 2, dark); R(1, 6, 2, 1, dark);
}
function drawExitArrow(x, X, Y, dir, t) {
  const o = Math.round(Math.sin(t * 5) * 2) * dir, cx = X + 8 + o, cy = Y - 4;
  for (const s of [0, 5]) {
    const ax = cx + s * dir - 4 * dir;
    x.fillStyle = '#7a4a20'; for (let k = -4; k <= 4; k++) x.fillRect(ax + (4 - Math.abs(k)) * dir - (dir > 0 ? 1 : 0), cy + k, 3, 1);
    x.fillStyle = '#ffd36b'; for (let k = -3; k <= 3; k++) x.fillRect(ax + (3 - Math.abs(k)) * dir, cy + k, 1, 1);
  }
}
{
  const ds0 = drawSpots;
  drawSpots = function (x, cx, cy) {
    const out = ds0(x, cx, cy);
    if (CURMAP === 'road') {
      const back = qDone('rq3'), t = W.t;
      SOLID[ROAD.goatHill[1]][ROAD.goatHill[0]] = !back;
      ROAD.herd.forEach(([gx, gy, f], k) => out.push({ y: gy * 16 - 1, draw: () => drawGoat(x, gx * 16 - cx, gy * 16 - cy, 'b', f, t, k) }));
      const [wx, wy] = back ? ROAD.hay : ROAD.goatHill;
      out.push({ y: wy * 16 - 1, draw: () => drawGoat(x, wx * 16 - cx, wy * 16 - cy - (back ? 2 : 0), 'w', back ? 'l' : 'r', t, 7) });
    }
    /* the objective is worked out a few times a second, not every frame */
    if (!W.rObj || W.rObjM !== CURMAP || W.t - W.rObjT > .4) { try { W.rObj = objective(); } catch (e) { W.rObj = {}; } W.rObjT = W.t; W.rObjM = CURMAP; }
    const o = W.rObj;
    if (o && o.exit && !DLG) { const [ex, ey] = o.exit, dir = ex === 0 ? -1 : 1; out.push({ y: 1e6, draw: () => drawExitArrow(x, ex * 16 - cx, ey * 16 - cy, dir, W.t) }); }
    return out;
  };
}

/* ---- music and sounds ---- */
SONGS.road = { bpm: 96, root: 62, prog: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]], tunes: [[7, 0, 9, 0, 11, 9, 7, 0, 4, 0, 7, 0, 5, 4, 2, 0], [12, 0, 11, 9, 7, 0, 9, 11, 12, 0, 9, 0, 7, 0, 0, 0], [4, 5, 7, 0, 7, 9, 7, 5, 4, 0, 2, 0, 4, 0, 0, 0]], form: [0, -1, 1, 0, 2, -1, 1, -1] };
Object.assign(JINGLES, { path: [[64, .04, 'triangle'], [0, .03], [67, .04, 'triangle'], [0, .03], [72, .08, 'triangle']] });

/* ---- storybook ---- */
SBK.push(
  ['Road · first steps', () => ({ kind: 'cut', b: STORY.find(s => s.id === 'road1'), i: 0 })],
  ['Road · Erol: you walked it!', () => ({ kind: 'cut', b: STORY.find(s => s.id === 'rwalk'), i: 0 })],
  ['Road · Şükriye teaches a piece', () => ({ kind: 'teach', n: NPC.sukriye, t: { tr: 'Sonra sola dönün.', en: 'Then turn left.', who: 'Lena', k: 2, total: 3, hook: ['Viraja gelince sol. Şöyle de:', 'At the bend it’s left. Say:'] }, then: 'menu' })],
  ['Road · Lena asks the way', () => ({ kind: 'quest', n: NPC.lena, q: QMAP.rq2, msgs: [{ who: 'npc', tr: QMAP.rq2.open[0], en: QMAP.rq2.open[1] }], opts: QMAP.rq2.opts.map(o => ({ tr: o[0], en: o[1] })), ideas: 1, draft: '' })],
  ['Road · the hill page', () => ({ kind: 'cut', b: STORY.find(s => s.id === 'rsec'), i: 1 })],
  ['Road · Limanlı, not yet', () => ({ kind: 'note', t: ROAD_TXT.notYet[0], tx: ROAD_TXT.notYet[1] })],
  ['Road · Erol: walk, it’s beautiful', () => ({ kind: 'blocked', what: 'walk', n: NPC.erol })],
  ['Road · nazar: walk to Limanlı', () => ({ kind: 'nhint', o: { text: 'Limanlı’ya yürü · Walk the coast road to Limanlı (east, past the beehives)', exit: [35, 7], walk: 1 } })],
);
