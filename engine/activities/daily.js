/* ================= daily ★ requests: an area's people each want something today (two a day, one per person).
   The pool is the area's resources.daily = { pool: [quest-shaped records], open?: () => bool, n?: 2 } (Nazar: Limanlı's DAILY,
   chapters/liman/quests.js). The ★ marker, the HUD chip and the journal rows read requestsToday(). Save fields (legacy): g.daily. ================= */
const dailyRes = (area = CURMAP) => ((MAPS[area] || {}).resources || {}).daily || null;
const dailyOpen = (area = CURMAP) => { const d = dailyRes(area); return !!(d && d.pool && d.pool.length && (!d.open || d.open())); };
function dailyPicks(area = CURMAP) {
  const d = dailyRes(area); if (!d) return [];
  const k = dkey(), P = d.pool, n = d.n || 2; let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const order = P.map((_, i) => i).sort((a, b) => hrand(a, h % 9973, 5) - hrand(b, h % 9973, 5)), out = [], seen = new Set();
  for (const i of order) { if (seen.has(P[i].npc)) continue; seen.add(P[i].npc); out.push(P[i]); if (out.length === n) break; }
  return out;
}
const dailyDone = () => { const g = game(); return g.daily && g.daily.k === dkey() ? g.daily.done : []; };
function dailyFor(id) {
  if (!dailyOpen()) return null;
  const done = dailyDone();
  return dailyPicks().find(d => d.npc === id && !done.includes(d.id)) || null;
}
function markDaily(q) {
  const g = game(); if (!g.daily || g.daily.k !== dkey()) g.daily = { k: dkey(), done: [] };
  if (!g.daily.done.includes(q.id)) { g.daily.done.push(q.id); const a = actState(String(q.id).startsWith('chat:') ? 'chat' : 'daily'); a.n = (a.n || 0) + 1; } /* chats share g.daily; the counts feed the goals */
}
/* today's requests where you are: { list, done } or null */
function requestsToday() {
  try { if (!dailyOpen()) return null; const done = dailyDone(), ps = dailyPicks(); return { list: ps, done: ps.filter(d => done.includes(d.id)).length }; } catch (e) { return null; }
}
defineActivity({
  id: 'daily', name: ['Günün istekleri', 'Daily requests'], areas: '*', legacy: ['daily'],
  marker: id => dailyFor(id) ? '★' : null,
  goals: [{ id: 'daily:5', title: ['5 isteği yerine getir', 'Help with 5 daily requests'], progress: () => [actPeek('daily').n || 0, 5], open: () => Object.keys(MAPS).some(m => dailyOpen(m)), reward: { xp: 80, title: ['Yardımsever', 'Helper'] } }],
});
