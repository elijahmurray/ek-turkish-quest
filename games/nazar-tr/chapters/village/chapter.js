/* Chapter 1 · Çamlıköy: the village, Nermin's house and the coast road (a transit area with its own morning greeter
   and its own section of Nermin's book). The registry is chapters.js. */
defineChapter({
  id: 'village', n: 1, name: 'Çamlıköy', sub: 'village', lockedLabel: 'Lv 1+', unlock: () => true,
  areas: ['village', 'nhouse', 'road'], hub: 'village',
  quests: { prefix: ['q', 'rq'], finale: ['q7', 'q8'] },
  greeter: 'ayse', morning: ['Günaydın{n}! Kahvaltı hazır, otur biraz.', 'Good morning{n}! Breakfast is ready — sit a moment.'],
  trainer: { npc: 'desk', place: 'Nermin’s old house' },
  restLine: ['Köy dinleniyor.', 'The village is resting'],
  /* the muhtar wants to know you first (q7): 2 friends in the village, or 6 words you calmed (FGATE, loop.js) */
  friendGate: { q7: { friends: 2, words: 6 } },
  doneText: () => qDone('l6') ? 'Istanbul awaits — take the ferry' : 'Chapter complete — Limanlı is next',
  cards: {
    end: { lead: 'Chapter 1 complete', h2: 'Çamlıköy → Limanlı',
      p: 'You talked your way out of the village. Next stop: <b>Limanlı</b>, a harbor town — jobs, a ferry, and a much faster crowd.',
      note: () => qDone('q8') && !dolmusOk() ? 'Walk the coast road to Limanlı: it starts at the east end of the lane, past the beehives. Erol is taking your bag.' : 'Erol’s dolmuş is waiting at the bus stop — go find him when you’re ready. You can always ride back to visit.',
      btn: 'Devam ▶' },
  },
  map: { en: 'a small Aegean village' }, book: { name: 'Çamlıköy' },
  local: {
    road: { greeter: 'sukriye', morning: ['Günaydın{n}! Çay hazır, kuzum.', 'Good morning{n}! The tea’s ready, dear.'], restLine: null,
      book: { name: 'Sahil yolu' }, map: { tr: 'Sahil yolu', en: 'the coast road', open: () => areaTop() === 'road' || qDone('q8') } },
  },
});
