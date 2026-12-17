/* Chapter 1 · Çamlıköy: the village, Nermin's house and the coast road (a transit area with its own morning greeter
   and its own section of Nermin's book). The registry is chapters.js. */
defineChapter({
  id: 'village', n: 1, name: 'Çamlıköy', sub: 'village', lockedLabel: 'Lv 1+', unlock: () => true,
  areas: ['village', 'nhouse', 'road'], hub: 'village',
  quests: { prefix: ['q', 'rq'], finale: 'q8' }, /* the card shows once, after Erol's favor (q8), not after the muhtar too */
  greeter: 'ayse', morning: ['Günaydın{n}! Kahvaltı hazır, otur biraz.', 'Good morning{n}! Breakfast is ready — sit a moment.'],
  bagDesk: 'Nermin’in masası',
  bag: {
    words: () => qDone('q1') && !!game().pouch,
    journal: () => qDone('q1') && !!game().pouch,
    phr: () => qDone('q2'),
    // Saves that already heard Hasan before the desk quest keep their access.
    practice: () => actPeek('train').desk === 'done' || (!actPeek('train').desk && qDone('q3') && !!game().seen?.tame),
    book: () => qDone('q4'),
    stones: () => runeCount() > 0,
    goals: () => !!(Object.keys(game().goals || {}).length || actPeek('daily').n || actPeek('verbs').n),
    map: () => qDone('q6') || qDone('q8') || !!game().walked,
  },
  trainer: { npc: 'desk', place: 'Nermin’s old house' },
  restLine: ['Köy dinleniyor.', 'The village is resting'],
  /* the muhtar wants to know you first (q7): 2 friends in the village, or 6 words you calmed (FGATE, loop.js) */
  friendGate: { q7: { friends: 2, words: 6 } },
  doneText: () => qDone('l6') ? 'Istanbul awaits — take the ferry' : 'Chapter complete — Limanlı is next',
  cards: {
    end: { lead: '1. Bölüm bitti · Chapter 1 complete', h2: 'Çamlıköy → Limanlı',
      p: () => !dolmusOk() ? '<span class="trl">Sahil yolundan yürü.</span> You talked your way out of the village. Now carry Erol’s bag to <b>Limanlı</b>, a harbor town: jobs, a ferry, and a much faster crowd.' : 'You talked your way out of the village. Next stop: <b>Limanlı</b>, a harbor town: jobs, a ferry, and a much faster crowd.',
      note: () => !dolmusOk() ? 'Sahil yolu doğuda · Walk the coast road: it starts at the east end of the lane, past the beehives. Erol comes after in his dolmuş.' : 'Erol’s dolmuş is waiting at the bus stop. Go find him when you’re ready; you can always ride back to visit.',
      btn: 'Devam ▶' },
  },
  map: { en: 'a small Aegean village' }, book: { name: 'Çamlıköy' },
  local: {
    road: { greeter: 'sukriye', morning: ['Günaydın{n}! Çay hazır, kuzum.', 'Good morning{n}! The tea’s ready, dear.'], restLine: null,
      book: { name: 'Sahil yolu' }, map: { tr: 'Sahil yolu', en: 'the coast road', open: () => areaTop() === 'road' || qDone('q8') } },
  },
});
