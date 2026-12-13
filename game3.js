/* ================= Chapter 2: Limanlı ================= */
const MAPS = { village: { TER, BLD, SOLID, NPCS, DECOR, name: 'Çamlıköy', desc: 'Çamlıköy, a small Aegean village', spawn: [17, 7] } };
let CURMAP = 'village';
const LNPCS = [
  { id: 'erol2', x: 16, y: 5, name: 'Erol', sub: 'dolmuş driver', where: 'by the dolmuş at the top of the road', look: NPC.erol.look, role: NPC.erol.role },
  { id: 'zeynep', x: 4, y: 6, name: 'Zeynep', sub: 'runs the pansiyon', where: 'outside the white pansiyon, west along the lane', look: { hair: '#2b1b14', shirt: '#2fa0c8', pants: '#efe6d2', skin: '#e9b896', long: 1 }, role: 'the friendly, quick-talking owner of a small seaside guesthouse (pansiyon), in her thirties' },
  { id: 'selin', x: 12, y: 6, name: 'Selin', sub: 'pharmacist', where: 'at the eczane with the green sign, top of town', look: { hair: '#6b3a1f', shirt: '#ffffff', pants: '#3a6f8f', skin: '#f2c49c', long: 1 }, role: 'a calm, precise pharmacist (eczacı) who explains things clearly' },
  { id: 'nuri', x: 4, y: 12, name: 'Nuri Hoca', sub: 'kıraathane · your trainer', where: 'at the kıraathane on the west side of the square', look: { hair: '#c9c9cf', shirt: '#7a6a55', pants: '#44403c', skin: '#e2a87f', stache: '#cfcfd4', tie: '#3d6db5' }, role: 'a retired Turkish teacher (Nuri Hoca) who spends his days at the kıraathane playing tavla and gently correcting grammar', trainer: 1 },
  { id: 'cem', x: 16, y: 12, name: 'Cem', get sub() { return ({ ent: 'café owner · angel investor', mus: 'runs the harbor bar', chef: 'runs the meyhane' })[game().career || 'ent']; }, where: 'outside his place on the east side of the square', look: { hair: '#1a1a1a', shirt: '#2c3e50', pants: '#7f6a55', skin: '#e0ac85', stache: '#1a1a1a' },
    get role() { return ({ ent: 'a former founder in his forties who now runs a coworking café and makes angel investments; sharp, asks pointed questions', mus: 'the owner of a live-music bar on the harbor, picky about who gets the stage', chef: 'the owner of a busy harbor meyhane (tavern), demanding but fair' })[game().career || 'ent']; } },
  { id: 'fatma', x: 9, y: 16, name: 'Fatma Hanım', sub: 'fishmonger', where: 'at the fish stall at the bottom of the square', look: { scarf: '#f1c40f', shirt: '#c0392b', apron: '#3a7bd5', pants: '#4a4a55', skin: '#e2a87f' }, role: 'a loud, funny fishmonger at the harbor market who loves a good haggle and calls everyone “canım”' },
  { id: 'burak', x: 13, y: 20, name: 'Burak', sub: 'ferry deckhand', where: 'on the quay near the pier', look: { cap: '#e74c3c', hair: '#2b1b14', shirt: '#f2f2f2', pants: '#2f4a7a', skin: '#d99c74' }, role: 'a chatty young guy in his early twenties who works on the ferries, speaks fast and uses a lot of slang' },
  { id: 'necati', x: 16, y: 25, name: 'Kaptan Necati', sub: 'ferry captain', where: 'at the end of the pier, by the Istanbul ferry', look: { cap: '#1f3a6b', hair: '#d9d9de', shirt: '#1f3a6b', pants: '#1f2a3a', skin: '#d99c74', stache: '#d9d9de' }, role: 'a gruff but kind old ferry captain (kaptan) who has sailed for forty years and does not suffer fools' },
];
LNPCS.forEach(n => { NPC[n.id] = n; });
(function buildLiman() {
  const keep = TER; TER = [...Array(MH)].map(() => Array(MW).fill('g'));
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) if (hrand(i, j, 11) < .07) TER[j][i] = 'f';
  tfill(0, 0, MW, 1, 'T'); tfill(0, 0, 1, 18, 'T'); tfill(MW - 1, 0, 1, 18, 'T');
  [[1, 1], [2, 1], [7, 1], [8, 2], [13, 1], [14, 2], [20, 1], [20, 2], [20, 3]].forEach(([x, y]) => TER[y][x] = 'T');
  [[8, 4], [15, 4], [19, 6], [14, 1]].forEach(([x, y]) => TER[y][x] = 'o');
  tfill(17, 0, 2, 9, 'r');
  tfill(1, 7, 16, 1, 'p'); tfill(10, 8, 1, 1, 'p');
  tfill(1, 9, 20, 9, 'q');
  tfill(0, 18, MW, 3, 'q');
  tfill(0, 21, MW, 7, 'w'); tfill(15, 21, 2, 5, 'd');
  TER[12][10] = 'F'; TER[13][6] = 't'; TER[14][3] = 't';
  const L = TER; TER = keep;
  const B = [
    { x: 2, y: 3, w: 5, h: 3, roof: '#2f6fc2', wall: '#fbfbf7', door: 4, sign: '#2f6fc2' },
    { x: 10, y: 3, w: 4, h: 3, roof: '#3a8f5a', wall: '#f2f4ee', door: 12, sign: '#2fa05a', cross: 1 },
    { x: 2, y: 9, w: 4, h: 3, roof: '#a65530', wall: '#f6e4c4', door: 4, sign: '#7a4a2a', chimney: 1 },
    { x: 14, y: 9, w: 5, h: 3, roof: '#d9822b', wall: '#fbf3e4', door: 16, sign: '#d9822b', cup: 1 },
  ];
  const D = [{ k: 'lamp', x: 7, y: 8 }, { k: 'lamp', x: 14, y: 8 }, { k: 'fishbox', x: 8, y: 16 }, { k: 'fishbox', x: 10, y: 16 }, { k: 'parasol', x: 18, y: 13 }, { k: 'parasol', x: 14, y: 13 },
    { k: 'crates', x: 12, y: 16 }, { k: 'cart', x: 6, y: 16 }, { k: 'bench', x: 6, y: 19 }, { k: 'bench', x: 10, y: 19 }, { k: 'lamp', x: 3, y: 18 }, { k: 'lamp', x: 19, y: 18 },
    { k: 'boat', x: 5, y: 23 }, { k: 'boat', x: 10, y: 24 }, { k: 'ferry', x: 17, y: 22 }];
  const SO = [...Array(MH)].map((_, j) => [...Array(MW)].map((_, i) => 'Towt F'.includes(L[j][i]) && L[j][i] !== ' '));
  B.forEach(b => { for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) SO[j][i] = true; });
  for (let j = 1; j <= 4; j++) { SO[j][17] = true; SO[j][18] = true; }
  D.forEach(d => { if (!['boat', 'ferry'].includes(d.k)) SO[d.y][d.x] = true; });
  MAPS.liman = { TER: L, BLD: B, SOLID: SO, NPCS: LNPCS, DECOR: D, name: 'Limanlı', desc: 'Limanlı, a busy little harbor town on the Aegean', spawn: [17, 7] };
})();
function useMap(id) { const m = MAPS[id] || MAPS.village; CURMAP = MAPS[id] ? id : 'village'; TER = m.TER; BLD = m.BLD; SOLID = m.SOLID; NPCS = m.NPCS; DECOR = m.DECOR; MW = m.w || 22; MH = m.h || 28; }
const trainerId = () => CURMAP === 'liman' ? 'nuri' : CURMAP === 'kadikoy' ? 'selim' : 'desk';
const trainerPlace = () => CURMAP === 'liman' ? 'Nuri Hoca’s kıraathane' : CURMAP === 'kadikoy' ? 'Selim Bey’s bench on the quay' : 'Nermin’s old house' || 'Hasan Amca’s tea garden';
const TRIALS2 = ['past', 'future', 'abil', 'dik', 'conditional', 'causative'];
const trialList = () => qDone('q8') ? [...TRIALS, ...TRIALS2] : TRIALS;
const RIDE = { liman: ['Limanlı’ya mı? Atla, kalkıyoruz!', 'To Limanlı? Hop in, we’re leaving!'], village: ['Köye mi dönüyoruz? Atla bakalım!', 'Back to the village? Hop in!'] };

