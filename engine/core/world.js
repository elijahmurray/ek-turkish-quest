/* ================= the world registry: areas, links between them, routes, fast travel (refactor S2) =================
   Loaded right after game.js (it needs the `let` map globals TER/BLD/SOLID/NPCS/DECOR/MW/MH declared there);
   the area files (world/areas/*.js) and the link graph (world/links.js) come right after this one.

   defineArea({ id, name, desc, grid, legend?, buildings, decor, npcs, spawn, stops, doors, obj?, parent?, bg?, paint?,
                song?, sub?, others?, picker?, seen?, resources?, topics?, solid: { extra, walk } })
     - topics: what the area's everyday words are about (activities/freq.js weights the grass toward them), e.g. ['food', 'home'].
     writes MAPS[id] in the shape the rest of the game reads (TER, SOLID, BLD, NPCS, DECOR, OBJ, spawn, w, h, bus…).
     - grid: the terrain rows as strings (tools/map_dump.py prints them); legend maps a grid letter to a tile code.
     - SOLID is one standard rule (areaRuleSolid) plus `solid.extra` (also solid) and `solid.walk` (walkable after all).
       Wild-word spots mark their own cell when they are placed.
     - stops: [{ kind: 'bus', x, y, w, h }] (the dolmuş: drawn, looked at and solid from this), [{ kind: 'ferry', decor: 'ferry' }].
     - doors: { 'x,y': [title, text, 'nap'?] }, what a building's door says (keyed by the building's top-left corner).
     - seen(g): true if an old save has already been here (seeds g.visited for fast travel).
   link({ id, kind: 'ride'|'ferry'|'door'|'walk', from, to, … }) adds an edge to the one link graph (LINKS):
     - npc: { area: npcId } who takes you (ride, ferry); stop: the stop kind you tap ('bus', 'ferry'); picker: the
       district picker opens instead of a ride from the stop; lines: { to: RIDE key }; menu: { area: [tr, en] };
     - at: { area: [x, y] } the doorstep (door), or a tile code inside ('D'); { area: [[x, y], …] } the edge tiles (walk);
     - spawn: { area: [x, y, face] } where you land; hint: { area: text } the objective line from that side;
     - blocked(from) → a reason key or null (BLOCK[key] for rides, note(key) → [tr, en] for walks); first(from, how) → true
       when it showed something instead (Nermin's door the first time); fast: usable for fast travel; cost / pri: routing.
   routeTo(from, to) (app.js already has a `route`, the hash router) is a fewest-hops search over open links (then cost, then pri); objective() uses routeHint().
   Arriving anywhere (goArea: travel / enterMap / walking off an edge) marks g.visited and emits travel:arrive. */
const MAPS = {};
let CURMAP = PACK.start.area;
const WORLD_START = PACK.start.area;
const LINKS = [];
const SOLID_TILES = 'TowtFKXW', WALK_DECOR = ['boat', 'ferry', 'bunting', 'hen', 'fence2'];

