/* ================= the activity registry: the sandbox loops (harvest, pouch, training, trials, daily requests, reactions, chats,
   a pack's own loops such as Nazar's cat) as one kind of thing. Loaded right after hooks.js, so a pack file anywhere can call it.

   defineActivity({
     id, name: [tr, en], areas: '*' | ['village', …]   (top-level areas; an interior counts as its parent),
     state?  — this activity's own save data lives in g.act[id] (actState(id)); legacy fields stay where they were (`legacy: [...]`
               lists them for the docs and activityCheck),
     onTile(x, y)          → true when it took the step         (the `tile` hook, after the road's page)
     onInteract(x, y, how) → true when it took the tap / Space   (the `poke` hook)
     draw(x, cx, cy)       → [{ y, draw }] items for the world   (the `drawSpots` filter)
     npcMenu(n)            → [html] buttons for a person's menu  (the `npcMenu` filter, before the links' ride buttons)
     practice(n)           → [html] buttons for a trainer's "Çalışalım" sub-menu (dlgMenu)
     bagTile               → a bag pocket (definePocket's shape) (the `bagTiles` filter)
     morningRow()          → [row] for the morning card; morningAt: 'top' (default) | 'end' (after "X is waiting for you")
     marker(id, ob)        → '★' / '…' / '' for a person          (the `npcMarker` hook)
     onDay(dkey)           → the first HUD of a new local day     (the `day` hook)
     goals: [defineGoal records] or () => [records] (made on first use), dialogs: { kind: render | [render, { sbk }] }, actions: { name: fn }, sbk: [[name, () => DLG, run?]],
     resources?: (area) => [word, …]   words this activity can hand out (activityCheck checks they exist) })
   Activities run in registration order (engine files first, then the pack's). Every field is optional.
   The hook ids are `act:<hook>`; docs/ARCHITECTURE.md §10 and engine/tests/hooks_check.py list them. ================= */
