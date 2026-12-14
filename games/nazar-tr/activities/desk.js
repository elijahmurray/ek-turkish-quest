/* ================= Nermin's desk: the village's place to practice (an NPC with desk: 1, in her old house). Loaded right after
   engine/core/train.js; the room it stands in is world/areas/nhouse.js, painted by world/nhouse_paint.js ================= */
/* Nermin's desk: the village's place to practice */
function dlgDesk(D) {
  if (D.kind !== 'desk') return '';
  const have = Object.keys(game().words || {}).length, all = myWords().length, w = wildWords().length;
  return `<div class="dh"><span class="deskic">${bookIcon()}</span><div class="plate">Nermin’in masası<small>her old house</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    <p class="story">Dust everywhere, but her desk is just as she left it. Her Book of Words lies open — <b>${have} of ${all}</b> words written back in.</p>
    <div class="opts"><button data-act="g-trstart"><b>Çalış</b><small>${pouchWords().length ? `${pouchWords().length} new word${pouchWords().length > 1 ? 's' : ''} to calm · ` : restlessWords().length ? `Kelimelerin seni özledi · +XP · ` : ''}8 cards</small></button>${qDone('q3') ? `<button data-act="g-trials"><b>Ek taşları</b><small>Stone trials · ${runeCount()} so far</small></button>` : ''}<button data-act="g-hands"><b>Dinle ve tekrarla</b><small>Hands-free: listen and repeat</small></button></div>`;
}

NPC.desk = { id: 'desk', desk: 1, x: 27, y: 5, name: 'Nermin’s desk', sub: 'her old house', where: 'in Nermin’s old house — east along the lane, past the beehives' };
dialog('desk', dlgDesk);