/* ---- areas ---- */
function areaRuleSolid(m) {
  const S = m.TER.map(r => Array.from(r, c => SOLID_TILES.includes(c)));
  const put = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (S[j] && i >= 0 && i < S[j].length) S[j][i] = true; };
  (m.BLD || []).forEach(b => put(b.x, b.y, b.w, b.h));
  (m.stops || []).forEach(s => { if (s.kind === 'bus') put(s.x, s.y + 1, s.w, s.h - 1); }); /* the bus itself; its top row is the road leaving the map */
  (m.DECOR || []).forEach(d => { if (!WALK_DECOR.includes(d.k) && !d.tier) put(d.x, d.y, 1, 1); });
  (m.OBJ || []).forEach(o => { if (!o.walk) put(o.x, o.y, o.w, o.h); });
  return S;
}
function defineArea(a) {
  const lg = a.legend || {}, TER = a.grid.map(r => Array.from(r, c => lg[c] || c));
  const m = { TER, BLD: a.buildings || [], NPCS: a.npcs || [], DECOR: a.decor || [], name: a.name, desc: a.desc, spawn: a.spawn,
    w: TER[0].length, h: TER.length, bus: (a.stops || []).some(s => s.kind === 'bus'), stops: a.stops || [], doors: a.doors || {}, resources: a.resources || {} };
  if (a.obj) m.OBJ = a.obj;
  for (const k of ['parent', 'bg', 'paint', 'song', 'sub', 'others', 'picker', 'seen', 'stub', 'topics']) if (a[k] !== undefined) m[k] = a[k];
  m.SOLID = areaRuleSolid(m);
  const sol = a.solid || {};
  (sol.extra || []).forEach(([x, y]) => { m.SOLID[y][x] = true; });
  (sol.walk || []).forEach(([x, y]) => { m.SOLID[y][x] = false; });
  m.id = a.id;
  MAPS[a.id] = m;
  return m;
}
function useMap(id) { SCENEHOLD = null; const m = MAPS[id] || MAPS[WORLD_START]; CURMAP = MAPS[id] ? id : WORLD_START; TER = m.TER; BLD = m.BLD; SOLID = m.SOLID; NPCS = m.NPCS; DECOR = m.DECOR; MW = m.w || 22; MH = m.h || 28; }
/* an interior counts as the area it is in (Nermin's house is in the village) */
const areaTop = (id = CURMAP) => (MAPS[id] && MAPS[id].parent) || id;
const areaName = id => (MAPS[id] && MAPS[id].name) || id;
const stopsOf = (id = CURMAP, kind) => ((MAPS[id] || {}).stops || []).filter(s => !kind || s.kind === kind);
const busStopAt = (x, y) => stopsOf(CURMAP, 'bus').find(s => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) || null;

/* ---- links ---- */
function link(l) { l.ends = [l.from, l.to]; LINKS.push(l); return l; }
const otherEnd = (l, a) => (a === l.from ? l.to : l.from);
const linkWhy = (l, from) => (l.blocked && l.blocked(from)) || null;
const linkById = id => LINKS.find(l => l.id === id) || null;
const linksOf = id => LINKS.filter(l => l.ends.includes(id));
const linkBetween = (a, b) => LINKS.find(l => l.ends.includes(a) && l.ends.includes(b)) || null;
const rideLine = (l, to) => RIDE[(l && l.lines && l.lines[to]) || to] || RIDE[to];
const atList = (l, id) => { const a = l.at && l.at[id]; return !a || typeof a === 'string' ? [] : Array.isArray(a[0]) ? a : [a]; };
/* the link whose edge (walk) or inside tile (door) is at x,y on this map */
function linkAtTile(id, x, y) {
  return LINKS.find(l => l.ends.includes(id) && ((l.kind === 'walk' && atList(l, id).some(([a, b]) => a === x && b === y)) ||
    (l.kind === 'door' && typeof l.at[id] === 'string' && MAPS[id].TER[y] && MAPS[id].TER[y][x] === l.at[id]))) || null;
}
const doorLinkFor = (id, b) => LINKS.find(l => l.kind === 'door' && l.ends.includes(id) && Array.isArray(l.at[id]) && b.door === l.at[id][0] && b.y + b.h === l.at[id][1]) || null;

