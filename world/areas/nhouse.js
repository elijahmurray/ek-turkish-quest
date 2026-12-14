/* inside Nermin's old house: a small room with her desk (painted by paintNermin, game15.js) */
defineArea({
  id: 'nhouse', name: 'Nermin’in evi', desc: 'Nermin’s old house in Çamlıköy', spawn: [5, 7], parent: 'village', bg: '#2a1c12', paint: paintNermin, song: 'village', resources: {},
  npcs: [],
  grid: [
    'XXXXXXXXXXXX',
    'XWWWWWWWWWWX',
    'XWWWWWWWWWWX',
    'XkkkkkkkkkkX',
    'XkkkkkkkkkkX',
    'XkkkkkkkkkkX',
    'XkkkkkkkkkkX',
    'XkkkkkkkkkkX',
    'XXXXXDXXXXXX',
  ],
  obj: [
    { k: 'desk', x: 2, y: 3, w: 2, h: 1 }, { k: 'bed', x: 9, y: 3, w: 2, h: 2 }, { k: 'plant', x: 10, y: 7, w: 1, h: 1 },
    { k: 'teatable', x: 1, y: 7, w: 1, h: 1 }, { k: 'rug', x: 4, y: 5, w: 4, h: 2, walk: 1 },
    { k: 'window', x: 5, y: 1, w: 2, h: 1, wall: 1 }, { k: 'shelf', x: 8, y: 1, w: 2, h: 2, wall: 1 }, { k: 'photo', x: 2, y: 1, w: 1, h: 1, wall: 1 },
  ],
});
