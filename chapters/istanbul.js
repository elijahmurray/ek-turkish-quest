/* Chapter 3 · İstanbul: the districts (Kadıköy so far). Its end card is the writers' K3CARD.end (story_istanbul.js);
   nothing opens it in play yet (the sofra beat leads to the book's ending), so for now it is a storybook state.
   The registry is chapters.js. */
defineChapter({
  id: 'istanbul', n: 3, name: 'İstanbul', sub: 'districts', lockedLabel: 'after Limanlı', unlock: () => qDone('l6'),
  areas: ['kadikoy'], hub: 'kadikoy',
  quests: { prefix: 'k' },
  greeter: 'selim', morning: ['Günaydın{n}! Hadi, bugün ne yapıyoruz?', 'Good morning{n}! So, what are we doing today?'],
  trainer: { npc: 'selim', place: 'Selim Bey’s bench on the quay' },
  doneText: () => `Kadıköy Level ${'I'.repeat(dtier('kadikoy'))} — calm more of its words, or try another district`,
  cards: { end: { lead: K3CARD.end.lead, h2: K3CARD.end.h2, p: K3CARD.end.p, note: K3CARD.end.note, btn: 'Tamam ▶' } },
  map: { en: 'the city · after Limanlı', act: 'g-imap' }, book: { name: 'Kadıköy' },
});
