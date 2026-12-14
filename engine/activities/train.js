/* ================= training: practice rounds at a trainer (core/train.js: trainStart, the `train` dialog) =================
   Here: the trainer's "Çalışalım" button and the first entry of its practice menu. Save fields (legacy): g.trCarry. */
defineActivity({
  id: 'train', name: ['Çalışma', 'Training'], areas: '*', legacy: ['trCarry'],
  npcMenu: n => n.trainer ? [`<button data-act="g-sub" data-v="practice"><b>Çalışalım</b><small>${wildWords().length ? `Kelimelerin seni özledi · ` : ''}train, stone trials, listen & repeat</small></button>`] : [],
  practice: n => n.trainer ? [`<button data-act="g-tame"><b>Train with ${esc(n.name)}</b><small>${pouchWords().length ? `Calm your ${pouchWords().length} new word${pouchWords().length > 1 ? 's' : ''} · makes room in your bag` : restlessWords().length ? `${restlessWords().length} word${restlessWords().length > 1 ? 's' : ''} missed you · calm them for +XP` : 'A round of practice · XP for every right answer'}</small></button>`] : [],
  goals: [{ id: 'train:5', title: ['5 tur çalış', 'Finish 5 practice rounds'], progress: () => [actPeek('train').rounds || 0, 5], reward: { xp: 60, title: ['Çalışkan', 'Hard worker'] } }],
  actions: { 'g-tame': () => { startTraining(); } },
});
