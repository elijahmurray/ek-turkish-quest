/* the world's link graph: every way from one area to another (see world.js for the fields).
   post / lock: the waypost at each end (a painted signpost when it has a `dir`) and what it says while closed.
   Everything a link reads from other files (RIDE, BLOCK, ROAD_TXT, dolmusOk, qDone) is read when it's used, not now.

     Nermin's house ─door─ Çamlıköy ─walk─ Sahil yolu ─walk─ Limanlı ─ferry─ Kadıköy (İstanbul picker)
                              └──────────ride (Erol's dolmuş)─────────┘                                    */

/* Erol's dolmuş: after q8, and only once you've walked the coast road (dolmusOk, road.js) */
link({ id: 'dolmus', kind: 'ride', from: 'village', to: 'liman', stop: 'bus', npc: { village: 'erol', liman: 'erol2' },
  blocked: from => from !== 'village' ? null : !qDone('q8') ? 'bus' : !dolmusOk() ? 'walk' : null,
  lines: { liman: 'liman', village: 'village' }, by: ['Dolmuşla', 'by dolmuş'],
  menu: { village: ['Limanlı’ya gidelim!', 'Ride the dolmuş to Limanlı'], liman: ['Köye dönelim.', 'Ride back to Çamlıköy'] },
  hint: { village: 'Take the dolmuş to Limanlı — Erol is at the bus stop', liman: 'Ride back to Çamlıköy — Erol is at the bus stop' },
  post: { village: { at: [18, 4], dx: -8, tr: 'Dolmuş → Limanlı', en: 'minibus to Limanlı' }, liman: { at: [18, 4], dx: -8, tr: 'Dolmuş → Çamlıköy', en: 'minibus to the village' } },
  fast: true, cost: 1 });

/* the Istanbul ferry: Kaptan Necati after l6; from the pier the district picker opens */
link({ id: 'ferry', kind: 'ferry', from: 'liman', to: 'kadikoy', stop: 'ferry', picker: 'istanbul', npc: { liman: 'necati', kadikoy: 'kenan' },
  blocked: from => from === 'liman' && !qDone('l6') ? 'ferry' : null,
  lines: { kadikoy: 'kadikoy', liman: 'liman2' }, by: ['Vapurla', 'by ferry'],
  menu: { liman: ['İstanbul’a gidelim!', 'Choose a district'], kadikoy: ['Haritaya bakalım', 'Choose a district'] },
  hint: { liman: 'Take the ferry to Istanbul — Kaptan Necati is at the pier', kadikoy: 'Take the ferry back — Kenan is at the pier' },
  post: { liman: { at: [19, 22], dy: 2, tr: 'Vapur → İstanbul', en: 'ferry to Istanbul' }, kadikoy: { at: [19, 22], dy: 2, tr: 'Vapur → Limanlı', en: 'ferry back to Limanlı' } },
  fast: true, cost: 1 });

/* Nermin's old house: the first time you reach the door, the story (the nhouse beat) instead of the room */
link({ id: 'nhouse-door', kind: 'door', from: 'village', to: 'nhouse', at: { village: [27, 6], nhouse: 'D' },
  spawn: { nhouse: [5, 7, 'up'], village: [27, 6, 'down'] },
  hint: { village: 'Nermin’in evine gir · Go into Nermin’s old house', nhouse: 'Dışarı çık · Step outside' },
  first: (from, how) => {
    const g = game(); if (from !== 'village' || g.nhouse) return false;
    g.nhouse = 1; persistGame(); if (how === 'step') setTimeout(nextSetup, 200); else nextSetup(); return true;
  } });

/* the coast road, on foot: the village lane's east end ↔ the road's west end (after meeting Ayşe) */
link({ id: 'road-w', kind: 'walk', from: 'village', to: 'road', at: { village: [[35, 7]], road: [[0, 7], [0, 8]] },
  spawn: { road: [1, 7, 'right'], village: [34, 7, 'left'] },
  blocked: from => from === 'village' && !qDone('q1') ? 'tooEarly' : null, note: k => ROAD_TXT[k], by: ['Yürüyerek', 'on foot'],
  hint: { village: 'Limanlı’ya yürü · Walk the coast road to Limanlı (east, past the beehives)', road: 'Köye yürü · Walk west, back to Çamlıköy' },
  post: { village: { at: [34, 8], dir: 1, below: 1, tr: 'Sahil yolu → Limanlı', en: 'the coast road to Limanlı' }, road: { at: [2, 6], dir: -1, tr: '← Çamlıköy', en: 'back to the village' } },
  lock: { village: ['Henüz değil', 'Not yet — Ayşe Teyze seni bekliyor'] },
  fast: true, cost: 2 });
/* … and the road's east end ↔ Limanlı's west lane (after q8) */
link({ id: 'road-e', kind: 'walk', from: 'road', to: 'liman', at: { road: [[47, 7], [47, 8]], liman: [[0, 7]] },
  spawn: { liman: [1, 7, 'right'], road: [46, 7, 'left'] },
  blocked: from => from === 'road' && !qDone('q8') ? 'notYet' : null, note: k => ROAD_TXT[k], by: ['Yürüyerek', 'on foot'],
  hint: { road: 'Limanlı’ya yürü · Walk east to Limanlı, up the bend', liman: 'Sahil yoluna yürü · Walk west onto the coast road' },
  post: { road: { at: [45, 6], dir: 1, tr: 'Limanlı →', en: 'the harbor town' }, liman: { at: [1, 6], dir: -1, tr: '← Sahil yolu · Çamlıköy', en: 'the coast road to the village' } },
  lock: { road: ['Henüz değil', 'Not yet — Çamlıköy needs you first'] },
  fast: true, cost: 2 });
