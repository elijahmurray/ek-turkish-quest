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
/* a little seedling: "you're growing" — what a beginner sees instead of a thumbs-down (there is no thumbs-down) */
const SPROUT_PX = ['.##...##.', '####.####', '.###.###.', '...#.#...', '....#....', '....#....', '...###...'];
const sproutIcon = (s = 14) => pxIcon(SPROUT_PX, '#4f9a3a', s);
const THUMBS = s => s === 3 ? thumbUp() + thumbUp() : s === 2 ? thumbUp() : s === 1 ? sproutIcon() : '';
const SCORE_TIP = ['', 'Keep going — every try counts', 'Understood, with a small slip', 'Natural and correct'];
/* one tidy line for what you said: your words (mistakes in red), and on the right a thumb and the XP it earned */
function myBadge(me) {
  if (!me.score) return '';
  const tip = me.copied ? 'Said from the ideas — try your own words next' : SCORE_TIP[me.score];
  return `<span class="mbadge" title="${tip}">${me.copied ? '' : THUMBS(me.score)}${me.xp != null ? `<small>+${me.xp} XP${me.hinted ? ' · hint' : ''}</small>` : ''}</span>`;
}
/* patience (sabır): little hourglasses, not hearts, so they never get mixed up with friendship.
   It runs in the background and only shows once it has dropped; the very first drop gets a one-line note. */
const HOURGLASS_PX = ['#######', '.#ttt#.', '.#ttt#.', '..#t#..', '...#...', '..#b#..', '.#bbb#.', '.#bbb#.', '#######'];
const hourglass = (full, s = 12) => pxIcon2(HOURGLASS_PX, full ? { '#': '#5b3a24', t: '#d9a441', b: '#fffaf0' } : { '#': '#c9b28a', t: '#fffaf0', b: '#e3cfa6' }, s);
function talkMeter(D) {
  if (D.showLog || D.pat == null || D.pat >= 3) return '';
  const pat = Math.max(0, D.pat), who = D.n ? D.n.name : '';
  return `<div class="cmeter" title="Patience: English, nonsense or a reply that doesn’t make sense costs one"><span class="pat">${[0, 1, 2].map(i => hourglass(i < pat)).join('')}</span><span>Sabır · patience</span></div>${D.patNote ? `<p class="patnote">${esc(who)} biraz şaşırdı. <span>${esc(who)} is a bit lost — try answering in Turkish.</span></p>` : ''}`;
}
/* audio on/off right next to the bag (satchel) button */
function muteToggle() {
  const on = S.settings.sfx || S.settings.music !== 0;
  S.settings.sfx = on ? 0 : 1; S.settings.music = on ? 0 : 1; persistSettings();
  if (!on) { musicStart(); setTimeout(() => sfx('select'), 50); } else if (MUS && AC) MUS.bus.gain.setTargetAtTime(0, AC.currentTime, .05);
  hud(); toast(on ? 'Sound off' : 'Sound on');
}
const audioOn = () => !!S.settings.sfx || S.settings.music !== 0;
/* every tap on a dialog button gets a tiny click (keyboard presses already make their own) */
document.addEventListener('click', e => { if (e.detail > 0 && e.target.closest && e.target.closest('#dlg button, #sheet button, #hud button, #gnz') && !e.target.closest('.spk, [data-act=g-mute]')) sfx('select'); }, true);
/* ---- the bag (bag.js): the satchel on the HUD, pocket icons and word marks ---- */
const BAG_PX = ['...####...', '..#....#..', '.########.', '#ffffffff#', '#ffffffff#', '#fffggfff#', '#lllgglll#', '#llllllll#', '#llllllll#', '.########.'];
const CARD_PX = ['#########', '#ooooooo#', '#o#####o#', '#ooooooo#', '#o###ooo#', '#ooooooo#', '#o####oo#', '#ooooooo#', '#########'];
const JOURNAL_PX = ['########', '#oooooo#', '#o####o#', '#oooooo#', '#o###oo#', '#oooooo#', '#o####o#', '#oooooo#', '###rr###', '...rr...', '...r.r..'];
const MAP_PX = ['#########', '#ooogbbb#', '#oogggbb#', '#ogrrggb#', '#ogrrgoo#', '#oogggoo#', '#ooooooo#', '#########'];
const GEAR_PX = ['....#....', '.#.###.#.', '..#####..', '.##ooo##.', '###ooo###', '.##ooo##.', '..#####..', '.#.###.#.', '....#....'];
const BANG_PX = ['.#####.', '###o###', '###o###', '###o###', '#######', '###o###', '.#####.', '..#....'];
const LOCK_PX = ['..###..', '.#...#.', '.#...#.', '#######', '###o###', '###o###', '#######'];
const STAR_PX = ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.##...##.'];
const bagIcon = (s = 26) => pxIcon2(BAG_PX, { '#': '#5b3a24', f: '#8a5a36', l: '#b07a4a', g: '#e0b040' }, s);
const cardIcon = (s = 18) => pxIcon2(CARD_PX, { '#': '#5b3a24', o: '#fffaf0' }, s);
const journalIcon = (s = 18) => pxIcon2(JOURNAL_PX, { '#': '#5b3a24', o: '#fffaf0', r: '#c8352a' }, s);
const mapIcon = (s = 18) => pxIcon2(MAP_PX, { '#': '#5b3a24', o: '#fffaf0', g: '#6fae4f', b: '#5b9bd5', r: '#c8352a' }, s);
const gearIcon = (s = 18) => pxIcon2(GEAR_PX, { '#': '#5b3a24', o: '#fdf3dc' }, s);
const bangIcon = (s = 12) => pxIcon2(BANG_PX, { '#': '#c8352a', o: '#fffaf0' }, s);
const lockIcon = (s = 12, c = '#8a6e55') => pxIcon2(LOCK_PX, { '#': c, o: '#fdf3dc' }, s);
const starIcon = (s = 12, c = '#5b3a24') => pxIcon(STAR_PX, c, s);
