/* Chapter 2 · Limanlı: the harbor town. Its cards are the writers' data: LIM_CARDS.arrive (story_limanli.js) and the
   hand-off card K3CARD (story_istanbul.js). The chapter ends in Kaptan Necati's beat (STORY 'necati', game4.js), which
   opens the end card (finaleBy: 'story'). The registry is chapters.js. */
defineChapter({
  id: 'liman', n: 2, name: 'Limanlı', sub: 'harbor town', lockedLabel: 'after the village', unlock: () => qDone('q8'),
  areas: ['liman'], hub: 'liman',
  quests: { prefix: 'l', finale: 'l6', finaleBy: 'story' },
  greeter: 'zeynep', morning: ['Günaydın{n}! İyi uyudun mu?', 'Good morning{n}! Did you sleep well?'],
  trainer: { npc: 'nuri', place: 'Nuri Hoca’s kıraathane' },
  /* l6 brings its own sgate; this is the fallback for a stones quest without one */
  stonegate: ['Limanlı zor bir yer, kardeşim. Önce birkaç Ek taşı kazan.', 'Limanlı is a tough place, mate. Win a few Ek stones first.'],
  doneText: () => qDone('l6') ? 'Istanbul awaits — take the ferry' : 'Chapter complete — Limanlı is next',
  legacyArrived: 'arrived2', /* saves from before S3 kept the arrival card here */
  cards: {
    arrive: { plate: 'Chapter 2 · Limanlı', p: LIM_CARDS.arrive, btn: 'Hadi bakalım ▶' },
    end: { lead: K3CARD.lead, h2: K3CARD.h2, p: K3CARD.p, note: K3CARD.note, btn: K3CARD.btn, btnEn: K3CARD.btnEn, act: 'g-travel', v: 'kadikoy', wide: 1 },
  },
  map: { en: 'a harbor town · after the village' }, book: { name: 'Limanlı' },
});