function travel(id) {
  const g = game(), m = MAPS[id]; if (!m) return; sfx('travel');
  if (DLG && DLG.timer) clearTimeout(DLG.timer); DLG = null;
  g.map = id; g.pos = { x: m.spawn[0], y: m.spawn[1] };
  useMap(id);
  if (W) { W.st = paintStatic(); Object.assign(W.pl, { x: g.pos.x, y: g.pos.y, px: g.pos.x * 16, py: g.pos.y * 16, path: [], pend: null, face: 'down', moving: false }); W.cat = null; W.cam = { x: g.pos.x * 16 - W.vw / 2, y: g.pos.y * 16 - W.vh / 2 }; }
  persistGame(); sfx('ok');
  const d = $('#dlg'); if (d) d.hidden = true;
  if (id === 'liman' && !g.arrived2) { g.arrived2 = 1; persistGame(); DLG = { kind: 'arrive' }; setTimeout(() => dlgRender(), 300); }
  else { toast(`Welcome to ${m.name}!`); setTimeout(nextSetup, 500); }
  hud();
}

/* chapter 2 quests (B1) */
const LQ = [
  { id: 'l1', map: 'liman', npc: 'zeynep', after: ['q8'], lv: 3, xp: 150, title: 'Oda', goal: 'Get a room: say how many nights you’ll stay and ask whether breakfast is included.', success: 'the learner said how many nights they will stay and asked about breakfast (kahvaltı) or the price',
    open: ['Hoş geldiniz! Pansiyonumuz küçük ama denize sıfır. Kaç gece kalacaksınız?', 'Welcome! Our guesthouse is small, but right on the water. How many nights will you stay?'],
    opts: [['Üç gece kalacağım. Kahvaltı dahil mi?', 'I’ll stay three nights. Is breakfast included?', 1], ['Denizi çok seviyorum.', 'I really love the sea.', 0], ['Dün gece geldim.', 'I arrived last night.', 0]],
    win: ['Dahil tabii! Kahvaltı sekizden ona kadar, terasta. Odanız denize bakıyor, çok beğeneceksiniz.', 'Of course it’s included! Breakfast is eight to ten, on the terrace. Your room faces the sea — you’ll love it.'],
    nudge: ['Peki, kaç gece düşünüyorsunuz? Başka sorunuz var mı?', 'So how many nights are you thinking? Any other questions?'],
    learn: [['Kaç gece kalacaksınız?', 'How many nights will you stay?'], ['Kahvaltı dahil mi?', 'Is breakfast included?'], ['Oda denize bakıyor.', 'The room faces the sea.']], words: ['pansiyon'], rune: 'future' },
  { id: 'l2', map: 'liman', npc: 'fatma', giver: 'zeynep', after: ['l1'], lv: 3, xp: 150, title: 'Pazarlık',
    give: ['Bu akşam balık yapacağım. Pazardan iki levrek alır mısınız? Fatma Hanım’la pazarlık yapmayı unutmayın!', 'I’m making fish tonight. Could you get two sea bass from the market? Don’t forget to haggle with Fatma Hanım!'], accept: ['Tamam, hallederim!', 'Okay, I’ll take care of it!'],
    goal: 'Buy two sea bass (levrek) at the market — and talk the price down.', success: 'the learner asked for two sea bass (levrek) and bargained: asked for a discount or offered a lower price',
    open: ['Buyur canım! Balıklar sabah tutuldu, hepsi taze. Levreğin kilosu dört yüz lira.', 'Go ahead, dear! The fish were caught this morning, all fresh. Sea bass is four hundred lira a kilo.'],
    opts: [['İki levrek alacağım ama biraz pahalı. Üç yüz elliye olur mu?', 'I’ll take two sea bass, but it’s a bit expensive. Would three hundred fifty work?', 1], ['Balık çok güzel kokuyor.', 'The fish smells really nice.', 0], ['Kilosu kaç lira?', 'How much is it a kilo?', 0]],
    win: ['Ah, sen de pazarlıkçı çıktın! Peki, senin hatırın için üç yüz elli. Zeynep’e selam söyle!', 'Ah, you turned out to be a haggler too! Fine, three-fifty, for your sake. Say hi to Zeynep!'],
    nudge: ['Kaç tane istiyorsun? Fiyatı konuşalım mı?', 'How many do you want? Shall we talk price?'],
    learn: [['Biraz pahalı.', 'It’s a bit expensive.'], ['Üç yüz elliye olur mu?', 'Would three-fifty work?'], ['Selam söyle!', 'Say hi (for me)!']], words: ['levrek', 'pazar'] },
  { id: 'l3', map: 'liman', npc: 'burak', after: ['l1'], lv: 4, xp: 160, title: 'Dün ne yaptın?', goal: 'Burak asks about your day yesterday. Tell him at least two things you did.', success: 'the learner described at least two things they did yesterday, in the past tense (-DI)',
    open: ['Selam! Dün seni iskelede gördüm galiba. Dün ne yaptın?', 'Hey! I think I saw you at the pier yesterday. What did you do yesterday?'],
    opts: [['Sabah otobüsle geldim, pansiyona yerleştim, sonra denize girdim.', 'I came by bus in the morning, settled into the guesthouse, then went for a swim.', 1], ['Bugün denize gireceğim.', 'I’ll go for a swim today.', 0], ['Her gün yüzerim.', 'I swim every day.', 0]],
    win: ['Vay, dolu dolu bir gün! Akşam iskelede balık ekmek yiyelim mi? Benden.', 'Wow, a packed day! Shall we have fish sandwiches at the pier tonight? On me.'],
    nudge: ['Hadi anlat! Sabah ne yaptın, sonra?', 'Come on, tell me! What did you do in the morning, and then?'],
    learn: [['Dün ne yaptın?', 'What did you do yesterday?'], ['Pansiyona yerleştim.', 'I settled into the guesthouse.'], ['Benden!', 'On me! (my treat)']], words: ['iskele'], rune: 'past' },
  { id: 'l4', map: 'liman', npc: 'selin', after: ['l2', 'l3'], lv: 4, xp: 160, title: 'Eczane', goal: 'You’ve had a headache since yesterday and couldn’t sleep. Explain it to the pharmacist and ask what you should take.', success: 'the learner described the problem (e.g. başım ağrıyor, uyuyamadım) and asked what to take or what to do',
    open: ['İyi günler, buyurun. Nasıl yardımcı olabilirim?', 'Good afternoon, go ahead. How can I help?'],
    opts: [['Dünden beri başım ağrıyor, gece hiç uyuyamadım. Ne almam lazım?', 'I’ve had a headache since yesterday, I couldn’t sleep at all last night. What should I take?', 1], ['Uyumak istiyorum.', 'I want to sleep.', 0], ['Bu ilaç güzel mi?', 'Is this medicine nice?', 0]],
    win: ['Geçmiş olsun. Bu ağrı kesiciyi tok karnına alın, bol su için. Yarına kadar geçmezse doktora görünün.', 'Get well soon. Take this painkiller on a full stomach and drink lots of water. If it hasn’t passed by tomorrow, see a doctor.'],
    nudge: ['Neyiniz var? Bir yeriniz mi ağrıyor?', 'What’s wrong? Does something hurt?'],
    learn: [['Dünden beri başım ağrıyor.', 'I’ve had a headache since yesterday.'], ['Hiç uyuyamadım.', 'I couldn’t sleep at all.'], ['Tok karnına', 'On a full stomach']], words: ['ilaç'], rune: 'abil' },
  { id: 'l5e', map: 'liman', career: 'ent', npc: 'cem', after: ['l3'], lv: 4, xp: 180, title: 'Sunum', goal: 'Cem invests in startups. Pitch your company: what it does, who it’s for, and why it matters.', success: 'the learner explained what their company does and who it is for, or what problem it solves',
    open: ['Duydum ki bir şirketin varmış. Anlat bakalım, tam olarak ne yapıyorsunuz?', 'I heard you have a company. Go on, tell me — what exactly do you do?'],
    opts: [['Yatırım şirketleri için yapay zekâyla veri altyapısı kuruyoruz. Raporları otomatik olarak okuyup düzenliyoruz.', 'We build AI-powered data infrastructure for investment firms. We automatically read and organize their reports.', 1], ['Şirketim çok güzel.', 'My company is very nice.', 0], ['Bana para lazım.', 'I need money.', 0]],
    win: ['Çok ilginç! İstanbul’da seni tanıştırabileceğim birkaç yatırımcı var. Gidince beni ara.', 'Very interesting! There are a few investors in Istanbul I could introduce you to. Call me when you get there.'],
    nudge: ['Hmm, biraz daha açar mısın? Kimin için, hangi sorunu çözüyor?', 'Hmm, can you open that up a bit? Who is it for, what problem does it solve?'],
    learn: [['Tam olarak ne yapıyorsunuz?', 'What exactly do you do?'], ['… için … kuruyoruz.', 'We’re building … for …'], ['Gidince beni ara.', 'Call me when you get there.']], words: ['yatırım'] },
  { id: 'l5m', map: 'liman', career: 'mus', npc: 'cem', after: ['l3'], lv: 4, xp: 180, title: 'Sahne', goal: 'Cem runs the harbor bar. Get a Friday slot: say what you play and how long your set is.', success: 'the learner described their music and asked to play or proposed a set',
    open: ['Müzisyenmişsin, öyle mi? Ne tür müzik yapıyorsun?', 'So you’re a musician, huh? What kind of music do you make?'],
    opts: [['Türk halk müziği ve biraz caz çalıyorum. Cuma akşamı bir saatlik bir set çalabilir miyim?', 'I play Turkish folk and a bit of jazz. Could I play a one-hour set on Friday evening?', 1], ['Müziği çok seviyorum.', 'I really love music.', 0], ['Gitarım yok.', 'I don’t have a guitar.', 0]],
    win: ['Tamam, cuma saat dokuzda sahne senin! İyi çalarsan her hafta gelirsin.', 'Okay, Friday at nine, the stage is yours! Play well and you can come every week.'],
    nudge: ['Peki, ne çalıyorsun, ne kadar sürer?', 'So what do you play, and how long would it be?'],
    learn: [['Ne tür müzik yapıyorsun?', 'What kind of music do you make?'], ['Bir saatlik bir set', 'A one-hour set'], ['Sahne senin!', 'The stage is yours!']], words: ['sahne'] },
  { id: 'l5c', map: 'liman', career: 'chef', npc: 'cem', after: ['l3'], lv: 4, xp: 180, title: 'Mutfak', goal: 'Cem runs a meyhane. Ask for a trial shift in his kitchen and tell him what you can cook.', success: 'the learner asked to work or do a trial in the kitchen and said what they can cook',
    open: ['Aşçıymışsın, öyle mi? Bizim mutfakta iş hiç bitmez. Ne pişirebiliyorsun?', 'So you’re a chef, huh? The work never ends in our kitchen. What can you cook?'],
    opts: [['Meze ve balık yapabiliyorum. Bir akşam mutfağınızda deneme yapabilir miyim?', 'I can make meze and fish. Could I do a trial in your kitchen one evening?', 1], ['Yemek yemeyi seviyorum.', 'I love eating.', 0], ['Mutfak çok büyük.', 'The kitchen is very big.', 0]],
    win: ['Olur! Yarın akşam altıda gel, önlüğünü de getir. Bakalım ellerin ne kadar hızlı.', 'Sure! Come tomorrow at six, and bring your apron. Let’s see how fast your hands are.'],
    nudge: ['Peki, ne yapabiliyorsun? Benden ne istiyorsun?', 'So what can you make? What do you want from me?'],
    learn: [['Ne pişirebiliyorsun?', 'What can you cook?'], ['Deneme yapabilir miyim?', 'Could I do a trial?'], ['Önlüğünü getir.', 'Bring your apron.']], words: ['mutfak'] },
  { id: 'l6', map: 'liman', npc: 'necati', after: ['l4', 'l5e', 'l5m', 'l5c'], lv: 5, xp: 250, stones: 6, title: 'Vapur', goal: 'The Istanbul ferry is full. Convince Kaptan Necati to take you: tell him what you’ll do if he says yes.', success: 'the learner made a convincing case about what they will do in Istanbul if he takes them, ideally with a conditional (-sA / -rsA)',
    open: ['Vapur dolu evlat, yer yok. Neden bu kadar acelen var?', 'The ferry’s full, kid, there’s no room. Why are you in such a hurry?'],
    opts: [['Beni alırsanız İstanbul’da hayalimdeki işi kuracağım. Size de bir çay borcum olur!', 'If you take me, I’ll build my dream business in Istanbul. And I’ll owe you a tea!', 1], ['İstanbul çok büyük bir şehir.', 'Istanbul is a very big city.', 0], ['Vapurları seviyorum.', 'I like ferries.', 0]],
    copt: { ent: ['Beni alırsanız İstanbul’da şirketimi büyüteceğim. Size de bir çay borcum olur!', 'If you take me, I’ll grow my company in Istanbul. And I’ll owe you a tea!'], mus: ['Beni alırsanız Kadıköy’de konser vereceğim. Size ön sırada bir yer ayırırım!', 'If you take me, I’ll play a concert in Kadıköy. I’ll save you a front-row seat!'], chef: ['Beni alırsanız Karaköy’de kendi meyhanemi açacağım. İlk rakı benden!', 'If you take me, I’ll open my own meyhane in Karaköy. The first rakı’s on me!'] },
    win: ['Ha ha! Peki, ikna oldum. Kaptan köşkünde sana bir yer bulurum. Yarın sabah yedide burada ol!', 'Ha! Fine, I’m convinced. I’ll find you a spot in the wheelhouse. Be here at seven tomorrow morning!'],
    nudge: ['Hepsi bu mu? Seni alırsam ne olacak, onu söyle.', 'Is that all? Tell me what happens if I take you.'],
    sgate: ['Vapurumda torpil yok evlat. Önce Nuri Hoca’dan Ek taşlarını topla, sonra konuşuruz.', 'No favors on my ferry, kid. First collect Ek stones from Nuri Hoca, then we’ll talk.'],
    learn: [['Beni alırsanız…', 'If you take me…'], ['Bir çay borcum olur.', 'I’ll owe you a tea.'], ['Yarın sabah yedide burada ol!', 'Be here at seven tomorrow morning!']], words: ['vapur'], rune: 'conditional' },
];
QUESTS.push(...LQ);
const QMAP = Object.fromEntries(QUESTS.map(q => [q.id, q]));
Object.assign(ENC, {
  zeynep: ['Zeynep shows you the view from your balcony.', 'Nasıl, beğendiniz mi?', ['Bayıldım!', 'Boş ver.', 'Geçmiş olsun.'], '“Bayıldım” — literally “I fainted” — means “I loved it.”'],
  fatma: ['Fatma Hanım slips a free lemon into your bag.', 'Al, bu da benden!', ['Çok naziksiniz, sağ olun!', 'Rica ederim.', 'Afiyet olsun!'], '“Çok naziksiniz” — you’re very kind — thanks a small gift.'],
  burak: ['Burak tells you he just got a full-time job on the ferries.', 'Yeni işe başladım!', ['Hayırlı olsun!', 'Geçmiş olsun.', 'Çok yaşa!'], '“Hayırlı olsun” congratulates anything new: a job, a home, a car.'],
  selin: ['Selin is locking up the pharmacy after a long shift.', 'Of, bugün çok yoğundu.', ['Kolay gelsin, iyi akşamlar!', 'Afiyet olsun!', 'Hoş bulduk!'], '“Kolay gelsin” to anyone who’s been working hard.'],
  cem: ['Cem’s Wi-Fi has gone down for the third time today.', 'Yine internet yok, inanamıyorum!', ['Boş ver, olur böyle şeyler.', 'Maşallah!', 'Eline sağlık!'], '“Boş ver” — never mind, let it go.'],
  necati: ['Kaptan Necati says he’s been at sea for forty years.', 'Kırk yıldır denizdeyim.', ['Vay be, helal olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], '“Helal olsun” — respect, you’ve earned it.'],
  nuri: ['Nuri Hoca beats you at tavla for the third time in a row.', 'Bir el daha?', ['Yok, pes ediyorum!', 'Afiyet olsun!', 'Hoş bulduk!'], '“Pes ediyorum” — I give up.'],
  erol2: ['Erol is stuck behind a herd of goats on the road.', 'Bu keçiler her gün burada!', ['Sabır, sabır…', 'Hayırlı olsun!', 'Eline sağlık!'], '“Sabır” — patience. Turks often say it twice.'],
});
Object.assign(ENCW, { zeynep: 'manzara', fatma: 'limon', burak: 'tekne', selin: 'eczane', cem: 'kahve', necati: 'kaptan', nuri: 'tavla', erol2: 'keçi' });
Object.assign(AMB, {
  erol2: ['Köye dönmek istersen söyle, götürürüm.', 'If you want to go back to the village, just say — I’ll take you.'],
  zeynep: ['Kahvaltı terasta, sabah sekizden ona kadar.', 'Breakfast is on the terrace, eight to ten.'],
  selin: ['Bir şeye ihtiyacınız olursa buradayım.', 'If you need anything, I’m here.'],
  nuri: ['Gel evlat, otur. Bugün ne çalışıyoruz?', 'Come, son, sit. What are we studying today?'],
  cem: ['Kahve mi, çay mı? Bugün ne içiyoruz?', 'Coffee or tea? What are we drinking today?'],
  fatma: ['Balık al, balık! Taze taze!', 'Fish, get your fish! Nice and fresh!'],
  burak: ['Akşamları iskele çok güzel oluyor.', 'The pier gets really nice in the evenings.'],
  necati: ['İstanbul vapuru haftada iki kere kalkıyor.', 'The Istanbul ferry leaves twice a week.'],
});
WORDS.push(
  Wd('pansiyon', 'guesthouse', 'guesthouses', 1, 'C'), Wd('levrek', 'sea bass', 'sea bass', 1, 'C', { soft: 1 }), Wd('pazar', 'market', 'markets', 1, 'C'), Wd('iskele', 'pier', 'piers', 1, 'C'),
  Wd('ilaç', 'medicine', 'medicines', 1, 'C', { soft: 1 }), Wd('yatırım', 'investment', 'investments', 2, 'C', { career: 'ent' }), Wd('sahne', 'stage', 'stages', 2, 'C', { career: 'mus' }), Wd('mutfak', 'kitchen', 'kitchens', 2, 'C', { soft: 1, career: 'chef' }),
  Wd('vapur', 'ferry', 'ferries', 2, 'C'), Wd('manzara', 'view', 'views', 1, 'C'), Wd('limon', 'lemon', 'lemons', 1, 'C'), Wd('tekne', 'boat', 'boats', 1, 'C'), Wd('eczane', 'pharmacy', 'pharmacies', 1, 'C'),
  Wd('kahve', 'coffee', 'coffees', 1, 'M'), Wd('kaptan', 'captain', 'captains', 2, 'C'), Wd('tavla', 'backgammon', '', 2, 'M'), Wd('keçi', 'goat', 'goats', 1, 'C'),
  Wd('martı', 'seagull', 'seagulls', 1, 'C'), Wd('liman', 'harbor', 'harbors', 1, 'C'), Wd('dalga', 'wave', 'waves', 1, 'C'), Wd('simit', 'sesame bread ring', 'simits', 1, 'C', { soft: 1 }), Wd('fener', 'lighthouse', 'lighthouses', 2, 'C'),
  Wd('gemi', 'ship', 'ships', 1, 'C'), Wd('halat', 'rope', 'ropes', 1, 'C'), Wd('çarşı', 'bazaar', 'bazaars', 1, 'C'),
  Wd('imbat', 'the cool afternoon sea breeze of the Aegean', '', 3, 'L'), Wd('gurbet', 'the ache of living far from home', '', 3, 'L'));
WORDS.slice(-27).forEach(w => { WDX[w.tr] = w; });
ORBS.push(
  { w: 'martı', x: 12, y: 18, m: 'liman' }, { w: 'liman', x: 2, y: 20, m: 'liman' }, { w: 'dalga', x: 8, y: 20, m: 'liman' }, { w: 'simit', x: 12, y: 10, m: 'liman' },
  { w: 'fener', x: 20, y: 19, m: 'liman' }, { w: 'gemi', x: 15, y: 20, m: 'liman' }, { w: 'halat', x: 15, y: 23, m: 'liman' }, { w: 'çarşı', x: 7, y: 11, m: 'liman' },
  { w: 'imbat', x: 20, y: 9, m: 'liman', c: () => qDone('l3'), hint: 'in Limanlı, once you’ve told Burak about your day' },
  { w: 'gurbet', x: 1, y: 17, m: 'liman', c: () => Object.keys(game().words || {}).length >= 30, hint: 'in Limanlı, when you’ve caught 30 words' });

/* daily requests: two people in Limanlı want something from you each day */
const DAILY = [
  { npc: 'fatma', title: 'Bugünün balığı', goal: 'Ask Fatma Hanım which fish is best today and how you should cook it.', success: 'the learner asked which fish is good or fresh today and how to cook it',
    open: ['Günaydın canım! Bugün ne arıyorsun?', 'Morning, dear! What are you looking for today?'],
    opts: [['Bugün hangi balık iyi? Nasıl pişirmeliyim?', 'Which fish is good today? How should I cook it?', 1], ['Balık sevmem.', 'I don’t like fish.', 0], ['Dün buradaydım.', 'I was here yesterday.', 0]],
    win: ['Bugün çipura çok iyi. Izgara yap, üstüne biraz limon sık, yeter!', 'Sea bream is great today. Grill it, squeeze a little lemon on top — that’s all!'], nudge: ['Ne istiyorsun canım? Sor bakalım!', 'What do you want, dear? Go on, ask!'],
    learn: [['Nasıl pişirmeliyim?', 'How should I cook it?'], ['Üstüne limon sık.', 'Squeeze lemon on top.']] },
  { npc: 'fatma', title: 'Oğlum İstanbul’a gidiyor', goal: 'Fatma Hanım’s son is moving to Istanbul. Give her two pieces of advice for him.', success: 'the learner gave advice for living in Istanbul (e.g. with -mAlI, -sIn, or an imperative)',
    open: ['Oğlum İstanbul’a taşınıyor, çok endişeliyim. Sence ne yapmalı?', 'My son is moving to Istanbul and I’m so worried. What should he do, do you think?'],
    opts: [['Bence önce işine yakın bir ev bulmalı. Bir de vapuru kullansın, trafik çok kötü.', 'I think first he should find a place near his work. And he should take the ferry — traffic is terrible.', 1], ['İstanbul büyük.', 'Istanbul is big.', 0], ['Endişelenme.', 'Don’t worry.', 0]],
    win: ['Ah, ne güzel söyledin. Ona aynen böyle söyleyeceğim!', 'Ah, you put that so well. I’ll tell him exactly that!'], nudge: ['Peki ama ne yapmalı? Bir tavsiye ver!', 'But what should he do? Give me some advice!'],
    learn: [['İşine yakın bir ev bulmalı.', 'He should find a place near his work.'], ['Vapuru kullansın.', 'He should take the ferry.']] },
  { npc: 'burak', title: 'Bu akşam', goal: 'Burak is bored. Suggest a plan for tonight and agree on a time and place.', success: 'the learner suggested something to do this evening and a time or place to meet',
    open: ['Of, çok sıkıldım. Bu akşam ne yapsak?', 'Ugh, I’m so bored. What should we do tonight?'],
    opts: [['Saat sekizde sahilde yürüyüş yapalım mı? Sonra bir şey içeriz.', 'Shall we walk along the shore at eight? Then we’ll get a drink.', 1], ['Dün sinemaya gittim.', 'I went to the cinema yesterday.', 0], ['Ben de sıkıldım.', 'I’m bored too.', 0]],
    win: ['Süper fikir! Sekizde iskelede buluşalım.', 'Great idea! Let’s meet at the pier at eight.'], nudge: ['Hadi bir fikir ver! Ne yapalım, saat kaçta?', 'Come on, give me an idea! What should we do, and when?'],
    learn: [['… yapalım mı?', 'Shall we …?'], ['Sekizde iskelede buluşalım.', 'Let’s meet at the pier at eight.']] },
  { npc: 'zeynep', title: 'Mavi mi, beyaz mı?', goal: 'Zeynep wants your opinion: should she paint the pansiyon blue or white? Give your opinion and a reason.', success: 'the learner gave an opinion (e.g. bence…) with a reason (çünkü…)',
    open: ['Pansiyonu boyatacağım. Sence mavi mi olsun, beyaz mı?', 'I’m having the guesthouse painted. Do you think it should be blue or white?'],
    opts: [['Bence beyaz olsun, çünkü deniz kenarında daha ferah görünür.', 'I think white, because it looks fresher by the sea.', 1], ['Mavi bir renk.', 'Blue is a color.', 0], ['Boyamak zor.', 'Painting is hard.', 0]],
    win: ['Haklısın, beyaz daha ferah. Kapıları da mavi yaparız!', 'You’re right, white is fresher. We’ll do the doors in blue!'], nudge: ['Peki sen hangisini seçerdin? Neden?', 'So which would you choose? Why?'],
    learn: [['Bence … olsun, çünkü …', 'I think … , because …'], ['Daha ferah görünür.', 'It looks fresher / airier.']] },
  { npc: 'selin', title: 'Yeğenim', goal: 'Selin’s niece wants to practice English. Offer to help and suggest when you could meet.', success: 'the learner offered to help and suggested a day or time to meet',
    open: ['Yeğenim İngilizce pratik yapmak istiyor ama çok utangaç.', 'My niece wants to practice English, but she’s very shy.'],
    opts: [['İstersen ona yardım edebilirim. Cumartesi öğleden sonra buluşabiliriz.', 'If you like, I can help her. We could meet Saturday afternoon.', 1], ['İngilizce zor.', 'English is hard.', 0], ['Utangaç mısın?', 'Are you shy?', 0]],
    win: ['Çok sevinir! Cumartesi saat üçte eczanenin önünde olur mu?', 'She’d be so happy! Saturday at three, in front of the pharmacy?'], nudge: ['Bir fikriniz var mı? Nasıl yardımcı olabilirsiniz?', 'Any ideas? How could you help?'],
    learn: [['Ona yardım edebilirim.', 'I can help her.'], ['Cumartesi buluşabiliriz.', 'We could meet on Saturday.']] },
  { npc: 'cem', title: 'Köy mü, şehir mi?', goal: 'Cem asks what you think of Limanlı so far. Compare it with the village.', success: 'the learner compared Limanlı with the village (e.g. -DAn daha …)',
    open: ['Limanlı’yı nasıl buldun? Köyden farklı mı?', 'How are you finding Limanlı? Is it different from the village?'],
    opts: [['Limanlı köyden daha kalabalık ve gürültülü, ama daha eğlenceli.', 'Limanlı is more crowded and noisier than the village, but more fun.', 1], ['Köy güzel.', 'The village is nice.', 0], ['Limanlı’dayım.', 'I’m in Limanlı.', 0]],
    win: ['Aynen öyle! Ama köyün huzuru da bambaşka, değil mi?', 'Exactly! But the peace of the village is something else too, right?'], nudge: ['Peki, neresi daha güzel? Neden?', 'So which is nicer? Why?'],
    learn: [['Köyden daha kalabalık.', 'More crowded than the village.'], ['Köyden farklı.', 'Different from the village.']] },
  { npc: 'necati', title: 'Bir hikâye', goal: 'Kaptan Necati wants a story. Tell him about a trip you took in the past.', success: 'the learner told a short story about a past trip, using the past tense',
    open: ['Hadi evlat, bir hikâye anlat. Hiç uzun bir yolculuk yaptın mı?', 'Come on, kid, tell me a story. Have you ever made a long journey?'],
    opts: [['Geçen yıl Fransa’ya gittim. Arabayla bütün kıyıyı gezdik.', 'Last year I went to France. We drove the whole coast.', 1], ['Yolculuk güzel.', 'Travel is nice.', 0], ['Yarın gideceğim.', 'I’ll go tomorrow.', 0]],
    win: ['Ooo, güzel! Ben de gençken Marsilya’ya gittim. O da başka bir hikâye…', 'Ooh, nice! I went to Marseille when I was young. That’s another story…'], nudge: ['Nereye gittin? Ne oldu? Anlat!', 'Where did you go? What happened? Tell me!'],
    learn: [['Hiç … yaptın mı?', 'Have you ever …?'], ['Geçen yıl Fransa’ya gittim.', 'Last year I went to France.']] },
  { npc: 'nuri', title: 'Piyango', goal: 'Nuri Hoca’s question of the day: what would you do if you won the lottery?', success: 'the learner said what they would do, ideally with -sA … -rdI (kazansam … alırdım)',
    open: ['Bugünün sorusu: piyangoyu kazansan ne yapardın?', 'Today’s question: what would you do if you won the lottery?'],
    opts: [['Piyangoyu kazansam Ege’de denize bakan bir ev alırdım.', 'If I won the lottery, I’d buy a house on the Aegean facing the sea.', 1], ['Piyango pahalı.', 'The lottery is expensive.', 0], ['Kazandım!', 'I won!', 0]],
    win: ['Aferin! “Kazansam … alırdım” — mükemmel kullandın.', 'Well done! “Kazansam … alırdım” — you used it perfectly.'], nudge: ['Hadi, hayal et! Kazansan ne yapardın?', 'Go on, dream! What would you do if you won?'],
    learn: [['Kazansam … alırdım.', 'If I won, I’d buy …'], ['Ne yapardın?', 'What would you do?']] },
];
DAILY.forEach((d, i) => Object.assign(d, { id: 'dly' + i, daily: 1, xp: 60, lv: 1 }));
let DPK = null;
function dailyPicks() {
  const k = dkey(); if (DPK && DPK.k === k) return DPK.v; let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const order = DAILY.map((_, i) => i).sort((a, b) => hrand(a, h % 9973, 5) - hrand(b, h % 9973, 5)), out = [], seen = new Set();
  for (const i of order) { if (seen.has(DAILY[i].npc)) continue; seen.add(DAILY[i].npc); out.push(DAILY[i]); if (out.length === 2) break; }
  return out;
}
function dailyFor(id) {
  if (CURMAP !== 'liman' || !qDone('l1')) return null;
  const g = game(), done = g.daily && g.daily.k === dkey() ? g.daily.done : [];
  return dailyPicks().find(d => d.npc === id && !done.includes(d.id)) || null;
}
function markDaily(q) { const g = game(); if (!g.daily || g.daily.k !== dkey()) g.daily = { k: dkey(), done: [] }; if (!g.daily.done.includes(q.id)) g.daily.done.push(q.id); }

/* dialogs for chapter 2 */
function dlgLiman(D) {
  const showEn = !!S.settings.showEn, n = D.n;
  const head = n ? `<div class="dh">${portrait(n)}<div><b>${esc(n.name)}</b><small>${esc(n.sub)}</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>` : '';
  if (D.kind === 'ride') { const rk = D.to === 'liman' && CURMAP === 'kadikoy' ? 'liman2' : D.to; return `${dhead(n)}${line(RIDE[rk][0], RIDE[rk][1], showEn)}<div class="chs"><button class="ch" data-act="g-travel" data-v="${D.to}"><b>${esc(RIDE[rk][2])}</b><small>Go to ${esc(MAPS[D.to].name)}</small></button><button class="ch" data-act="g-close"><b>Biraz sonra.</b><small>In a bit.</small></button></div>`; }
  if (D.kind === 'arrive') return `<div class="plate solo">Chapter 2 · Limanlı</div><p class="story">Gulls, ferry horns, fishmongers shouting prices. Nobody here slows down for you. From this harbor, the ferry sails to Istanbul… if you can talk your way on.</p><p class="story">First: a room at Zeynep’s pansiyon. Later, look for <b class="mk y">★</b> daily requests around town.</p><div class="row end"><button class="btn co" data-act="g-close">Hadi bakalım ▶</button></div>`;
  if (D.kind === 'chapter2') return `<div class="chap"><p class="lead">Chapter 2 complete</p><h2>Limanlı → İstanbul</h2><p>You talked your way onto the Istanbul ferry. Tomorrow at seven, the Bosphorus.</p><div class="journey">${journey()}</div><p class="note">Selim, Nermin’s brother, is waiting in Kadıköy.</p><button class="btn co wide" data-act="g-travel" data-v="kadikoy">Board the ferry ▶</button></div>`;
  return null;
}
function decor2(x, R, d, X, Y) {
  if (d.k === 'fishbox') { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1, Y + 13, 14, 2); R(X + 1, Y + 7, 14, 7, '#a8774a'); R(X + 1, Y + 10, 14, 1, '#7c5333'); R(X + 2, Y + 5, 12, 3, '#e6f6ff');
    [[3, 4, '#9fb3c8'], [8, 5, '#b8c8d8'], [5, 6, '#c9a8a8']].forEach(([a, b, cl]) => { R(X + a, Y + b, 5, 2, cl); R(X + a + 5, Y + b - 1, 1, 1, cl); R(X + a + 5, Y + b + 2, 1, 1, cl); R(X + a, Y + b, 1, 1, '#2a2233'); R(X + a + 1, Y + b, 3, 1, shade(cl, 1.25)); }); }
  if (d.k === 'parasol') { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X + 1, Y + 12, 14, 3); R(X + 3, Y + 8, 10, 3, '#f3efe6'); R(X + 4, Y + 11, 1, 3, '#7a6a55'); R(X + 11, Y + 11, 1, 3, '#7a6a55'); R(X + 7, Y - 6, 2, 15, '#6b4a33');
    for (let r = 0; r < 6; r++) { const w = 4 + r * 4, a = X + 8 - w / 2; for (let k = 0; k < w; k++) R(a + k, Y - 12 + r, 1, 1, ((k / 3 | 0) % 2) ? '#ffffff' : '#d0453a'); } R(X - 4, Y - 6, 24, 1, '#a8322a'); }
  if (d.k === 'ferry') {
    R(X, Y + 18, 70, 16, '#f6f6f2'); R(X + 2, Y + 34, 66, 2, '#2a4a6a'); R(X, Y + 28, 70, 3, '#d0453a'); R(X, Y + 18, 70, 1, '#ffffff'); R(X - 2, Y + 20, 2, 12, '#e8e8e2');
    R(X + 8, Y + 6, 46, 12, '#ffffff'); R(X + 8, Y + 6, 46, 1, '#e8e8e2'); for (let k = 0; k < 6; k++) R(X + 11 + k * 7, Y + 9, 4, 4, '#4f8a9f');
    R(X + 40, Y - 6, 8, 12, '#d0453a'); R(X + 40, Y - 6, 8, 3, '#1f1f1f'); R(X + 12, Y + 1, 18, 5, '#ffffff'); R(X + 14, Y + 2, 4, 3, '#4f8a9f'); R(X + 20, Y + 2, 4, 3, '#4f8a9f');
    for (let k = 0; k < 9; k++) R(X + 4 + k * 7, Y + 22, 4, 3, '#4f8a9f');
    R(X + 64, Y + 4, 1, 14, '#8a8a8a'); R(X + 65, Y + 4, 6, 4, '#e30a17'); R(X + 66, Y + 5, 2, 2, '#ffffff');
  }
}