const ACTIVITIES = [];
function defineActivity(a) {
  if (!a || !a.id) throw new Error('defineActivity: needs an id');
  if (ACTIVITIES.some(x => x.id === a.id)) throw new Error(`activity "${a.id}" is already defined`);
  a = Object.assign({ name: [a.id, a.id], areas: '*' }, a);
  ACTIVITIES.push(a);
  for (const [kind, d] of Object.entries(a.dialogs || {})) Array.isArray(d) ? dialog(kind, d[0], d[1] || {}) : dialog(kind, d);
  for (const [name, fn] of Object.entries(a.actions || {})) action(name, fn);
  /* goals.js: a list, or a function that makes the list once the world is built */
  if (typeof a.goals === 'function') defineGoals(() => a.goals().map(gl => Object.assign({ activity: a.id }, gl)));
  else (a.goals || []).forEach(gl => defineGoal(Object.assign({ activity: a.id }, gl)));
  return a;
}
const activity = id => ACTIVITIES.find(a => a.id === id) || null;
/* this activity's own save data: g.act[id] (created on first write, so old saves stay as they are until then) */
function actState(id) { const g = game(); g.act = g.act || {}; return g.act[id] || (g.act[id] = {}); }
const actPeek = id => ((game().act || {})[id]) || {};
const actTop = () => (MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP;
const actOn = (a, area = actTop()) => a.areas === '*' || (a.areas || []).includes(area);
const actsHere = () => { const t = actTop(); return ACTIVITIES.filter(a => actOn(a, t)); };
/* run one field over the activities here: the first truthy answer, or every answer joined */
function actFirst(f, ...args) { for (const a of actsHere()) if (a[f]) { const r = a[f](...args); if (r != null && r !== false && r !== '') return r; } return null; }
function actAll(f, ...args) { const out = []; for (const a of actsHere()) if (a[f]) { const r = a[f](...args); if (r) out.push(...(Array.isArray(r) ? r : [r])); } return out; }
const actPractice = n => actAll('practice', n).join('');
const actMorning = at => { const out = []; for (const a of actsHere()) if (a.morningRow && (a.morningAt || 'top') === at) { const r = a.morningRow(); if (r) out.push(...r); } return out; };

/* ---- dispatch through the S1 hook points ---- */
hooks.on('tile', (x, y) => actFirst('onTile', x, y) || undefined, { order: 10, id: 'act:tile' });
hooks.on('poke', (x, y, how) => actFirst('onInteract', x, y, how) || undefined, { order: 10, id: 'act:poke' });
hooks.on('drawSpots', (list, x, cx, cy) => { const more = actAll('draw', x, cx, cy); return more.length ? [...list, ...more] : list; }, { order: 10, id: 'act:draw' });
hooks.on('npcMenu', (list, n) => [...actAll('npcMenu', n), ...list], { order: -200, id: 'act:menu' });
hooks.on('npcMarker', (id, ob) => actFirst('marker', id, ob) || undefined, { order: 10, id: 'act:marker' });
hooks.on('bagTiles', list => { const more = ACTIVITIES.filter(a => a.bagTile && !list.some(p => p.id === a.bagTile.id)).map(a => a.bagTile); return more.length ? [...list, ...more].sort((a, b) => a.order - b.order) : list; }, { order: 10, id: 'act:bag' });
hooks.on('day', k => { for (const a of ACTIVITIES) if (a.onDay) try { a.onDay(k); } catch (e) { console.error('activity ' + a.id + ' onDay', e); } }, { order: 10, id: 'act:day' });

/* storybook states of every activity */
const actSbk = () => ACTIVITIES.flatMap(a => (a.sbk || []).map(s => [s[0], s[1], s[2]]));

/* the checker: activityCheck() → list of problems (engine/tests/registry_check.py) */
function activityCheck() {
  const out = [], ids = new Set();
  for (const a of ACTIVITIES) {
    const w = `activity ${a.id}`;
    if (ids.has(a.id)) out.push(`${w}: duplicate id`); ids.add(a.id);
    if (!Array.isArray(a.name) || a.name.length < 2 || !a.name[0] || !a.name[1]) out.push(`${w}: name must be [tr, en]`);
    if (a.areas !== '*') { if (!Array.isArray(a.areas) || !a.areas.length) out.push(`${w}: areas must be '*' or a list`); else for (const m of a.areas) if (!MAPS[m]) out.push(`${w}: unknown area ${m}`); else if (MAPS[m].parent) out.push(`${w}: ${m} is an interior (use ${MAPS[m].parent})`); }
    for (const f of ['onTile', 'onInteract', 'draw', 'npcMenu', 'practice', 'morningRow', 'marker', 'onDay', 'resources']) if (a[f] != null && typeof a[f] !== 'function') out.push(`${w}: ${f} must be a function`);
    if (a.morningAt && !['top', 'end'].includes(a.morningAt)) out.push(`${w}: morningAt must be 'top' or 'end'`);
    for (const k of Object.keys(a.dialogs || {})) if (!DIALOGS[k]) out.push(`${w}: dialog ${k} is not registered`);
    for (const k of Object.keys(a.actions || {})) if (!ACTIONS[k]) out.push(`${w}: action ${k} is not registered`);
    (a.sbk || []).forEach((s, i) => {
      if (!Array.isArray(s) || typeof s[0] !== 'string' || (s[1] && typeof s[1] !== 'function')) { out.push(`${w}: sbk[${i}] must be [name, () => DLG, run?]`); return; }
      if (s[1]) { try { const D = s[1](); if (D && !DIALOGS[D.kind]) out.push(`${w}: sbk "${s[0]}" has no dialog kind ${D.kind}`); } catch (e) { out.push(`${w}: sbk "${s[0]}" threw ${e.message}`); } }
    });
    if (a.resources) for (const m of Object.keys(MAPS)) { let ws = []; try { ws = a.resources(m) || []; } catch (e) { out.push(`${w}: resources(${m}) threw ${e.message}`); } for (const x of ws) if (!WDX[x]) out.push(`${w}: resources(${m}) has unknown word ${x}`); }
  }
  /* goals (goals.js): ids, titles, progress, people */
  if (typeof goalsAll === 'function') for (const gl of goalsAll()) {
    const w = `goal ${gl.id}`;
    if (!Array.isArray(gl.title) || !gl.title[0] || !gl.title[1]) out.push(`${w}: title must be [tr, en]`);
    try { const p = gl.progress(); if (!Array.isArray(p) || p.length !== 2 || !(p[1] > 0) || isNaN(p[0])) out.push(`${w}: progress() must return [n, N] with N > 0`); } catch (e) { out.push(`${w}: progress() threw ${e.message}`); }
    if (gl.npc && !NPC[gl.npc]) out.push(`${w}: unknown person ${gl.npc}`);
    if (gl.area && !MAPS[gl.area]) out.push(`${w}: unknown area ${gl.area}`);
    if (gl.activity && !activity(gl.activity)) out.push(`${w}: unknown activity ${gl.activity}`);
    if (gl.reward && gl.reward.title && (!Array.isArray(gl.reward.title) || gl.reward.title.length < 2)) out.push(`${w}: reward.title must be [tr, en]`);
  }
  /* every area's resource table: words exist, spots sit on the map */
  for (const [m, M] of Object.entries(MAPS)) {
    const r = M.resources || {};
    for (const k of ['spots', 'glows', 'orbs']) (r[k] || []).forEach((s, i) => {
      const w = `${m}.resources.${k}[${i}]`;
      if (!s || !WDX[s.w]) out.push(`${w}: unknown word ${s && s.w}`);
      if (!s || !(s.x >= 0 && s.y >= 0 && s.y < M.TER.length && s.x < M.TER[0].length)) out.push(`${w}: off the map`);
      if (k === 'spots' && s && !['rock', 'pot', 'bush', 'basket', 'barrel'].includes(s.k)) out.push(`${w}: unknown kind ${s.k}`);
      if (s && s.table && !(r.tables || {})[s.table]) out.push(`${w}: no table ${s.table}`);
    });
    for (const [tid, t] of Object.entries(r.tables || {})) {
      const w = `${m}.resources.tables.${tid}`;
      if (!t || (!Array.isArray(t.entries) && tid !== 'spots')) { out.push(`${w}: needs entries`); continue; } /* spots: the area's spot + grass words by default */
      (t.entries || []).forEach((e, i) => { if (!e || !WDX[e.w]) out.push(`${w}.entries[${i}]: unknown word ${e && e.w}`); });
      if (t.respawn && !['never', 'daily', 'step'].includes(t.respawn)) out.push(`${w}: respawn must be never | daily | step`);
    }
    if (r.grass && r.grass.table && !(r.tables || {})[r.grass.table]) out.push(`${m}.resources.grass: no table ${r.grass.table}`);
    if (r.daily && !Array.isArray(r.daily.pool)) out.push(`${m}.resources.daily: needs a pool`);
  }
  return out;
}
