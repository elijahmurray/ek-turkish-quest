/* ================= rest: tea, food or a nap restores energy once a day per person (core/beats.js: energy, restEnergy, REST).
   Energy stays a core system; this puts the rest button in the person's menu. Save fields (legacy): g.rest, g.nap, g.en. ================= */
defineActivity({
  id: 'rest', name: ['Dinlen', 'Rest'], areas: '*', legacy: ['rest', 'nap', 'en', 'enDay'],
  npcMenu: n => REST[n.id] && !(game().rest || {})[n.id] && energy() < EMAX ? [`<button data-act="g-rest"><b>${esc(REST[n.id][0])}</b><small>${esc(REST[n.id][1])} · +${REST[n.id][2]} energy</small></button>`] : [],
  actions: { 'g-rest': () => { const n2 = DLG.n; if (restEnergy(n2.id, REST[n2.id][2])) { toast(`${REST[n2.id][0]}… +${REST[n2.id][2]} energy`); sfx('heal'); } dlgRender(); } },
});
