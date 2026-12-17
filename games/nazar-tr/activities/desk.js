/* ================= Nermin's desk: the village's place to practice (an NPC with desk: 1, in her old house). Loaded right after
   engine/core/train.js; the room it stands in is world/areas/nhouse.js, painted by world/nhouse_paint.js ================= */
/* Nermin's desk: the village's place to practice */
function dlgDesk(D) {
  if (D.kind !== 'desk') return '';
  const have = Object.keys(game().words || {}).filter(tr => WDX[tr]).length;
  const intro = actPeek('train').desk === 'offered';
  return `<div class="dh"><span class="deskic">${bookIcon()}</span><div class="plate">Nermin’in masası<small>her old house</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    <p class="story"><span class="trl">Masada bir not var. “Bugün hangi kelimeleri hatırladın?”</span><br><small>A note on the desk. “Which words did you remember today?” · ${have} words collected.</small></p>
    <div class="opts"><button data-act="g-trstart"><b>Çalış</b><small>${intro ? 'İlk üç kart · Your first three cards' : (pouchWords().length ? `${pouchWords().length} new word${pouchWords().length > 1 ? 's' : ''} to calm · ` : restlessWords().length ? `Kelimelerin seni özledi · +XP · ` : '') + 'Up to 8 cards'}</small></button>${qDone('q3') ? `<button data-act="g-trials"><b>Ek taşları</b><small>Stone trials · ${runeCount()} so far</small></button>` : ''}<button data-act="g-hands"><b>Dinle ve tekrarla</b><small>Hands-free: listen and repeat</small></button></div>`;
}

NPC.desk = { id: 'desk', desk: 1, x: 27, y: 5, name: 'Nermin’s desk', sub: 'her old house', where: 'in Nermin’s old house — east along the lane, past the beehives' };
dialog('desk', dlgDesk);
hooks.on('objective', o => {
  if (actPeek('train').desk !== 'offered' || !['village', 'nhouse'].includes(CURMAP)) return o;
  return { npc: 'desk', text: 'Nermin’in masası · Practise three cards at her desk' };
}, { id: 'desk:first', order: 50 });
