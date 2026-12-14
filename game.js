/* ================= World: Çamlıköy (chapter 1) ================= */
let MW = 22, MH = 28;
let TER = [...Array(MH)].map(() => Array(MW).fill('g'));
const tfill = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && j < MH && i >= 0 && i < MW) TER[j][i] = c; };
const hrand = (i, j, k = 0) => { let h = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
(function buildMap() {
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) if (hrand(i, j, 7) < .07) TER[j][i] = 'f';
  tfill(0, 0, MW, 1, 'T'); tfill(0, 0, 1, 22, 'T'); tfill(MW - 1, 0, 1, 22, 'T');
  [[1, 1], [2, 1], [3, 1], [6, 1], [7, 1], [8, 1], [13, 1], [14, 1], [1, 2], [20, 1], [20, 2], [1, 8], [1, 9], [20, 9], [20, 10], [1, 14], [20, 14], [20, 15], [7, 2]].forEach(([x, y]) => TER[y][x] = 'T');
  tfill(17, 0, 2, 9, 'r');
  tfill(3, 7, 14, 1, 'p'); tfill(4, 6, 1, 1, 'p'); tfill(11, 6, 1, 1, 'p');
  tfill(10, 7, 1, 15, 'p');
  tfill(3, 13, 16, 3, 'q');
  tfill(8, 9, 5, 4, 'q');
  [[8, 9], [12, 9], [8, 11], [12, 11]].forEach(([x, y]) => TER[y][x] = 't');
  TER[15][14] = 'F';
  tfill(2, 17, 6, 4, 'G'); tfill(7, 18, 3, 1, 'p');
  [[12, 18], [13, 20], [8, 21], [12, 21], [18, 21], [20, 20], [7, 4], [15, 3]].forEach(([x, y]) => TER[y][x] = 'o');
  tfill(0, 22, MW, 2, 's'); tfill(0, 24, MW, 4, 'w'); tfill(15, 22, 2, 5, 'd');
})();
let BLD = [
  { x: 2, y: 3, w: 4, h: 3, roof: '#c84b31', wall: '#f4ead6', door: 4 },
  { x: 9, y: 3, w: 5, h: 3, roof: '#3d6db5', wall: '#efe8d8', door: 11, flag: 1 },
  { x: 2, y: 10, w: 4, h: 3, roof: '#a65530', wall: '#f6e4c4', door: 4, sign: '#7a4a2a', chimney: 1 },
  { x: 15, y: 10, w: 4, h: 3, roof: '#2f8f6f', wall: '#eef0e6', door: 17, sign: '#2f8f6f' },
  { x: 14, y: 17, w: 3, h: 3, roof: '#c84b31', wall: '#f4ead6', door: 15 },
  { x: 18, y: 17, w: 3, h: 3, roof: '#b5583e', wall: '#efe2cf', door: 19 },
];
let SOLID = [...Array(MH)].map((_, j) => [...Array(MW)].map((_, i) => 'Towt F'.includes(TER[j][i]) && TER[j][i] !== ' '));
BLD.forEach(b => { for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) SOLID[j][i] = true; });
for (let j = 1; j <= 4; j++) { SOLID[j][17] = true; SOLID[j][18] = true; }

let NPCS = [
  { id: 'ayse', x: 4, y: 6, name: 'Ayşe Teyze', sub: 'your host', where: 'outside the red-roofed house, west along the lane', look: { scarf: '#e0533a', shirt: '#9b59b6', pants: '#3f7a4f', skin: '#f2c49c' }, role: 'a warm, talkative village grandmother (teyze) hosting the learner in her home' },
  { id: 'muhtar', x: 11, y: 6, name: 'Muhtar Rıza Bey', sub: 'village head', where: 'outside the blue-roofed muhtarlık with the flag', look: { hair: '#d9d9de', shirt: '#56627a', pants: '#2f3546', skin: '#e8b48a', stache: '#c9c9cf', tie: '#d0453a' }, role: 'the dignified, slightly formal village headman (muhtar)' },
  { id: 'erol', x: 16, y: 5, name: 'Erol', sub: 'minibus driver', where: 'by the minibus at the top of the road', look: { hair: '#3a2c26', shirt: '#2f9fd0', pants: '#2f3a52', skin: '#d9a07a', stache: '#3a2c26' }, role: 'a cheerful minibus (dolmuş) driver who drives between the village and the town of Limanlı' },
  { id: 'mehmet', x: 4, y: 13, name: 'Mehmet Usta', sub: 'baker', where: 'at the bakery on the west side of the square', look: { hat: '#fbfbfb', hair: '#4a3326', shirt: '#f6f2ea', pants: '#6a6f7e', skin: '#eab48c', stache: '#4a3326', apron: '#e9dcc4' }, role: 'the village baker, busy and proud of his bread' },
  { id: 'hasan', x: 11, y: 10, name: 'Hasan Amca', sub: 'tea garden', where: 'in the tea garden just north of the square', look: { cap: '#7a5233', hair: '#c9c9cf', shirt: '#2f5d7a', pants: '#44403c', skin: '#e2a87f', stache: '#cfcfd4' }, role: 'an old man who runs the tea garden (çay bahçesi) and loves chatting with visitors' },
  { id: 'huseyin', x: 17, y: 13, name: 'Hüseyin', sub: 'grocer', where: 'at the bakkal on the east side of the square', look: { hair: '#5a3a24', shirt: '#f3efe6', apron: '#2f9f72', pants: '#3a3a44', skin: '#e9b08a' }, role: 'the friendly owner of the village grocery shop (bakkal)' },
  { id: 'ali', x: 4, y: 19, name: 'Ali', sub: 'kid · footballer', where: 'on the football field south-west of the square', look: { hair: '#2e1d14', shirt: '#e74c3c', pants: '#f4f4f4', skin: '#f0bb92', shoes: '#f6f6f6', kid: 1 }, role: 'a curious, energetic ten-year-old boy who loves football' },
  { id: 'kemal', x: 16, y: 26, name: 'Kemal', sub: 'fisherman', where: 'at the end of the dock, down on the beach', look: { cap: '#2f6fc2', hair: '#4a3326', shirt: '#f5c242', pants: '#33415a', skin: '#d99c74', stache: '#4a3326' }, role: 'a laid-back fisherman who always has a story' },
];
const NPC = Object.fromEntries(NPCS.map(n => [n.id, n]));
const QUESTS = [
  { id: 'q1', npc: 'ayse', lv: 1, xp: 80, title: 'Hoş geldin!', goal: 'Introduce yourself to Ayşe Teyze: your name and where you’re from.', success: 'the learner said their name and where they are from (any place)',
    open: ['Hoş geldin evladım! Ben Ayşe. Adın ne? Nerelisin?', 'Welcome, dear! I’m Ayşe. What’s your name? Where are you from?'],
    opts: [['Merhaba! Çok uzaktan geliyorum.', 'Hello! I come from far away.', 1], ['Hoş bulduk!', 'Glad to be here!', 0], ['Teşekkür ederim.', 'Thank you.', 0]],
    win: ['Ne güzel! Hoş geldin. Evimiz senin evin.', 'How lovely! Welcome. Our home is your home.'],
    nudge: ['Hoş bulduk, güzel! Peki adın ne, nerelisin?', 'Glad you’re here! So what’s your name, where are you from?'],
    learn: [['Nerelisin?', 'Where are you from?'], ['Çok uzaktan geliyorum.', 'I come from far away.'], ['Evimiz senin evin.', 'Our home is your home.']] },
  { id: 'q2', npc: 'mehmet', giver: 'ayse', after: ['q1'], lv: 1, xp: 80, title: 'Ekmek', give: ['Evladım, bana bir iyilik yapar mısın? Fırından iki ekmek alır mısın?', 'Dear, could you do me a favor? Could you get two loaves from the bakery?'], accept: ['Tabii, hemen!', 'Sure, right away!'],
    goal: 'Buy two loaves of bread at the bakery and ask how much it is.', success: 'the learner asked for two loaves of bread (iki ekmek) and asked the price or paid',
    open: ['Günaydın! Buyurun, ne istersiniz?', 'Good morning! Go ahead, what would you like?'],
    opts: [['İki ekmek alabilir miyim? Ne kadar?', 'Can I get two loaves? How much?', 1], ['Bir çay, lütfen.', 'A tea, please.', 0], ['Günaydın!', 'Good morning!', 0]],
    win: ['Tabii, buyurun! İki ekmek yirmi lira. Afiyet olsun!', 'Sure, here you go! Two loaves, twenty lira. Enjoy!'],
    nudge: ['Günaydın! Ekmek mi istersiniz? Kaç tane?', 'Good morning! Would you like bread? How many?'],
    learn: [['Buyurun.', 'Here you go / go ahead.'], ['İki ekmek alabilir miyim?', 'Can I get two loaves?'], ['Ne kadar?', 'How much?']] },
  { id: 'q2b', npc: 'ayse', after: ['q2'], lv: 1, xp: 30, title: 'Ekmekler', react: 1,
    open: ['Aa, ekmekleri almışsın! Sağ ol, evladım.', 'Oh, you got the bread! Thanks, dear.'], opts: [['Rica ederim!', 'You’re welcome!', 1], ['Afiyet olsun!', 'Enjoy your meal!', 0], ['Geçmiş olsun.', 'Get well soon.', 0]],
    why: '“Rica ederim” is the answer to thanks.', learn: [['Rica ederim.', 'You’re welcome.']] },
  { id: 'q3', npc: 'hasan', after: ['q2'], lv: 1, xp: 80, title: 'Çay ve Nermin', goal: 'Order a tea, then ask Hasan Amca whether he knew Nermin.', success: 'the learner ordered tea in Turkish AND asked whether he knew Nermin (e.g. Nermin’i tanıyor musunuz?)',
    open: ['Hoş geldin! Otur, otur. Ne içersin?', 'Welcome! Sit, sit. What’ll you drink?'],
    opts: [['Bir çay, lütfen. Nermin’i tanıyor musunuz?', 'A tea, please. Did you know Nermin?', 1], ['Bir çay, lütfen.', 'A tea, please.', 0], ['İyiyim, teşekkürler.', 'I’m fine, thanks.', 0]],
    win: ['Nermin mi? Tabii tanırım! Fırtınada kitabının sayfaları İstanbul’a uçtu derler. Muhtar Bey sana bir mektup yazarsa, İstanbul’da arşive girebilirsin.', 'Nermin? Of course I knew her! They say the storm blew her book’s pages to Istanbul. If the muhtar writes you a letter, you can get into the archive there.'],
    nudge: ['Çayın geliyor! Başka bir şey sormak ister misin?', 'Your tea’s coming! Anything you want to ask?'],
    learn: [['Bir çay, lütfen.', 'A tea, please.'], ['Nasılsınız?', 'How are you? (polite)'], ['Ne içersin?', 'What will you drink?']] },
  { id: 'q4', npc: 'ali', after: ['q3'], lv: 2, xp: 100, title: 'Ne iş yapıyorsun?', goal: 'Ali is curious what you do — the muhtar asks everyone that too. Tell him about your work.', success: 'the learner described their job or company in at least one sentence',
    open: ['Abi, sen ne iş yapıyorsun? Futbolcu musun?', 'Hey, what do you do? Are you a footballer?'],
    opts: [['Hayır, bir teknoloji şirketim var. Yazılım yapıyoruz.', 'No, I have a tech company. We make software.', 1], ['Evet, futbolcuyum!', 'Yes, I’m a footballer!', 0], ['Bilmiyorum.', 'I don’t know.', 0]],
    win: ['Vay be! Ben de büyüyünce yazılımcı olmak istiyorum!', 'Wow! I want to be a programmer when I grow up!'],
    nudge: ['Hadi söyle abi! Ne iş yapıyorsun?', 'Come on, tell me! What do you do?'],
    learn: [['Ne iş yapıyorsun?', 'What do you do (for work)?'], ['Vay be!', 'Wow!'], ['Bir teknoloji şirketim var.', 'I have a tech company.']] },
  { id: 'q5', side: 1, npc: 'huseyin', after: ['q3'], lv: 2, xp: 100, title: 'Şarj aleti', goal: 'Your phone is dying. Ask Hüseyin for a charger.', success: 'the learner said they need a charger or asked if he has one (şarj aleti)',
    open: ['Merhaba, hoş geldiniz! Bir şey mi lazım?', 'Hello, welcome! Do you need something?'],
    opts: [['Evet, bana bir şarj aleti lazım. Var mı?', 'Yes, I need a charger. Do you have one?', 1], ['Ekmek var mı?', 'Do you have bread?', 0], ['Hoş bulduk!', 'Glad to be here!', 0]],
    win: ['Var tabii! Şu rafta, buyurun.', 'Of course! On that shelf, here you go.'],
    nudge: ['Telefonun mu bitti? Ne lazım?', 'Is your phone dead? What do you need?'],
    learn: [['Bana bir şarj aleti lazım.', 'I need a charger.'], ['Var mı?', 'Is there one? / Do you have it?'], ['Şu rafta.', 'On that shelf.']] },
  { id: 'q6', side: 1, npc: 'kemal', after: ['q3'], lv: 2, xp: 120, title: 'Otobüs', goal: 'Find out what time the bus to Limanlı leaves.', success: 'the learner asked when the bus to Limanlı (or the town) leaves',
    open: ['Selam! Balıklar bugün naz yapıyor. Sen ne arıyorsun?', 'Hi! The fish are playing hard to get today. What are you looking for?'],
    opts: [['Limanlı otobüsü saat kaçta kalkıyor?', 'What time does the Limanlı bus leave?', 1], ['Balık var mı?', 'Are there any fish?', 0], ['Kolay gelsin!', 'Hope it goes easy!', 0]],
    win: ['Sabah dokuzda kalkar. Ama bilet için muhtarın mektubu lazım, haberin olsun!', 'It leaves at nine in the morning. But you need the muhtar’s letter for a ticket, just so you know!'],
    nudge: ['Bir yere mi gidiyorsun? Nereye?', 'Are you going somewhere? Where to?'],
    learn: [['Saat kaçta?', 'At what time?'], ['Otobüs kalkıyor.', 'The bus is leaving.'], ['Sabah dokuzda.', 'At nine in the morning.']] },
  { id: 'q7', npc: 'muhtar', after: ['q4'], lv: 2, xp: 300, title: 'Mektup', goal: 'The muhtar will interview you before he writes your letter. Win him over.', success: 'the learner gave a reason for going to Istanbul, e.g. with “… istiyorum”',
    open: ['Buyurun, oturun. Duydum ki İstanbul’a gitmek istiyormuşsunuz. Neden?', 'Please, sit. I hear you want to go to Istanbul. Why?'],
    opts: [['İstanbul’da bir şirket kurmak istiyorum.', 'I want to start a company in Istanbul.', 1], ['Evet, istiyorum.', 'Yes, I want to.', 0], ['Bilmiyorum.', 'I don’t know.', 0]],
    win: ['Güzel bir hayal! Tamam, mektubunu yazıyorum. Yolun açık olsun!', 'A fine dream! All right, I’m writing your letter. Safe travels!'],
    nudge: ['Anlıyorum. Ama neden? Orada ne yapmak istiyorsunuz?', 'I see. But why? What do you want to do there?'],
    gate: ['Önce Türkçeni biraz daha geliştir, sonra konuşalım. Hasan Amca sana yardım eder.', 'First improve your Turkish a bit more, then we’ll talk. Hasan Amca will help you.'],
    learn: [['Bir şirket kurmak istiyorum.', 'I want to start a company.'], ['Duydum ki…', 'I heard that…'], ['Yolun açık olsun!', 'Safe travels!']] },
  { id: 'q8', npc: 'erol', after: ['q7'], lv: 3, xp: 150, title: 'Bilet', goal: 'Buy a ticket to Limanlı for tomorrow morning.', success: 'the learner asked for a ticket to Limanlı',
    open: ['Nereye gidiyorsun, kardeşim?', 'Where are you headed, brother?'],
    opts: [['Limanlı’ya bir bilet, lütfen. Yarın sabah.', 'One ticket to Limanlı, please. Tomorrow morning.', 1], ['İstanbul’a gidiyorum!', 'I’m going to Istanbul!', 0], ['Merhaba!', 'Hello!', 0]],
    win: ['Mektubun da var, harika! Buyur biletin. Yarın sabah dokuzda görüşürüz!', 'You’ve got the letter too, great! Here’s your ticket. See you tomorrow at nine!'],
    nudge: ['İstanbul’a direkt otobüs yok. Önce Limanlı’ya gitmen lazım. Bilet ister misin?', 'There’s no direct bus to Istanbul. You need to go to Limanlı first. Want a ticket?'],
    learn: [['Limanlı’ya bir bilet, lütfen.', 'One ticket to Limanlı, please.'], ['Nereye gidiyorsun?', 'Where are you going?'], ['Görüşürüz!', 'See you!']] },
];
const ENC = {
  mehmet: ['Mehmet Usta is pulling hot bread out of the oven.', 'Of, çok sıcak!', ['Kolay gelsin!', 'Afiyet olsun!', 'Geçmiş olsun.'], 'Say “Kolay gelsin” to anyone hard at work.'],
  ayse: ['You’ve just finished Ayşe Teyze’s börek. It was amazing.', 'Beğendin mi?', ['Eline sağlık!', 'Kolay gelsin!', 'Hoş bulduk!'], '“Eline sağlık” — health to your hands — thanks whoever cooked.'],
  hasan: ['Hasan Amca sneezes loudly.', 'Hapşu!', ['Çok yaşa!', 'Afiyet olsun!', 'Aynen!'], 'After a sneeze: “Çok yaşa!” He’ll answer “Sen de gör!”'],
  ali: ['Ali juggles the ball twenty times without dropping it.', 'Bak abi, bak!', ['Maşallah!', 'Geçmiş olsun.', 'Boş ver.'], '“Maşallah” admires something without jinxing it.'],
  huseyin: ['Hüseyin says he had the flu all week.', 'Bütün hafta hastaydım.', ['Geçmiş olsun.', 'Kolay gelsin!', 'Eline sağlık!'], '“Geçmiş olsun” — may it pass — for illness or bad luck.'],
  kemal: ['Kemal tells a long, fast story. You caught about three words.', '…ve o balık var ya, böyle kocaman…', ['Tekrar eder misin?', 'Haklısın.', 'Aynen!'], 'When you’re lost, ask: “Tekrar eder misin?”'],
  muhtar: ['The muhtar greets you at his door.', 'Hoş geldiniz!', ['Hoş bulduk!', 'Hoş geldiniz!', 'Rica ederim.'], 'The fixed reply to “Hoş geldin(iz)” is “Hoş bulduk.”'],
  erol: ['You help Erol lift a heavy box into the minibus.', 'Sağ ol kardeşim!', ['Rica ederim.', 'Afiyet olsun!', 'Çok yaşa!'], '“Rica ederim” answers thanks.'],
};
const AMB = {
  ayse: ['Yemek hazır olunca seni çağırırım.', 'I’ll call you when the food is ready.'], muhtar: ['Köyümüzü beğendiniz mi?', 'Do you like our village?'],
  erol: ['Limanlı’ya gitmek mi? Önce köyde işini bitir, kardeşim.', 'Going to Limanlı? Finish your business in the village first, mate.'], mehmet: ['Ekmeklerimiz her sabah taze.', 'Our bread is fresh every morning.'],
  hasan: ['Bir çay daha? Otur biraz.', 'Another tea? Sit for a while.'], huseyin: ['Bir şey lazım olursa buradayım.', 'If you need anything, I’m here.'],
  ali: ['Abi, top oynayalım mı?', 'Hey, shall we play ball?'], kemal: ['Deniz bugün çok sakin.', 'The sea is very calm today.'],
};

