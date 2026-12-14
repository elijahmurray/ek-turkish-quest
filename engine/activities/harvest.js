/* ================= harvest: wild words in tall grass, spots, glows (and orbs) — the activity registry's first loop =================
   What lives here:
   - each area's resource table (world/areas/<id>.js `resources`) and the legacy lists built from it at load (resSpots → SPOTS,
     resGrass → GRASS, resPools → GPOOL, resOrbs → ORBS; pack files may still push to those, and the roll reads them live)
   - the tall-grass roll (the `tile` hook → onTile) and what a spot holds today (spotNow)
   - everyday words (activities/freq.js): once your first words are in, the grass also brings the pack's frequency-list
     words, and keeps bringing them after the area's own words are caught (this is not respawn)
   - respawn (only with S.settings.respawn, Ayarlar › Oyun, default off): a spot whose word you caught gets a new word each
     day, rolled from the area's tables; when nothing new is left, the grass and the spots bring back words you already
     caught as review encounters (startWild(w, 'review')), weighted toward restless and due words. Off = as before.
   The rest of the loop is still where it was: spots and glows (spotAt, searchSpot, drawSpots) and catching (startWild, the
   `wild` dialog) in core/beats.js, the word list and catchWord in core/words.js.
   Save fields: legacy g.words, g.seenW, g.fled; new (respawn only) g.area[id] = { spot: { 'x,y': { d, w, rv?, used? } }, rv: { d, w: [] } }.

   resources: {
     spots: [{ k: 'rock' | 'pot' | 'bush' | 'basket' | 'barrel', x, y, w, table? }],   things to search (cost 1 energy)
     glows: [{ x, y, w, when?, hint? }],   a rare word that shows up once `when()` (never respawns)
     orbs:  [{ x, y, w, when?, hint? }],   where the bag's "not caught yet" hint says a word appears
     grass: { rects: [[x, y, w, h], …], table: 'grass' },   the tall grass (already `h` in the grid)
     tables: { <id>: { respawn: 'never' | 'daily' | 'step', rate?, cooldown?, entries: [{ w, wt?, band?: [lo, hi], season?, when? }] } },
     daily: { pool, open?, n? }   (engine/activities/daily.js) }
   Tables: `grass` is the grass pool (GPOOL[id] is its live word list), `spots` what a respawned spot rolls from (default:
   the area's spot words and grass words). An entry can be limited by talk level (band, tier() 0–4), season and when(). */

/* ---- building the legacy lists from the areas (called once, at their declarations in beats.js / words.js) ---- */
function resOf(m) { return (MAPS[m] && MAPS[m].resources) || {}; }
function resSpots() {
  const out = [];
  for (const m of Object.keys(MAPS)) {
    const r = resOf(m);
    for (const s of r.spots || []) out.push(Object.assign({ m, k: s.k, x: s.x, y: s.y, w: s.w }, s.table ? { table: s.table } : {}));
    for (const s of r.glows || []) out.push(Object.assign({ m, k: 'glow', x: s.x, y: s.y, w: s.w }, s.when ? { c: s.when } : {}, s.hint ? { hint: s.hint } : {}));
  }
  return out;
}
function resOrbs() {
  const out = [];
  for (const m of Object.keys(MAPS)) for (const o of resOf(m).orbs || []) out.push(Object.assign({ w: o.w, x: o.x, y: o.y, m }, o.when ? { c: o.when } : {}, o.hint ? { hint: o.hint } : {}));
  return out;
}
function resGrass() { const out = {}; for (const m of Object.keys(MAPS)) { const g = resOf(m).grass; if (g && g.rects) out[m] = g.rects.map(r => r.slice()); } return out; }
function resPools() { const out = {}; for (const m of Object.keys(MAPS)) { const t = (resOf(m).tables || {}).grass; if (t && t.entries) out[m] = t.entries.map(e => e.w); } return out; }