/* take a link from `from`: how = 'stop' (tapped the bus/ferry), 'npc' (the driver), 'step' (walked onto it), 'door' */
function useLink(l, from, how) {
  const to = otherEnd(l, from), why = linkWhy(l, from);
  if (l.kind === 'walk' || l.kind === 'door') {
    if (why) { linkRefuse(l, why); return true; }
    if (l.first && l.first(from, how)) return true;
    const sp = (l.spawn || {})[to] || MAPS[to].spawn;
    if (l.kind === 'door') { goArea(to, { how: 'door', pos: sp, face: sp[2] }); if (MAPS[to].parent) setTimeout(() => toast(MAPS[to].name), 400); }
    else goArea(to, { how: 'walk', pos: sp, face: sp[2] });
    return true;
  }
  hideLook();
  const n = NPC[(l.npc || {})[from]];
  if (why) { DLG = { kind: 'blocked', what: why, n }; dlgRender(); say(BLOCK[why][0]); return true; }
  if (how === 'stop' && l.picker) { DLG = { kind: 'imap' }; dlgRender(); return true; }
  DLG = { kind: 'ride', n, to, link: l.id }; dlgRender(); say(rideLine(l, to)[0]); return true;
}
/* a closed edge: a note, and one step back onto the map */
function linkRefuse(l, why, x = W.pl.x, y = W.pl.y) {
  const p = W.pl, bx = x === 0 ? 1 : x === MW - 1 ? x - 1 : x, by = y === 0 ? 1 : y === MH - 1 ? y - 1 : y;
  const face = x === 0 ? 'right' : x === MW - 1 ? 'left' : y === 0 ? 'down' : 'up';
  Object.assign(p, { x: bx, y: by, px: bx * 16, py: by * 16, path: [], pend: null, face }); HELD = [];
  const n = l.note ? l.note(why) : ['Henüz değil.', 'Not yet.'];
  DLG = { kind: 'note', t: n[0], tx: n[1], tr: n[2] }; dlgRender(); sfx('no'); /* n[2]: the Turkish line, shown first */
}
/* walking onto an edge tile or a door tile (mapExit → the tile:exit hook) */
hooks.on('tile:exit', (x, y) => {
  const l = linkAtTile(CURMAP, x, y); if (!l) return;
  if (l.kind === 'walk' && linkWhy(l, CURMAP)) { linkRefuse(l, linkWhy(l, CURMAP), x, y); return true; }
  return useLink(l, CURMAP, 'step');
}, { id: 'world:links' });
/* holding a key against the map edge on an exit tile also takes you through */
hooks.on('keyBlocked', p => {
  const k = HELD[HELD.length - 1], v = k && KDIR[k]; if (!v) return;
  const nx = p.x + v[0], ny = p.y + v[1], l = linkAtTile(CURMAP, p.x, p.y);
  if (l && l.kind === 'walk' && (nx < 0 || ny < 0 || nx >= MW || ny >= MH)) mapExit(p.x, p.y);
}, { id: 'world:edges' });
/* stepping onto a doorstep (Nermin's house the first time: the story, not the door) */
function atDoorstep(x, y) {
  const l = LINKS.find(l => l.kind === 'door' && Array.isArray(l.at[CURMAP]) && l.at[CURMAP][0] === x && l.at[CURMAP][1] === y);
  return !!(l && l.first && l.first(CURMAP, 'step'));
}
/* the bus or the ferry */
function openThing(k) {
  if (hooks.first('thing', k)) return;
  hideLook();
  const here = areaTop(), l = LINKS.find(l => l.stop === k && l.ends.includes(here));
  if (l) useLink(l, here, 'stop');
}
/* the people who take you somewhere offer it in their menu */
hooks.on('npcMenu', (b, n) => {
  const here = areaTop();
  for (const l of linksOf(here)) {
    if (!l.menu || !l.menu[here] || (l.npc || {})[here] !== n.id || linkWhy(l, here)) continue;
    const [tr, en] = l.menu[here], to = otherEnd(l, here);
    b.push(l.picker ? `<button data-act="g-imap"><b>${esc(tr)}</b><small>${esc(en)}</small></button>` : `<button data-act="g-travel" data-v="${to}"><b>${esc(tr)}</b><small>${esc(en)}</small></button>`);
  }
  return b;
}, { order: -100, id: 'world:links' });

/* ---- the edges you can see: cliffs, wayposts, closed gates ----
   Every map edge you could walk to is either an exit (a walk link's edge tile) or something you can see you can't
   pass: trees, a fence, water, or cliff rocks (tile K). Each exit and each stop has a waypost: a link's
   post: { area: { at: [x, y], dir?: ±1 (a painted signpost pointing that way), tr, en, dx?, dy?, below? (the plate hangs under it) } } and, while the link
   is closed from that side, lock: { area: [tr, en] } (the waypost says so and a gate stands across the path). */