/* ---------- game state ---------- */
function game() {
  const g = S.settings.game || (S.settings.game = {});
  g.q = g.q || {}; g.given = g.given || {}; g.enc = g.enc || {}; g.stats = g.stats || { say: 0, listen: 0, talk: 0 }; g.phr = g.phr || [];
  if (g.xp == null) g.xp = Object.values(S.log).reduce((a, v) => a + (v.xp || 0), 0);
  if (!g.pos) g.pos = { x: 17, y: 7 };
  return g;
}
let gpT = null;
const persistGame = () => { saveLocal(); clearTimeout(gpT); gpT = setTimeout(persistSettings, 1500); };
const lvXP = n => 100 * n * (n - 1);
const level = (xp = game().xp) => { let n = 1; while (xp >= lvXP(n + 1)) n++; return n; };
function gainXP(n) {
  const g = game(), before = level(); g.xp += n; persistGame();
  const now = level(); if (now > before) levelUp(now);
}
function levelUp(n) {
  sfx('ok'); setTimeout(() => sfx('ok'), 180);
  toast(`Level up! You’re now Lv ${n}.`); setTimeout(() => sfx('level'), 700);
  if (VIEW === 'world') hud();
}
const qDone = id => game().q[id] === 'done';
function questState(q) {
  if (q.career && q.career !== (game().career || 'ent')) return 'hidden';
  if (qDone(q.id)) return 'done';
  if (q.tier && dtier(q.map) < q.tier) return 'locked';
  if ((q.after || []).some(a => !qDone(a) && !(QMAP[a] && QMAP[a].career && QMAP[a].career !== (game().career || 'ent')))) return 'locked';
  if (q.giver && !game().given[q.id]) return 'give';
  if (level() < qlv(q) || !fgateOk(q)) return 'gated';
  return 'open';
}
/* what to do next; later files adjust it through the `objective` filter (hooks.js) */
function objective() { return hooks.filter('objective', objectiveBase()); }
function objectiveBase() {
  const CM = (MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP;
  const live = q => ['give', 'open', 'gated'].includes(questState(q));
  const local = QUESTS.filter(q => (q.map || 'village') === CM && live(q) && !q.career && !q.side);
  const far = QUESTS.find(q => (q.map || 'village') !== CM && live(q) && !q.career && !q.side);
  if (!local.length && far) { const hop = nextHop(CM, far.map || 'village'); return { q: far, text: hopText(CM, hop), npc: hopNpc(CM, hop), travel: 1, to: hop }; }
  const order = [...QUESTS.filter(q => !q.career), ...QUESTS.filter(q => q.career)]; /* the main thread first; career side stories after */
  for (const q of order) {
    const s = questState(q);
    if ((q.map || 'village') !== CM || q.side) continue;
    if (s === 'give') return { q, text: `Talk to ${NPC[q.giver].name} — ${NPC[q.giver].where}`, npc: q.giver };
    if (s === 'open' && q.stones && runeCount() < q.stones) return { q, text: `Win ${q.stones} Ek stones in trials at ${trainerPlace()} (${runeCount()}/${q.stones})`, npc: trainerId(), gated: 1 };
    if (s === 'open') return { q, text: q.react ? `Bring the bread back to ${NPC[q.npc].name}` : q.goal, npc: q.npc, where: NPC[q.npc].where };
    if (s === 'gated' && level() >= qlv(q)) return fgateObj(q);
    if (s === 'gated') return { q, text: `Reach Lv ${qlv(q)} to continue — train with ${NPC[trainerId()].name} or chat with people`, npc: trainerId(), gated: 1 };
  }
  return { text: CURMAP === 'kadikoy' ? `Kadıköy Level ${'I'.repeat(dtier('kadikoy'))} — calm more of its words, or try another district` : qDone('l6') ? 'Istanbul awaits — take the ferry' : 'Chapter complete — Limanlı is next', done: 1 };
}
function npcMarker(id) {
  const ob = objective(); if (ob.npc === id && !ob.done) return ob.gated ? '?' : '!';
  const hm = hooks.first('npcMarker', id, ob); if (hm) return hm;
  if (dailyFor(id)) return '★';
  const more = QUESTS.some(q => { const s = questState(q); return (s === 'give' && q.giver === id) || (s === 'open' && q.npc === id); });
  return more || (qDone('q1') && game().enc[id] !== dkey() && ENC[id]) ? '…' : ''; /* no chatter bubbles until you've met Ayşe */
}
function learnPhrases(list) {
  const g = game(); let n = 0;
  for (const [tr, en] of list) { const id = 'p:' + hash(tr); if (addCustom(id, 'world', { kind: 'sent', tr, en, why: `Learned in ${MAPS[CURMAP].name}.` })) n++; if (!g.phr.includes(tr)) g.phr.push(tr); }
  persistGame(); if (n) learnFx(list.slice(-n)); return n;
}

/* ---------- pixel art (cozy) ---------- */
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const shade = (h, f) => '#' + hx(h).map(v => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))))).map(v => v.toString(16).padStart(2, '0')).join('');
const HD = ['...hhhhhh...', '..hhhHHhhh..', '.hhhHHhhhhh.', '.hhhhhhhhhh.', '.hhsshhsshh.', '.hssssssssh.', '.hsessssesh.', '.hsessssesh.', '..ssskksss..', '...kssssk...'];
const HU = ['...hhhhhh...', '..hhhHHhhh..', '.hhhHHhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '..hhhhhhhh..', '...hhhhhh...'];
const HL = ['...hhhhhh...', '..hhhHHhhh..', '.hhhHHhhhhh.', '.hhhhhhhhhh.', '.hsshhhhhhh.', '.hssssshhhh.', '.sessssshhh.', '.sessssshhh.', '..ssskssshh.', '...kssssk...'];
const HR = HL.map(r => [...r].reverse().join(''));
const BODY = ['....ssss....', '..cccccccc..', '.cccccccccc.', '.cccccccccc.', '.cdccccccdc.', '.cdccccccdc.', '.cccccccccc.', '.appppppppa.', '..pppppppp..'];
const LEGS = [['..ppq..qpp..', '..ppq..qpp..', '..ppq..qpp..', '..ppq..qpp..', '..bbb..bbb..', '.bbbb..bbbb.'],
  ['..ppq..qpp..', '..ppq..qpp..', '..ppq..qpp..', '..bbb..qpp..', '.bbbb..bbb..', '.......bbbb.'],
  ['..ppq..qpp..', '..ppq..qpp..', '..ppq..qpp..', '..ppq..bbb..', '..bbb.bbbb..', '.bbbb.......']];
const SPR = new Map();
function sprite(id, L, face, frame) {
  const key = id + face + frame; if (SPR.has(key)) return SPR.get(key);
  const G = [...Array(32)].map(() => Array(16).fill(null));
  const OX = 2, OY = 5;
  const put = (x, y, c) => { if (y >= 0 && y < 32 && x >= 0 && x < 16) G[y][x] = c; };
  const get = (x, y) => (y >= 0 && y < 32 && x >= 0 && x < 16) ? G[y][x] : null;
  const hair = L.scarf || L.hair || '#5a3a28';
  const pal = { h: hair, H: shade(hair, 1.3), s: L.skin, k: shade(L.skin, .84), e: '#2b2230', c: L.shirt, d: shade(L.shirt, .82), a: L.skin, p: L.pants, q: shade(L.pants, .8), b: L.shoes || '#5b3f2c' };
  const head = face === 'up' ? HU : face === 'left' ? HL : face === 'right' ? HR : HD;
  let body = [...BODY], legs = LEGS[[0, 1, 0, 2][frame % 4]];
  if (L.kid) { body = body.filter((_, i) => i !== 3 && i !== 6); legs = legs.filter((_, i) => i !== 1); }
  const rows = [...head, ...body, ...legs], top = OY + (L.kid ? 3 : 0);
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') put(i + OX, j + top, pal[ch]); }));
  const T = (x, y, c) => put(x + OX, y + top, c);
  const at = (x, y) => get(x + OX, y + top);
  const isHair = (x, y) => { const c = at(x, y); return c === pal.h || c === pal.H; };
  const sideFace = face === 'left' || face === 'right', mir = x => face === 'right' ? 11 - x : x;
  if (L.scarf) {
    [[4, 1], [7, 2], [2, 3], [9, 3], [5, 4], [1, 6], [10, 6]].forEach(([x, y]) => { if (isHair(x, y)) T(x, y, shade(L.scarf, 1.55)); });
    if (face !== 'up') for (let x = 3; x <= 8; x++) T(x, 9, L.scarf);
  }
  if (L.long) {
    const hc = L.hair, hd = shade(L.hair, .82);
    if (face === 'down') for (let y = 4; y <= 12; y++) { T(0, y, hc); T(11, y, hc); if (y >= 8) { T(1, y, hd); T(10, y, hd); } }
    else if (face === 'up') for (let y = 8; y <= 12; y++) for (let x = y > 10 ? 2 : 1; x <= (y > 10 ? 9 : 10); x++) T(x, y, y === 12 ? hd : hc);
    else for (let y = 4; y <= 12; y++) for (const x of y < 10 ? [9, 10, 11] : [8, 9, 10]) T(mir(x), y, y > 9 ? hd : hc);
  }
  if (L.cap) {
    for (let y = 0; y <= 3; y++) for (let x = 0; x < 12; x++) if (isHair(x, y)) T(x, y, y === 1 && x > 3 && x < 7 ? shade(L.cap, 1.3) : L.cap);
    const brim = shade(L.cap, .7);
    if (face === 'down') for (let x = 1; x <= 10; x++) T(x, 4, brim);
    if (sideFace) for (let x = 0; x <= 5; x++) T(mir(x), 4, brim);
  }
  if (L.hat) {
    for (let y = -4; y <= 2; y++) for (let x = 2; x <= 9; x++) if (!(y === -4 && (x === 2 || x === 9))) T(x, y, x >= 8 ? shade(L.hat, .88) : L.hat);
    for (let x = 1; x <= 10; x++) T(x, 3, shade(L.hat, .8));
  }
  if (L.stache) { if (face === 'down') for (let x = 3; x <= 8; x++) T(x, 8, L.stache); if (sideFace) for (let x = 1; x <= 3; x++) T(mir(x), 8, L.stache); }
  const b0 = 10;
  if (L.tie && face === 'down') for (let y = b0 + 1; y <= b0 + 6; y++) { T(5, y, L.tie); T(6, y, L.tie); }
  if (L.apron && face !== 'up') for (let y = b0 + 3; y <= b0 + 8; y++) for (let x = 2; x <= 9; x++) T(x, y, y === b0 + 3 ? shade(L.apron, 1.15) : L.apron);
  if (L.pack) {
    if (face === 'down') for (let y = b0 + 1; y <= b0 + 5; y++) { T(2, y, L.pack); T(9, y, L.pack); }
    if (face === 'up') for (let y = b0 + 1; y <= b0 + 7; y++) for (let x = 2; x <= 9; x++) T(x, y, y === b0 + 1 ? shade(L.pack, 1.25) : y === b0 + 7 ? shade(L.pack, .8) : L.pack);
    if (sideFace) for (let y = b0 + 2; y <= b0 + 7; y++) for (let x = 9; x <= 11; x++) T(mir(x), y, x === 11 ? shade(L.pack, .8) : L.pack);
  }
  const out = G.map(r => [...r]);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
    if (G[y][x]) continue;
    const n = get(x, y + 1) || get(x - 1, y) || get(x + 1, y) || get(x, y - 1);
    if (n) out[y][x] = shade(n, .45);
  }
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 32; const x = cv.getContext('2d');
  out.forEach((r, j) => r.forEach((c, i) => { if (c) { x.fillStyle = c; x.fillRect(i, j, 1, 1); } }));
  SPR.set(key, cv); return cv;
}
function drawPerson(x, ox, oy, id, L, face = 'down', frame = 0, bob = 0) {
  x.fillStyle = 'rgba(40,30,20,.22)'; x.fillRect(ox + 5, oy + 14, 6, 1); x.fillRect(ox + 4, oy + 15, 8, 1);
  x.drawImage(sprite(id, L, face, frame), ox, oy - 14 + bob);
}
function drawMarker(x, ox, oy, m, t) {
  if (!m) return;
  const b = Math.round(Math.sin(t * 4) * 1), X = ox + 5, Y = oy - 22 + b;
  const bg = m === '!' ? '#e0533a' : m === '★' ? '#e9a920' : m === '?' ? '#8b93a5' : '#ffffff', ol = m === '…' ? '#7d8699' : shade(bg, .55);
  x.fillStyle = ol; x.fillRect(X - 1, Y, 9, 8); x.fillRect(X, Y - 1, 7, 10); x.fillRect(X + 2, Y + 9, 3, 1);
  x.fillStyle = bg; x.fillRect(X, Y, 7, 8); x.fillRect(X + 3, Y + 8, 1, 1);
  x.fillStyle = m === '…' ? '#3d6db5' : '#ffffff';
  if (m === '!') { x.fillRect(X + 3, Y + 1, 1, 4); x.fillRect(X + 3, Y + 6, 1, 1); }
  else if (m === '★') { x.fillRect(X + 3, Y + 1, 1, 1); x.fillRect(X + 2, Y + 2, 3, 1); x.fillRect(X + 1, Y + 3, 5, 1); x.fillRect(X + 2, Y + 4, 3, 1); x.fillRect(X + 1, Y + 5, 2, 1); x.fillRect(X + 4, Y + 5, 2, 1); }
  else if (m === '?') { x.fillRect(X + 2, Y + 1, 3, 1); x.fillRect(X + 4, Y + 2, 1, 2); x.fillRect(X + 3, Y + 4, 1, 1); x.fillRect(X + 3, Y + 6, 1, 1); }
  else { x.fillRect(X + 1, Y + 4, 1, 1); x.fillRect(X + 3, Y + 4, 1, 1); x.fillRect(X + 5, Y + 4, 1, 1); }
}
const GP = { g: '#7cbd4a', gD: '#62a23b', gL: '#9bd462', gT: '#4f8a30', p: '#d6ae70', pD: '#bb9157', pL: '#e6c58e', q: '#dcd2bd', qD: '#bcb098', qL: '#f0e9d8', r: '#73767d', s: '#f2dda3', sD: '#dcc285', w: '#3f91d2', wD: '#2f78b8', wL: '#86c7f0', d: '#a8774a', dD: '#7c5333', dL: '#c99766', trunk: '#7a5233', leaf: '#3f8f3a', leafD: '#2c6a2c', leafL: '#5cb14a', leafH: '#91d76a', ol: '#93b07a', olD: '#6f8d5c', olL: '#bdd2a2', G1: '#88c756', G2: '#7aba49' };
let DECOR = [{ k: 'cart', x: 6, y: 12 }, { k: 'crates', x: 19, y: 12 }, { k: 'bench', x: 16, y: 15 }, { k: 'lamp', x: 5, y: 8 }, { k: 'lamp', x: 15, y: 8 }, { k: 'boat', x: 12, y: 25 }, ...[2, 3, 4, 5, 6].map(x => ({ k: 'fence', x, y: 16 }))];
DECOR.forEach(d => { if (d.k !== 'boat') SOLID[d.y][d.x] = true; });
const isGrass = (i, j) => j >= 0 && j < MH && i >= 0 && i < MW && 'gfToh'.includes(TER[j][i]);
// paintStatic('trees') paints only the trees, for the front layer draw() uses to put canopies over people behind them.
function paintStatic(only) {
  const c = paintMap(only);
  if (!only) hooks.emit('paint', c.getContext('2d'), CURMAP); /* landmarks painted on top of the static layer */
  return c;
}
function paintMap(only) {
  const c = document.createElement('canvas'); c.width = MW * 16; c.height = MH * 16;
  const x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  if (MAPS[CURMAP].paint) { if (!only) MAPS[CURMAP].paint(x, R); return c; }
  if (only) { for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) if ('To'.includes(TER[j][i])) obj(TER[j][i], i, j); return c; }
  const fringe = (X, Y, i, j) => {
    [[0, -1, 'n'], [0, 1, 's'], [-1, 0, 'w'], [1, 0, 'e']].forEach(([di, dj, s]) => {
      if (!isGrass(i + di, j + dj)) return;
      for (let k = 0; k < 16; k++) {
        const d = 1 + (hrand(i * 3 + k, j, s.charCodeAt(0)) > .5 ? 1 : 0) + (hrand(k, i, j) > .85 ? 1 : 0);
        for (let z = 0; z < d; z++) { const col = z === d - 1 ? GP.gD : GP.g; if (s === 'n') R(X + k, Y + z, 1, 1, col); if (s === 's') R(X + k, Y + 15 - z, 1, 1, col); if (s === 'w') R(X + z, Y + k, 1, 1, col); if (s === 'e') R(X + 15 - z, Y + k, 1, 1, col); }
      }
    });
  };
  // ground
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const X = i * 16, Y = j * 16, t = TER[j][i];
    if ('gfToh'.includes(t)) {
      R(X, Y, 16, 16, GP.g);
      if (t === 'h') { R(X, Y, 16, 16, '#5aa44a'); for (let k = 0; k < 9; k++) { const a = X + (hrand(i, j, 60 + k) * 14 | 0) + 1, b = Y + 3 + (hrand(j, i, 60 + k) * 10 | 0); R(a, b, 1, 5, '#2f7a2c'); R(a + 1, b + 1, 1, 4, '#3f8f38'); R(a - 1, b + 2, 1, 3, '#3f8f38'); R(a, b - 1, 1, 1, '#7cc865'); } continue; }
      for (let k = 0; k < 12; k++) R(X + (hrand(i, j, k) * 16 | 0), Y + (hrand(j, i, k) * 16 | 0), 1, 1, k % 3 ? GP.gD : GP.gL);
      for (let k = 0; k < 2; k++) { const a = X + 1 + (hrand(i, j, 40 + k) * 10 | 0), b = Y + 3 + (hrand(j, i, 40 + k) * 10 | 0); R(a, b + 1, 1, 1, GP.gT); R(a + 1, b, 1, 1, GP.gT); R(a + 2, b + 1, 1, 1, GP.gT); R(a + 3, b, 1, 1, GP.gT); R(a + 1, b - 1, 1, 1, GP.gL); }
      if (t === 'f') [['#ffd84a', 3, 4], ['#ff7b8a', 10, 9], ['#ffffff', 6, 12], ['#c493ff', 12, 3]].forEach(([cl, a, b], n) => { if (hrand(i, j, n) < .7) { R(X + a, Y + b + 2, 1, 2, GP.gT); R(X + a - 1, Y + b, 3, 1, cl); R(X + a, Y + b - 1, 1, 3, cl); R(X + a, Y + b, 1, 1, '#ffe9a8'); } });
    }
    if (t === 'v') { R(X, Y, 16, 16, '#8a5a36'); for (let r = 2; r < 16; r += 5) { R(X, Y + r + 2, 16, 1, '#6f4628'); for (let k = 1; k < 16; k += 4) { R(X + k, Y + r, 2, 2, '#4f9a3a'); R(X + k + 1, Y + r - 1, 1, 1, '#7cc865'); if (hrand(i * 4 + k, j * 3 + r, 3) < .3) R(X + k, Y + r + 1, 2, 2, '#e0533a'); } } }
    if (t === 'G') { R(X, Y, 16, 16, (i % 2) ? GP.G1 : GP.G2); for (let k = 0; k < 6; k++) R(X + (hrand(i, j, k) * 16 | 0), Y + (hrand(j, i, k) * 16 | 0), 1, 1, GP.gL); }
    if (t === 'p') { R(X, Y, 16, 16, GP.p); for (let k = 0; k < 7; k++) { const a = X + (hrand(i, j, k) * 14 | 0), b = Y + (hrand(j, i, k + 5) * 14 | 0); R(a, b, 2, 1, GP.pD); R(a, b - 1, 1, 1, GP.pL); } fringe(X, Y, i, j); }
    if ('qtF'.includes(t)) {
      R(X, Y, 16, 16, GP.qD);
      const off = (j % 2) * 4;
      [[0, 0, 7, 7], [8, 0, 8, 7], [0, 8, 7, 8], [8, 8, 8, 8]].forEach(([a, b, w, h]) => { const xx = X + ((a + off) % 16); R(xx, Y + b, Math.min(w, X + 16 - xx), h - 1, GP.q); R(xx, Y + b, Math.min(w, X + 16 - xx), 1, GP.qL); });
      fringe(X, Y, i, j);
    }
    if (t === 'r') { R(X, Y, 16, 16, GP.r); for (let k = 0; k < 8; k++) R(X + (hrand(i, j, k) * 16 | 0), Y + (hrand(j, i, k) * 16 | 0), 1, 1, '#82858c'); if (i === 17) { for (let k = 0; k < 16; k += 8) R(X + 15, Y + k + 1, 2, 4, '#f1e8c8'); R(X, Y, 1, 16, '#9a9da3'); } if (i === 18) R(X + 15, Y, 1, 16, '#9a9da3'); }
    if (t === 's') { R(X, Y, 16, 16, GP.s); for (let k = 0; k < 6; k++) R(X + (hrand(i, j, k) * 15 | 0), Y + (hrand(j, i, k) * 15 | 0), 1, 1, GP.sD); if (hrand(i, j, 99) < .25) { R(X + 6, Y + 9, 2, 1, '#ffd6d0'); R(X + 6, Y + 8, 1, 1, '#ffffff'); } fringe(X, Y, i, j); }
    if (t === 'w' || t === 'd') {
      R(X, Y, 16, 16, j > 25 ? GP.wD : GP.w);
      for (let k = 0; k < 2; k++) { const a = X + (hrand(i, j, k) * 10 | 0), b = Y + 4 + k * 6; R(a, b, 4, 1, GP.wL); R(a + 4, b + 1, 2, 1, GP.wL); }
      if (TER[j - 1] && TER[j - 1][i] === 'q') { R(X, Y, 16, 3, '#9a9282'); R(X, Y + 3, 16, 1, '#6d675b'); R(X, Y + 4, 16, 1, '#e9f6ff'); }
      if (TER[j - 1] && TER[j - 1][i] === 's') for (let k = 0; k < 16; k++) R(X + k, Y + (Math.sin((i * 16 + k) / 3) > 0 ? 0 : 1), 1, 2, '#e9f6ff');
    }
    if (t === 'd') { const a = i === 15 ? 2 : 0; R(X + a, Y, 14, 16, GP.d); for (let k = 0; k < 16; k += 4) { R(X + a, Y + k, 14, 1, GP.dD); R(X + a, Y + k + 1, 14, 1, GP.dL); R(X + a + 2, Y + k + 2, 1, 1, GP.dD); R(X + a + 11, Y + k + 2, 1, 1, GP.dD); } if (j >= 24) { R(X + a, Y + 13, 2, 3, GP.dD); R(X + a + 12, Y + 13, 2, 3, GP.dD); } }
  }
  // field chalk
  if (CURMAP === 'village') {
  x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(2 * 16 + 1, 17 * 16 + 1, 6 * 16 - 2, 1); x.fillRect(2 * 16 + 1, 21 * 16 - 2, 6 * 16 - 2, 1); x.fillRect(5 * 16, 17 * 16 + 1, 1, 4 * 16 - 3);
  [[2, 18, 1], [7, 18, -1]].forEach(([i, j, s]) => { const X = i * 16 + (s > 0 ? 1 : 13); R(X, j * 16, 2, 30, '#ffffff'); R(X + (s > 0 ? 0 : -4), j * 16, 6, 2, '#ffffff'); R(X + (s > 0 ? 0 : -4), j * 16 + 28, 6, 2, '#ffffff'); });
  }
  // objects, back to front
  const objs = [];
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const t = TER[j][i]; if ('ToTtF'.includes(t)) objs.push({ j, f: () => obj(t, i, j) }); }
  BLD.forEach(b => objs.push({ j: b.y + b.h - 1, f: () => house(b) }));
  DECOR.forEach(d => { if (!d.tier || dtier(CURMAP) >= d.tier) objs.push({ j: d.y, f: () => decor(d) }); });
  if (MAPS[CURMAP].bus !== false) objs.push({ j: 4, f: bus });
  objs.sort((a, b) => a.j - b.j).forEach(o => o.f());
  function obj(t, i, j) {
    const X = i * 16, Y = j * 16;
    if (t === 'T') {
      x.fillStyle = 'rgba(30,50,20,.25)'; x.fillRect(X + 1, Y + 12, 14, 3);
      R(X + 6, Y + 6, 4, 9, GP.trunk); R(X + 9, Y + 6, 1, 9, '#5a3a22'); R(X + 5, Y + 14, 6, 1, GP.trunk);
      const cx = X + 8, cy = Y - 1, rr = 9;
      for (let dy = -rr; dy <= rr; dy++) { const hw = Math.round(Math.sqrt(rr * rr - dy * dy)); for (let dx = -hw; dx <= hw; dx++) { const edge = Math.abs(dx) === hw || dy === -rr || dy === rr; const d = dx + dy; R(cx + dx, cy + dy, 1, 1, edge ? GP.leafD : d > rr * .55 ? GP.leafD : d < -rr * .5 ? GP.leafL : GP.leaf); } }
      for (let k = 0; k < 7; k++) { const a = cx - 6 + (hrand(i, j, k) * 9 | 0), b = cy - 7 + (hrand(j, i, k) * 8 | 0); R(a, b, 2, 1, GP.leafH); }
      for (let k = 0; k < 5; k++) R(cx - 4 + (hrand(i, j, 20 + k) * 10 | 0), cy + (hrand(j, i, 20 + k) * 7 | 0), 2, 1, GP.leafD);
    }
    if (t === 'o') {
      x.fillStyle = 'rgba(30,50,20,.22)'; x.fillRect(X + 2, Y + 12, 12, 3);
      R(X + 7, Y + 7, 2, 8, GP.trunk); R(X + 6, Y + 12, 1, 3, GP.trunk); R(X + 9, Y + 9, 1, 2, GP.trunk);
      const cx = X + 8, cy = Y + 2, rr = 7;
      for (let dy = -rr + 1; dy <= rr - 1; dy++) { const hw = Math.round(Math.sqrt(rr * rr - dy * dy)) + 1; for (let dx = -hw; dx <= hw; dx++) { const edge = Math.abs(dx) === hw; R(cx + dx, cy + dy, 1, 1, edge ? GP.olD : (dx + dy) > 4 ? GP.olD : (dx + dy) < -4 ? GP.olL : GP.ol); } }
      for (let k = 0; k < 8; k++) R(cx - 5 + (hrand(i, j, k) * 10 | 0), cy - 4 + (hrand(j, i, k) * 8 | 0), 2, 1, k % 2 ? GP.olD : GP.olL);
    }
    if (t === 't') { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X + 3, Y + 12, 11, 2); R(X + 2, Y + 4, 12, 8, '#9b6a40'); R(X + 2, Y + 4, 12, 1, '#b88452'); R(X + 3, Y + 12, 2, 2, '#6e4a2c'); R(X + 11, Y + 12, 2, 2, '#6e4a2c'); [[4, 6], [9, 7]].forEach(([a, b]) => { R(X + a, Y + b + 3, 3, 1, '#ffffff'); R(X + a + 1, Y + b, 1, 3, '#c4391f'); R(X + a + 1, Y + b, 1, 1, '#f6c7a0'); }); }
    if (t === 'F') { R(X + 1, Y + 3, 14, 11, '#cfc5b0'); R(X + 2, Y + 2, 12, 13, '#cfc5b0'); R(X + 3, Y + 4, 10, 8, GP.w); R(X + 3, Y + 4, 10, 1, GP.wD); R(X + 7, Y + 3, 2, 6, '#e8e2d2'); R(X + 6, Y + 2, 4, 1, '#e8e2d2'); R(X + 4, Y + 8, 2, 1, GP.wL); R(X + 10, Y + 6, 1, 1, GP.wL); R(X + 2, Y + 14, 12, 1, '#a89e88'); }
  }
  function house(b) {
    const X = b.x * 16, Y = b.y * 16, W = b.w * 16, H = b.h * 16, wall = b.wall;
    x.fillStyle = 'rgba(40,30,20,.22)'; x.fillRect(X + 2, Y + H, W, 3);
    R(X, Y + 14, W, H - 14, wall); R(X, Y + 14, 1, H - 14, shade(wall, 1.1)); R(X + W - 2, Y + 14, 2, H - 14, shade(wall, .9));
    R(X, Y + H - 4, W, 4, '#b9ad96'); for (let k = 0; k < W; k += 6) R(X + k, Y + H - 4, 1, 4, '#a39780'); R(X, Y + H - 4, W, 1, '#cfc4ad');
    for (let k = 0; k < b.w; k++) {
      const wx = X + k * 16; if (b.x + k === b.door) continue;
      R(wx + 1, Y + 22, 3, 10, '#4f8a9f'); R(wx + 12, Y + 22, 3, 10, '#4f8a9f'); R(wx + 2, Y + 23, 1, 8, '#6aa6bb'); R(wx + 13, Y + 23, 1, 8, '#6aa6bb');
      R(wx + 4, Y + 21, 8, 12, '#f6f1e6'); R(wx + 5, Y + 22, 6, 10, '#8cc3ea'); R(wx + 5, Y + 22, 2, 2, '#d6ecfb'); R(wx + 8, Y + 22, 1, 10, '#f6f1e6'); R(wx + 5, Y + 27, 6, 1, '#f6f1e6');
      if (b.old) { R(wx + 4, Y + 21, 8, 12, '#7a5a3e'); for (let r = 0; r < 12; r += 4) R(wx + 3, Y + 22 + r, 10, 2, '#a07850'); R(wx + 3, Y + 27, 10, 1, '#5b3a24'); continue; }
      R(wx + 3, Y + 33, 10, 3, '#8a5a36'); [[4, '#ff6b7a'], [6, '#ffd84a'], [8, '#ffffff'], [10, '#ff6b7a']].forEach(([a, cl]) => { R(wx + a, Y + 31, 2, 2, cl); R(wx + a, Y + 33, 1, 1, '#4f8a30'); });
    }
    const dx = b.door * 16;
    R(dx + 3, Y + H - 18, 10, 15, '#efe6d2'); R(dx + 4, Y + H - 17, 8, 14, '#8a5a36'); R(dx + 5, Y + H - 16, 3, 6, '#9c6a42'); R(dx + 8, Y + H - 16, 3, 6, '#9c6a42'); R(dx + 5, Y + H - 9, 3, 5, '#9c6a42'); R(dx + 8, Y + H - 9, 3, 5, '#9c6a42'); R(dx + 10, Y + H - 10, 1, 1, '#f2d14b');
    if (b.sign) { R(dx, Y + H - 24, 16, 6, '#7a4f2e'); R(dx + 1, Y + H - 23, 14, 4, b.sign); if (b.chimney) { R(dx + 5, Y + H - 22, 6, 2, '#e8c48c'); R(dx + 6, Y + H - 23, 4, 1, '#f3d8a8'); } else if (b.cross) { R(dx + 7, Y + H - 23, 2, 4, '#ffffff'); R(dx + 6, Y + H - 22, 4, 2, '#ffffff'); } else if (b.cup) { R(dx + 6, Y + H - 22, 4, 3, '#ffffff'); R(dx + 10, Y + H - 21, 1, 1, '#ffffff'); R(dx + 7, Y + H - 23, 1, 1, '#d8d8d8'); } else { R(dx + 5, Y + H - 22, 2, 2, '#e74c3c'); R(dx + 9, Y + H - 22, 2, 2, '#f1c40f'); } }
    const roof = b.roof;
    R(X - 3, Y - 2, W + 6, 19, roof);
    for (let k = 0; k < 19; k += 4) { R(X - 3, Y - 2 + k, W + 6, 1, shade(roof, .8)); for (let m = (k / 4 % 2) * 3; m < W + 6; m += 6) R(X - 3 + m, Y - 1 + k, 1, 3, shade(roof, .85)); R(X - 3, Y - 1 + k, W + 6, 1, shade(roof, 1.15)); }
    R(X - 3, Y - 3, W + 6, 2, shade(roof, .65)); R(X - 3, Y + 17, W + 6, 2, shade(roof, .6)); R(X - 3, Y + 19, W + 6, 2, 'rgba(40,30,20,.22)');
    if (b.chimney) { R(X + W - 14, Y - 10, 7, 12, '#a38e78'); R(X + W - 15, Y - 11, 9, 2, '#7d6b58'); for (let k = 0; k < 10; k += 3) R(X + W - 14, Y - 9 + k, 7, 1, '#8c7965'); }
    if (b.flag) { R(X + W - 6, Y - 18, 1, 20, '#8a8a8a'); R(X + W - 5, Y - 18, 10, 7, '#e30a17'); R(X + W - 3, Y - 17, 3, 5, '#ffffff'); R(X + W - 2, Y - 16, 2, 3, '#e30a17'); R(X + W + 1, Y - 15, 1, 1, '#ffffff'); }
  }
  function decor(d) {
    const X = d.x * 16, Y = d.y * 16;
    if (d.k === 'cart') { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1, Y + 13, 14, 2); R(X + 1, Y + 5, 14, 7, '#9b6a40'); R(X + 1, Y + 5, 14, 1, '#b88452'); [[2, '#e0b06a'], [6, '#d39a52'], [10, '#e0b06a']].forEach(([a, cl]) => { R(X + a, Y + 2, 4, 3, cl); R(X + a + 1, Y + 2, 2, 1, '#f3d8a8'); }); R(X + 2, Y + 11, 3, 3, '#4a3424'); R(X + 11, Y + 11, 3, 3, '#4a3424'); }
    if (d.k === 'crates') { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1, Y + 13, 14, 2); [[1, 6, '#e74c3c'], [8, 6, '#f1c40f']].forEach(([a, b, cl]) => { R(X + a, Y + b, 7, 7, '#a8774a'); R(X + a, Y + b + 3, 7, 1, '#7c5333'); for (let k = 0; k < 3; k++) R(X + a + 1 + k * 2, Y + b - 1, 2, 2, cl); }); }
    if (d.k === 'bench') { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1, Y + 12, 14, 2); R(X + 1, Y + 5, 14, 2, '#a8774a'); R(X + 1, Y + 8, 14, 2, '#a8774a'); R(X + 2, Y + 10, 2, 3, '#5b5b5b'); R(X + 12, Y + 10, 2, 3, '#5b5b5b'); }
    if (d.k === 'lamp') { R(X + 7, Y - 4, 2, 18, '#3a3a40'); R(X + 5, Y - 9, 6, 6, '#3a3a40'); R(X + 6, Y - 8, 4, 4, '#ffe6a3'); R(X + 5, Y + 13, 6, 2, '#3a3a40'); }
    if (d.k === 'fence') { R(X, Y + 6, 16, 2, '#c29a6b'); R(X, Y + 10, 16, 2, '#c29a6b'); R(X + 2, Y + 3, 3, 11, '#d8b384'); R(X + 11, Y + 3, 3, 11, '#d8b384'); R(X + 2, Y + 3, 3, 1, '#ead0a8'); R(X + 11, Y + 3, 3, 1, '#ead0a8'); }
    if (d.k === 'cat') { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X + 3, Y + 12, 10, 2); const o = '#e8913a', o2 = '#c76f22'; R(X + 4, Y + 7, 9, 5, o); R(X + 3, Y + 8, 11, 3, o); R(X + 10, Y + 4, 5, 5, o); R(X + 10, Y + 3, 1, 1, o); R(X + 14, Y + 3, 1, 1, o); R(X + 11, Y + 6, 1, 1, '#2a2233'); R(X + 13, Y + 6, 1, 1, '#2a2233'); R(X + 12, Y + 7, 1, 1, '#f39c8f'); for (let k = 0; k < 3; k++) R(X + 5 + k * 2, Y + 7, 1, 3, o2); R(X + 2, Y + 10, 3, 1, o2); R(X + 1, Y + 9, 1, 1, o2); }
    if (DECOR_PAINT[d.k]) DECOR_PAINT[d.k](x, R, d, X, Y);
    if (d.k === 'boat') { R(X - 2, Y + 6, 22, 7, '#2a6fb0'); R(X - 1, Y + 5, 20, 2, '#ffffff'); R(X + 1, Y + 13, 16, 1, '#1f5a92'); R(X - 2, Y + 8, 22, 1, '#e74c3c'); R(X + 7, Y - 6, 1, 12, '#7a5233'); R(X + 8, Y - 5, 6, 7, '#f6f1e6'); R(X + 8, Y - 5, 6, 1, '#ffffff'); }
  }
  function bus() {
    const bx = 17 * 16 + 2, by = 1 * 16 + 2;
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(bx + 3, by + 5, 30, 60);
    R(bx - 1, by - 1, 30, 62, '#3a3f4a'); R(bx, by, 28, 60, '#f7f4ec'); R(bx, by + 22, 28, 5, '#2f8fc2'); R(bx, by + 27, 28, 1, '#f2c230');
    R(bx + 3, by + 3, 22, 13, '#3a4a5c'); R(bx + 4, by + 4, 6, 3, '#6a8aa8'); R(bx + 3, by + 31, 22, 6, '#3a4a5c'); R(bx + 3, by + 40, 22, 6, '#3a4a5c'); R(bx + 4, by + 32, 4, 2, '#6a8aa8'); R(bx + 4, by + 41, 4, 2, '#6a8aa8');
    R(bx + 3, by + 53, 22, 4, '#3a4a5c'); R(bx + 2, by + 58, 5, 2, '#ffe27a'); R(bx + 21, by + 58, 5, 2, '#ffe27a');
    [[-3, 8], [28, 8], [-3, 46], [28, 46]].forEach(([a, b]) => R(bx + a, by + b, 3, 9, '#222'));
    R(16 * 16 + 2, 6 * 16 + 2, 1, 12, '#8a8a8a'); R(16 * 16, 6 * 16 - 1, 7, 6, '#1f5aa6'); R(16 * 16 + 1, 6 * 16, 5, 4, '#2f8fc2'); R(16 * 16 + 3, 6 * 16 + 1, 1, 2, '#ffffff');
  }
  return c;
}

