/* ================= chiptune: little sound effects and quiet 8-bit music, all made live with Web Audio ================= */
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
let MUS = null;
function audio() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    if (!AC._fx) { const c = AC.createGain(); c.gain.value = .9; c.connect(AC.destination); AC._fx = c; }
    return AC;
  } catch (e) { return null; }
}
/* one 8-bit voice: square, triangle or pulse-ish, with a tiny envelope */
function blip(ac, out, f, t, d, { type = 'square', vol = .08, slide = 0, attack = .005 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02);
}
const JINGLES = {
  ok: [[76, .07], [83, .12]],
  no: [[55, .1, 'triangle'], [50, .18, 'triangle']],
  wild: [[84, .05], [0, .03], [84, .05], [88, .1]],
  catch: [[72, .06], [76, .06], [79, .06], [84, .16]],
  calm: [[79, .08, 'triangle'], [84, .16, 'triangle']],
  flee: [[79, .06], [74, .06], [67, .14, 'square', .5]],
  pouch: [[67, .05, 'triangle'], [79, .09, 'triangle']],
  quest: [[72, .1], [72, .1], [72, .1], [76, .22], [79, .1], [76, .1], [84, .34]],
  level: [[60, .06], [64, .06], [67, .06], [72, .06], [76, .06], [79, .06], [84, .3]],
  menu: [[88, .04], [93, .05]],
  talk: [[81, .03], [86, .04]],
  bye: [[79, .08, 'triangle'], [72, .14, 'triangle']],
  meow: [[83, .22, 'triangle', 1.25]],
  step: [[40, .03, 'triangle']],
  nav: [[93, .025]],
  close: [[88, .035], [81, .06]],
  select: [[86, .03], [93, .05]],
};
function chip(kind) {
  if (!S.settings.sfx) return; const ac = audio(); if (!ac) return;
  const j = JINGLES[kind] || JINGLES.ok; let t = ac.currentTime + .01;
  const soft = ['nav', 'select', 'close'].includes(kind) ? .45 : 1;
  for (const [n, d, type, slide] of j) { if (n) blip(ac, ac._fx, NOTE(n), t, d, { type: type || 'square', vol: (type === 'triangle' ? .14 : .06) * soft, slide }); t += d * .9; }
}

/* music: a soft music-box loop per place — bass, a gentle arpeggio and a sparse tune, nothing that nags */
const SONGS = {
  village: { bpm: 84, root: 60, prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], tunes: [[7, 0, 9, 7, 4, 0, 2, 0, 0, 4, 5, 4, 2, 0, -1, 0], [4, 5, 7, 0, 9, 7, 5, 4, 2, 0, 4, 0, 2, 0, 0, 0], [12, 0, 11, 9, 7, 0, 0, 0, 9, 7, 5, 4, 5, 0, 7, 0]], form: [0, -1, 1, 0, -1, 2, -1, 1] },
  liman: { bpm: 76, root: 55, prog: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [2, 5, 9]], tunes: [[12, 0, 11, 9, 7, 0, 9, 0, 4, 0, 5, 7, 9, 0, 7, 0], [7, 9, 12, 0, 14, 12, 9, 0, 7, 0, 9, 7, 5, 4, 2, 0], [4, 0, 7, 0, 9, 0, 12, 11, 9, 0, 7, 0, 5, 0, 4, 0]], form: [0, -1, 1, -1, 0, 2, -1, -1] },
  kadikoy: { bpm: 92, root: 62, prog: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 2, 5]], tunes: [[7, 8, 11, 12, 11, 8, 7, 0, 5, 7, 8, 7, 5, 3, 1, 0], [12, 0, 11, 8, 7, 0, 8, 7, 5, 0, 3, 5, 7, 0, 0, 0], [0, 1, 3, 5, 7, 8, 7, 5, 3, 0, 1, 0, 0, 0, 0, 0]], form: [0, 1, -1, 0, 2, -1, 1, -1] },
};
const musicPref = () => S.settings.music !== 0;
function musicOn() { return musicPref() && !document.hidden && VIEW === 'world' && DSTATE !== 'listening'; }
function musicTick() {
  if (!MUS) return;
  const ac = AC; if (!ac) return;
  if (!musicOn()) { MUS.bus.gain.setTargetAtTime(0, ac.currentTime, .3); return; }
  MUS.bus.gain.setTargetAtTime(.5 * (S.settings.musicVol ?? 1), ac.currentTime, .4);
  const song = SONGS[MUSX || (MAPS[CURMAP] && MAPS[CURMAP].song) || CURMAP] || SONGS[(MAPS[WORLD_START] || {}).song] || SONGS.village, beat = 60 / song.bpm / 2;
  /* after a pause (hidden tab, mic, another view) pick up from now instead of playing every missed beat at once */
  if (MUS.next < ac.currentTime) MUS.next = ac.currentTime + .05;
  while (MUS.next < ac.currentTime + .35) {
    const i = MUS.step, bar = Math.floor(i / 8) % song.prog.length, ch = song.prog[bar], t = MUS.next, pos = i % 8;
    if (pos === 0 || pos === 4) blip(ac, MUS.bus, NOTE(song.root - 24 + ch[0] + (pos === 4 ? 7 : 0)), t, beat * 3.5, { type: 'triangle', vol: .11, attack: .01 });
    const rest = song.form[(i >> 5) % song.form.length] < 0;
    if (!rest || pos % 2 === 0) blip(ac, MUS.lp, NOTE(song.root + ch[[0, 1, 2, 1][pos % 4]] + (pos >= 4 ? 12 : 0)), t, beat * .9, { type: 'square', vol: rest ? .016 : .022 });
    const sec = song.form[(i >> 5) % song.form.length], tune = sec >= 0 ? song.tunes[sec] : null, n = tune && tune[(i % 32) >> 1];
    if (n && i % 2 === 0) blip(ac, MUS.lp, NOTE(song.root + 12 + n), t, beat * 1.7, { type: 'square', vol: .028, attack: .02 });
    MUS.step++; MUS.next += beat;
  }
}
function musicStart() {
  if (MUS || !musicPref()) return; const ac = audio(); if (!ac) return;
  const bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(bus);
  MUS = { bus, lp, step: 0, next: ac.currentTime + .1, iv: setInterval(musicTick, 90) };
}
function musicToggle() {
  S.settings.music = musicPref() ? 0 : 1; persistSettings();
  if (S.settings.music) musicStart(); else if (MUS) MUS.bus.gain.setTargetAtTime(0, AC.currentTime, .1);
  toast(S.settings.music ? 'Music on (N to toggle)' : 'Music off (N to toggle)');
}
/* browsers only allow sound after the player does something */
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { audio(); musicStart(); }, { once: false, passive: true }));
document.addEventListener('keydown', e => { if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA/.test(e.target.tagName) && VIEW === 'world') musicToggle(); });
