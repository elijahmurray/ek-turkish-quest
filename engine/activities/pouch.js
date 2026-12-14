/* ================= the pouch (Kese): new-word slots and word moods (wild → calm → tame → loyal; restless when a word misses you) =================
   The moods and slots are in core/beats.js (mood, wildWords, restlessWords, pouchWords, pouchCap); the HUD chips and the
   Kelimelerim pocket in core/bag.js. Here: the morning card's "your words got restless" row. Save fields (legacy): g.pouch, cards z:/n:. */
defineActivity({
  id: 'pouch', name: ['Kese', 'Pouch'], areas: '*', legacy: ['pouch'],
  goals: [{ id: 'pouch:calm10', title: ['10 kelimeyi sakinleştir', 'Calm 10 words'], progress: () => [calmCount(), 10], reward: { xp: 60 } }],
  morningRow: () => { const r = restlessWords().length; return r ? [['words', `${r} kelimen huzursuz`, `${r} of your word${r > 1 ? 's' : ''} got restless — calm them for +XP`]] : []; },
});