const PLAYER = { hair: '#5a3a28', shirt: '#3b78d8', pants: '#3a4058', skin: '#f2c49c', shoes: '#6b4a33', pack: '#e8833f' };

/* ---------- runtime ---------- */
let W = null, DLG = null;
function worldMount() {
  const m = $('#main');
  if (!$('#gwrap')) {
    m.innerHTML = `<div id="gwrap"><canvas id="gcv" aria-label="Village map: tap to walk, tap a person to talk"></canvas><div id="hud"></div><button id="gq" data-act="g-quest"></button><div id="dlg" hidden></div><div id="look" class="look" hidden></div><div id="tip" class="tip" hidden></div></div>`;
    worldInit();
  }
  hud(); if (DLG) dlgRender();
  { const g0 = game(); if (g0.pendingTame != null) { const k = g0.pendingTame; g0.pendingTame = null; persistGame(); setTimeout(() => toast(k ? `${k} word${k > 1 ? 's' : ''} calmed down — Yeni ${pouchWords().length}/${pouchCap()}` : 'They’re still restless. Try again!'), 400); } }
  const g = game(); if (g.pendingRune && !DLG) { DLG = { kind: 'rune', id: g.pendingRune }; g.pendingRune = null; persistGame(); setTimeout(() => { dlgRender(); sfx('ok'); }, 250); }
}
function worldInit() {
  const g = game();
  if (!W) useMap(g.map || 'village');
  if (!W) W = { st: paintStatic(), pl: { x: g.pos.x, y: g.pos.y, px: g.pos.x * 16, py: g.pos.y * 16, path: [], pend: null, anim: 0, moving: false, face: 'down' }, cam: { x: 0, y: 0 }, last: performance.now(), t: 0 };
  W.cv = $('#gcv'); W.ctx = W.cv.getContext('2d'); W.fb = W.fb || document.createElement('canvas'); W.fx = W.fb.getContext('2d');
  W.ro?.disconnect(); W.ro = new ResizeObserver(sizeWorld); W.ro.observe($('#gwrap')); sizeWorld();
  W.cv.addEventListener('pointerdown', tapWorld);
  if (!W.raf) W.raf = requestAnimationFrame(loop);
  const begin = () => { if (!game().intro) setTimeout(() => openIntro(), 300); else setTimeout(nextSetup, 400); };
  if (titleWanted()) showTitle(begin); else begin();
}
function sizeWorld() {
  const el = $('#gwrap'); if (!el || !W) return;
  const r = el.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
  const target = Math.max(12.5, Math.min(20, r.width / 30));
  W.U = Math.max(1, Math.round(r.width * dpr / (16 * target)));
  W.cv.width = Math.round(r.width * dpr); W.cv.height = Math.round(r.height * dpr);
  W.vw = Math.ceil(W.cv.width / W.U); W.vh = Math.ceil(W.cv.height / W.U);
  W.fb.width = W.vw; W.fb.height = W.vh; W.dpr = dpr;
}
function loop(now) {
  if (!W || !W.cv || !W.cv.isConnected) { if (W) W.raf = null; return; }
  const dt = Math.min(.05, (now - W.last) / 1000); W.last = now; W.t += dt;
  step(dt); npcWander(dt); pillTick(dt); draw();
  W.raf = requestAnimationFrame(loop);
}
const CATNPC = { id: 'tarcin', x: 6, y: 14, cat: 1, name: 'Tarçın' };
const npcAt = (x, y) => NPCS.find(n => n.x === x && n.y === y) || (CURMAP === 'village' && !game().cat && x === CATHOME.x && y === CATHOME.y ? CATNPC : null);
const blocked = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || SOLID[y][x] || !!npcAt(x, y);
function pathTo(sx, sy, goal) {
  const key = (x, y) => y * MW + x, prev = new Map([[key(sx, sy), -1]]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    if (goal(x, y)) { const out = []; let k = key(x, y); while (k !== key(sx, sy)) { out.unshift([k % MW, k / MW | 0]); k = prev.get(k); } return out; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (prev.has(k) || blocked(nx, ny)) continue; prev.set(k, key(x, y)); q.push([nx, ny]); }
  }
  return null;
}
const adj = (n, x, y) => Math.abs(n.x - x) + Math.abs(n.y - y) === 1;
function walkToNpc(n) {
  const p = W.pl;
  if (n.desk && CURMAP !== 'nhouse') { const b = BLD.find(b => b.old); if (!b) return; const path = pathTo(p.x, p.y, (x, y) => x === b.door && y === b.y + b.h); if (path) { if (!path.length) return openDoor(b); p.path = path; p.pend = null; W.doorGo = b; } return; }
  if (adj(n, p.x, p.y) && !p.path.length) { openNpc(n); return; }
  const from = p.path.length ? p.path[0] : [p.x, p.y];
  const path = pathTo(from[0], from[1], (x, y) => adj(n, x, y));
  if (path) { p.path = p.path.length ? [p.path[0], ...path] : path; p.pend = n; if (!path.length && !p.path.length) openNpc(n); }
}
function walkToSpot(s) {
  const p = W.pl;
  if (s.k === 'glow') { const path = pathTo(p.x, p.y, (x, y) => x === s.x && y === s.y); if (path) { p.path = path; p.pend = null; W.tap = { x: s.x, y: s.y, t: W.t }; W.spotGo = s; } return; }
  if (adj(s, p.x, p.y) && !p.path.length) { searchSpot(s); return; }
  const path = pathTo(p.x, p.y, (x, y) => adj(s, x, y)); if (path) { p.path = path; p.pend = null; W.spotGo = s; }
}
function tapWorld(e) {
  if (!W) return;
  if (DLG) { if (['quest', 'chat'].includes(DLG.kind)) byeChat(); else if (['menu', 'cat', 'pmenu', 'bag', 'thing'].includes(DLG.kind)) closeDlg(); return; }
  if (e.pointerType === 'mouse') { kbHint(); return; }
  const r = W.cv.getBoundingClientRect();
  const ax = (e.clientX - r.left) * W.dpr / W.U + W.cam.x, ay = (e.clientY - r.top) * W.dpr / W.U + W.cam.y;
  const tx = Math.floor(ax / 16), ty = Math.floor((ay + 4) / 16);
  if (game().cat && W.cat && Math.abs(W.cat.x - tx) + Math.abs(W.cat.y - ty) <= 0) { DLG = { kind: 'cat' }; dlgRender(); say('Miyav?'); return; }
  hideLook(); W.spotGo = null;
  const n = npcAt(tx, ty) || npcAt(tx, ty + 1) || npcAt(tx, ty + 2);
  if (n) return walkToNpc(n);
  const sp = spotAt(tx, ty) || spotAt(tx, ty + 1);
  if (sp) { walkToSpot(sp); return; }
  const ro = roomObjAt(tx, ty); if (ro) { if (ro.k === 'desk') return walkToNpc(NPC.desk); showLook(ro.k, tx, ty); }
  const th = objAt(tx, ty);
  if (th === 'bus' || th === 'ferry') { openThing(th); return; }
  if (th) showLook(th, tx, ty);
  const p = W.pl, from = p.path.length ? p.path[0] : [p.x, p.y];
  let gx = tx, gy = ty;
  const d = BLD.find(b => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h); W.doorGo = null; if (d) { gx = d.door; gy = d.y + d.h; W.doorGo = d; if (p.x === gx && p.y === gy && !p.path.length) { W.doorGo = null; openDoor(d); return; } }
  const path = pathTo(from[0], from[1], (x, y) => x === gx && y === gy) || pathTo(from[0], from[1], (x, y) => Math.abs(x - gx) + Math.abs(y - gy) <= 1);
  if (path) { p.path = p.path.length ? [p.path[0], ...path] : path; p.pend = null; W.tap = { x: gx, y: gy, t: W.t }; }
}
function step(dt) {
  const p = W.pl;
  if (!p.path.length && HELD.length && !DLG) keyStep(p);
  if (p.path.length) {
    const [tx, ty] = p.path[0], gx = tx * 16, gy = ty * 16, dx = gx - p.px, dy = gy - p.py, d = Math.hypot(dx, dy), sp = 94 * dt;
    if (d <= sp) {
      catTrail(p.x, p.y); p.px = gx; p.py = gy; p.x = tx; p.y = ty; p.path.shift(); stepSound(tx, ty);
      if (!DLG && mapExit(p.x, p.y)) { p.path = []; p.pend = null; return; }
      if (!DLG && atDoorstep(p.x, p.y)) { p.path = []; p.pend = null; }
      else if (!DLG && onTile(p.x, p.y)) { p.path = []; p.pend = null; }
      else if (!DLG && HELD.length && glowHere(p)) p.path = [];
      if (!p.path.length && HELD.length && !DLG && keyStep(p)) { const [ax, ay] = p.path[0], ex = ax * 16 - p.px, ey = ay * 16 - p.py, ed = Math.hypot(ex, ey), r = Math.min(sp - d, ed); if (ed) { p.px += ex / ed * r; p.py += ey / ed * r; } }
      if (!p.path.length) { const g = game(); g.pos = { x: p.x, y: p.y }; persistGame(); const n = p.pend; p.pend = null; if (n) openNpc(n); else if (W.doorGo) { const b = W.doorGo; W.doorGo = null; if (p.x === b.door && p.y === b.y + b.h) openDoor(b); } else if (W.spotGo) { const s = W.spotGo; W.spotGo = null; if (s.k === 'glow' ? (p.x === s.x && p.y === s.y) : adj(s, p.x, p.y)) searchSpot(s); } }
    } else { p.px += dx / d * sp; p.py += dy / d * sp; p.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
    p.anim += dt; p.moving = true;
  } else p.moving = false;
  catStep(dt);
  const mx = MW * 16 - W.vw, my = MH * 16 - W.vh, cl = (v, m) => m < 0 ? m / 2 : Math.min(m, Math.max(0, v));
  let tx = cl(p.px + 8 - W.vw / 2, mx), ty = cl(p.py + 8 - W.vh / 2, my);
  // Dialogs: keep the camera still. Only nudge it once, and only if the dialog actually covers
  // the player or the person they're talking to and there's room above it. After the dialog,
  // hold the view until the player walks, so there's no bounce back.
  if (DLG) {
    if (W.camFor !== DLG) { W.camFor = DLG; W.camAt = W.t; W.camHold = { x: W.cam.x, y0: W.cam.y, px: p.px, py: p.py }; }
    const h = W.camHold; if (h.y == null || W.t - W.camAt < .3) h.y = h.y0 + dlgCover(h.x, h.y0); // re-measure while the dialog lays out
    tx = h.x; ty = Math.min(h.y, my < 0 ? my / 2 + W.vh * .22 : Math.max(my, h.y0));
  } else if (W.camHold) {
    if (W.camFor) W.camFor = null;
    if (W.camHold.px === p.px && W.camHold.py === p.py) { tx = W.camHold.x; ty = W.camHold.y; } else W.camHold = null;
  }
  W.cam.x += (tx - W.cam.x) * Math.min(1, dt * 6);
  W.cam.y += (ty - W.cam.y) * Math.min(1, dt * 6);
}
// How far (world px) to move the camera down so the player and the NPC in the dialog sit above it; 0 if not needed or no room.
function dlgCover(cx, cy) {
  const d = $('#dlg'), wrap = $('#gwrap'); if (!d || d.hidden || !wrap || !W.U) return 0;
  const r = d.getBoundingClientRect(), w = wrap.getBoundingClientRect(); if (!r.height) return 0;
  const k = W.U / W.dpr, who = [[W.pl.px, W.pl.py]]; if (DLG && DLG.n) who.push(npcPx(DLG.n));
  const L = Math.min(...who.map(a => a[0])), R = Math.max(...who.map(a => a[0])) + 16, T = Math.min(...who.map(a => a[1])) - 6, B = Math.max(...who.map(a => a[1])) + 16;
  const sl = w.left + (L - cx) * k, sr = w.left + (R - cx) * k, st = w.top + (T - cy) * k, sb = w.top + (B - cy) * k;
  if (sr < r.left || sl > r.right || sb < r.top || st > r.bottom) return 0; // not covered
  const room = r.top - w.top - 12; if (room < (B - T) * k) return 0;   // no space above the dialog to show them: don't bother moving
  return Math.max(0, (sb - (r.top - 12)) / k);
}
function draw() {
  const x = W.fx, cx = Math.round(W.cam.x), cy = Math.round(W.cam.y);
  x.imageSmoothingEnabled = false;
  x.fillStyle = MAPS[CURMAP].bg || GP.w; x.fillRect(0, 0, W.vw, W.vh);
  x.drawImage(W.st, -cx, -cy);
  const t0 = Math.floor(W.t * 3);
  for (let j = Math.max(0, cy / 16 | 0); j < Math.min(MH, (cy + W.vh) / 16 + 1); j++) for (let i = Math.max(0, cx / 16 | 0); i < Math.min(MW, (cx + W.vw) / 16 + 1); i++) {
    if (TER[j][i] !== 'w') continue; const o = (t0 + i * 3 + j * 5) % 16; x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(i * 16 + o - cx, j * 16 + 8 - cy, 3, 1);
  }
  if (W.tap && W.t - W.tap.t < .6) { x.strokeStyle = 'rgba(255,255,255,.8)'; x.strokeRect(W.tap.x * 16 - cx + .5, W.tap.y * 16 - cy + .5, 15, 15); }
  const p = W.pl;
  const people = [...NPCS.map((n, k) => ({ y: npcPx(n)[1], draw: () => { const [nx0, ny0] = npcPx(n), ox = Math.round(nx0) - cx, oy = Math.round(ny0) - cy; let face = npcWalking(n) ? n.wface : n.wface && n.x !== n.hx ? n.wface : 'down'; if (DLG && DLG.n === n) { const dx = p.x - n.x, dy = p.y - n.y; face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); } const bob = npcWalking(n) ? 0 : Math.sin(W.t * 2.2 + k * 1.7) > .55 ? -1 : 0; drawPerson(x, ox, oy, n.id, n.look, face, npcWalking(n) ? ((n.anim || 0) * 6 | 0) % 4 : 0, bob); drawMarker(x, ox, oy, npcMarker(n.id), W.t + n.x); } })),
    { y: p.py, draw: () => { const fr = p.moving ? (p.anim * 8 | 0) % 4 : 0; drawPerson(x, Math.round(p.px) - cx, Math.round(p.py) - cy - (p.moving && fr % 2 ? 1 : 0), myId(), myLook(), p.face || 'down', fr); } },
    { y: game().cat && W.cat ? W.cat.py - 1 : CATHOME.y * 16 - 1, draw: () => drawCat(x, cx, cy) }, ...drawSpots(x, cx, cy), { y: p.py + .5, draw: () => drawTallGrass(x, cx, cy) }];
  // Tree canopies reach up into the row above the trunk; redraw that strip in depth order so people standing there go behind the leaves.
  if (W.trSrc !== W.st) { W.tr = paintStatic('trees'); W.trSrc = W.st; }
  for (let j = Math.max(0, cy / 16 | 0); j < Math.min(MH, (cy + W.vh) / 16 + 2); j++) for (let i = Math.max(0, (cx / 16 | 0) - 1); i < Math.min(MW, (cx + W.vw) / 16 + 1); i++) {
    if (!'To'.includes(TER[j][i])) continue; const X = i * 16 - 1, Y = j * 16 - 11;
    people.push({ y: j * 16 - .25, draw: () => x.drawImage(W.tr, X, Y, 18, 11, X - cx, Y - cy, 18, 11) });
  }
  people.sort((a, b) => a.y - b.y).forEach(p => p.draw());
  const c = W.ctx; c.imageSmoothingEnabled = false; c.drawImage(W.fb, 0, 0, W.vw * W.U, W.vh * W.U);
  placeLook();
}
/* the HUD; `hud:before` / `hud:after` run around it (book.js, story_engine.js) */
function hud() { const dk = dayTick(); if (dk) hooks.emit('day', dk); hooks.emit('hud:before'); hudDraw(); hooks.emit('hud:after'); }
/* the local day, and whether this is the first look at it this session (the `day` hook fires once per new day) */
let DAYK = null;
function dayTick() { const k = dkey(); if (k === DAYK) return null; DAYK = k; return k; }
function hudDraw() {
  const h = $('#hud'); if (!h) return;
  const g = game(), L = level(), a = lvXP(L), b = lvXP(L + 1), pct = Math.round(100 * (g.xp - a) / (b - a)), o = objective(), st = steps().filter(x => x.done).length;
  h.innerHTML = `<div class="hcol"><div class="lv"><b>Lv ${L}</b><span class="xpw" title="Experience: ${g.xp - a} of ${b - a} XP to Lv ${L + 1}"><span class="xpl">XP</span><span class="xpb"><i style="width:${pct}%"></i></span></span><span class="en" title="Energy (${energy()}/${EMAX}): searching a spot or a wrong guess costs one glass of tea. Drink tea, eat, or nap to refill — it's full again every morning." aria-label="Energy ${energy()} of ${EMAX}">${[...Array(EMAX)].map((_, i) => teaGlass(i < energy())).join('')}</span></div>${hudChips()}</div>
    <div class="hb"><button data-act="g-mute" class="mute" aria-label="${audioOn() ? 'Turn sound off' : 'Turn sound on'}" title="${audioOn() ? 'Sound on — click to mute' : 'Sound off — click to unmute'}">${pxIcon(audioOn() ? SPK_PX : MUTE_PX, '#5b3a24', 18)}</button><button data-act="g-pmenu" class="satchel" aria-label="Çanta · Bag" title="Çanta · Bag (Esc)">${bagIcon(26)}${g.newPhr ? `<i class="newb">+${Math.min(99, g.newPhr)}</i>` : ''}</button></div>`;
  const q = $('#gq'); if (q) { q.textContent = o.text; q.classList.toggle('gated', !!o.gated); q.hidden = !loopPill(o); }
  hintBtn();
}

