/* ================= quick reactions: one short moment a day per person (ENC / ENCPOOL; encToday in core/story_engine.js; the
   `enc` dialog and g-react in core/game.js). Answering right gives a heart and the person's word (ENCW). Save fields (legacy):
   g.enc, the pools' encPick / encUsed / encDone. ================= */
defineActivity({
  id: 'reactions', name: ['Tepkiler', 'Quick reactions'], areas: '*', legacy: ['enc', 'encPick', 'encUsed', 'encDone'],
  resources: m => (MAPS[m].NPCS || []).map(n => ENCW[n.id]).filter(Boolean),
});
