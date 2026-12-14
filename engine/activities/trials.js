/* ================= stone trials: win an Ek stone (grammar rune) in a 6-card drill (core/words.js: TRIALS, trialDone, startTrial;
   the stones sheet openTrials). Here: the trainer's "Stone trials" entry. Save fields (legacy): g.runes. ================= */
defineActivity({
  id: 'trials', name: ['Taş sınavları', 'Stone trials'], areas: '*', legacy: ['runes'],
  practice: n => n.trainer && qDone('q3') ? [`<button data-act="g-trials"><b>Stone trials</b><small>Win Ek stones · ${runeCount()} so far</small></button>`] : [],
  goals: [{ id: 'trials:3', title: ['3 Ek taşı kazan', 'Win 3 grammar stones'], progress: () => [runeCount(), 3], reward: { xp: 80 } }],
  actions: { 'g-trials': () => { closeDlg(); openTrials(); } },
});
/* the hands-free audio lesson (app.js startHands), last in the trainer's practice menu */
defineActivity({
  id: 'listen', name: ['Dinle ve tekrarla', 'Listen and repeat'], areas: '*',
  practice: n => n.trainer ? ['<button data-act="g-hands"><b>Listen and repeat</b><small>Hands-free audio lesson</small></button>'] : [],
  actions: { 'g-hands': () => { closeDlg(); startHands(); } },
});