/* ---------- dialogue ---------- */
function portrait(n) { return `<canvas class="pt" width="16" height="20" data-npc="${n ? n.id : 'me'}"></canvas>`; }
function paintPortraits() {
  document.querySelectorAll('canvas.pt[data-npc]').forEach(c => { const x = c.getContext('2d'); x.clearRect(0, 0, 16, 20); const n = NPC[c.dataset.npc]; const ck = c.dataset.npc.startsWith('me-') ? c.dataset.npc.slice(3) : null; const L = n ? n.look : ck ? careerLook(ck) : myLook(); x.drawImage(sprite(n ? n.id : ck ? 'me-' + ck : myId(), L, 'down', 0), 0, L.hat ? 1 : L.kid ? 6 : 4, 16, 20, 0, 0, 16, 20); });
}
function openIntro() {
  DLG = { kind: 'intro' }; dlgRender();
}
function openNpc(n) {
  if (DLG) return;
  W.pl.path = []; W.pl.pend = null;
  const g = game();
  if (n.cat) { DLG = { kind: 'catjoin' }; dlgRender(); sfx('meow'); return; }
  if (n.desk) { if (!g.nhouse) { g.nhouse = 1; persistGame(); nextSetup(); return; } DLG = { kind: 'desk', n }; dlgRender(); sfx('door'); return; }
  if (needsMeet(n)) { openMeet(n); return; } // before you've met Ayşe: a hello and the way to her house (game18.js)
  const ob = objective(); if (ob.travel && ob.npc === n.id) { DLG = { kind: 'ride', n, to: ob.to }; dlgRender(); say(RIDE[ob.to][0]); return; }
  if (hooks.first('openNpc', n)) return; /* a scene that takes over this person (book.js moments, story_engine.js word steps) */
  const give = QUESTS.find(q => q.giver === n.id && questState(q) === 'give');
  const q = QUESTS.find(q => q.npc === n.id && ['open', 'gated'].includes(questState(q)));
  if (give) DLG = { kind: 'give', n, q: give };
  else if (q && questState(q) === 'gated') DLG = { kind: 'gate', n, q };
  else if (q && q.stones && runeCount() < q.stones) DLG = { kind: 'gate', n, q, stones: 1 };
  else if (q && q.boss) DLG = { kind: 'bossintro', n, q };
  else if (q && q.react) DLG = { kind: 'react', n, q, order: shuffle([0, 1, 2]) };
  else if (q) { if (q.copt) q.opts[0] = [...q.copt[g.career || 'ent'], 1]; if (q.id === 'q4') { const c = CAREER_Q4[g.career || 'ent']; q.opts[0] = [c[0], c[1], 1]; q.win = [c[2], c[3]]; } DLG = { kind: 'quest', n, q, msgs: [{ who: 'npc', tr: q.open[0], en: q.open[1] }], opts: q.opts.map(o => ({ tr: o[0], en: o[1] })), draft: '' }; if (q.id === 'q1') helloInit(DLG); else if (q.id === 'q2') breadInit(DLG); } // q1 is the onboarding talk (game18.js)
  else if (dailyFor(n.id)) { const d = dailyFor(n.id); DLG = { kind: 'quest', n, q: d, msgs: [{ who: 'npc', tr: d.open[0], en: d.open[1] }], opts: d.opts.map(o => ({ tr: o[0], en: o[1] })), draft: '' }; }
  else if (ENC[n.id] && g.enc[n.id] !== dkey()) DLG = { kind: 'enc', n, order: shuffle([0, 1, 2]) };
  else { const t = teachNext(n); DLG = t ? { kind: 'teach', n, t, then: 'menu' } : { kind: 'menu', n }; }
  sfx('talk');
  dlgRender();
  const line = DLG.hello ? DLG.msgs[DLG.msgs.length - 1].tr : DLG.kind === 'bossintro' ? 'Mektup mu? Önce sizi biraz tanımam lazım.' : DLG.kind === 'give' ? DLG.q.give[0] : DLG.kind === 'gate' ? (DLG.stones ? (DLG.q.sgate || STONEGATE) : (DLG.q.gate || GATE))[0] : DLG.kind === 'quest' || DLG.kind === 'react' ? DLG.q.open[0] : DLG.kind === 'enc' ? ENC[n.id][1] : AMB[n.id][0];
  if (S.settings.auto) say(line);
  hooks.emit('npcOpened', n, DLG);
}
const GATE = ['Biraz daha pratik yap, sonra gel!', 'Practice a bit more, then come back!'];
const STONEGATE = ['Limanlı zor bir yer, kardeşim. Önce Hasan Amca’dan birkaç Ek taşı kazan.', 'Limanlı is a tough place, brother. First win a few Ek stones from Hasan Amca.'];
function closeDlg() { battleOff(); if (DLG && DLG.kind === 'pmenu') sfx('close'); if (DLG && DLG.timer) clearTimeout(DLG.timer); DLG = null; setTimeout(layoutTip, 0); setTimeout(nextSetup, 350); const d = $('#dlg'); if (d) { d.hidden = true; d.innerHTML = ''; } hud(); }
function line(tr, en, showEn) { return `<div class="nl"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><b class="trl" style="flex:1">${esc(tr)}</b>${spk(tr)}</div>${showEn ? `<div class="mute ${isNewbie() ? 'late' : ''}">${esc(en)}</div>` : `<details class="en"><summary>English</summary>${esc(en)}</details>`}</div>`; }
/* draws DLG with the renderer registered for its kind (dialog() in hooks.js); `dlg:before` / `dlg:after` run around it */
function dlgRender() { hooks.emit('dlg:before'); dlgDraw(); hooks.emit('dlg:after'); }
function dlgDraw() {
  const d = $('#dlg'); if (!d || !DLG) return;
  if (DLG.kind === 'boss') { d.hidden = true; d.innerHTML = ''; renderBattle(DLG); return; }
  if ($('#battle') && !$('#battle').hidden) battleOff();
  const D = DLG, R = DIALOGS[D.kind];
  const body = (R && R.render(D)) || '';
  d.innerHTML = `<div class="dbox ${D.kind}">${body}</div>`; d.hidden = false; paintCats(); typeIn(d, D);
  if (D.enT) d.querySelectorAll('details.en').forEach(x => { x.open = true; });
  if (D.kind === 'quest' && SAMPLE) tip('talk');
  layoutTip();
  const q = $('#gq'); if (q) q.hidden = true;
  paintPortraits();
  const lg = d.querySelector('.dlog'); if (lg) lg.scrollTop = lg.scrollHeight;
}
/* ---- the core dialog kinds; every other kind registers next to its code with dialog() (hooks.js) ---- */
const dlgHeadOf = D => D.n ? dhead(D.n, D.msgs && D.msgs.length > 2, ['quest', 'chat'].includes(D.kind)) : '';
function dlgGive(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  return `${head}${line(D.q.give[0], D.q.give[1], showEn || D.enT)}${D.flow ? "" : questWhyHtml(D.q)}<div class="opts"><button data-act="g-accept"><b>${esc(D.q.accept[0])}</b><small>${esc(D.q.accept[1])}</small></button></div>`;
}
function dlgGate(D) {
  const gc = hooks.first('gateCard', D); if (gc) return gc; /* friend gate (loop.js), someone vouches for you (book.js) */
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  const g = fillDeep(D.stones ? D.q.sgate || STONEGATE : D.q.gate || vline(n, 'gate', GATE));
  return `${head}${line(g[0], g[1], showEn)}${D.stones ? `<p class="note">You need <b>${D.q.stones} Ek stones</b> (you have ${runeCount()}). Win them in trials at ${trainerPlace()}.</p><div class="row"><button class="btn co" data-act="g-trials">Stone trials</button><button class="btn alt" data-act="g-close">Later</button></div>` : `<p class="note">You need <b>Lv ${qlv(D.q)}</b> for this (you’re Lv ${level()}). Train rounds, daily chats and the Talk tab all give XP.</p><div class="row"><button class="btn co" data-act="g-train">Train now</button><button class="btn alt" data-act="g-close">Later</button></div>`}`;
}
function dlgReact(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  const e = D.kind === 'enc' ? ENC[n.id] : null, opts = D.kind === 'enc' ? e[2] : D.q.opts.map(o => o[0]), right = opts[0];
  const situ = D.kind === 'enc' ? `<p class="story">${esc(e[0])}</p>` : '';
  const ln = D.kind === 'enc' ? line(e[1], tier() === 0 || S.settings.showEn ? (e[5] || '') : '', true).replace('<div class="mute"></div>', '') : line(D.q.open[0], D.q.open[1], showEn);
  return `${head}${situ}${ln}<p class="lead">What do you say?</p>${S.settings.typeReact && SAMPLE ? (D.pick ? typedResult(D) : typedBox(D, 'g-retyped')) : ''}<div class="opts" ${S.settings.typeReact && SAMPLE ? 'hidden' : ''}>${D.order.map(i => `<button data-act="g-react" data-v="${esc(opts[i])}" class="${D.pick ? (opts[i] === right ? 'ok' : opts[i] === D.pick ? 'no' : '') : ''}" ${D.pick ? 'disabled' : ''}><b>${esc(opts[i])}</b></button>`).join('')}</div>
    ${D.pick ? `<div class="encres ${D.pick === right ? 'ok' : D.kind === 'enc' ? 'soft' : 'no'}"><b>${D.pick === right ? 'Doğru!' : D.kind === 'enc' ? `Şimdi biliyorsun: ${esc(right)}` : 'Not quite'}</b>${D.pick === right ? `<span>+${D.kind === 'enc' ? 15 : D.q.xp} XP</span>` : ''}</div><p class="story">${esc(D.kind === 'enc' ? e[3] : D.q.why)}</p><div class="row end"><button class="btn co" data-act="${D.kind === 'enc' ? 'g-encnext' : 'g-close'}">Devam ▶</button></div>` : ''}`;
}
function dlgMenu(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  const a = AMB[n.id];
  const prac = `${n.trainer ? `<button data-act="g-tame"><b>Train with ${esc(n.name)}</b><small>${pouchWords().length ? `Calm your ${pouchWords().length} new word${pouchWords().length > 1 ? 's' : ''} · makes room in your bag` : restlessWords().length ? `${restlessWords().length} word${restlessWords().length > 1 ? 's' : ''} missed you · calm them for +XP` : 'A round of practice · XP for every right answer'}</small></button>` : ''}${n.trainer && qDone('q3') ? `<button data-act="g-trials"><b>Stone trials</b><small>Win Ek stones · ${runeCount()} so far</small></button>` : ''}${n.trainer ? `<button data-act="g-hands"><b>Listen and repeat</b><small>Hands-free audio lesson</small></button>` : ''}`;
  if (D.sub === 'practice') return `${head}${line('Hadi, çalışalım!', 'Come on, let’s practice!', showEn)}<div class="opts">${prac}<button data-act="g-sub" data-v=""><b>◂ Geri</b><small>Back</small></button></div>`;
  else return `${head}${line(a[0], a[1], showEn)}${helpOnce(D)}<div class="opts">
    ${n.trainer ? `<button data-act="g-sub" data-v="practice"><b>Çalışalım</b><small>${wildWords().length ? `Kelimelerin seni özledi · ` : ''}train, stone trials, listen & repeat</small></button>` : ''}
    ${REST[n.id] && !(game().rest || {})[n.id] && energy() < EMAX ? `<button data-act="g-rest"><b>${esc(REST[n.id][0])}</b><small>${esc(REST[n.id][1])} · +${REST[n.id][2]} energy</small></button>` : ''}
    ${SAMPLE && !chatDone(n.id) ? `<button data-act="g-chat"><b>Sohbet et · Chat</b><small>Optional — ${esc(chatTopic(n.id).goal.replace(/^./, c => c.toLowerCase()))} · +${chatTopic(n.id).xp} XP</small></button>` : ''}
    ${n.id === 'erol' && qDone('q8') && dolmusOk() ? `<button data-act="g-travel" data-v="liman"><b>Limanlı’ya gidelim!</b><small>Ride the dolmuş to Limanlı</small></button>` : ''}${n.id === 'erol2' ? `<button data-act="g-travel" data-v="village"><b>Köye dönelim.</b><small>Ride back to Çamlıköy</small></button>` : ''}${(n.id === 'necati' && qDone('l6')) || n.id === 'kenan' ? `<button data-act="g-imap"><b>${n.id === 'kenan' ? 'Haritaya bakalım' : 'İstanbul’a gidelim!'}</b><small>Choose a district</small></button>` : ''}${hooks.filter('npcMenu', [], n).join('')}
    </div>`;
}
function dlgQuest(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  const ideas = !!(D.ideas || !produce() || D.hint || !SAMPLE || aiOff(D)), canHint = !D.busy && D.opts.length && !ideas && !D.showLog && !D.errOut; /* ideas = the numbered reply ideas are on show */
  return `${head}${D.kind === 'quest' ? questWhyHead(D.q) : ''}${showGoal(D) && !D.hello ? `<div class="goal">${esc(D.q.goal)}</div>` : ''}${D.kind === 'quest' ? notesFor(D.q, D.have) : ''}<div class="dlog">${exchange(D, showEn)}${D.err ? errBox(D) : ''}</div>${D.idiom ? idiomCard(n, D.idiom) : ''}
    ${D.hello ? (!D.busy && !D.showLog && !D.errOut ? helloBody(D, showEn) : '') : !D.busy && !D.showLog && D.opts.length && ideas && !D.errOut ? `<div class="chs talk ${showEn || D.enT ? 'en-on' : ''}">${D.opts.map((o, i) => `<button class="ch ${D.pickI === i ? 'sel' : ''}" data-act="g-sugg" data-i="${i}"><b>${esc(o.tr)}</b><small>${esc(o.en)}</small></button>`).join('')}</div>` : ''}
    ${D.ended ? `<div class="row end"><button class="btn co" data-act="g-bye">Görüşürüz ▶</button></div>` : D.errOut || (D.hello && !(helloTyping(D) && SAMPLE && !aiOff(D))) ? '' : SAMPLE && !aiOff(D) ? `<div class="inrow">${DICT ? `<button class="mic ${DSTATE === 'listening' ? 'on' : ''}" data-act="g-mic" aria-label="Speak">${MIC}</button>` : ''}<input type="text" id="gIn" value="${esc(D.draft || '')}" placeholder="${!D.busy && D.opts.length && ideas ? '…ya da kendin söyle / or your way' : 'Kendin söyle / say it your way'}" autocomplete="off" enterkeyhint="send"><button class="send" data-act="g-send" aria-label="Send" ${D.busy ? 'disabled' : ''}>${SEND}</button></div>`
      : `<p class="note">Tap a reply to hear it, say it out loud, then tap it again to say it.</p>`}
    ${D.ended ? '' : `<div class="dfoot"><button class="bye" data-act="g-bye" title="Leave the conversation (Esc)">Hoşça kal · Leave</button>${canHint ? `<button class="hint" data-act="g-hint" title="Show reply ideas — your next reply earns less XP">Hint</button>` : ''}</div>`}`;
}
function dlgReward(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  if (!D.rshown && D.win && D.win[0]) {
  return `${head}${line(D.win[0], D.win[1], showEn)}<div class="row end"><button class="btn co" data-act="g-rnext">Devam ▶</button></div>`;
  }
  const nextAct = D.idiom ? 'g-idiom' : ['q7', 'q8'].includes(D.q.id) ? 'g-chapter' : D.q.id === 'q1' && !D.q.daily ? 'g-q1next' : 'g-close';
  return `${head}<div class="qdone"><p class="qd-t">${D.q.daily ? 'Request done' : 'Quest complete'}</p><b class="qd-n">${esc(D.q.title)}</b>
    ${talkRank(D) && !D.slim ? `<div class="rankrow">${rankCard(D)}</div>` : ''}${D.outcome ? `<span class="outc g-${D.grade}">${esc(D.outcome)}</span>` : ''}
    <div class="qd-r"><span>+${D.q.xp + (D.gbonus || 0) + (D.rbonus || 0) + (D.solo ? 15 : 0)} XP</span>${D.learned ? `<span>+${D.learned} phrase${D.learned > 1 ? 's' : ''}</span>` : ''}${D.caught && D.caught.length ? `<span>+${D.caught.map(esc).join(', ')}</span>` : ''}${D.rune ? `<span>${gem(D.rune, 18)} ${esc(RUNES[D.rune])}</span>` : ''}${D.hup ? `<span class="hu">${heartIcon(true, 12)} ${esc(NPC[D.q.npc].name)}</span>` : ''}</div>${D.heartNote ? `<p class="hnote"><b>Arkadaşlık</b> · Friendship — ${esc(NPC[D.q.npc].name)} likes you more</p>` : ''}</div>${D.slim ? '' : bookReward(D)}
    <div class="row end"><button class="btn co" data-act="${nextAct}">Devam ▶</button></div>`;
}
function dlgIdiom(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  return `${head}${idiomCard(n, D.idiom)}<div class="row end"><button class="btn co" data-act="${D.q && ['q7', 'q8'].includes(D.q.id) ? 'g-chapter' : D.q && D.q.id === 'q1' ? 'g-q1next' : 'g-close'}">Devam ▶</button></div>`;
}
function dlgChapter(D) {
  const n = D.n, showEn = !!S.settings.showEn, head = dlgHeadOf(D);
  return `<div class="chap"><p class="lead">Chapter 1 complete</p><h2>Çamlıköy → Limanlı</h2><p>You talked your way out of the village. Next stop: <b>Limanlı</b>, a harbor town — jobs, a ferry, and a much faster crowd.</p>
    <div class="journey">${journey()}</div><p class="note">${qDone('q8') && !dolmusOk() ? 'Walk the coast road to Limanlı: it starts at the east end of the lane, past the beehives. Erol is taking your bag.' : 'Erol’s dolmuş is waiting at the bus stop — go find him when you’re ready. You can always ride back to visit.'}</p><div class="row end"><button class="btn co" data-act="g-close">Devam ▶</button></div></div>`;
}
dialog('intro', D => dlgIntro(D));
dialog('give', dlgGive); dialog('gate', dlgGate); dialog('react', dlgReact); dialog('enc', dlgReact); dialog('menu', dlgMenu);
dialog('quest', dlgQuest); dialog('chat', dlgQuest); dialog('reward', dlgReward); dialog('idiom', dlgIdiom); dialog('chapter', dlgChapter);
function journey() {
  const L = level(), done = qDone('q8');
  return [['Çamlıköy', 'village', 1, true], ['Limanlı', 'harbor town', 'after the village', done], ['İstanbul', 'districts', 'after Limanlı', qDone('l6')]].map(([t, s, lv, open], i) => `<div class="jn ${open ? 'open' : ''}"><span>${i + 1}</span><b>${t}</b><small>${open ? s : typeof lv === 'number' ? `Lv ${lv}+ · locked` : `${lv} · locked`}</small></div>`).join('<i></i>');
}
/* English, nonsense or a stuck line never costs anything: the person helps in character (VLINES help) with one line to
   say, and the reply ideas open for the rest of the talk. TALK_CAP keeps the AI cost bounded: after that many of your
   lines without the goal, they wrap up kindly and the quest stays open. */