/* relationships: people remember you */
const IDIOMS = {
  ayse: ['Damlaya damlaya göl olur.', 'Drop by drop, a lake forms.', 'Little by little, it adds up — like learning a language.'],
  muhtar: ['Komşu komşunun külüne muhtaçtır.', 'A neighbor needs even the neighbor’s ashes.', 'Everyone depends on their neighbors.'],
  erol: ['Acele işe şeytan karışır.', 'The devil meddles in hasty work.', 'Haste makes waste.'],
  erol2: ['Acele işe şeytan karışır.', 'The devil meddles in hasty work.', 'Haste makes waste.'],
  mehmet: ['Ekmek aslanın ağzında.', 'Bread is in the lion’s mouth.', 'Earning a living is hard.'],
  hasan: ['Bir fincan kahvenin kırk yıl hatırı vardır.', 'A cup of coffee is remembered for forty years.', 'Small kindnesses are never forgotten.'],
  huseyin: ['Sakla samanı, gelir zamanı.', 'Keep the straw, its time will come.', 'Don’t throw it away — you’ll need it someday.'],
  ali: ['Ağaç yaşken eğilir.', 'A tree bends while it’s young.', 'Learn while you’re young.'],
  kemal: ['Denize düşen yılana sarılır.', 'Whoever falls in the sea clings to a snake.', 'A desperate person grabs any help.'],
  zeynep: ['Misafir umduğunu değil, bulduğunu yer.', 'A guest eats not what he hoped for, but what he finds.', 'Be grateful for what you’re given.'],
  fatma: ['Balık baştan kokar.', 'A fish stinks from the head.', 'Problems start at the top.'],
  burak: ['Gülme komşuna, gelir başına.', 'Don’t laugh at your neighbor — it’ll happen to you.', 'What goes around comes around.'],
  selin: ['Sağlık her şeyin başıdır.', 'Health is the head of everything.', 'Health comes first.'],
  cem: ['Sabreden derviş muradına ermiş.', 'The patient dervish got his wish.', 'Good things come to those who wait.'],
  necati: ['Bin bilsen de bir bilene danış.', 'Even if you know a thousand things, ask someone who knows one.', 'Always ask the experienced.'],
  nuri: ['Bir lisan bir insan, iki lisan iki insan.', 'One language, one person; two languages, two people.', 'Every language you learn makes you someone new.'],
};
function rel(id) { const g = game(); g.rel = g.rel || {}; return g.rel[id] || (g.rel[id] = { p: 0, notes: [] }); }
const hearts = id => Math.min(5, Math.floor(((game().rel || {})[id] || { p: 0 }).p / 4));
function heartsHtml(id) { if (!NPC[id]) return ''; const h = hearts(id); return `<span class="hearts-s" aria-label="${h} of 5 hearts">${[0, 1, 2, 3, 4].map(i => heartIcon(i < h)).join('')}</span>`; }
function relNote(id, note) { const r = rel(id); note = note.slice(0, 140); if (!r.notes.includes(note)) r.notes.push(note); while (r.notes.length > 8) r.notes.shift(); persistGame(); }
function bumpRel(id, pts) {
  if (!NPC[id] || !pts) return null;
  const r = rel(id), before = hearts(id); r.p = Math.max(0, Math.min(20, r.p + pts)); persistGame();
  const after = hearts(id); if (after > before) { toast(`${NPC[id].name} ${'♥'.repeat(after)}`); sfx('heart'); }
  if (after >= 3 && !r.idiom && IDIOMS[id]) { r.idiom = 1; learnPhrases([IDIOMS[id].slice(0, 2)]); return IDIOMS[id]; }
  return null;
}
function gossip(id) {
  const out = [];
  for (const [k, r] of Object.entries(game().rel || {})) if (k !== id && NPC[k]) for (const nt of (r.notes || []).slice(-2)) out.push(`${NPC[k].name} heard: ${nt}`);
  return out.slice(-4);
}
function relPrompt(n) {
  const r = rel(n.id), h = hearts(n.id), notes = r.notes.slice(-6), gos = gossip(n.id);
  return `Your relationship with the learner: ${['a stranger', 'an acquaintance', 'getting friendly', 'a friend', 'a good friend', 'a close friend'][h]}${h >= 3 ? ' — be warm and informal with them, tease them a little' : ''}.
${notes.length ? `What you remember about them from before:\n- ${notes.join('\n- ')}\nYou may bring one of these up naturally if it fits. Don't list them.` : 'You haven’t really talked before.'}${gos.length ? `\nThings other people in town know about them (word travels fast here): ${gos.join('; ')}. Once in a while you can mention one, like small-town gossip.` : ''}`;
}
function idiomCard(n, i) { return `<div class="idiom"><p class="lead">${esc(n ? n.name : '')} teaches you a saying</p><div class="row" style="flex-wrap:nowrap"><b class="trl" style="flex:1">${esc(i[0])}</b>${spk(i[0])}</div><small>“${esc(i[1])}”</small><p class="note" style="margin:4px 0 0">${esc(i[2])} · added to your deck</p></div>`; }
function peopleHtml() {
  const ppl = Object.entries(game().rel || {}).filter(([k, r]) => NPC[k] && (r.p > 0 || r.notes.length)).sort((a, b) => b[1].p - a[1].p);
  if (!ppl.length) return '';
  return `<h3 class="bh">People</h3><ul class="ql ppl">${ppl.map(([k, r]) => `<li><b>${esc(NPC[k].name)} ${heartsHtml(k)}</b><small>${r.notes.length ? esc(r.notes[r.notes.length - 1]) : esc(NPC[k].sub)}</small></li>`).join('')}</ul>`;
}