function paintCliffs(x) {
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    if (TER[j][i] !== 'K') continue;
    const X = i * 16, Y = j * 16, sea = (TER[j + 1] || [])[i] === 'w';
    const nb = [TER[j][i - 1], TER[j][i + 1], (TER[j - 1] || [])[i]].find(c => c && c !== 'K' && c !== 'w');
    R(X, Y, 16, 16, sea ? GP.w : nb === 'q' ? GP.qD : nb === 'g' || nb === 'f' || nb === 'h' || nb === 'T' || nb === 'o' ? GP.gD : GP.sD);
    R(X + 1, Y + 1, 14, 14, '#8d8579'); R(X, Y + 3, 16, 10, '#8d8579');
    R(X + 2, Y + 1, 9, 3, '#b5ad9f'); R(X + 1, Y + 4, 4, 2, '#a59d8f'); R(X + 9, Y + 6, 5, 2, '#a59d8f');
    R(X + 4, Y + 8, 1, 4, '#6d665b'); R(X + 5, Y + 11, 3, 1, '#6d665b'); R(X + 11, Y + 3, 1, 3, '#6d665b');
    R(X + 1, Y + 13, 14, 2, '#6d665b');
    if (hrand(i, j, 5) < .5) { R(X + 10, Y + 1, 3, 2, '#6f8d5c'); R(X + 11, Y, 1, 1, '#93b07a'); }
    if (sea) { R(X, Y + 14, 16, 2, '#e9f6ff'); R(X + 3, Y + 15, 4, 1, '#86c7f0'); }
  }
}
function paintSignpost(x, i, j, dir) {
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, X = i * 16, Y = j * 16;
  x.fillStyle = 'rgba(30,40,20,.22)'; x.fillRect(X + 4, Y + 13, 9, 2);
  R(X + 7, Y - 2, 2, 16, '#6b4a2e'); R(X + 7, Y - 2, 1, 16, '#8a6440');
  const bx = X + 1, by = Y - 6;
  R(bx, by, 14, 7, '#c99766'); R(bx, by, 14, 1, '#e0b685'); R(bx, by + 6, 14, 1, '#8a6440');
  if (dir > 0) { R(bx + 14, by + 1, 1, 5, '#c99766'); R(bx + 15, by + 2, 1, 3, '#c99766'); R(bx + 16, by + 3, 1, 1, '#c99766'); }
  else { R(bx - 1, by + 1, 1, 5, '#c99766'); R(bx - 2, by + 2, 1, 3, '#c99766'); R(bx - 3, by + 3, 1, 1, '#c99766'); }
  R(bx + 3, by + 2, 8, 1, '#5b3a24'); R(bx + 3, by + 4, 5, 1, '#5b3a24');
}
const postsHere = () => linksOf(CURMAP).filter(l => l.post && l.post[CURMAP]).map(l => ({ l, p: l.post[CURMAP], lock: linkWhy(l, CURMAP) && l.lock ? l.lock[CURMAP] : null }));
hooks.on('paint', x => { paintCliffs(x); postsHere().forEach(({ p }) => { if (p.dir) paintSignpost(x, p.at[0], p.at[1], p.dir); }); }, { order: -10, id: 'world:paint' });
/* tapping a signpost reads it */
hooks.on('look', (x, y) => {
  const h = postsHere().find(({ p }) => p.dir && p.at[0] === x && p.at[1] === y); if (!h) return;
  const k = 'post:' + h.l.id + ':' + CURMAP; LOOK[k] = [h.p.tr, h.lock ? `${h.lock[0]} · ${h.lock[1]}` : h.p.en, '', '']; return k;
}, { order: -10, id: 'world:posts' });
/* a closed walk exit: a wooden gate across the path, right at the edge (side 1 = the east edge, -1 = the west) */
function drawGate(x, X, Y, side) {
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(X + (side < 0 ? 16 - a - w : a), Y + b, w, h); };
  x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(X + (side < 0 ? 0 : 6), Y + 14, 10, 2);
  for (let k = -4; k < 14; k += 3) { R(9, k, 6, 3, '#c99766'); R(9, k, 6, 1, '#e0b685'); R(9, k + 2, 6, 1, '#8a6440'); }
  R(7, -9, 3, 24, '#6b4a2e'); R(7, -9, 1, 24, '#8a6440'); R(7, -10, 3, 1, '#4a3220');
  R(9, 1, 7, 2, '#5b3a24'); R(9, 9, 7, 2, '#5b3a24');
}
hooks.on('drawSpots', (out, x, cx, cy) => {
  for (const l of linksOf(CURMAP)) {
    if (l.kind !== 'walk' || !linkWhy(l, CURMAP)) continue;
    for (const [tx, ty] of atList(l, CURMAP)) out.push({ y: ty * 16 + 1, draw: () => drawGate(x, tx * 16 - cx, ty * 16 - cy, tx === 0 ? -1 : 1) });
  }
  return out;
}, { order: -10, id: 'world:gates' });
/* the waypost labels: a small plate over each signpost or stop on screen (draw() calls placePosts) */
function placePosts() {
  const wrap = $('#gwrap'); if (!wrap || !W || !W.cam) return;
  let box = $('#wps'); if (!box) { box = document.createElement('div'); box.id = 'wps'; box.setAttribute('aria-hidden', 'true'); wrap.append(box); }
  const P = postsHere(), key = CURMAP + '|' + P.map(h => h.l.id + (h.lock ? '!' : '')).join(',');
  if (box.dataset.k !== key) {
    box.dataset.k = key;
    box.innerHTML = P.map(h => `<div class="wp${h.lock ? ' locked' : ''}${h.p.below ? ' below' : ''}"><b>${esc(h.p.tr)}</b><small>${h.lock ? `${esc(h.lock[0])} · ${esc(h.lock[1])}` : esc(h.p.en)}</small></div>`).join('');
  }
  const hide = !!DLG || VIEW !== 'world';
  if (box.hidden !== hide) box.hidden = hide;
  if (hide) return;
  const ww = wrap.clientWidth, wh = wrap.clientHeight;
  [...box.children].forEach((el, k) => {
    const h = P[k]; if (!h) return;
    const sx = (h.p.at[0] * 16 + 8 + (h.p.dx || 0) - W.cam.x) * W.U / W.dpr, sy = (h.p.at[1] * 16 + (h.p.below ? 18 : -8) + (h.p.dy || 0) - W.cam.y) * W.U / W.dpr;
    const on = sx > -20 && sx < ww + 20 && sy > 60 && sy < wh;
    el.style.visibility = on ? '' : 'hidden'; if (!on) return;
    const half = el.offsetWidth / 2, cxp = Math.max(half + 4, Math.min(ww - half - 4, sx));
    el.style.transform = `translate(${Math.round(cxp - half)}px, ${Math.round(sy)}px)` + (h.p.below ? '' : ' translateY(-100%)');
    el.style.setProperty('--tip', `${Math.round(Math.max(10, Math.min(2 * half - 10, sx - cxp + half)))}px`);
  });
}