const TALK_CAP = 12;
function helpTarget(D, v) {
  const q = D.q;
  if (D.beg && q && q.steps) { const st = q.steps[D.beg.i], c = st && (st.chips || []).find(c => begHit(st.ok, begNorm(c[0]))); if (c) return [storyTok(c[0]), storyTok(c[1])]; }
  if (v && v.fix && str(v.fix.better)) return [str(v.fix.better), ''];
  const o = q && ((q.opts || []).find(o => o[2]) || (q.opts || [])[0]); if (o) return [storyTok(o[0]), storyTok(o[1] || '')];
  const a = v && Array.isArray(v.options) && v.options[0]; return a && str(a.tr) ? [str(a.tr), str(a.en)] : null;
}
function helpLine(n, t) {
  if (!t) return ['Anlamadım… Türkçe söyler misin?', 'I didn’t catch that… can you say it in Turkish?'];
  const h = vline(n, 'help', ['Türkçe söyle bakalım… şöyle de:', 'Say it in Turkish… try this:']);
  return [`${storyTok(h[0])} «${t[0]}»`, `${storyTok(h[1])} “${t[0]}”${t[1] ? ` (${t[1]})` : ''}`];
}
/* everything you say in a talk comes through here. A scene with its own rules takes the line through the `npcTurn` hook
   (story_engine.js word steps, game18.js Ayşe's first talk and the bakery); else the AI answers (npcAsk). */