/* adaptive difficulty: how people talk to you follows how you're doing */
const TIERS = [['A1', 'Very simple: short sentences, everyday words'], ['A2', 'Simple: short sentences, present and past'], ['A2–B1', 'Natural but clear'], ['B1', 'Natural, everyday Turkish'], ['B1+', 'Natural speed, idioms, longer turns']];
const LVTXT = [
  'Speak very simple Turkish: sentences of 2–6 words, only the most common words, mostly present tense.',
  'Speak simple Turkish (A2): one short sentence per turn, common words, present and past tense.',
  'Speak natural but clear Turkish (A2–B1): one or two short sentences per turn; avoid rare words and long clauses.',
  'Speak natural, everyday Turkish at B1, the way a real person here talks: colloquial, mixed tenses, one or two sentences per turn. Do not simplify unless they are clearly lost.',
  'Speak natural Turkish at B1+/B2: normal speed, idioms and colloquial expressions, relative clauses (-DIK, -(y)An) and conditionals, two or three sentences per turn. Only simplify if they are clearly lost.'];
function skill() { const g = game(); if (g.sk == null) g.sk = ({ new: 8, some: 30, lots: 50 })[g.start] ?? 45; return g.sk; }
const tier = () => Math.max(0, Math.min(4, Math.floor(skill() / 20)));
function adapt(d, why) {
  const g = game(), before = tier(); g.sk = Math.max(0, Math.min(100, skill() + d)); persistGame();
  const after = tier();
  if (after > before) toast(`Nice — people will speak a bit more naturally now (${TIERS[after][0]})`);
  else if (after < before) toast(`People will slow down a little for you (${TIERS[after][0]})`);
}
function adaptQuest(D) {
  if (!D.grade && !D.usedHint) return adapt(1);
  adapt((D.grade === 'great' ? 6 : D.grade === 'good' ? 3 : 0) - (D.usedHint ? 4 : 0));
}
function adaptDrill() {
  const n = SES.res.length; if (n < 6) return;
  const acc = SES.res.filter(x => x.g !== 'again').length / n;
  if (acc >= .85) adapt(2); else if (acc < .6) adapt(-2);
}
function levelHtml() {
  const s = skill(), t = tier();
  return `<h3 class="bh">How people talk to you</h3><div class="pcard" style="padding:12px 14px"><div class="row" style="flex-wrap:nowrap;justify-content:space-between"><b>${TIERS[t][0]} · ${esc(TIERS[t][1])}</b></div>
    <span class="xpb lvlb"><i style="width:${s}%"></i></span><p class="note" style="margin:6px 0 8px">Adapts as you play. Great results without hints push it up; hints, corrections and lots of word lookups ease it down.</p>
    <div class="row"><button class="btn line sm" data-act="g-adapt" data-v="-10">Easier</button><button class="btn line sm" data-act="g-adapt" data-v="10">Harder</button></div></div>`;
}

