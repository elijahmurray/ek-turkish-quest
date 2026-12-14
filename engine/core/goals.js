/* ================= goals that don't need the story: always something to do (docs/GAME_DESIGN.md, refactor S5c) =================
   defineGoal({ id, title: [tr, en], progress: () => [n, N], reward: { xp, stamp?, title?: [tr, en] },
                area?, activity?, npc?, open?: () => bool, family?: 'area' | 'friend' | 'activity' })
   defineGoals(() => [goal, …]) adds goals made from the finished world (areas, people) on first use.
   - A goal is done when n ≥ N: goalsTick() (after every HUD draw, and on a new heart) writes g.goals[id] = { t }.
     Nothing is paid then; the bag's Günlük › Hedefler collects it (g.goals[id].c): XP, a stamp, maybe a title.
   - Families: area word collections (the harvest activity: half, then every word of an area; the whole one stamps the
     area's tab in Kelimelerim), friendships (friendship.js: 3 hearts with someone you know, friends in an area; a pack can
     add a STORY beat with when: hearts(id) ≥ 3, the friendship event), activity milestones (each activity's `goals`).
   - Where they show: Günlük › Hedefler (a badge when one is ready), the objective's fallback when the main thread is done
     (o.goal, o.text gets "· Hedef: …"), and a morning row (the `goals` activity, after "X is waiting for you").
   Saves: g.goals[id] = { t: done, c?: collected }. Old saves start with none and complete what they already have. ================= */
const GOALS = [], GOALGEN = [];
let GOALS_MADE = false;
function defineGoal(gl) {
  if (!gl || !gl.id || typeof gl.progress !== 'function') throw new Error('defineGoal: needs an id and progress()');
  if (GOALS.some(x => x.id === gl.id)) throw new Error(`goal "${gl.id}" is already defined`);
  GOALS.push(Object.assign({ family: gl.npc ? 'friend' : gl.area ? 'area' : 'activity', reward: { xp: 0 } }, gl));
}
function defineGoals(fn) { GOALGEN.push(fn); GOALS_MADE = false; }
function goalsAll() {
  if (!GOALS_MADE) { GOALS_MADE = true; for (const fn of GOALGEN.splice(0)) for (const gl of fn() || []) if (!GOALS.some(x => x.id === gl.id)) defineGoal(gl); }
  return GOALS;
}
const goalRec = id => (game().goals || {})[id] || null;
function goalProg(gl) { try { const [n, N] = gl.progress(); return [Math.max(0, Math.min(n, N)), Math.max(1, N)]; } catch (e) { return [0, 1]; } }
const goalOpen = gl => { try { return !gl.open || !!gl.open(); } catch (e) { return false; } };
/* ready to collect / still going (closest first) / collected */
const goalsReady = () => goalsAll().filter(gl => { const r = goalRec(gl.id); return r && !r.c; });
function goalsOpenList() {
  return goalsAll().filter(gl => !goalRec(gl.id) && goalOpen(gl)).map(gl => ({ gl, p: goalProg(gl) }))
    .sort((a, b) => (b.p[0] / b.p[1]) - (a.p[0] / a.p[1]) || a.p[1] - b.p[1]);
}
function goalsTick() {
  const g = game(); if (!g.intro || (typeof W !== 'undefined' && W && W.sbk)) return 0;
  let n = 0;
  for (const gl of goalsAll()) { if (goalRec(gl.id) || !goalOpen(gl)) continue; const p = goalProg(gl); if (p[0] >= p[1]) { g.goals = g.goals || {}; g.goals[gl.id] = { t: Date.now() }; n++; } }
  if (n) { persistGame(); GOALNEXT = null; }
  return n;
}
function goalClaim(id) {
  const gl = goalsAll().find(x => x.id === id), r = goalRec(id); if (!gl || !r || r.c) return false;
  r.c = Date.now(); const rw = gl.reward || {};
  if (rw.title) game().title = id;
  persistGame(); if (rw.xp) addXP(rw.xp);
  return true;
}
const myTitle = () => { const id = game().title, gl = id && goalsAll().find(x => x.id === id); return gl && gl.reward && gl.reward.title || null; };
/* the next thing to aim for (cached for a second: objective() runs every frame for the markers) */
let GOALNEXT = null;
function goalNext() {
  if (GOALNEXT && Date.now() - GOALNEXT.t < 1000) return GOALNEXT.v;
  const ready = goalsReady()[0], open = goalsOpenList()[0];
  const v = ready ? { gl: ready, ready: 1 } : open ? { gl: open.gl, p: open.p } : null;
  GOALNEXT = { t: Date.now(), v }; return v;
}
const goalLine = x => x.ready ? [`Hedef hazır: ${x.gl.title[0]}`, `Goal done: ${x.gl.title[1]} — collect it in your journal`] : [`Hedef: ${x.gl.title[0]} (${x.p[0]}/${x.p[1]})`, `Goal: ${x.gl.title[1]} (${x.p[0]}/${x.p[1]})`];

