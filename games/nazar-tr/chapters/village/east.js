/* ================= a bigger Çamlıköy: the east side — Nermin’s old house, the olive grove, the farm ================= */
/* the east side's terrain, houses and decor are in world/areas/village.js; Nermin's door is a link (world/links.js) */
const VNPCS = [
  { id: 'fadime', x: 31, y: 20, name: 'Fadime Nine', sub: 'farmer · knew Nermin', where: 'at the farm in the southeast', look: { scarf: '#c0392b', shirt: '#6b8e23', apron: '#f4f1ea', pants: '#4a4a55', skin: '#e2a87f' }, role: 'an elderly farmer (Fadime Nine) who grew up with Nermin; generous, always feeding people, fond of proverbs' },
  { id: 'yusuf', x: 31, y: 5, name: 'Yusuf', sub: 'arıcı · beekeeper', where: 'by the beehives on the hill, east of the lane', look: { hat: '#f1e6c8', hair: '#3a2a1e', shirt: '#e9d8a6', pants: '#6b5a3a', skin: '#d99c74' }, role: 'a shy young beekeeper (arıcı) who sells thyme honey and knows every flower on the hill' },
];
MAPS.village.NPCS.push(...VNPCS); VNPCS.forEach(n => { NPC[n.id] = n; });
WORDS.push(Wd('kuş', 'bird', 'birds', 1, 'C'), Wd('kelebek', 'butterfly', 'butterflies', 1, 'C', { soft: 1 }), Wd('arı', 'bee', 'bees', 1, 'C'), Wd('bal', 'honey', '', 1, 'M'),
  Wd('yumurta', 'egg', 'eggs', 1, 'C'), Wd('tavuk', 'chicken', 'chickens', 1, 'C', { soft: 1 }), Wd('bahçe', 'garden', 'gardens', 1, 'C'), Wd('göl', 'pond, lake', 'ponds', 1, 'C'),
  Wd('inek', 'cow', 'cows', 1, 'C', { soft: 1 }), Wd('kavanoz', 'jar', 'jars', 1, 'C'), Wd('hasret', 'longing for someone or somewhere you love', '', 3, 'L'));
['kuş', 'kelebek', 'arı', 'bal', 'yumurta', 'tavuk', 'bahçe', 'göl', 'inek', 'kavanoz', 'hasret'].forEach(w => { WDX[w] = WORDS.find(x => x.tr === w); });
const VSPOTS = [{ m: 'village', k: 'basket', x: 24, y: 21, w: 'tavuk' }, { m: 'village', k: 'pot', x: 34, y: 6, w: 'bal' }, { m: 'village', k: 'rock', x: 30, y: 14, w: 'göl' }, { m: 'village', k: 'basket', x: 27, y: 16, w: 'bahçe' }];
SPOTS.push(...VSPOTS); VSPOTS.forEach(s => { MAPS.village.SOLID[s.y][s.x] = true; });
GPOOL.village.push('kuş', 'kelebek');
QUESTS.push(
  { id: 'qf1', side: 1, npc: 'fadime', after: ['q1'], lv: 1, xp: 90, title: 'Nermin', goal: 'Fadime Nine grew up with Nermin. Ask her what Nermin was like as a girl.', success: 'the learner asked what Nermin was like (e.g. Nermin nasıl biriydi? / çocukken) and reacted to the answer',
    open: ['Sen Nermin’in torunu musun? Gözlerin aynı!', 'Are you Nermin’s grandchild? You have the same eyes!'],
    opts: [['Evet! Nermin çocukken nasıl biriydi?', 'Yes! What was Nermin like as a child?', 1], ['Gözlerim kahverengi.', 'My eyes are brown.', 0], ['Çiftlik güzel.', 'The farm is nice.', 0]],
    win: ['Çok meraklıydı! Her duyduğu kelimeyi bir deftere yazardı. Sen de ona benziyorsun.', 'She was so curious! She wrote every word she heard in a notebook. You take after her.'],
    nudge: ['Ne öğrenmek istersin, evladım?', 'What would you like to know, child?'],
    learn: [['Nasıl biriydi?', 'What was she like?'], ['Çocukken', 'As a child'], ['Ona benziyorsun.', 'You take after her.']], words: ['yumurta', 'imece'] },
  { id: 'qf2', side: 1, npc: 'yusuf', after: ['q3'], lv: 2, xp: 100, title: 'Bal', goal: 'Buy a jar of honey from Yusuf: ask which honey is best and how much a jar costs.', success: 'the learner asked which honey is best (or what kinds there are) and the price of a jar (kavanoz)',
    open: ['Merhaba… Bal ister misiniz?', 'Hi… Would you like some honey?'],
    opts: [['Evet, hangi bal en iyisi? Bir kavanoz kaç lira?', 'Yes, which honey is best? How much is a jar?', 1], ['Arılardan korkuyorum.', 'I’m afraid of bees.', 0], ['Bal tatlı.', 'Honey is sweet.', 0]],
    win: ['Kekik balı en iyisi. Bir kavanoz iki yüz lira… ama size yüz seksen olsun.', 'Thyme honey is the best. A jar is two hundred lira… but for you, one-eighty.'],
    nudge: ['Hangi bal? Kaç kavanoz?', 'Which honey? How many jars?'],
    learn: [['Hangisi en iyisi?', 'Which one is best?'], ['Bir kavanoz kaç lira?', 'How much is a jar?'], ['Size … olsun.', 'For you, let’s say …']], words: ['kavanoz'] });