/* ---- tables ---- */
const respawnOn = () => !!S.settings.respawn;
const SEASONS = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
const season = (d = new Date()) => SEASONS[d.getMonth()];
const entryOk = e => (!e.band || (tier() >= e.band[0] && tier() <= e.band[1])) && (!e.season || [].concat(e.season).includes(season())) && (!e.when || e.when());
/* a table's entries right now: `grass` follows GPOOL (other files add to it), `spots` defaults to the area's spot + grass words */
function resTable(m, id) {
  const r = resOf(m), t = (r.tables || {})[id] || {}, meta = new Map((t.entries || []).map(e => [e.w, e]));
  let ws;
  if (id === 'grass') ws = GPOOL[m] || [];
  else if (t.entries) ws = t.entries.map(e => e.w);
  else if (id === 'spots') ws = [...new Set([...SPOTS.filter(s => s.m === m && s.k !== 'glow').map(s => s.w), ...(GPOOL[m] || [])])];
  else ws = [];
  return { respawn: t.respawn || 'never', entries: ws.filter(w => WDX[w]).map(w => Object.assign({ w }, meta.get(w) || {})).filter(entryOk) };
}
const fresh = (w, not) => !caught(w) && !fledToday(w) && !knownImported(w) && !(not && not.has(w));
function pickWeighted(list, wt) { const tot = list.reduce((a, x) => a + wt(x), 0); let r = Math.random() * tot; for (const x of list) { r -= wt(x); if (r <= 0) return x; } return list[list.length - 1]; }
function areaState(m) { const g = game(); g.area = g.area || {}; const a = g.area[m] || (g.area[m] = {}); a.spot = a.spot || {}; return a; }
/* a word you already caught that belongs here, to meet again: restless ones most, then due ones; one meeting per word per day */
function reviewPick(m) {
  const top = (MAPS[m] && MAPS[m].parent) || m, st = areaState(top), k = dkey();
  if (!st.rv || st.rv.d !== k) st.rv = { d: k, w: [] };
  const now = Date.now(), list = Object.keys(game().words || {}).filter(tr => WDX[tr] && wordArea(tr) === top && !st.rv.w.includes(tr) && !fledToday(tr));
  if (!list.length) return null;
  const tr = pickWeighted(list, tr => { const md = mood(tr), c = S.cards['z:' + tr]; return md.restless ? 6 : c && c.due <= now ? 3 : 1; });
  st.rv.w.push(tr); persistGame(); return tr;
}
/* a restless word to calm, anywhere you have one ("Words come back every day"): this area's first; one meeting per word per day */
function restlessPick(m) {
  const top = (MAPS[m] && MAPS[m].parent) || m, st = areaState(top), k = dkey();
  if (!st.rv || st.rv.d !== k) st.rv = { d: k, w: [] };
  const list = restlessWords().filter(tr => WDX[tr] && !st.rv.w.includes(tr) && !fledToday(tr)); if (!list.length) return null;
  const here = list.filter(tr => wordArea(tr) === top), tr = rnd(here.length ? here : list);
  st.rv.w.push(tr); persistGame(); return tr;
}
/* the roll: filters (band, season, when) → words you haven't caught → a word that missed you */
function rollWord(m, table, not) {
  const t = resTable(m, table), news = t.entries.filter(e => fresh(e.w, not));
  if (news.length) return { w: pickWeighted(news, e => e.wt || 1).w };
  const rv = reviewPick(m); return rv ? { w: rv, rv: 1 } : null;
}

/* ---- spots: what a spot holds now ({ w, src } or null) ---- */
function spotRoll(s) {
  const st = areaState(s.m), key = s.x + ',' + s.y, k = dkey(); let e = st.spot[key];
  if (e && e.d === k) return e;
  const own = (game().words || {})[s.w];
  if (own && own.t && dkey(new Date(own.t)) === k) e = { d: k, used: 1 }; /* caught here today: it grows back tomorrow */
  else { const taken = new Set(Object.values(st.spot).filter(x => x && x.d === k && x.w).map(x => x.w)), r = rollWord(s.m, s.table || 'spots', taken); e = r ? Object.assign({ d: k }, r) : { d: k, used: 1 }; }
  st.spot[key] = e; persistGame(); return e;
}
function spotNow(s) {
  if (s.c && !s.c()) return null;
  if (!caught(s.w)) return fledToday(s.w) ? null : { w: s.w, src: s.k === 'glow' ? 'glow' : 'spot' };
  if (s.k === 'glow' || !respawnOn()) return null;
  const e = spotRoll(s); if (!e || e.used || !e.w) return null;
  if (e.rv) return { w: e.w, src: 'review' };
  return fresh(e.w) ? { w: e.w, src: 'spot' } : null;
}
function spotSpent(s) { const e = areaState(s.m).spot[s.x + ',' + s.y]; if (e) { e.used = 1; persistGame(); } }