/* ---- routes ---- */
function routeTo(from, to, o = {}) {
  from = areaTop(from); to = areaTop(to);
  if (!MAPS[from] || !MAPS[to]) return null;
  if (from === to) return [];
  const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const dist = { [from]: [0, 0, 0] }, via = {}, todo = [from], done = new Set(), V = o.fast ? visitedAreas() : null;
  while (todo.length) {
    todo.sort((a, b) => cmp(dist[a], dist[b]));
    const a = todo.shift(); if (done.has(a)) continue; done.add(a);
    if (a === to) break;
    for (const l of linksOf(a)) {
      const b = otherEnd(l, a);
      if (!MAPS[b] || MAPS[b].stub || (!o.any && linkWhy(l, a)) || (o.fast && !(l.fast && V[a] && V[b]))) continue;
      const d = [dist[a][0] + 1, dist[a][1] + (l.cost || 1), dist[a][2] + (l.pri || 0)];
      if (!dist[b] || cmp(d, dist[b]) < 0) { dist[b] = d; via[b] = { link: l, from: a, to: b }; todo.push(b); }
    }
  }
  if (!dist[to]) return null;
  const out = []; for (let a = to; a !== from; a = via[a].from) out.unshift(via[a]);
  return out;
}
/* the objective's travel step: who to talk to (ride, ferry) or which tile to walk to (walk, door) */
function routeHint(from, to) {
  const r = routeTo(from, to); if (!r || !r.length) return null;
  const { link: l, from: a, to: next } = r[0], h = (l.hint || {})[a];
  const text = typeof h === 'function' ? h(to) : h || `${MAPS[next].name}`;
  if (l.kind === 'walk' || l.kind === 'door') {
    const t = atList(l, a)[0];
    return { text, npc: null, exit: t || null, walk: 1, travel: 1, to: next };
  }
  return { text, npc: (l.npc || {})[a], travel: 1, to: next };
}
/* go where the objective points: its person, or its exit tile */
function goObjective(o) {
  if (!o || o.done || !W) return false;
  if (o.resume) return resumeHeld(null);
  if (o.spot) { walkToSpot(o.spot); return true; }
  if (o.review?.length) { trainStart({ words: o.review, only: true }); return true; }
  if (o.npc && NPC[o.npc]) { const n = NPC[o.npc]; toast(`${n.name}: ${n.where}`); walkToNpc(n); return true; }
  if (o.exit) { const p = W.pl, [ex, ey] = o.exit, path = pathTo(p.x, p.y, (x, y) => x === ex && y === ey); if (path && path.length) { p.path = path; p.pend = null; W.tap = { x: ex, y: ey, t: W.t }; } return true; }
  return false;
}
/* the nazar hint (dlgHint, game13.js): "Beni götür" walks you to the exit */
action('g-hintexit', () => { const o = DLG && DLG.o; closeDlg(); goObjective(o); });

