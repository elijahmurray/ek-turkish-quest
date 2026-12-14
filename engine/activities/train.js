/* ================= training: practice rounds at a trainer (core/train.js: trainStart, the `train` dialog) =================
   Here: the trainer's "Çalışalım" button and the first entry of its practice menu. Save fields (legacy): g.trCarry. */
defineActivity({
  id: 'train', name: ['Çalışma', 'Training'], areas: '*', legacy: ['trCarry'],
  npcMenu: n => n.trainer ? [`<button data-act="g-sub" data-v="practice"><b>Çalışalım</b><small>${wildWords().length ? `Kelimelerin seni özledi · ` : ''}train, stone trials, listen & repeat</small></button>`] : [],
  practice: n => n.trainer ? [`<button data-act="g-tame"><b>Train with ${esc(n.name)}</b><small>${pouchWords().length ? `Calm your ${pouchWords().length} new word${pouchWords().length > 1 ? 's' : ''} · makes room in your bag` : restlessWords().length ? `${restlessWords().length} word${restlessWords().length > 1 ? 's' : ''} missed you · calm them for +XP` : 'A round of practice · XP for every right answer'}</small></button>`] : [],
  actions: { 'g-tame': () => { startTraining(); } },
});