/* ---- the tall grass ---- */
function grassStep(px, py) {
  const t = (TER[py] || [])[px];
  if (t !== 'h' || !pouchCap() || DLG) return false;
  tip('grass');
  if (energy() <= 0) { if (Math.random() < .15) toast('Çok yorgunsun… Have a tea to get your energy back.'); return false; }
  if (W.grassCD > 0) { W.grassCD--; return false; }
  const pool = resTable(CURMAP, 'grass').entries.map(e => e.w).filter(w => fresh(w));
  /* your first words come quickly and are everyday things (duck, apple, dog); the rarer ones once you have a few */
  const first = firstWordsLeft() > 0, easy = pool.filter(w => STARTER.includes(w));
  /* everyday words (activities/freq.js): once your first words are in, about one meeting in three while the area's own
     words last, and every meeting after that, so the grass never runs dry */
  const everyday = !first && freqOn();
  if ((pool.length || everyday) && Math.random() < (first ? .35 : .1)) {
    /* "Words come back every day": about one meeting in four is a word that missed you, even while new ones are left */
    /* (and once the area's own words are all caught, one in four is any word of yours from here: old friends, not only new words) */
    if (!first && respawnOn() && Math.random() < .25) { const rv = restlessPick(CURMAP) || (!pool.length && reviewPick(CURMAP)); if (rv) { W.grassCD = 6; startWild(WDX[rv], 'review'); return true; } }
    const gen = everyday && (!pool.length || Math.random() < .35) ? freqPick(CURMAP) : null;
    if (gen || pool.length) { W.grassCD = first ? 2 : 6; startWild(WDX[gen || rnd(easy.length ? easy : pool)], 'grass'); return true; } }
  /* nothing new left here: with respawn on, a word you already have comes back to be calmed */
  if (!pool.length && respawnOn() && Math.random() < .1) { const rv = reviewPick(CURMAP); if (rv) { W.grassCD = 6; startWild(WDX[rv], 'review'); return true; } }
  return false;
}
defineActivity({
  id: 'harvest', name: ['Kelime avı', 'Word harvest'], areas: '*', legacy: ['words', 'seenW', 'fled'],
  onTile: (x, y) => grassStep(x, y),
  /* every area's word collection: half of it, then all of it (a stamp on the area's tab in Kelimelerim) */
  goals: () => [
    { id: 'harvest:25', title: ['25 kelime yakala', 'Catch 25 words'], progress: () => [Object.keys(game().words || {}).filter(tr => WDX[tr]).length, 25], reward: { xp: 60, title: ['Kelime avcısı', 'Word hunter'] } },
    ...Object.keys(MAPS).filter(m => !MAPS[m].parent && areaCount(m).total >= 4).flatMap(m => [
      { id: `area:${m}:half`, area: m, family: 'area', title: [`${MAPS[m].name}: kelimelerin yarısı`, `Half of ${MAPS[m].name}’s words`], progress: () => { const c = areaCount(m); return [c.found, Math.ceil(c.total / 2)]; }, open: () => !!visitedAreas()[m], reward: { xp: 40 } },
      { id: `area:${m}:all`, area: m, family: 'area', title: [`${MAPS[m].name} sözlüğü`, `Every word in ${MAPS[m].name}`], progress: () => { const c = areaCount(m); return [c.found, c.total]; }, open: () => !!visitedAreas()[m] && !!goalRec(`area:${m}:half`), reward: { xp: 120, stamp: m } }]),
  ],
  resources: m => { const r = resOf(m); return [...(r.spots || []), ...(r.glows || []), ...(r.orbs || []), ...((r.tables || {}).grass || { entries: [] }).entries].map(x => x.w); },
});
