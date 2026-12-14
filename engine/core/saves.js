/* ================= save versions: g.v and the migrations registry ================= */
/* migrations.add(n, fn): fn(g) brings a save from version n−1 to n. migrateSave() (battle.js, on load and after every cloud merge)
   runs migrationsRun(g): every step above g.v, in order, then g.v = n. A step that throws stops there (logged) and runs again next
   time, so a step must be safe to repeat. A brand-new game starts at the latest version (game() in game.js).
   Additive namespaces only (g.act, g.area, g.goals, …): never move g.q or g.xp, the cloud merge reads them. */
const MIGRATIONS = [];
const migrations = {
  add(n, fn) { if (MIGRATIONS.some(m => m.n === n)) throw new Error(`migration ${n} is already registered`); MIGRATIONS.push({ n, fn }); MIGRATIONS.sort((a, b) => a.n - b.n); },
  latest: () => MIGRATIONS.length ? MIGRATIONS[MIGRATIONS.length - 1].n : 0,
};
function migrationsRun(g) {
  for (const m of MIGRATIONS) {
    if ((g.v || 0) >= m.n) continue;
    try { m.fn(g); g.v = m.n; } catch (e) { console.warn('save migration ' + m.n, e); return false; }
  }
  return true;
}
const seed32 = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return (Math.random() * 4294967296) >>> 0; } };
/* v1 (S5): the old Limanlı arrival flag, the places you've been (fast travel), a random seed for generated content */
migrations.add(1, g => {
  migrateArrived(g); /* g.arrived2 → g.arrived.liman (chapters.js) */
  if (!g.visited) visitedAreas(); /* world.js: seeds g.visited from where you are and each area's seen(g) */
  if (g.seed == null) g.seed = seed32();
});