function npcTurn(text) {
  const D = DLG, r = hooks.first('npcTurn', D, text) || npcAsk(text);
  hooks.emit('npcTurn:after', D, r);
  return r;
}
async function npcAsk(text) {
  const D = DLG; if (!D || D.busy || !text) return;
  const seen = !produce() || D.hint || D.ideas || aiOff(D) || !SAMPLE, copied = seen && (D.opts.some(o => E.loose(o.tr) === E.loose(text)) || !!(D.q && D.q.opts && D.q.opts.some(o => E.loose(o[0]) === E.loose(text))));
  D.showLog = 0; D.msgs.push({ who: 'me', tr: text, copied }); D.draft = ''; D.opts = []; D.busy = true; D.err = ''; D.errOut = 0; dlgRender(); sfx('send');
  const tok = D.tok = (D.tok || 0) + 1; /* leaving bumps D.tok, so a reply that arrives after that is dropped */
  const g = game(); g.stats.talk++; const hinted = !!D.hintNow; D.hintNow = 0;
  const payTurn = m => { m.hinted = hinted; m.xp = (hinted ? { 3: 3, 2: 2, 1: 1 } : { 3: 8, 2: 5, 1: 2 })[m.score] || 1; addXP(m.xp); };
  const local = D.q && D.q.opts.find(o => E.loose(o[0]) === E.loose(text));
  if (D.kind === 'quest' && (local || !SAMPLE || aiOff(D))) {
    await wait(450); if (D.tok !== tok) return;
    D.msgs[D.msgs.length - 1].score = 1; payTurn(D.msgs[D.msgs.length - 1]);
    if (local && local[2]) return questWin(D.q.win);
    D.hint = 0; D.msgs.push({ who: 'npc', tr: D.q.nudge[0], en: D.q.nudge[1] }); D.opts = D.q.opts.filter(o => o !== local).map(o => ({ tr: o[0], en: o[1] }));
    D.busy = false; dlgRender(); if (S.settings.auto) say(D.q.nudge[0]); return;
  }
  const n = D.n, q = D.q, turns = D.msgs.filter(m => m.who === 'me').length, wrap = q && q.chat && turns >= 4, stuck = q && !q.chat && turns >= 4, capped = !wrap && turns >= TALK_CAP;
  const tr = D.msgs.slice(-14).map(m => m.who === 'npc' ? `${n.name}: ${m.tr}` : `Learner: ${m.tr}`).join('\n');
  const P = hooks.filter('npcPrompt', { role: [], memory: [relPrompt(n)] }, n, q); /* role: after "Stay in character." (story_engine.js); memory: what they know (book.js) */
  const prompt = `${persona()}
This is a role-playing game set in ${MAPS[CURMAP].desc}. You are ${n.name}, ${n.role}. Stay in character.${P.role.join('')} ${npcLevel()}
${P.memory.join('')}
${q && q.tier === 2 ? 'This is a Level II scene: speak naturally at B1+, a little faster, with everyday expressions.\n' : ''}React like a real person: warmth and effort make you warmer; rudeness, nonsense or zero effort make you cooler. In a negotiation or a request, a weak attempt gets a worse result. The goal can be met with a mediocre result: grade it honestly.
${q ? `The learner's goal in this scene (they see it in English): ${q.goal}\nThe goal is met when: ${q.success}.\nHelp them get there naturally, but don't do it for them; if they're stuck, nudge with a simpler question.${stuck ? ' They have been trying for a while: make your nudge very direct, almost telling them what to say.' : ''}${wrap ? ' This is the last turn of this chat: if the goal is not met yet, wrap up warmly in one sentence (you have to get back to work) and set goal_met false.' : ''}` : ''}${capped ? ' This is the last turn of this talk: if the goal is not met yet, end on a warm, friendly note (you will talk again another time) and set goal_met false.' : ''}
They speak through speech-to-text or quick typing: ignore spelling, missing Turkish letters, capitals and punctuation. Only correct grammar, word choice or meaning, and only the single most useful fix.
Conversation:
${tr}
Reply with JSON only: {"goal_met": ${q ? 'true or false' : 'false'}, "english": true or false, "score": 1 or 2 or 3, "reply": {"tr": "...", "en": "..."}, "fix": null or {"better": "their last line, corrected", "note": "one short plain-English line"}, "options": [{"tr": "...", "en": "..."}, {"tr": "...", "en": "..."}, {"tr": "...", "en": "..."}], "mood": -1 or 0 or 1 or 2, "remember": "", "outcome": "", "grade": "", "praise": ""}
"english" is true when their last line is mostly English (or another language) instead of an attempt at Turkish. Then: react in character as if you didn’t quite understand (kindly, in simple Turkish, e.g. “Anlamadım… Türkçe söyler misin?”), set score 1, goal_met false, and put the Turkish they should have said in fix.better. The goal only counts when they actually did it in Turkish.
"score" rates how well they said their last line, like a strict but fair teacher: 3 = natural, correct Turkish a local would say; 2 = clearly understood but with a slip or an unnatural choice; 1 = hard to understand, mostly English, or just one or two words.
"praise": when there is no fix, one short English line on what they did well in their last line (e.g. 'Natural — that’s exactly how people say it.'); empty when there is a fix.
"mood" is how their last message landed with you (rude, careless or nonsense: -1; fine: 0; warm, funny or real effort: 1; delightful: 2). "remember" is one short English note, from your point of view, about something new they told you or did that you would remember next time (e.g. 'They have a sister who plays the violin'), or empty. ${q ? 'Only when goal_met is true: "outcome" is one short English line on how it went, from your side (e.g. \'He talked me down to 350 lira\'), and "grade" is "great", "good" or "ok".' : 'Leave outcome and grade empty.'}
"options" are three short, different things the learner could say next.${q ? ' When goal_met is true, your reply wraps up the scene warmly.' : ''}`;
  try {
    const v = await askJSON(prompt); if (D.tok !== tok) return;
    const last = D.msgs[D.msgs.length - 1];
    if (v.fix && v.fix.better && E.loose(v.fix.better) !== E.loose(text)) {
      last.fix = { better: str(v.fix.better), note: str(v.fix.note) };
      addCustom('f:' + hash(last.fix.better), 'talk', { kind: 'sent', tr: last.fix.better, en: text, why: last.fix.note }); adapt(-1.5);
    }
    const rp = v.reply || {};
    if (!last.fix && v.english !== true) last.ok = str(v.praise) || 'Understood — that works.';
    last.score = Math.max(1, Math.min(3, Math.round(+v.score || (last.fix ? 2 : 3)))); if (last.fix && last.score > 2) last.score = 2; if (last.copied) last.score = 1; payTurn(last);
    const help = !capped && (v.english === true || (last.score <= 1 && !last.copied)); /* never a cost: they help you say it */
    const id1 = bumpRel(n.id, Math.max(-1, Math.min(2, Math.round(+v.mood || 0)))); if (id1) D.idiom = id1;
    if (str(v.remember)) relNote(n.id, str(v.remember));
    if (q && v.goal_met === true && v.english !== true) { D.grade = ['great', 'good', 'ok'].includes(v.grade) ? v.grade : 'good'; D.outcome = str(v.outcome); if (D.outcome) relNote(n.id, D.outcome); return questWin([str(rp.tr), str(rp.en)]); }
    const target = help ? helpTarget(D, v) : null;
    /* English: the help line replaces their "I didn't get that"; a clumsy Turkish line keeps their reply */
    const said = help && v.english === true ? helpLine(n, target) : [str(rp.tr), str(rp.en)];
    D.msgs.push({ who: 'npc', tr: said[0], en: said[1] }); D.hint = stuck ? 1 : 0; if (q && turns >= 2) markStuck(q);
    if (capped) { /* a kind goodbye, not a failure: the quest stays open */
      const b = vline(n, 'bye', ['Hadi, sonra yine konuşuruz!', 'Right, we’ll talk again later!']), m = D.msgs[D.msgs.length - 1];
      m.tr = `${m.tr} ${storyTok(b[0])}`.trim(); m.en = `${m.en} ${storyTok(b[1])}`.trim(); D.ended = 1; D.wrapped = 1; if (q) markStuck(q);
    }
    if (wrap) { D.ended = 1; markDaily(q); }
    D.opts = (Array.isArray(v.options) ? v.options : []).slice(0, 3).map(o => ({ tr: str(o && o.tr), en: str(o && o.en) })).filter(o => o.tr);
    if (help) { D.ideas = 1; if (target && !D.opts.some(o => E.loose(o.tr) === E.loose(target[0]))) D.opts = [{ tr: target[0], en: target[1] || (v.english === true ? text : '') }, ...D.opts].slice(0, 3); }
    sfx(help ? 'pop' : 'reply'); if (S.settings.auto) say(said[0]);
  } catch (e) {
    if (D.tok !== tok) return;
    D.err = claudeErr(e); D.errOut = aiOut(e); D.opts = q ? q.opts.map(o => ({ tr: o[0], en: o[1] })) : [];
    /* the unanswered line goes back into the box, so sending it again doesn't show it twice */
    const m = D.msgs[D.msgs.length - 1]; if (m && m.who === 'me' && m.tr === text && !m.score) { D.msgs.pop(); D.draft = text; if (!D.errOut) D.err += ' Tekrar gönder · Send it again.'; }
  }
  D.busy = false; if (DLG === D) dlgRender();
}
function addXPday(n) { const L = day(); L.xp = (L.xp || 0) + n; persistLog(); }
/* a quest is won: XP, hearts, phrases, words, the reward card. `questWin:before` (D, ctx) and `questWon` (D, win, ctx) run around it */
function questWin(win) {
  const D = DLG, q = D.q, g = game(), ctx = {};
  hooks.emit('questWin:before', D, ctx);
  if (q.daily) markDaily(q); else g.q[q.id] = 'done'; addXP(q.xp);
  D.solo = D.kind === 'quest' && produce() && !D.usedHint && SAMPLE; if (D.solo) addXP(15);
  D.gbonus = D.grade === 'great' ? 40 : D.grade === 'good' ? 15 : 0; if (D.gbonus) addXP(D.gbonus);
  D.rbonus = rankXP(D); if (D.rbonus) addXP(D.rbonus);
  adaptQuest(D);
  const before = hearts(q.npc), idm = bumpRel(q.npc, D.grade === 'great' ? 4 : D.grade === 'ok' ? 2 : 3); if (idm) D.idiom = idm; D.hup = hearts(q.npc) > before;
  g.tips = g.tips || {}; if (hearts(q.npc) > 0 && NPC[q.npc] && !g.tips.friend) { g.tips.friend = 1; D.heartNote = 1; } /* the first heart ever: the reward card explains it once */
  D.learned = q.learn ? learnPhrases(q.learn) : 0;
  D.caught = (q.words || []).filter(w => catchWord(w, q.id));
  if (q.rune && grantRune(q.rune)) D.rune = q.rune;
  D.kind = 'reward'; D.win = win; D.busy = false;
  sfx('quest');
  persistGame(); dlgRender(); if (S.settings.auto) say(win[0]); hud();
  hooks.emit('questWon', D, win, ctx);
}

/* ---------- bag (character sheet) ---------- */
function skillRows() {
  const g = game(), cs = Object.values(S.cards);
  const rules = E.RULES.filter(r => !E.SOUNDS.includes(r.id));
  const gram = Math.round(rules.reduce((a, r) => a + mastery(r.id), 0) / rules.length);
  const lv = v => Math.floor(Math.sqrt(v / 4)) + 1, nx = v => { const l = lv(v); return [v - 4 * (l - 1) ** 2, 4 * l ** 2 - 4 * (l - 1) ** 2]; };
  return [['Konuşma', 'Speaking', g.stats.say + g.stats.talk], ['Dinleme', 'Listening', g.stats.listen], ['Kelime', 'Words & phrases', cs.length], ['Dil bilgisi', 'Grammar', gram]].map(([t, s, v]) => {
    const [a, b] = nx(v); return `<div class="sk"><div><b>${t}</b><small>${s}</small></div><span class="mb"><i style="width:${Math.round(100 * a / b)}%"></i></span><b class="skl">${lv(v)}</b></div>`;
  }).join('');
}
function openBag() {
  let s = $('#sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.append(s); }
  const g = game(), L = level();
  s.innerHTML = `<div class="sh-bg" data-act="peek-close"></div><div class="sh" role="dialog" aria-modal="true" aria-label="Character">
    <div class="row" style="flex-wrap:nowrap"><canvas class="pt big" width="16" height="20" data-npc="me"></canvas><div style="flex:1"><h2 style="font-size:28px">Lv ${L}</h2><p class="mute" style="margin:2px 0 0">${g.xp} XP total · ${lvXP(L + 1) - g.xp} to Lv ${L + 1}</p></div></div>
    <p class="note" style="margin:8px 0 0">${esc(CAREERS[g.career || 'ent'].t)} · ${esc(CAREERS[g.career || 'ent'].en)} — goal: ${esc(CAREERS[g.career || 'ent'].goal)}</p>
    <div class="row" style="margin-top:10px"><button class="btn alt sm" data-act="g-sozdex">Kelimelerim · My words ${Object.keys(g.words || {}).length}/${myWords().length}</button><button class="btn alt sm" data-act="g-stones">Ek stones ${runeCount()}</button><button class="btn alt sm" data-act="g-daily">Today’s path</button></div>
    <h3 class="bh">Skills</h3>${skillRows()}
    <h3 class="bh">Journey</h3><div class="journey">${journey()}</div>
    ${bookHtml()}${levelHtml()}${peopleHtml()}
    <h3 class="bh">Quests</h3><ul class="ql">${QUESTS.filter(q => questState(q) !== 'hidden').map(q => { const st = questState(q); return `<li class="${st}"><b>${esc(q.title)}</b><small>${st === 'done' ? 'Done' : st === 'locked' ? 'Not yet' : st === 'gated' ? `Needs Lv ${qlv(q)}` : st === 'give' ? `Talk to ${NPC[q.giver].name}` : esc(q.react ? 'Bring the bread back' : q.goal)}</small></li>`; }).join('')}</ul>
    <h3 class="bh">Phrasebook · ${g.phr.length}</h3>${g.phr.length ? `<div class="chips">${g.phr.map(p => `<button data-say="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : '<p class="note">Phrases you pick up in the village land here — and in your drills.</p>'}
    <button class="btn line wide" style="margin-top:16px" data-act="peek-close">Close</button></div>`;
  s.hidden = false; paintPortraits();
}

/* ---------- import (Duolingo / Anki words) ---------- */
let IMP = { text: '', busy: false, res: null };
function openImport() {
  if ($('#gwrap')) { DLG = { kind: 'import', src: DLG && DLG.kind === 'import' ? DLG.src : null }; dlgRender(); return; }
  let s = $('#sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.append(s); }
  const r = IMP.res;
  s.innerHTML = `<div class="sh-bg" data-act="peek-close"></div><div class="sh" role="dialog" aria-modal="true" aria-label="Import your words">
    <h2 style="font-size:26px">Bring what you already know</h2>
    <p>Paste your Duolingo word list, an Anki export, or any list of Turkish words — one per line, with or without English.</p>
    <ol class="note" style="padding-left:18px"><li>On a computer, open duolingo.com → Practice → Words, scroll to load them all, then select and copy the list. Or export it with a free Chrome extension such as Hemiglot.</li><li>From Anki: File → Export → “Notes in Plain Text”.</li></ol>
    <textarea id="impText" placeholder="ev — house&#10;kitap&#10;gitmek, to go">${esc(IMP.text)}</textarea>
    <button class="btn co wide" style="margin-top:10px" data-act="g-import-go" ${IMP.busy ? 'disabled' : ''}>${IMP.busy ? 'Reading your list…' : 'Import and place me'}</button>
    ${r ? `<div class="reward" style="margin-top:14px"><b>${esc(r.head)}</b><span>${esc(r.sub)}</span>${r.summary ? `<p style="margin:8px 0 0">${esc(r.summary)}</p>` : ''}</div>` : ''}
    <button class="btn line wide" style="margin-top:12px" data-act="peek-close">Close</button></div>`;
  s.hidden = false;
}
function parseList(text) {
  const out = [], seen = new Set();
  for (let raw of text.split(/\r?\n/)) {
    raw = raw.replace(/<[^>]+>/g, ' ').trim(); if (!raw || raw.length > 120) continue;
    const m = raw.split(/\s*(?:\t|\s[—–-]\s|;|,\s|:\s|\|)\s*/);
    const tr = (m[0] || '').trim(), en = cleanEn((m.slice(1).join(', ') || '').trim());
    if (!/[a-zçğıöşüâî]/i.test(tr) || seen.has(E.lc(tr))) continue;
    seen.add(E.lc(tr)); out.push({ tr, en });
  }
  return out;
}
async function runImport() {
  IMP.text = ($('#impText')?.value || '').trim(); const list = parseList(IMP.text);
  if (!list.length) { toast('I couldn’t find any words in that.'); return; }
  IMP.busy = true; IMP.res = null; openImport();
  let words = list, head = '', summary = '', focus = null;
  const step = Math.max(1, list.length / 600), sample = list.length > 600 ? Array.from({ length: 600 }, (_, i) => list[Math.floor(i * step)]) : list;
  const bare = list.filter(w => !w.en).slice(0, 150);
  if (SAMPLE) {
    try {
      const v = await askJSON(`${persona()}\nHere is ${sample.length < list.length ? `an even sample of ${sample.length} from ` : ''}the Turkish vocabulary a learner says they know (${list.length} items, possibly with English):\n${sample.map(w => w.tr + (w.en ? ' = ' + w.en : '')).join('\n')}\n${bare.length ? `These items have no English yet; give a short English meaning for each:\n${bare.map(w => w.tr).join('\n')}\n` : ''}Estimate their level from it.\nReply with JSON only: {"level": "e.g. A2", "summary": "two plain-English sentences on what they seem to know and what's likely missing for conversation", "weak_rules": ["up to 3 ids from: ${E.RULES.filter(r => !E.SOUNDS.includes(r.id)).map(r => r.id).join(', ')}"], "meanings": [{"tr": "...", "en": "..."}]}`);
      // Keep the learner's whole list; the AI only places them and fills in missing English.
      const mean = new Map((Array.isArray(v.meanings) ? v.meanings : []).map(w => [E.lc(str(w && w.tr)), str(w && w.en)]).filter(([k, e]) => k && e));
      words = list.map(w => w.en ? w : { tr: w.tr, en: mean.get(E.lc(w.tr)) || '' });
      head = `Placed at about ${str(v.level) || 'A2'}`; summary = str(v.summary);
      focus = (Array.isArray(v.weak_rules) ? v.weak_rules : []).map(str).filter(id => E.RULE[id]);
    } catch (e) { head = ''; }
  }
  const now = Date.now(); let n = 0;
  const keep = words.filter(w => w.en), skipped = words.length - keep.length, MAXIMP = 3000;
  // Spread big lists out so imported reviews trickle in (~15 a day) instead of all at once.
  const spread = Math.max(21, Math.min(keep.length, MAXIMP) / 15);
  for (const w of keep.slice(0, MAXIMP)) {
    const id = 'd:' + hash(w.tr); if (S.cards[id]) continue;
    const ivl = 7 + Math.round(Math.random() * spread);
    S.cards[id] = { id, rule: 'word', ease: 2.5, ivl, reps: 1, lapses: 0, due: now + ivl * DAY * (.3 + Math.random() * .7), created: now, t: now, d: { kind: 'sent', tr: w.tr, en: w.en, why: 'From your imported list.' } };
    push(cardDoc(id), JSON.parse(JSON.stringify(S.cards[id]))); n++; // cloud copy; one local save below, not one per card
  }
  saveLocal();
  const g = game(); const bonus = Math.max(0, Math.min(600, n * 2) - (g.seed || 0));
  if (bonus) { g.seed = (g.seed || 0) + bonus; gainXP(bonus); }
  // An import answers "how much Turkish do you know?", so don't ask it again in onboarding.
  g.imported = (g.imported || 0) + n; if (!g.start && g.imported) setStart(g.imported >= 300 ? 'lots' : 'some');
  if (focus && focus.length) { S.settings.focus = [...new Set(['glue', 'script', ...focus])]; persistSettings(); }
  persistGame(); IMP.busy = false;
  const dup = keep.length - n - Math.max(0, keep.length - MAXIMP), notes = [skipped ? `${skipped} without an English meaning were skipped.` : '', dup > 0 ? `${dup} you already had.` : '', keep.length > MAXIMP ? `Only the first ${MAXIMP} were imported.` : ''].filter(Boolean).join(' ');
  IMP.res = { head: head ? `${head} · ${n} words` : `Imported ${n} words`, sub: `${n} words seeded as already known — they’ll come back as light reviews, not new items.${notes ? ' ' + notes : ''}${bonus ? ` +${bonus} XP head start.` : ''}${focus && focus.length ? ` Focus set to: ${focus.map(ruleName).join(', ')}.` : ''}`, summary };
  if (DLG && DLG.kind === 'import') dlgRender(); else if ($('#sheet') && !$('#sheet').hidden) openImport();
  hud();
}

/* every data-act="g-…" button. Registered handlers first (action / actionPrefix in hooks.js), then the core switch */
actionPrefix('g-tr', (a, t) => trainAct(a, t) ? true : false); /* training (game13.js) */
function gameAct(a, t) {
  if (actRun(a, t)) return;
  switch (a) {
    case 'g-close': closeDlg(); break;
    case 'g-intro': game().intro = 1; persistGame(); closeDlg(); break;
    case 'g-hello': helloPick(t.dataset.v); break;
    case 'g-hfill': helloFillOpen(t.dataset.v); break;
    case 'g-hsay': helloSay(); break;
    case 'g-q1next': flowAfterQ1(); break;
    case 'g-ipage': DLG.page = (DLG.page || 0) + 1; dlgRender(); break;
    case 'g-idiom': DLG.kind = 'idiom'; dlgRender(); break;
    case 'g-log': DLG.showLog = DLG.showLog ? 0 : 1; dlgRender(); break;
    case 'g-bye': byeChat(); break;
    case 'g-tgo': { const to = NPC[t.dataset.v]; closeDlg(); if (to) { toast(`${to.name}: ${to.where}`); walkToNpc(to); } break; }
    case 'g-tnext': { const D = DLG; if (D.then === 'menu') { DLG = { kind: 'menu', n: D.n }; dlgRender(); } else closeDlg(); break; }
    case 'g-encnext': closeDlg(); break; /* one thing per visit: the reaction already taught a phrase; their lesson waits for next time */
    case 'g-gender': { const g2 = game(); g2.gender = t.dataset.v; persistGame(); sfx('select'); closeDlg(); break; }
    case 'g-name': nameSubmit(); break;
    case 'g-nap': { const g2 = game(); g2.nap = dkey(); persistGame(); restEnergy('nap', 2); toast('Biraz uyudun… +2 energy'); sfx('heal'); dlgRender(); hud(); break; }
    case 'g-nhint': openHint(); break;
    case 'g-sbk': openStorybook(); break;
    case 'g-mute': muteToggle(); break;
    case 'g-hintgo': { const o = DLG && DLG.o; closeDlg(); if (o && o.npc) { const n2 = NPC[o.npc]; if (n2) walkToNpc(n2); } break; }
    case 'g-sub': DLG.sub = t.dataset.v || ''; dlgRender(); break;
    case 'g-music': musicToggle(); dlgRender(); break;
    case 'g-rnext': DLG.rshown = 1; dlgRender(); break;
    case 'g-catsay': catSay(t.dataset.v || ($('#gRe')?.value || '').trim()); break;
    case 'g-retyped': typedReact(($('#gRe')?.value || '').trim()); break;
    case 'g-look': say(t.dataset.w); break;
    case 'g-start': setStart(t.dataset.v); DLG = t.dataset.v === 'lots' ? { kind: 'place' } : null; if (DLG) dlgRender(); else closeDlg(); break;
    case 'g-place-test': startPlacement(); break;
    case 'g-career': { const g2 = game(); g2.career = t.dataset.v; persistGame(); SPR.clear(); closeDlg(); toast(`You’re ${/^[aeiou]/i.test(CAREERS[g2.career].en) ? 'an' : 'a'} ${CAREERS[g2.career].en.toLowerCase()} now. Bol şans!`); break; }
    case 'g-catjoin': { const g2 = game(); g2.cat = 1; persistGame(); W.cat = null; const w = catchWord('kedi', 'cat'); DLG = w ? { kind: 'catch', w } : null; if (DLG) dlgRender(); else closeDlg(); break; }
    case 'g-fb': openFeedback(); break;
    case 'g-fbmood': fbDraft(); DLG.mood = DLG.mood === t.dataset.v ? '' : t.dataset.v; dlgRender(); sfx('select'); break;
    case 'g-fbsend': fbSend(); break;
    case 'g-phrpg': DLG.page = Math.max(0, DLG.page + +t.dataset.v); dlgRender(); sfx('nav'); break;
    case 'g-stones': closeDlg(); openStones(); break;
    case 'g-trials': closeDlg(); openTrials(); break;
    case 'g-trial': $('#sheet') && ($('#sheet').hidden = true); startTrial(t.dataset.id); break;
    case 'g-peekrule': peek(t.dataset.id); break;
    case 'g-word': openWord(t.dataset.w); break;
    case 'g-wmn': wordMnemonic(t.dataset.w); break;
    case 'g-wdrill': $('#sheet').hidden = true; closeDlg(); startDrill({ rules: ['word'], size: 10, back: 'world', ids: shuffle(Object.keys(game().words || {}).map(w => 'z:' + w)).slice(0, 10) }); break;
    case 'g-boss': bossStart2(); break;
    case 'g-bpick': bossPick2(t.dataset.v); break;
    case 'g-bgo': bossAsk2(); break;
    case 'g-bnext': bossNext(DLG); break;
    case 'g-btype': bossType($('#gBt')?.value); break;
    case 'g-import': { IMP.meet = DLG && DLG.hello ? DLG : null; /* asked from Ayşe's "Türkçen nasıl?": come back to her */ const fromIntro = DLG && DLG.kind === 'intro'; if (fromIntro) { game().intro = 1; persistGame(); } IMP.res = null; DLG = { kind: 'import', src: null, back: fromIntro ? 'intro' : null }; dlgRender(); break; }
    case 'g-impsrc': DLG.src = t.dataset.v; dlgRender(); break;
    case 'g-impback': IMP.text = ($('#impText') || {}).value || IMP.text; DLG.src = null; dlgRender(); break;
    case 'g-impdone': { IMP.res = null; const m = IMP.meet; IMP.meet = null; if (m) helloImported(m); else closeDlg(); break; }
    case 'g-tipok': tipOk(); break;
    case 'g-import-go': runImport(); break;
    case 'g-accept': { const q = DLG.q; game().given[q.id] = 1; persistGame(); say(q.accept[0]); closeDlg(); toast(`New quest: ${q.title}`); if (q.id === 'q2') setTimeout(() => tip('first'), 500); break; }
    case 'g-react': {
      const D = DLG, v = t.dataset.v, opts = D.kind === 'enc' ? ENC[D.n.id][2] : D.q.opts.map(o => o[0]), ok = v === opts[0];
      D.pick = v; sfx(ok ? 'ok' : D.kind === 'enc' ? 'select' : 'no'); say(opts[0]);
      if (D.kind === 'enc') { game().enc[D.n.id] = dkey(); adapt(ok ? .5 : -1); const encE = ENC[D.n.id]; if (ok) { addXP(15); bumpRel(D.n.id, 1); const cw = catchWord(ENCW[D.n.id], 'enc'); if (cw) toast(`New word caught: ${cw.tr} (${cw.en})`); } learnPhrases([[opts[0], encE[4] || encE[3]]]); persistGame(); dlgRender(); }
      else if (ok) { D.win = D.q.open; questWin([D.q.open[0], D.q.open[1]]); D.kind = 'reward'; dlgRender(); }
      else dlgRender();
      break;
    }
    case 'g-sugg': { const D = DLG, o = D.opts[+t.dataset.i]; if (!o || D.busy) break; D.pickI = null; say(o.tr); npcTurn(o.tr); break; }
    case 'g-hint': DLG.hint = 1; DLG.usedHint = 1; DLG.hintNow = 1; dlgRender(); break;
    case 'g-send': { const v = ($('#gIn')?.value || '').trim(); DLG.pickI = null; npcTurn(v); break; }
    case 'g-mic': micStart('dlg', ($('#gIn')?.value || '').trim()); break;
    case 'g-chat': { const n = DLG.n, a = AMB[n.id], q = chatTopic(n.id); DLG = { kind: 'quest', n, q, msgs: [{ who: 'npc', tr: a[0], en: a[1] }], opts: [], draft: '' }; dlgRender(); break; }
    case 'g-train': closeDlg(); trainStart({ focus: bossFocus() }); break;
    case 'g-hands': closeDlg(); startHands(); break;
    case 'g-daily': go('today'); break;
    case 'g-bag': openBag(); break;
    case 'g-quest': { const o = objective(); if (o.npc && !o.done) { const n = NPC[o.npc]; toast(`${n.name}: ${n.where}`); walkToNpc(n); } else if (o.done) openBag(); break; }
    case 'g-chapter': DLG.kind = DLG.q && DLG.q.id === 'l6' ? 'chapter2' : 'chapter'; dlgRender(); break;
    case 'g-travel': travel(t.dataset.v); break;
    case 'g-imap': DLG = { kind: 'imap' }; dlgRender(); break;
    case 'g-cut': { const D = DLG; if (D.i < D.b.pages.length - 1) { D.i++; dlgRender(); const p = D.b.pages[D.i]; if (p[0] !== 'nar') say(p[1]); } else { const g2 = game(); g2.seen = g2.seen || {}; g2.seen[D.b.id] = 1; if (D.b.after) D.b.after(); persistGame(); hud(); if (!cutThen(D)) closeDlg(); } break; }
    case 'g-wpick': wildPick(t.dataset.v); break;
    case 'g-widk': { const D = DLG; if (D && D.kind === 'wild' && D.phase === 'ask') { wildMiss(D, false); dlgRender(); hud(); } break; }
    case 'g-wtype': wildType($('#gWi')?.value); break;
    case 'g-wsay': wildType(t.dataset.v); break;
    case 'g-wpick2': wildPick2(t.dataset.v); break;
    case 'g-tame': startTraining(); break;
    case 'g-rest': { const n2 = DLG.n; if (restEnergy(n2.id, REST[n2.id][2])) { toast(`${REST[n2.id][0]}… +${REST[n2.id][2]} energy`); sfx('heal'); } dlgRender(); break; }
    case 'g-talkp': closeDlg(); go('talk'); break;
    case 'g-settings': closeDlg(); go('me'); break;
    case 'g-next': { closeDlg(); const o = objective(); if (o.npc && !o.done) { const n = NPC[o.npc]; toast(`${n.name}: ${n.where}`); walkToNpc(n); } break; }
    case 'g-adapt': adapt(+t.dataset.v); openBag(); break;
  }
}
function worldKey(e) {
  if (VIEW !== 'world' || !W || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return false;
  if ($('#sheet') && !$('#sheet').hidden) return false;
  if (DLG) return false;
  return worldKeys(e);
}
