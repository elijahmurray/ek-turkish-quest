/* ================= pixel icons, a calmer chat line, the "how it's going" meter, a mute button ================= */
function pxIcon(rows, color, size = 14, flip = false) {
  const h = rows.length, w = rows[0].length; let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') r += `<rect x="${x}" y="${flip ? h - 1 - y : y}" width="1" height="1"/>`; }));
  return `<svg class="px" viewBox="0 0 ${w} ${h}" width="${size}" height="${Math.round(size * h / w)}" fill="${color}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
const THUMB_PX = ['....##....', '....##....', '...###....', '...##.....', '##.######.', '##.#######', '##.######.', '##.#######', '##.######.', '##.#####..'];
/* energy is tea: little tulip glasses that fill and empty */
function pxIcon2(rows, colors, size = 10) {
  const h = rows.length, w = rows[0].length; let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (colors[c]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>`; }));
  return `<svg class="px" viewBox="0 0 ${w} ${h}" width="${size}" height="${Math.round(size * h / w)}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
/* a Turkish tea glass: tulip-shaped glass of dark red tea on a little saucer, with steam when it's full */
const TEA_PX = ['...s..s..', '....s..s.', '.ggggggg.', '.gooooog.', '..gooog..', '...gog...', '..gooog..', '..gooog..', '..ggggg..', 'rrrrrrrrr', '.rrrrrrr.'];
const teaGlass = full => pxIcon2(TEA_PX, { g: full ? '#d8cfc0' : '#cbbd9f', o: full ? '#a8341c' : '#f6ecd6', s: full ? '#cdbfa6' : null, r: full ? '#b8432f' : '#d9c39a' }, 12);
const FLAME_PX = ['..#...', '..##..', '.###.#', '.#####', '######', '##oo##', '#oooo#', '.#oo#.'];
const BOOK_PX = ['.##...##.', '#oo#.#oo#', '#ooo#ooo#', '#ooo#ooo#', '#ooo#ooo#', '#ooo#ooo#', '.###.###.', '....#....'];
const HEART_PX = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
const SPARK_PX = ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'];
const flameIcon = (s = 12) => pxIcon2(FLAME_PX, { '#': '#d9622b', o: '#f2b33a' }, s);
const bookIcon = (s = 30) => pxIcon2(BOOK_PX, { '#': '#5b3a24', o: '#fffaf0' }, s);
const heartIcon = (on, s = 11) => pxIcon(HEART_PX, on ? '#d9452f' : '#e3cfa6', s);
const sparkIcon = (s = 14) => pxIcon(SPARK_PX, '#fdf3dc', s);
const BOLT_PX = ['...##', '..##.', '.##..', '#####', '..##.', '.##..', '##...'];
const SPK_PX = ['...#.....', '..##..#..', '####.#.#.', '####.#.#.', '####.#.#.', '..##..#..', '...#.....'];
const MUTE_PX = ['...#.....', '..##.#.#.', '####..#..', '####.#.#.', '####.....', '..##.....', '...#.....'];
const thumbUp = (s = 14) => pxIcon(THUMB_PX, '#2a7a4f', s);
const thumbDown = (s = 14) => pxIcon(THUMB_PX, '#c8352a', s, true);
const THUMBS = s => s === 3 ? thumbUp() + thumbUp() : s === 2 ? thumbUp() : s === 1 ? thumbDown() : '';
/* one tidy line for what you said: your words (mistakes in red), and on the right a thumb and the XP it earned */
function myBadge(me) {
  if (!me.score) return '';
  const tip = ['', 'Hard to follow, or copied', 'Understood, with a slip', 'Natural and correct'][me.score];
  return `<span class="mbadge" title="${tip}">${THUMBS(me.score)}${me.xp != null ? `<small>+${me.xp} XP${me.hinted ? ' · hint' : ''}</small>` : ''}</span>`;
}
/* how the conversation is going: a small bar under the goal, fills as you speak well */
function talkMeter(D) {
  if (D.showLog) return '';
  const pat = D.pat == null ? 3 : D.pat;
  return `<div class="cmeter" title="Patience: English, nonsense or a reply that doesn’t make sense costs one"><span>Sabır · patience</span><span class="pat">${[0, 1, 2].map(i => heartIcon(i < pat, 14)).join('')}</span></div>`;
  const s = myScores(D); if (!s.length) return '';
  const a = s.reduce((x, y) => x + y, 0) / s.length, pct = Math.round(100 * (a - 1) / 2), tone = a >= 2.5 ? 'g' : a >= 1.8 ? 'm' : 'b';
  return `<div class="cmeter" title="How the conversation is going"><span>How it’s going</span><b class="t${tone}"><i style="width:${Math.max(8, pct)}%"></i></b>${a >= 2 ? thumbUp(12) : thumbDown(12)}</div>`;
}
/* audio on/off right next to the Kese button */
function muteToggle() {
  const on = S.settings.sfx || S.settings.music !== 0;
  S.settings.sfx = on ? 0 : 1; S.settings.music = on ? 0 : 1; persistSettings();
  if (!on) { musicStart(); setTimeout(() => sfx('select'), 50); } else if (MUS && AC) MUS.bus.gain.setTargetAtTime(0, AC.currentTime, .05);
  hud(); toast(on ? 'Sound off' : 'Sound on');
}
const audioOn = () => !!S.settings.sfx || S.settings.music !== 0;
/* every tap on a dialog button gets a tiny click (keyboard presses already make their own) */
document.addEventListener('click', e => { if (e.detail > 0 && e.target.closest && e.target.closest('#dlg button, #sheet button, #hud button, #gnz') && !e.target.closest('.spk, [data-act=g-mute]')) sfx('select'); }, true);