['qf1', 'qf2'].forEach(id => { QMAP[id] = QUESTS.find(q => q.id === id); });
Object.assign(ENC, {
  fadime: ['Fadime Nine hands you an egg, still warm from the coop.', 'Al, daha sıcacık!', ['Eline sağlık, Fadime Nine!', 'Geçmiş olsun!', 'Hoş bulduk!'], '“Eline sağlık” thanks anyone for something they made or gave with their hands.'],
  yusuf: ['A bee lands on Yusuf’s nose. He doesn’t even blink.', 'Korkma, sokmaz.', ['Vay, çok cesursun!', 'Afiyet olsun!', 'Kolay gelsin!'], '“Cesur” — brave.'],
});
Object.assign(ENCW, { fadime: 'inek', yusuf: 'arı' });
Object.assign(AMB, { fadime: ['Gel evladım, bir ayran iç.', 'Come, child, have an ayran.'], yusuf: ['Bu bal kekik balı. Tadına bakın.', 'This is thyme honey. Have a taste.'] });
Object.assign(REST, { fadime: ['Ayran iç', 'Drink an ayran', 2], yusuf: ['Biraz bal ye', 'Have a spoonful of honey', 2] });
Object.assign(IDIOMS, { fadime: ['Ne ekersen onu biçersin.', 'You reap what you sow.', 'What you put in is what you get out.'], yusuf: ['Bal tutan parmağını yalar.', 'Whoever handles honey licks their fingers.', 'Those close to good things get a taste.'] });
Object.assign(LOOK, { hive: ['arı kovanı', 'beehive', '', ''], hen: ['tavuk', 'chicken', '', ''] });
STORY.push({ id: 'nhouse', n: 'ayse', when: () => !!game().nhouse && CURMAP === 'village', pages: [
  ['nar', 'Nermin’s old house. The shutters are nailed shut and the paint is peeling. Under the doormat: a folded page, in her handwriting.'],
  ['nar', '<span class="trl" style="font-size:20px">“Kelimeler insanı insana bağlar.”</span><br><span class="mute">Words bind people to one another.</span>'],
  ['nar', 'One word on the page glows: <b>hasret</b> — longing for someone or somewhere you love. It slips into your pouch.'] ],
  after: () => { catchWord('hasret', 'story'); hud(); } });
DECOR_PAINT.hive = DECOR_PAINT.hen = DECOR_PAINT.fence2 = decor4;
function decor4(x, R, d, X, Y) {
  if (d.k === 'hive') { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 2, Y + 13, 12, 3); R(X + 3, Y + 3, 10, 10, '#e9c46a'); R(X + 3, Y + 6, 10, 1, '#b8862f'); R(X + 3, Y + 9, 10, 1, '#b8862f'); R(X + 2, Y + 1, 12, 3, '#8a5a36'); R(X + 7, Y + 10, 2, 2, '#3b2a20'); R(X + 3, Y + 12, 10, 1, '#8a5a36'); }
  if (d.k === 'hen') { R(X + 5, Y + 7, 7, 5, '#ffffff'); R(X + 10, Y + 5, 3, 3, '#ffffff'); R(X + 11, Y + 4, 2, 1, '#e0533a'); R(X + 13, Y + 6, 1, 1, '#f1c40f'); R(X + 11, Y + 6, 1, 1, '#2b2230'); R(X + 4, Y + 8, 2, 3, '#e8e2d6'); R(X + 7, Y + 12, 1, 2, '#f1c40f'); R(X + 10, Y + 12, 1, 2, '#f1c40f'); }
  if (d.k === 'fence2') { for (let k = 0; k < 6 * 16; k += 6) R(X + k, Y + 4, 2, 10, '#c9a36a'); R(X, Y + 6, 5 * 16, 2, '#a07850'); R(X, Y + 11, 5 * 16, 2, '#a07850'); }
}