/* ---- arriving ---- */
function fadeEl() { return $('#fade') || (() => { const f = document.createElement('div'); f.id = 'fade'; $('#gwrap').append(f); return f; })(); }
/* move to an area. how: 'ride' (instant, to its spawn: the dolmuş, the ferry, fast travel), 'door' (a fade), 'walk'
   (a fade, off one edge onto the next map). travel(id) and enterMap(id, pos, face) are the old names for it. */
function goArea(to, o = {}) {
  const g = game(), m = MAPS[to]; if (!m) return;
  const from = CURMAP, how = o.how || 'ride', pos = o.pos || m.spawn;
  const land = () => {
    g.map = to; g.pos = { x: pos[0], y: pos[1] }; useMap(to);
    visitedAreas()[areaTop(to)] = 1;
    if (W) {
      W.st = paintStatic(); W.cat = null;
      Object.assign(W.pl, { x: pos[0], y: pos[1], px: pos[0] * 16, py: pos[1] * 16, path: [], pend: null, face: o.face || 'down', moving: false });
      if (how === 'walk') {
        W.camHold = null; W.camFor = null;
        const cl = (v, mx) => mx < 0 ? mx / 2 : Math.min(mx, Math.max(0, v));
        W.cam = { x: cl(pos[0] * 16 + 8 - W.vw / 2, MW * 16 - W.vw), y: cl(pos[1] * 16 + 8 - W.vh / 2, MH * 16 - W.vh) };
      } else W.cam = { x: pos[0] * 16 - W.vw / 2, y: pos[1] * 16 - W.vh / 2 };
    }
    persistGame();
  };
  if (how === 'ride') {
    sfx('travel');
    if (DLG && DLG.timer) clearTimeout(DLG.timer); DLG = null;
    land(); sfx('ok');
    const d = $('#dlg'); if (d) d.hidden = true;
    hooks.emit('travel:arrive', to, how, from);
    if (!DLG) { toast(`Welcome to ${m.name}!`); setTimeout(nextSetup, 500); }
    hud();
    return;
  }
  if (how === 'walk') {
    if (!W || W.mapGo) return; W.mapGo = 1;
    const p = W.pl; p.path = []; p.pend = null; W.spotGo = null; W.doorGo = null; hideLook();
  }
  const fade = fadeEl(); fade.classList.add('on'); sfx(how === 'walk' ? 'path' : 'door');
  setTimeout(() => {
    land(); hud(); if (W) W.mapGo = 0;
    setTimeout(() => fade.classList.remove('on'), 60);
    hooks.emit('travel:arrive', to, how, from);
    if (how === 'walk' && !DLG) { toast(m.name + (m.sub ? ' · ' + m.sub : '')); setTimeout(nextSetup, 350); }
  }, 180);
}
function travel(id) { goArea(id, { how: 'ride' }); }
function enterMap(id, pos, face) { goArea(id, { how: 'door', pos, face }); }