/* ---- the families made from the world: friendships (areas: the harvest activity's goals) ---- */
defineGoals(() => {
  const out = [], seen = new Set();
  for (const m of Object.keys(MAPS)) {
    if (MAPS[m].parent) continue;
    const ppl = (MAPS[m].NPCS || []).filter(n => NPC[n.id] && !NPC[n.id].cat && !NPC[n.id].desk);
    if (ppl.length >= 3) out.push({ id: `friends:${m}`, area: m, family: 'friend', title: [`3 arkadaş · ${MAPS[m].name}`, `Three friends in ${MAPS[m].name}`],
      progress: () => [friendsIn(m).length, 3], open: () => !!visitedAreas()[m], reward: { xp: 60, title: [`${MAPS[m].name} dostu`, `Friend of ${MAPS[m].name}`] } });
    for (const n of ppl) {
      if (seen.has(n.id)) continue; seen.add(n.id);
      const nm = NPC[n.id].name;
      out.push({ id: `friend:${n.id}`, npc: n.id, area: m, family: 'friend', title: [`${nm} ile yakın arkadaş ol`, `Become good friends with ${nm} (3 hearts)`],
        progress: () => [hearts(n.id), 3], open: () => hearts(n.id) >= 1, reward: { xp: 40 } });
    }
  }
  return out;
});

/* ---- where goals show ---- */
hooks.on('hud:after', () => { goalsTick(); }, { order: 10, id: 'goals:tick' });
hooks.on('heart', () => { goalsTick(); }, { id: 'goals:heart' });
/* the main thread is done: the next goal is the fallback ("always something to do") */
hooks.on('objective', o => {
  if (!o || !o.done) return o;
  const x = goalNext(); if (!x) return o;
  return Object.assign({}, o, { goal: x.gl.id, text: `${o.text} · ${goalLine(x)[0]}` });
}, { order: -5, id: 'goals:objective' });
defineActivity({
  id: 'goals', name: ['Hedefler', 'Goals'], areas: '*', morningAt: 'end',
  morningRow: () => { const r = goalsReady().length; if (r) return [['goal', `${r} hedef hazır`, `${r} goal${r > 1 ? 's' : ''} done — collect ${r > 1 ? 'them' : 'it'} in your journal`]]; const x = goalNext(); return x ? [['goal', ...goalLine(x)]] : []; },
});

/* collecting (the bag's Günlük › Hedefler) */
function goalCollect(ids) {
  let xp = 0, last = null, title = null;
  for (const id of ids) { const gl = goalsAll().find(x => x.id === id); if (gl && goalClaim(id)) { xp += (gl.reward || {}).xp || 0; last = gl; if ((gl.reward || {}).title) title = gl.reward.title; } }
  if (!last) return false;
  sfx('quest');
  toast(title ? `Yeni unvan: ${title[0]} · New title: ${title[1]} · +${xp} XP` : ids.length > 1 ? `Hedefler tamam · Goals collected · +${xp} XP` : `${last.title[0]} · +${xp} XP`);
  GOALNEXT = null; if (DLG && DLG.kind === 'bag') dlgRender(); hud(); return true;
}
action('g-goal', (a, t, v) => { goalCollect([v]); });
action('g-goal-all', () => { goalCollect(goalsReady().map(gl => gl.id)); });

/* ---- a stamp: a small round seal ---- */
const STAMP_PX = ['..####..', '.#oooo#.', '#oo##oo#', '#o#oo#o#', '#o#oo#o#', '#oo##oo#', '.#oooo#.', '..####..'];
function stampIcon(s = 14, on = true) { return pxIcon2(STAMP_PX, { '#': on ? '#c8352a' : '#c9b28a', o: on ? '#f6d6c9' : '#efe2c4' }, s); }