/* tap the world: things say what they are, and blocked ways say why */
const LOOK = {
  fountain: ['çeşme', 'fountain', 'Çeşmenin suyu buz gibi.', 'The fountain’s water is ice-cold.'],
  tea: ['çay masası', 'tea table', 'Masada iki bardak çay var.', 'There are two glasses of tea on the table.'],
  tree: ['ağaç', 'tree', 'Bu ağaç çok yaşlı.', 'This tree is very old.'],
  olive: ['zeytin ağacı', 'olive tree', 'Bu zeytin ağacı yüz yaşında.', 'This olive tree is a hundred years old.'],
  water: ['deniz', 'the sea', 'Deniz bugün çok sakin.', 'The sea is very calm today.'],
  lamp: ['sokak lambası', 'street lamp', 'Akşam olunca lambalar yanıyor.', 'When evening comes, the lamps light up.'],
  bench: ['bank', 'bench', 'Bankta biraz oturalım mı?', 'Shall we sit on the bench for a bit?'],
  cart: ['el arabası', 'handcart', 'Araba patatesle dolu.', 'The cart is full of potatoes.'],
  crates: ['meyve kasaları', 'fruit crates', 'Domatesler çok taze görünüyor.', 'The tomatoes look very fresh.'],
  fishbox: ['balık kasası', 'box of fish', 'Balıklar buzun üstünde duruyor.', 'The fish are lying on the ice.'],
  parasol: ['şemsiye', 'umbrella', 'Şemsiyenin altı serin.', 'It’s cool under the umbrella.'],
  fence: ['çit', 'fence', 'Top çitin üstünden uçtu!', 'The ball flew over the fence!'],
  boat: ['tekne', 'boat', 'Tekne limana dönüyor.', 'The boat is coming back to the harbor.'],
};
function objAt(x, y) {
  if (MAPS[CURMAP].bus !== false && y >= 0 && y <= 4 && (x === 17 || x === 18)) return 'bus';
  for (const d of DECOR) {
    if (d.k === 'ferry' && x >= d.x && x <= d.x + 4 && y >= d.y - 1 && y <= d.y + 2) return 'ferry';
    if (d.k === 'boat' && (x === d.x || x === d.x + 1) && (y === d.y || y === d.y - 1)) return 'boat';
    if (d.x === x && d.y === y && LOOK[d.k]) return d.k;
  }
  const t = (TER[y] || [])[x];
  return ({ F: 'fountain', t: 'tea', T: 'tree', o: 'olive', w: 'water' })[t] || null;
}
let LOOKT = null;
function showLook(k, x, y) {
  const L = LOOK[k], el = $('#look'); if (!L || !el || !W) return;
  el.innerHTML = `<button class="lk" data-act="g-look" data-w="${esc(L[0])}"><b>${esc(L[0])}</b><small>${esc(L[1])}</small></button>`;
  el.hidden = false; W.look = { x, y }; clearTimeout(LOOKT); LOOKT = setTimeout(hideLook, 3500);
  if (S.settings.auto) say(L[0]);
}
function placeLook() {
  const el = $('#look'); if (!el || el.hidden || !W.look) return;
  const sx = (W.look.x * 16 + 8 - W.cam.x) * W.U / W.dpr, sy = (W.look.y * 16 - 6 - W.cam.y) * W.U / W.dpr;
  el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
}
const hideLook = () => { const el = $('#look'); if (el) el.hidden = true; if (W) W.look = null; };
function openThing(k) {
  hideLook();
  if (k === 'bus') {
    if (CURMAP === 'liman') { DLG = { kind: 'ride', n: NPC.erol2, to: 'village' }; dlgRender(); return; }
    if (qDone('q8')) { DLG = { kind: 'ride', n: NPC.erol, to: 'liman' }; dlgRender(); say(RIDE.liman[0]); return; }
    DLG = { kind: 'blocked', what: 'bus', n: NPC.erol }; dlgRender(); say(BLOCK.bus[0]); return;
  }
  if (k === 'ferry') {
    if (qDone('l6') || CURMAP === 'kadikoy') { DLG = { kind: 'imap' }; dlgRender(); return; }
    DLG = { kind: 'blocked', what: 'ferry', n: NPC.necati }; dlgRender(); say(BLOCK.ferry[0]); return;
  }
}
const BLOCK = {
  bus: ['Biletsiz olmaz kardeşim! Önce bir bilet bul.', 'No ticket, no ride, brother! Find a ticket first.'],
  ferry: ['Vapur dolu evlat. Beni ikna etmeden binemezsin!', 'The ferry’s full, kid. You’re not getting on unless you convince me!'],
};
function dlgThing(D) {
  if (D.kind !== 'blocked') return null;
  const o = objective();
  return `${dhead(D.n)}${line(...BLOCK[D.what], !!S.settings.showEn)}${o && !o.done ? `<p class="hintline">▸ ${esc(o.text)}</p>` : ''}<div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
}

/* game-style dialog pieces */
function dhead(n, log, talk) {
  return `<div class="dh">${portrait(n)}<div class="plate">${esc(n.name)}<small>${esc(n.sub)}</small>${hearts(n.id) > 0 ? heartsHtml(n.id) : ''}</div>${log ? `<button class="lg ${talk && DLG && DLG.showLog ? 'on' : ''}" data-act="g-log" aria-label="Whole conversation" title="Whole conversation">${talk && DLG && DLG.showLog ? '↩' : '≡'}</button>` : ''}${talk ? '' : '<button class="x" data-act="g-close" aria-label="Close">×</button>'}</div>`;
}
/* which of your words the correction changed: yours in red, the fixed ones in green */
function wdiff(a, b) {
  const A = String(a).split(/\s+/).filter(Boolean), B = String(b).split(/\s+/).filter(Boolean), la = A.map(w => E.loose(w)), lb = B.map(w => E.loose(w));
  const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = la[i] && la[i] === lb[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ka = new Array(n).fill(0), kb = new Array(m).fill(0); let i = 0, j = 0;
  while (i < n && j < m) { if (la[i] && la[i] === lb[j]) { ka[i] = kb[j] = 1; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return { a: A.map((w, k) => ka[k] ? esc(w) : `<mark class="wx">${esc(w)}</mark>`).join(' '), b: B.map((w, k) => kb[k] ? esc(w) : `<mark class="wn">${esc(w)}</mark>`).join(' ') };
}
const starsHtml = (s, xp) => s ? `<i class="stars s${s}" title="${['', 'Hard to follow, or copied', 'Understood, with a slip', 'Natural and correct'][s]}">${THUMBS(s)}${xp != null ? `<b>${xp ? '+' + xp + ' XP' : 'hint · 0 XP'}</b>` : ''}</i>` : '';
function meLine(me) {
  const d = me.fix ? wdiff(me.tr, me.fix.better) : null;
  return `<div class="me1"><span>Sen</span><em>${d ? d.a : esc(me.tr)}</em>${myBadge(me)}</div>${me.fix ? `<div class="fix1"><span>✎</span><div><b class="trl">${d.b}</b>${me.fix.note ? `<small>${nt(me.fix.note)}</small>` : ''}</div>${spk(me.fix.better)}</div>` : me.ok ? `<div class="ok1">✓ ${esc(me.ok)}</div>` : ''}`;
}
function fullLog(D) {
  return `<div class="flog">${D.msgs.map(m => m.who === 'npc' ? `<div class="fl-n"><b>${esc(D.n.name)}</b><span class="trl">${esc(m.tr)}</span>${m.en ? `<small>${esc(m.en)}</small>` : ''}</div>` : meLine(m)).join('')}</div>`;
}
function exchange(D, showEn) {
  const ms = D.msgs; let iN = -1; for (let i = ms.length - 1; i >= 0; i--) if (ms[i].who === 'npc') { iN = i; break; }
  const npc = ms[iN], last = ms[ms.length - 1];
  const me = D.busy && last.who === 'me' ? last : iN > 0 && ms[iN - 1].who === 'me' ? ms[iN - 1] : null;
  if (D.showLog && !D.busy) return fullLog(D);
  const meH = me ? meLine(me) : '';
  if (D.busy) return `${npc ? line(npc.tr, npc.en, showEn) : ''}${meH}<div class="typing"><i></i><i></i><i></i></div>`;
  return `${meH}${npc ? line(npc.tr, npc.en, showEn) : ''}`;
}
function typeIn(d, D) {
  D._shown = D._shown || new Set();
  d.querySelectorAll('.nl .trl').forEach(el => {
    const txt = el.textContent.trim(); if (!txt || D._shown.has(txt)) return; D._shown.add(txt);
    el.dataset.g = '1'; el.textContent = ''; let k = 0;
    txt.split(/(\s+)/).forEach(tok => {
      if (!tok) return; if (/^\s+$/.test(tok)) { el.append(tok); return; }
      const sp = document.createElement('span'); sp.className = 'tw ty'; sp.textContent = tok; sp.style.animationDelay = (k++ * 70) + 'ms'; el.append(sp);
    });
  });
}
document.addEventListener('click', e => {
  const box = e.target.closest && e.target.closest('#dlg .dbox'); if (!box) return;
  const live = [...box.querySelectorAll('.ty:not(.now)')].filter(s => +getComputedStyle(s).opacity < 0.99);
  if (live.length && !e.target.closest('button, input, a, summary')) { box.querySelectorAll('.ty').forEach(s => s.classList.add('now')); e.stopPropagation(); e.preventDefault(); }
}, true);
function openLog() {
  const D = DLG; if (!D || !D.msgs) return;
  sheet(`<h2 style="font-size:24px">Conversation</h2><div class="logl">${D.msgs.map(m => m.who === 'npc' ? `<div class="lgn"><b>${esc(D.n.name)}</b><div class="row" style="flex-wrap:nowrap"><span class="trl" style="flex:1">${esc(m.tr)}</span>${spk(m.tr)}</div><small class="mute">${esc(m.en || '')}</small></div>` : `<div class="lgm"><b>Sen</b><span>${esc(m.tr)}</span>${m.fix ? `<small>✎ ${esc(m.fix.better)}</small>` : ''}</div>`).join('')}</div>`);
}