/* ---- fast travel: places you've been, over open links marked fast ---- */
function visitedAreas() {
  const g = game();
  if (!g.visited) {
    g.visited = { [WORLD_START]: 1, [areaTop(g.map || WORLD_START)]: 1 };
    for (const id of Object.keys(MAPS)) if (MAPS[id].seen) { try { if (MAPS[id].seen(g)) g.visited[id] = 1; } catch (e) {} }
  }
  return g.visited;
}
function fastTargets() {
  const here = areaTop(), V = visitedAreas();
  return Object.keys(MAPS).filter(a => a !== here && !MAPS[a].parent && !MAPS[a].stub && V[a]).map(a => ({ a, r: routeTo(here, a, { fast: true }) })).filter(t => t.r && t.r.length);
}
const byLine = r => { const B = r.map(h => h.link.by || [h.link.kind, h.link.kind]).filter((b, i, A) => A.findIndex(c => c[0] === b[0]) === i); return B.length ? `${B.map(b => b[0]).join(', ')} · ${B.map(b => b[1]).join(', ')}` : ''; };
dialog('fast', D => {
  const T = D.demo ? D.demo.map(a => ({ a, r: routeTo(WORLD_START, a, { any: 1 }) || [] })) : fastTargets();
  return `<div class="dh"><div class="plate">Yolculuk<small>Travel to a place you’ve been</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    ${T.length ? `<div class="opts">${T.map(t => `<button data-act="g-fast" data-v="${t.a}"><b>${esc(MAPS[t.a].name)}</b><small>${esc(byLine(t.r) || MAPS[t.a].desc || '')}</small></button>`).join('')}</div>` : '<p class="note">Henüz bir yere gitmedin. · You haven’t been anywhere else yet.</p>'}`;
}, { sbk: [['World · fast travel (Yolculuk)', () => ({ kind: 'fast', demo: ['liman', 'kadikoy'] })]] });
action('g-fast', (a, t, v) => {
  if (!v) { DLG = { kind: 'fast' }; dlgRender(); sfx('flip'); return; }
  if (!fastTargets().some(x => x.a === v)) { toast('Not from here'); return; }
  closeDlg(); travel(v);
});

