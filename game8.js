/* ================= keyboard: hold arrows/WASD to walk, Space/Enter to act, arrows + Enter in every dialog ================= */
const KB = (() => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } })();
if (KB) Object.assign(TIPS, {
  move: ['Yürü', 'Hold the arrow keys to walk. Space to talk, search or look.'],
  talk: ['Konuş', 'Type your answer in Turkish and press Enter. Click any word to see what it means.'],
  sparkle: ['Parıltı', 'Something sparkles! Face it and press Space to search (1 energy).'],
  menu: ['Çanta', 'Esc opens your bag: your words, Nermin’s book, stones, journal. 1–6 jump between pockets.'],
});
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const KDIR = { ...ARROWS, w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
const FACEV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const nkey = k => k.length === 1 ? k.toLowerCase() : k;
const faceOf = ([dx, dy]) => dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
const sheetOpen = () => { const s = $('#sheet'); return !!(s && !s.hidden); };
let HELD = [], KBT = 0;
/* macOS sends no keyup for keys let go while Cmd is down, so drop held keys whenever we might miss one */
document.addEventListener('keyup', e => { const k = nkey(e.key); HELD = e.key === 'Meta' ? [] : HELD.filter(h => h !== k); });
window.addEventListener('blur', () => { HELD = []; });
document.addEventListener('visibilitychange', () => { HELD = []; });

/* walking: the newest held direction wins; a step chains straight into the next so holding a key glides */
function keyStep(p) {
  const r = keyMove(p); if (r || !W || W.mapGo || DLG) return r;
  hooks.emit('keyBlocked', p); /* holding a key against something: road.js walks you off the map edge */
  return r;
}
function keyMove(p) {
  const k = HELD[HELD.length - 1]; if (!k || DLG || VIEW !== 'world' || sheetOpen()) return false;
  const v = KDIR[k]; if (!v) return false;
  p.face = faceOf(v);
  const nx = p.x + v[0], ny = p.y + v[1];
  if (blocked(nx, ny)) { const b = buildingAt(nx, ny); if (b && nx === b.door && ny === b.y + b.h - 1 && Date.now() - (W.doorT || 0) > 900) { W.doorT = Date.now(); HELD = []; openDoor(b); } return false; }
  p.path = [[nx, ny]]; p.pend = null; W.spotGo = null; W.doorGo = null; hideLook(); return true;
}
function glowHere(p) { const s = spotAt(p.x, p.y); if (s && s.k === 'glow') { searchSpot(s); return true; } return false; }
function kbHint() { if (Date.now() - KBT < 8000) return; KBT = Date.now(); toast('Arrow keys to walk · Space to talk · Esc for your bag'); }

function worldKeys(e) {
  const p = W.pl, k = nkey(e.key), v = KDIR[k];
  if (v) {
    if (!e.repeat) { HELD = HELD.filter(h => h !== k); HELD.push(k); }
    if (p.path.length > 1) { p.path = p.path.slice(0, 1); p.pend = null; W.spotGo = null; }
    /* reversing mid-step turns around on the spot instead of finishing the tile first */
    if (!e.repeat && p.path.length === 1) { const [tx, ty] = p.path[0]; if (tx - p.x === -v[0] && ty - p.y === -v[1]) { p.path = [[p.x, p.y]]; p.face = faceOf(v); p.pend = null; W.spotGo = null; W.doorGo = null; } }
    if (!p.path.length) keyStep(p);
    return true;
  }
  if (k === ' ' || k === 'Enter' || k === 'e' || k === 'z') { if (!e.repeat) interact(); return true; }
  if (k === 'Escape' || k === 'm' || k === 'i') { const b = $('#hud [data-act="g-pmenu"]'); if (b) { b.click(); afterAct(); } return true; }
  if (k === 'q' || k === 'h') { openHint(); return true; }
  return false;
}
/* Space/Enter: whatever you're facing — a person, a spot, the bus, a tree */
function interact() {
  const tb = $('#tip:not([hidden]):not(.behind) button'); if (tb) { tb.click(); return; }
  const p = W.pl; if (p.path.length) return;
  const [fx, fy] = FACEV[p.face] || [0, 1], tx = p.x + fx, ty = p.y + fy;
  const ro = roomObjAt(tx, ty); if (ro) { if (ro.k === 'desk') { openNpc(NPC.desk); return afterAct(); } showLook(ro.k, tx, ty); return; }
  const c = game().cat && W.cat;
  if (c && Math.round(c.x) === tx && Math.round(c.y) === ty) { DLG = { kind: 'cat' }; dlgRender(); say('Miyav?'); return afterAct(); }
  const n = npcAt(tx, ty); if (n) { openNpc(n); return afterAct(); }
  if (glowHere(p)) return afterAct();
  const s = spotAt(tx, ty); if (s) { searchSpot(s); return afterAct(); }
  const th = objAt(tx, ty);
  if (th === 'bus' || th === 'ferry') { openThing(th); return afterAct(); }
  const bd = buildingAt(tx, ty); if (bd) { openDoor(bd); return afterAct(); }
  if (th) { showLook(th, tx, ty); return; }
  const near = NPCS.find(m => adj(m, p.x, p.y));
  if (near) { p.face = faceOf([near.x - p.x, near.y - p.y]); openNpc(near); return afterAct(); }
  if (c && Math.abs(Math.round(c.x) - p.x) + Math.abs(Math.round(c.y) - p.y) === 1) { DLG = { kind: 'cat' }; dlgRender(); say('Miyav?'); return afterAct(); }
}

/* dialogs, menus and pages: arrows move a highlight, Space/Enter picks, 1–9 picks an answer, Esc backs out */
const NAVSEL = '[data-act]:not([disabled]), [data-tab], input:not([type=hidden]):not([disabled]), textarea, select, a[href]';
const TEXTY = 'input[type=text], input[type=search], input[type=password], input[type=number], input[type=email], input:not([type]), textarea, select';
function navRoot() {
  if (sheetOpen()) return $('#sheet .sh');
  if (VIEW === 'world') { if (DLG && DLG.kind === 'boss') return $('#battle'); const d = $('#dlg'); return d && !d.hidden && DLG ? d : null; }
  return $('#main');
}
const shownEl = el => { if (el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
const navItems = root => [...root.querySelectorAll(NAVSEL)].filter(shownEl);
function navDefault(items) {
  return (KB && items.find(el => ['gIn', 'gRe', 'gWi', 'gTr', 'gBt'].includes(el.id)))
    || items.find(el => el.matches('.opts button, .chs .ch'))
    || [...items].reverse().find(el => el.matches('.btn.co'))
    || items.find(el => !el.matches('.x, [aria-label="Close"], ' + TEXTY))
    || items[0];
}
function focusEl(el) {
  if (!el) return;
  document.querySelectorAll('.kf').forEach(x => x.classList.remove('kf'));
  if (!el.matches('button, input, textarea, select, a[href]')) el.tabIndex = -1;
  el.classList.add('kf'); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' });
}
const curFocus = root => { const a = document.activeElement; return a && a !== document.body && root.contains(a) && a.matches(NAVSEL) && shownEl(a) ? a : null; };
function navGo(root, [dx, dy], from) {
  const items = navItems(root); if (!items.length) return;
  const cur = from || curFocus(root);
  if (!cur) { focusEl(navDefault(items)); return; }
  const a = cur.getBoundingClientRect();
  let best = null, bs = Infinity;
  for (const el of items) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect();
    const along = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
    const ctr = dx ? (b.top + b.bottom) / 2 - (a.top + a.bottom) / 2 : (b.left + b.right) / 2 - (a.left + a.right) / 2;
    const over = dx ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const fwd = dx ? (b.left + b.right - a.left - a.right) * dx : (b.top + b.bottom - a.top - a.bottom) * dy;
    if (fwd <= 2 || along < -Math.min(a.width, a.height) / 2) continue;
    const sc = Math.max(0, along) + (over > 0 ? 0 : Math.abs(ctr) * 2);
    if (sc < bs) { bs = sc; best = el; }
  }
  if (best) { focusEl(best); sfx('nav'); }
}
function afterAct() { setTimeout(autoFocus, 30); setTimeout(autoFocus, 320); }
function autoFocus() {
  if (!KB) return;
  if (DLG && ['enc', 'react'].includes(DLG.kind) && !DLG.pick) return; /* no pre-picked answer: choose with 1–3 or the arrows */
  const root = navRoot(); if (!root || root.id === 'main' || curFocus(root)) return;
  const items = navItems(root); if (items.length) focusEl(navDefault(items));
}
function finishTyping(root) {
  const box = root.querySelector('.dbox'); if (!box) return false;
  const live = [...box.querySelectorAll('.ty:not(.now)')].filter(s => +getComputedStyle(s).opacity < .99);
  if (!live.length) return false; box.querySelectorAll('.ty').forEach(s => s.classList.add('now')); return true;
}
function navKey(e) {
  const root = navRoot(); if (!root) return false;
  const k = e.key, arr = ARROWS[k];
  if (e.target.matches && e.target.matches(TEXTY)) {
    if (k === 'Escape') { e.target.blur(); return true; }
    if (arr && arr[1] && e.target.tagName === 'INPUT') { navGo(root, arr, e.target); return true; }
    return false;
  }
  if (e.target.matches && e.target.matches('input[type=range]') && arr && arr[0]) return false;
  if (k === 'Escape') {
    if (sheetOpen()) { $('#sheet').hidden = true; sfx('close'); afterAct(); return true; }
    /* the letter and the setup questions only move forward with their own buttons: Esc would skip the whole onboarding */
    if (VIEW === 'world' && DLG && ['intro', 'who', 'start', 'place', 'career'].includes(DLG.kind)) return true;
    if (VIEW === 'world' && DLG) { if (['quest', 'chat'].includes(DLG.kind)) byeChat(); else closeDlg(); return true; }
    const tw = $('.toworld'); if (tw) { tw.click(); return true; }
    return false;
  }
  if (arr) { navGo(root, arr); return true; }
  if (/^[1-9]$/.test(k) && (root.id === 'dlg' || root.id === 'battle' || VIEW === 'session')) { const o = navItems(root).filter(el => el.matches('.opts button, .chs .ch'))[+k - 1]; if (o) { o.click(); afterAct(); return true; } return false; }
  if (k === 'Enter' || k === ' ') {
    if (e.repeat) return true;
    if (root.id === 'dlg' && finishTyping(root)) return true;
    const cur = curFocus(root);
    if (cur) { sfx('select'); cur.click(); afterAct(); return true; }
    if (root.id === 'main') return false;
    if (DLG && ['enc', 'react'].includes(DLG.kind) && !DLG.pick && !curFocus(root)) return true; /* answers take a deliberate key (1–3, arrows), never a stray Enter */
    const items = navItems(root), d = navDefault(items); if (!d) return false;
    if (d.matches('.btn.co') && !items.some(el => el.matches('.opts button, .chs .ch'))) { d.click(); afterAct(); } else focusEl(d);
    return true;
  }
  return false;
}
/* a dialog that pops up on its own (tall grass, a story beat) gets a highlighted default too */
if (KB) { let qd = 0; new MutationObserver(() => { if (qd) return; qd = requestAnimationFrame(() => { qd = 0; if (DLG || sheetOpen()) autoFocus(); }); }).observe(document.body, { childList: true, subtree: true }); }
