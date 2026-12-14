/* ================= harvest: wild words in tall grass, spots, glows (and orbs) — the activity registry's first loop =================
   The tall grass roll lives here (the `tile` hook → onTile). The rest of the loop is still where it was:
   spots and glows (SPOTS, spotAt, searchSpot, drawSpots) and catching (startWild, the `wild` dialog) in core/beats.js,
   the word list and catchWord in core/words.js. Save fields (legacy, unchanged): g.words, g.seenW, g.fled. */
function grassStep(px, py) {
  const t = (TER[py] || [])[px];
  if (t !== 'h' || !pouchCap() || DLG) return false;
  tip('grass');
  if (energy() <= 0) { if (Math.random() < .15) toast('Çok yorgunsun… Have a tea to get your energy back.'); return false; }
  if (W.grassCD > 0) { W.grassCD--; return false; }
  const pool = (GPOOL[CURMAP] || []).filter(w => !caught(w) && !fledToday(w) && !knownImported(w));
  /* your first words come quickly and are everyday things (duck, apple, dog); the rarer ones once you have a few */
  const first = firstWordsLeft() > 0, easy = pool.filter(w => STARTER.includes(w));
  if (pool.length && Math.random() < (first ? .35 : .1)) { W.grassCD = first ? 2 : 6; startWild(WDX[rnd(easy.length ? easy : pool)], 'grass'); return true; }
  return false;
}
defineActivity({
  id: 'harvest', name: ['Kelime avı', 'Word harvest'], areas: '*', legacy: ['words', 'seenW', 'fled'],
  onTile: (x, y) => grassStep(x, y),
});