/* ---- worldCheck(): the world data hangs together (tests/registry_check.py) ---- */
function worldCheck() {
  const P = [], ok = (c, m) => { if (!c) P.push(m); };
  const walk = (id, x, y) => { const m = MAPS[id]; return !!(m && m.SOLID[y] && x >= 0 && x < m.w && m.SOLID[y][x] === false); };
  /* tiles reachable from the spawn, people counted as obstacles */
  const reach = (id, people = true) => {
    const m = MAPS[id], seen = new Set(), [sx, sy] = m.spawn, q = [[sx, sy]], npc = new Set(people ? (m.NPCS || []).map(n => n.x + ',' + n.y) : []);
    seen.add(sx + ',' + sy);
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = a + ',' + b; if (seen.has(k) || !walk(id, a, b) || npc.has(k)) continue; seen.add(k); q.push([a, b]); } }
    return seen;
  };
  for (const id of Object.keys(MAPS)) {
    const m = MAPS[id];
    ok(m.TER.length === m.h && m.TER.every(r => r.length === m.w), `${id}: grid rows are not all ${m.w} wide`);
    ok(walk(id, m.spawn[0], m.spawn[1]), `${id}: spawn ${m.spawn} is not walkable`);
    if (m.parent) ok(MAPS[m.parent], `${id}: parent ${m.parent} is not an area`);
    const R = reach(id), near = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => R.has((x + dx) + ',' + (y + dy)));
    (m.NPCS || []).forEach(n => ok(near(n.x, n.y), `${id}: ${n.id} at ${n.x},${n.y} can't be reached from the spawn`));
    SPOTS.filter(s => (s.m || PACK.start.area) === id).forEach(s => ok(s.k === 'glow' ? R.has(s.x + ',' + s.y) : near(s.x, s.y), `${id}: spot ${s.w} at ${s.x},${s.y} can't be reached`));
    const R0 = reach(id, false); /* someone may stand on a doorstep: you talk to them there */
    (m.BLD || []).forEach(b => ok(R0.has(b.door + ',' + (b.y + b.h)), `${id}: the door of the building at ${b.x},${b.y} can't be reached`));
    /* no invisible walls: every edge tile you can walk to is an exit */
    if (!m.parent) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if ((x === 0 || y === 0 || x === m.w - 1 || y === m.h - 1) && R0.has(x + ',' + y) && !linkAtTile(id, x, y)) P.push(`${id}: the edge at ${x},${y} is open but leads nowhere (put trees, rocks or a fence there, or make it an exit)`);
    stopsOf(id).forEach(s => ok(s.kind !== 'ferry' || (m.DECOR || []).some(d => d.k === s.decor), `${id}: ferry stop without a ${s.decor} decor`));
  }
  for (const l of LINKS) {
    const tag = `link ${l.id}`;
    ok(['ride', 'ferry', 'door', 'walk'].includes(l.kind), `${tag}: unknown kind ${l.kind}`);
    for (const id of l.ends) {
      if (!ok2(MAPS[id], `${tag}: ${id} is not an area`)) continue;
      const m = MAPS[id], to = otherEnd(l, id);
      if (l.npc) ok(NPC[l.npc[id]] && (m.NPCS || []).some(n => n.id === l.npc[id]), `${tag}: ${l.npc[id]} is not in ${id}`);
      if (l.stop) ok(stopsOf(id, l.stop).length, `${tag}: ${id} has no ${l.stop} stop`);
      if (l.spawn && l.spawn[to]) ok(walk(to, l.spawn[to][0], l.spawn[to][1]), `${tag}: spawn in ${to} is not walkable`);
      if (l.kind === 'walk') {
        const T = atList(l, id), R = reach(id);
        ok(T.length, `${tag}: no edge tiles in ${id}`);
        T.forEach(([x, y]) => { ok(walk(id, x, y), `${tag}: edge ${x},${y} in ${id} is not walkable`); ok(x === 0 || y === 0 || x === m.w - 1 || y === m.h - 1, `${tag}: ${x},${y} is not on the edge of ${id}`); ok(R.has(x + ',' + y), `${tag}: edge ${x},${y} in ${id} can't be reached`); });
      }
      if (l.kind === 'door') {
        const a = l.at[id];
        if (typeof a === 'string') ok(m.TER.some(r => r.includes(a)), `${tag}: no ${a} tile in ${id}`);
        else ok(Array.isArray(a) && (m.BLD || []).some(b => b.door === a[0] && b.y + b.h === a[1]), `${tag}: no building door above ${a} in ${id}`);
      }
    }
  }
  /* every area is reachable from the start when every link is open */
  for (const id of Object.keys(MAPS)) if (!MAPS[id].stub && !MAPS[id].parent) ok(routeTo(WORLD_START, id, { any: 1 }), `${id} can't be reached from ${WORLD_START}`);
  for (const id of Object.keys(MAPS)) if (MAPS[id].parent) ok(LINKS.some(l => l.ends.includes(id)), `${id} has no way in`);
  QUESTS.forEach(q => ok(MAPS[q.map || WORLD_START], `quest ${q.id}: map ${q.map} is not an area`));
  return P;
  function ok2(c, m) { ok(c, m); return !!c; }
}
