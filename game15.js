/* ================= inside Nermin's house: a small room you walk into, with her desk ================= */
/* the room's grid and objects are in world/areas/nhouse.js; this is its painter and its look tags */
Object.assign(LOOK, { desk: ['masa', 'desk', '', ''], bed: ['yatak', 'bed', '', ''], plant: ['saksı', 'flower pot', '', ''], teatable: ['sehpa', 'side table', '', ''], rug: ['kilim', 'woven rug', '', ''], window: ['pencere', 'window', '', ''], shelf: ['kitaplık', 'bookshelf', '', ''], photo: ['fotoğraf', 'photo', '', ''] });
NPC.desk.x = 3; NPC.desk.y = 3; NPC.desk.map = 'nhouse';
const roomObjAt = (x, y) => (MAPS[CURMAP].OBJ || []).find(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
function paintNermin(x, R) {
  const hr = (a, b, s) => hrand(a, b, s);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) {
    const X = i * 16, Y = j * 16, t = MAPS.nhouse.TER[j][i];
    if (t === 'k' || t === 'D') {
      R(X, Y, 16, 16, '#a8774a');
      for (let r = 0; r < 16; r += 4) { R(X, Y + r + 3, 16, 1, '#8f6239'); if (hr(i, j + r, 4) < .5) R(X + (hr(i, r, 5) * 12 | 0), Y + r, 1, 3, '#8f6239'); }
      if (hr(i, j, 9) < .2) R(X + 5, Y + 6, 2, 1, '#7a5232');
      if (t === 'D') { R(X + 2, Y + 3, 12, 10, '#b5482d'); R(X + 3, Y + 4, 10, 8, '#c95a38'); for (let k = 4; k < 13; k += 3) R(X + k, Y + 7, 1, 2, '#f0c27a'); R(X, Y + 14, 16, 2, '#2a1c12'); }
    } else if (t === 'W') {
      R(X, Y, 16, 16, '#e9dcc0'); for (let k = 2; k < 16; k += 6) R(X + k, Y, 1, 16, '#ddcda9');
      if (j === 2) { R(X, Y + 12, 16, 4, '#7a5232'); R(X, Y + 12, 16, 1, '#946540'); }
    } else { R(X, Y, 16, 16, '#5b3a24'); R(X, Y, 16, 2, '#6f4a2f'); if (j === 8) R(X, Y, 16, 3, '#3f2818'); }
  }
  for (const o of MAPS.nhouse.OBJ) {
    const X = o.x * 16, Y = o.y * 16, W2 = o.w * 16;
    if (o.k === 'window') { R(X + 3, Y + 2, W2 - 6, 13, '#7a5232'); R(X + 5, Y + 4, W2 - 10, 9, '#9fd3f0'); R(X + 5, Y + 4, W2 - 10, 3, '#c6e8f8'); R(X + W2 / 2 - 1, Y + 4, 2, 9, '#7a5232'); R(X + 5, Y + 8, W2 - 10, 1, '#7a5232'); R(X + 2, Y + 15, W2 - 4, 2, '#946540'); }
    if (o.k === 'photo') { R(X + 4, Y + 4, 9, 8, '#7a5232'); R(X + 5, Y + 5, 7, 6, '#efe3c8'); R(X + 7, Y + 6, 3, 3, '#8a6e55'); R(X + 6, Y + 9, 5, 2, '#8a6e55'); }
    if (o.k === 'shelf') { R(X + 1, Y + 1, W2 - 2, 30, '#6b4429'); R(X + 3, Y + 3, W2 - 6, 26, '#4a2f1c'); [9, 17, 25].forEach(r => R(X + 3, Y + r, W2 - 6, 2, '#6b4429')); const cols = ['#c8442c', '#3a68b0', '#2a8f7a', '#e9a920', '#8a5a9a', '#efe3c8']; for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const h = 5 + (hr(k, r, 3) * 2 | 0); R(X + 4 + k * 4, Y + 3 + r * 8 + (8 - h) - 1, 3, h, cols[(k + r * 2) % 6]); } }
    if (o.k === 'desk') { R(X + 1, Y + 6, W2 - 2, 4, '#7a4a2a'); R(X + 1, Y + 6, W2 - 2, 1, '#94603a'); R(X + 3, Y + 10, 2, 6, '#5b3a24'); R(X + W2 - 5, Y + 10, 2, 6, '#5b3a24'); R(X + 8, Y + 2, 8, 5, '#fffaf0'); R(X + 16, Y + 2, 8, 5, '#f6ecd6'); R(X + 15, Y + 2, 1, 5, '#c9ad7a'); for (let k = 0; k < 3; k++) { R(X + 9, Y + 3 + k, 5, 1, '#c9b48e'); R(X + 17, Y + 3 + k, 5, 1, '#c9b48e'); } R(X + 26, Y + 1, 3, 5, '#fffaf0'); R(X + 27, Y, 1, 1, '#f2b33a'); }
    if (o.k === 'bed') { R(X + 1, Y + 1, W2 - 2, 30, '#6b4429'); R(X + 3, Y + 3, W2 - 6, 8, '#fffaf0'); R(X + 3, Y + 11, W2 - 6, 18, '#3a8f8a'); for (let k = 0; k < 18; k += 4) R(X + 3, Y + 11 + k, W2 - 6, 1, '#2f7470'); for (let k = 5; k < W2 - 6; k += 6) R(X + k, Y + 14, 2, 2, '#e9a920'); }
    if (o.k === 'plant') { R(X + 4, Y + 9, 8, 6, '#b5482d'); R(X + 5, Y + 8, 6, 1, '#94603a'); R(X + 7, Y + 2, 2, 7, '#3f7a3a'); R(X + 3, Y + 3, 4, 3, '#4f9a3a'); R(X + 9, Y + 1, 4, 4, '#4f9a3a'); R(X + 5, Y + 6, 3, 2, '#5cb85c'); }
    if (o.k === 'teatable') { R(X + 3, Y + 8, 10, 3, '#7a4a2a'); R(X + 5, Y + 11, 2, 4, '#5b3a24'); R(X + 9, Y + 11, 2, 4, '#5b3a24'); R(X + 6, Y + 4, 3, 4, '#c8551c'); R(X + 6, Y + 3, 3, 1, '#fffaf0'); R(X + 5, Y + 8, 5, 1, '#c9ad7a'); }
    if (o.k === 'rug') { R(X + 2, Y + 2, W2 - 4, 28, '#b5482d'); R(X + 4, Y + 4, W2 - 8, 24, '#c95a38'); for (let k = 8; k < W2 - 8; k += 8) { R(X + k, Y + 9, 4, 4, '#3a68b0'); R(X + k + 1, Y + 10, 2, 2, '#f0c27a'); R(X + k, Y + 19, 4, 4, '#2a8f7a'); } R(X + 4, Y + 15, W2 - 8, 2, '#f0c27a'); }
  }
}
/* walking in and out of the room is the nhouse-door link (world/links.js); enterMap and goArea are in world.js */
function mapExit(x, y) {
  return !!hooks.first('tile:exit', x, y); /* a link's edge or door tile (world.js), or another handler's */
}
