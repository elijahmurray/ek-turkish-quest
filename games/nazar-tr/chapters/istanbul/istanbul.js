/* ================= Chapter 3: Istanbul — districts you choose, each with levels ================= */
/* Themes follow what a learner needs most, in this order. */
const DISTRICTS = [
  { id: 'kadikoy', name: 'Kadıköy', theme: 'Yemek & Alışveriş', en: 'Food & shopping', desc: 'Order, buy, pay and eat like a local — what you’ll do every single day.' },
  { id: 'beyoglu', name: 'Beyoğlu', theme: 'Şehirde', en: 'Getting around', desc: 'Transport, tickets, directions, asking strangers for help.', soon: 1 },
  { id: 'moda', name: 'Moda', theme: 'İnsanlar', en: 'People & plans', desc: 'Small talk, making friends, plans, feelings.', soon: 1 },
  { id: 'cihangir', name: 'Cihangir', theme: 'Ev & Hizmetler', en: 'Home & services', desc: 'Renting, bills, repairs, the bank, your phone line.', soon: 1 },
  { id: 'sisli', name: 'Şişli', theme: 'Sağlık', en: 'Health & emergencies', desc: 'Doctors, symptoms, pharmacies, getting help fast.', soon: 1 },
  { id: 'levent', name: 'Levent', theme: 'İş', en: 'Work', desc: 'Meetings, emails, colleagues, talking about your job.', soon: 1 },
];
/* Kadıköy's map and people (KNPCS) are in world/areas/kadikoy.js */
KNPCS.forEach(n => { NPC[n.id] = n; });
/* district levels */
const dtier = id => (game().dtier || {})[id] || 1;
const KWORDS = () => marketWords.filter(w => !w.career || w.career === (game().career || 'ent'));
function tierReady(id) {
  if (id !== 'kadikoy' || CURMAP !== id || dtier(id) >= 2) return false;
  const t1 = QUESTS.filter(q => q.map === 'kadikoy' && q.tier === 1);
  const ws = KWORDS(), calm = ws.filter(w => caught(w.tr) && mood(w.tr).s >= 1).length;
  return t1.every(q => qDone(q.id)) && calm >= Math.ceil(ws.length * .5);
}
function tierProgress(id) {
  const t = dtier(id), qs = QUESTS.filter(q => q.map === id && q.tier === t), ws = KWORDS();
  return { t, qd: qs.filter(q => qDone(q.id)).length, qn: qs.length, wc: ws.filter(w => caught(w.tr) && mood(w.tr).s >= 1).length, wn: ws.length };
}

/* words */
WORDS.push(...[
  Wd('maydanoz', 'parsley', '', 1, 'M'), Wd('salatalık', 'cucumber', 'cucumbers', 1, 'C', { soft: 1 }), Wd('süt', 'milk', '', 1, 'M'), Wd('şeker', 'sugar', '', 1, 'M'),
  Wd('dürüm', 'wrap', 'wraps', 1, 'C'), Wd('çorba', 'soup', 'soups', 1, 'C'), Wd('hesap', 'bill, check', 'bills', 1, 'C', { soft: 1 }), Wd('poşet', 'plastic bag', 'bags', 1, 'C'),
  Wd('fiş', 'receipt', 'receipts', 1, 'C'), Wd('kasa', 'checkout', 'checkouts', 1, 'C'), Wd('peynir', 'cheese', 'cheeses', 1, 'C'), Wd('garson', 'waiter', 'waiters', 1, 'C'),
  Wd('menü', 'menu', 'menus', 1, 'C'), Wd('sofra', 'dinner table, spread', 'tables', 2, 'C'), Wd('tabak', 'plate', 'plates', 1, 'C', { soft: 1 }), Wd('bahşiş', 'tip', 'tips', 2, 'C'),
  Wd('tatlı', 'dessert', 'desserts', 1, 'C'), Wd('demet', 'bunch', 'bunches', 1, 'C'), Wd('kaşık', 'spoon', 'spoons', 1, 'C', { soft: 1 }), Wd('fincan', 'cup', 'cups', 1, 'C'),
  Wd('baharat', 'spice', 'spices', 1, 'C'), Wd('lokum', 'Turkish delight', '', 1, 'M'), Wd('nane', 'mint', '', 1, 'M'), Wd('çatal', 'fork', 'forks', 1, 'C'), Wd('bıçak', 'knife', 'knives', 1, 'C', { soft: 1 }),
  Wd('hatır', 'the lasting regard owed for a kindness', '', 3, 'L', { drop: 'hatr' }), Wd('nasip', 'one’s allotted share, fate', '', 3, 'L', { soft: 1 }),
].map(w => ({ ...w, d: 'kadikoy' })));
const marketWords = WORDS.filter(w => w.d === 'kadikoy');
marketWords.forEach(w => { WDX[w.tr] = w; });

// Once the first six errands are done, make the remaining word requirement
// playable from the quest button. Progress comes entirely from existing cards.
function marketHunt() {
  if (CURMAP !== 'kadikoy' || dtier('kadikoy') > 1 || qDone('k7')) return null;
  const p = tierProgress('kadikoy'), target = Math.ceil(p.wn / 2);
  if (p.qd !== p.qn || p.wc >= target) return null;
  const fresh = KWORDS().filter(w => caught(w.tr) && mood(w.tr).s < 1).map(w => w.tr);
  const spot = SPOTS.find(s => s.m === CURMAP && !caught(s.w) && spotLive(s) && marketWords.some(w => w.tr === s.w));
  const progress = `Kadıköy II · ${p.wc}/${target} · `;
  if (fresh.length && (fresh.length >= target - p.wc || pouchFull() || !spot || !energy())) {
    return { review: fresh.slice(0, target - p.wc), text: progress + 'Pazar kelimelerini çalış · Practise your market finds' };
  }
  if (pouchFull()) return { review: pouchWords().slice(0, 3), text: progress + 'Yer aç · Practise to make room' };
  if (!energy()) {
    const friend = ['selim', 'nur', 'can'].find(id => !(game().rest || {})[id]);
    if (friend) return { npc: friend, text: progress + REST[friend][0] + ' · ' + REST[friend][1] };
  }
  if (spot) {
    const clue = { basket: ['Sepete bak', 'Search the basket'], barrel: ['Fıçıya bak', 'Search the barrel'], pot: ['Küpe bak', 'Search the pot'], bush: ['Çalıya bak', 'Search the bush'], glow: ['Parıltıyı bul', 'Follow the sparkle'] }[spot.k];
    return { spot, text: progress + clue.join(' · ') };
  }
  return { exit: [3, 3], text: progress + 'Parkı ara · Look for words in the tall grass' };
}
hooks.on('objective', o => o.done ? marketHunt() || o : o, { order: -10, id: 'istanbul:market' });

/* spots and the park’s tall grass: world/areas/kadikoy.js (resources; beats.js makes the spots solid) */

/* quests: Level I is everyday survival, Level II is the same places done properly */
const KQ = [
  { id: 'k1', map: 'kadikoy', tier: 1, npc: 'selim', after: ['l6'], lv: 6, xp: 150, title: 'Hoş geldin, yeğenim', goal: 'Selim wants to hear about your journey. Tell him where you’ve been and what you did.', success: 'the learner described their journey: places they went and at least one thing they did, in the past tense',
    open: ['Yolculuk nasıl geçti? Anlat bakalım, neler yaptın?', 'How was the journey? Go on, tell me, what did you do?'],
    opts: [['Önce Çamlıköy’e gittim, sonra Limanlı’da biraz kaldım. Dün vapurla geldim.', 'First I went to Çamlıköy, then I stayed in Limanlı for a while. I came by ferry yesterday.', 1], ['İstanbul çok büyük.', 'Istanbul is very big.', 0], ['Yarın gideceğim.', 'I’ll go tomorrow.', 0]],
    win: ['Maşallah! Nermin seninle gurur duyardı. Hadi, önce çarşıyı gezelim.', 'Wonderful! Nermin would have been proud of you. Come, let’s explore the market first.'],
    nudge: ['Nereden geldin? Neler gördün?', 'Where did you come from? What did you see?'],
    learn: [['Yolculuk nasıl geçti?', 'How was the journey?'], ['Vapurla geldim.', 'I came by ferry.'], ['Gurur duymak', 'To be proud']], words: ['sofra'] },
  { id: 'k2', map: 'kadikoy', tier: 1, npc: 'gul', giver: 'selim', after: ['k1'], lv: 6, xp: 140, title: 'Manavda',
    give: ['Akşam yemeğine salata yapacağım. Manavdan yarım kilo domates, iki salatalık ve bir demet maydanoz alır mısın?', 'I’m making a salad for dinner. Could you get half a kilo of tomatoes, two cucumbers and a bunch of parsley from the greengrocer?'], accept: ['Tabii, hemen alırım!', 'Sure, I’ll get them right away!'],
    goal: 'Buy half a kilo of tomatoes, two cucumbers and a bunch of parsley.', success: 'the learner asked for the vegetables with quantities (yarım kilo, iki tane, bir demet), at least two of the three items',
    open: ['Buyur canım, ne vereyim? Domatesler bugün çok güzel.', 'Go ahead, dear, what can I get you? The tomatoes are lovely today.'],
    opts: [['Yarım kilo domates, iki salatalık ve bir demet maydanoz alabilir miyim?', 'Can I get half a kilo of tomatoes, two cucumbers and a bunch of parsley?', 1], ['Domates güzel mi?', 'Are the tomatoes nice?', 0], ['Bir kilo, lütfen.', 'One kilo, please.', 0]],
    win: ['Al bakalım: yarım kilo domates, iki salatalık, bir demet maydanoz. Toplam elli lira.', 'Here you go: half a kilo of tomatoes, two cucumbers, a bunch of parsley. Fifty lira altogether.'],
    nudge: ['Ne kadar istiyorsun? Kaç tane?', 'How much do you want? How many?'],
    learn: [['Yarım kilo domates', 'Half a kilo of tomatoes'], ['Bir demet maydanoz', 'A bunch of parsley'], ['Ne vereyim?', 'What can I get you?']], words: ['maydanoz', 'salatalık'] },
  { id: 'k3', map: 'kadikoy', tier: 1, npc: 'can', after: ['k1'], lv: 6, xp: 140, title: 'Kahve', goal: 'Order a coffee your way — size, milk, sugar — and ask for the Wi-Fi password.', success: 'the learner ordered a coffee with at least one preference (size, milk, sugar) and asked for the Wi-Fi password (şifre)',
    open: ['Selam, hoş geldin! Ne içmek istersin?', 'Hi, welcome! What would you like to drink?'],
    opts: [['Büyük bir latte alabilir miyim? Şekersiz olsun. Bir de internet şifresi nedir?', 'Can I get a large latte? No sugar. And what’s the Wi-Fi password?', 1], ['Kahve seviyorum.', 'I love coffee.', 0], ['İnternet var.', 'There is internet.', 0]],
    win: ['Hemen geliyor! Şifre “kadikoy1923”, hepsi küçük harf.', 'Coming right up! The password is “kadikoy1923”, all lowercase.'],
    nudge: ['Nasıl olsun? Sütlü mü, şekerli mi?', 'How do you want it? With milk? With sugar?'],
    learn: [['Şekersiz olsun.', 'No sugar, please.'], ['İnternet şifresi nedir?', 'What’s the Wi-Fi password?'], ['Ne içmek istersin?', 'What would you like to drink?']], words: ['süt', 'şeker'] },
  { id: 'k4', map: 'kadikoy', tier: 1, npc: 'emre', after: ['k1'], lv: 6, xp: 140, title: 'Dürüm', goal: 'Order a döner wrap your way (spicy or not, no onions?) and pay by card.', success: 'the learner ordered a dürüm or döner with at least one preference and asked to pay by card (kartla)',
    open: ['Buyur {abi}, ne yapalım? Dürüm mü, ekmek arası mı?', 'Go ahead, what are we making? A wrap or in bread?'],
    opts: [['Bir dürüm, acısız ve soğansız olsun. Kartla ödeyebilir miyim?', 'One wrap, not spicy and no onions. Can I pay by card?', 1], ['Döner güzel.', 'Döner is nice.', 0], ['Acı mı?', 'Is it spicy?', 0]],
    win: ['Tamamdır {abi}, acısız, soğansız! Kart olur, buyur.', 'All right, no spice, no onions! Card’s fine, here you go.'],
    nudge: ['Nasıl olsun? Acılı mı, acısız mı? Ödeme nasıl?', 'How do you want it? Spicy or not? How are you paying?'],
    learn: [['Acısız olsun.', 'Not spicy, please.'], ['Soğansız', 'Without onions'], ['Kartla ödeyebilir miyim?', 'Can I pay by card?']], words: ['dürüm', 'döner'] },
  { id: 'k5', map: 'kadikoy', tier: 1, npc: 'nur', after: ['k2'], lv: 7, xp: 160, title: 'Lokantada', goal: 'Ask what today’s dishes are, choose one, and ask for the bill at the end.', success: 'the learner asked what there is today, chose a dish, and asked for the bill (hesap)',
    open: ['Hoş geldiniz, buyurun oturun. Bugün tencere yemeklerimiz çok güzel.', 'Welcome, please sit down. Our stews are very good today.'],
    opts: [['Bugün ne var? Mercimek çorbası alayım. Sonra hesabı alabilir miyim?', 'What is there today? I’ll have the lentil soup. Could I have the bill afterwards?', 1], ['Aç değilim.', 'I’m not hungry.', 0], ['Çorba sıcak mı?', 'Is the soup hot?', 0]],
    win: ['Afiyet olsun! Hesabı hemen getiriyorum.', 'Enjoy your meal! I’ll bring the bill right away.'],
    nudge: ['Ne yemek istersiniz? Size bugünkü yemekleri söyleyeyim mi?', 'What would you like to eat? Shall I tell you today’s dishes?'],
    learn: [['Bugün ne var?', 'What is there today?'], ['Mercimek çorbası alayım.', 'I’ll have the lentil soup.'], ['Hesabı alabilir miyim?', 'Could I have the bill?']], words: ['çorba', 'hesap', 'pilav'] },
  { id: 'k6', map: 'kadikoy', tier: 1, npc: 'mert', after: ['k3'], lv: 7, xp: 160, title: 'Kasada', goal: 'Pay at the supermarket checkout and answer the cashier’s questions (bag? receipt? card or cash?).', success: 'the learner answered the cashier’s questions about the bag (poşet), receipt (fiş) and payment',
    open: ['İyi günler. Poşet ister misiniz? Fiş lazım mı?', 'Good afternoon. Would you like a bag? Do you need the receipt?'],
    opts: [['Bir poşet istiyorum, fiş lazım değil. Nakit ödeyeceğim.', 'I’d like one bag, no receipt needed. I’ll pay cash.', 1], ['Market büyük.', 'The supermarket is big.', 0], ['Teşekkürler.', 'Thanks.', 0]],
    win: ['Tamam, bir poşet, toplam yüz yirmi lira. İyi günler!', 'Okay, one bag, a hundred and twenty lira in total. Have a nice day!'],
    nudge: ['Poşet ister misiniz? Nasıl ödeyeceksiniz?', 'Do you want a bag? How will you pay?'],
    learn: [['Poşet ister misiniz?', 'Would you like a bag?'], ['Fiş lazım değil.', 'I don’t need the receipt.'], ['Nakit ödeyeceğim.', 'I’ll pay cash.']], words: ['poşet', 'fiş', 'kasa'] },
  { id: 'k7', map: 'kadikoy', tier: 2, npc: 'hatice', after: ['k5', 'k6'], lv: 8, xp: 200, title: 'Tadım', goal: 'Taste two cheeses, say which you prefer and why, and buy 250 grams.', success: 'the learner compared the cheeses, gave a preference with a reason (daha … / çünkü) and asked for 250 grams',
    open: ['Gel {oğlum}, tadına bak! Bu ezine, bu da tulum. Hangisini beğendin?', 'Come, taste! This one’s Ezine, this one’s tulum. Which did you like?'],
    opts: [['Tulum daha tuzlu ama bence daha lezzetli. Ondan iki yüz elli gram alayım.', 'Tulum is saltier, but I think it’s tastier. I’ll take 250 grams of it.', 1], ['Peynir güzel.', 'Cheese is nice.', 0], ['Ne kadar?', 'How much?', 0]],
    win: ['Damak zevkin varmış! İki yüz elli gram tulum, üstüne de birkaç zeytin hediye.', 'You’ve got good taste! 250 grams of tulum, and a few olives on the house.'],
    nudge: ['Hangisi daha güzel sence? Neden?', 'Which one do you think is better? Why?'],
    learn: [['Tadına bak!', 'Taste it!'], ['Daha tuzlu ama daha lezzetli', 'Saltier, but tastier'], ['İki yüz elli gram', 'Two hundred fifty grams']], words: ['peynir'] },
  { id: 'k8', map: 'kadikoy', tier: 2, npc: 'nur', after: ['k7'], lv: 8, xp: 220, title: 'Bir sorun var', goal: 'Your soup came cold, and you’re allergic to nuts. Politely complain and ask what’s in the dessert.', success: 'the learner politely said the soup is cold, mentioned a nut allergy (fındık/fıstık alerjisi) and asked about the dessert’s ingredients',
    open: ['Her şey yolunda mı? Tatlı da getireyim mi?', 'Is everything all right? Shall I bring dessert too?'],
    opts: [['Kusura bakmayın ama çorba biraz soğuk. Bir de fındık alerjim var; tatlıda fındık var mı?', 'Sorry, but the soup is a bit cold. Also, I’m allergic to nuts — are there nuts in the dessert?', 1], ['Çorba güzel.', 'The soup is nice.', 0], ['Tatlı istiyorum.', 'I want dessert.', 0]],
    win: ['Çok özür dilerim, hemen ısıtıyorum! Sütlaçta fındık yok, gönül rahatlığıyla yiyebilirsiniz.', 'I’m so sorry, I’ll heat it up right away! The rice pudding has no nuts — you can eat it with peace of mind.'],
    nudge: ['Bir sorun mu var? Söyleyin lütfen.', 'Is there a problem? Please tell me.'],
    learn: [['Kusura bakmayın ama…', 'Sorry, but…'], ['Fındık alerjim var.', 'I’m allergic to nuts.'], ['Tatlıda ne var?', 'What’s in the dessert?']], words: ['garson', 'menü', 'tatlı', 'sütlaç'] },
  { id: 'k9', map: 'kadikoy', tier: 2, npc: 'selim', after: ['k8'], lv: 9, xp: 240, title: 'Sofra', goal: 'Selim’s friends are coming to dinner. Plan the menu with him: suggest dishes and who buys what.', success: 'the learner suggested at least two dishes and proposed who buys or makes what (e.g. ben … alırım, sen … yaparsın)',
    open: ['Cumartesi arkadaşlarım yemeğe geliyor. Ne pişirelim, ne alalım?', 'My friends are coming to dinner on Saturday. What shall we cook, what shall we buy?'],
    opts: [['Mercimek çorbası ve zeytinyağlı yapalım. Ben pazardan sebze alırım, sen de tatlı yaparsın.', 'Let’s make lentil soup and olive-oil vegetables. I’ll buy vegetables at the market, and you make dessert.', 1], ['Yemek güzel.', 'Food is nice.', 0], ['Cumartesi.', 'Saturday.', 0]],
    win: ['Harika plan! Nermin de böyle sofralar kurardı. Kitaptaki “Sofra” bölümü tamamlandı sayılır.', 'Great plan! Nermin used to set tables like that too. The book’s “Sofra” chapter is as good as restored.'],
    nudge: ['Peki ne pişirelim? Kim ne alacak?', 'So what shall we cook? Who’ll buy what?'],
    learn: [['… yapalım.', 'Let’s make …'], ['Ben sebze alırım.', 'I’ll buy the vegetables.'], ['Sofra kurmak', 'To set the table']], words: ['tabak', 'bahşiş', 'baklava'] },
];
QUESTS.push(...KQ); KQ.forEach(q => { QMAP[q.id] = q; });
Object.assign(ENC, {
  selim: ['Selim Bey drops his glasses into his tea.', 'Eyvah, gözlüğüm!', ['Geçmiş olsun!', 'Afiyet olsun!', 'Hayırlı olsun!'], '“Geçmiş olsun” also works for small mishaps.'],
  gul: ['Gül Abla hands you a free bunch of mint.', 'Al, bu da benden!', ['Çok naziksiniz, sağ olun!', 'Rica ederim.', 'Kolay gelsin!'], 'Thank a small gift with “Çok naziksiniz.”'],
  can: ['Can just made a perfect latte art heart.', 'Nasıl, güzel olmuş mu?', ['Ellerine sağlık, harika!', 'Geçmiş olsun.', 'Boş ver.'], '“Ellerine sağlık” praises anything someone made with their hands.'],
  mert: ['Mert is restocking shelves all alone.', 'Of, bugün çok yoğun.', ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], '“Kolay gelsin” to anyone who’s busy working.'],
  nur: ['You just finished Nur Hanım’s stuffed peppers.', 'Beğendiniz mi?', ['Ellerinize sağlık, çok lezzetliydi!', 'Kolay gelsin!', 'Hoş bulduk!'], 'After a meal, thank the cook: “Ellerinize sağlık.”'],
  hatice: ['Hatice Teyze says her granddaughter just got engaged.', 'Torunum nişanlandı!', ['Allah mesut etsin!', 'Geçmiş olsun.', 'Afiyet olsun!'], 'For an engagement or wedding: “Allah mesut etsin” — may God make them happy.'],
  emre: ['Emre sneezes right over the grill.', 'Hapşu! Pardon {abi}.', ['Çok yaşa!', 'Afiyet olsun!', 'Kolay gelsin!'], 'After a sneeze: “Çok yaşa!”'],
  kenan: ['Kenan says the ferry is twenty minutes late.', 'Vapur yirmi dakika rötarlı.', ['Olsun, beklerim.', 'Hayırlı olsun!', 'Ellerine sağlık!'], '“Olsun” — never mind, that’s fine.'],
});
Object.assign(ENCW, { selim: 'sofra', gul: 'nane', can: 'fincan', mert: 'kasa', nur: 'tatlı', hatice: 'lokum', emre: 'kaşık', kenan: 'menü' });
Object.assign(AMB, {
  selim: ['Gel otur, bir çay içelim. Kitaptan haber var mı?', 'Come sit, let’s have a tea. Any news about the book?'],
  gul: ['Domatesler, salatalıklar, taze taze!', 'Tomatoes, cucumbers, nice and fresh!'],
  can: ['Bugün yeni bir kahve çekirdeği geldi, Etiyopya’dan.', 'New coffee beans came in today, from Ethiopia.'],
  mert: ['Kasa burada, buyurun.', 'The checkout is here, go ahead.'],
  nur: ['Bugün kuru fasulye ve pilav var.', 'Today there’s white beans and rice.'],
  hatice: ['Tadına bakmadan alma, evladım!', 'Don’t buy without tasting, my dear!'],
  emre: ['Dürüm mü, porsiyon mu {abi}?', 'A wrap or a plate?'],
  kenan: ['Vapur her yarım saatte bir kalkıyor.', 'The ferry leaves every half hour.'],
});
Object.assign(REST, { selim: ['Bir çay iç', 'Have a tea with Selim', 3], can: ['Bir kahve iç', 'Have a coffee', 3], nur: ['Bir kâse çorba iç', 'Have a bowl of soup', 3], emre: ['Bir dürüm ye', 'Eat a wrap', 2] });
Object.assign(IDIOMS, {
  selim: ['Kervan yolda düzülür.', 'The caravan lines up on the road.', 'Start, and you’ll sort it out as you go.'],
  nur: ['Aç ayı oynamaz.', 'A hungry bear won’t dance.', 'Nobody works well on an empty stomach.'],
  hatice: ['Tatlı dil yılanı deliğinden çıkarır.', 'A sweet tongue draws the snake from its hole.', 'Kind words get you anywhere.'],
  emre: ['Karnım zil çalıyor.', 'My stomach is ringing the bell.', 'I’m starving.'],
  mert: ['Ucuz etin yahnisi yavan olur.', 'Cheap meat makes a bland stew.', 'You get what you pay for.'],
  gul: ['Bir elin nesi var, iki elin sesi var.', 'What does one hand have? Two hands make a sound.', 'Things go better together.'],
  can: ['Kahve bahane, sohbet şahane.', 'The coffee is an excuse; the chat is wonderful.', 'Coffee is really about the conversation.'],
  kenan: ['Su akar, yolunu bulur.', 'Water flows and finds its way.', 'Things work themselves out.'],
});

/* story */
STORY.push(
  { id: 'selim1', n: 'selim', when: () => CURMAP === 'kadikoy', pages: [
    ['n', 'Sen… Nermin’in torunu musun? Gel buraya, sarılayım!', 'You… you’re Nermin’s grandchild? Come here, let me hug you!'],
    ['n', 'Necati haber verdi. Kitabın kelimelerini topluyormuşsun.', 'Necati sent word. I hear you’ve been gathering the book’s words.'],
    ['n', 'Nermin İstanbul’da da yaşadı. Kitabın son bölümleri burada, semt semt dağıldı.', 'Nermin lived in Istanbul too. The book’s last chapters scattered here, district by district.'],
    ['n', 'Önce Kadıköy. Burada herkes yemekten konuşur — sen de konuşacaksın!', 'Kadıköy first. Everyone here talks about food — and so will you!'],
    ['nar', 'Istanbul is made of <b>districts</b>, each one a chapter of Nermin’s book with a theme you’ll use every day. Do its quests and calm its words and the district <b>levels up</b>: new quests, faster talk, new words. Kenan at the pier can take you to the others.'] ] },
  { id: 'k_market', n: 'selim', when: () => !!marketHunt(), pages: [
    ['n', 'Ablam pazardan her gün yeni bir kelimeyle dönerdi. Bir gün sepetten “baharat” çıktı!', 'My sister came home from the market with a new word every day. Once, “baharat” popped out of a basket!'],
    ['n', 'Sen de ara. Sonra bulduğun kelimeleri bana söyle.', 'Go hunting too. Tap the quest to search, then practise your finds. Calm 14 Kadıköy words for Level II.'] ] },
  { id: 'kadikoy2', n: 'selim', when: () => tierReady('kadikoy'), pages: [
    ['n', 'Kadıköy seni sevdi! Esnaf artık seninle gerçekten konuşacak — yavaşlamadan.', 'Kadıköy has taken to you! The shopkeepers will talk to you for real now — no slowing down.'],
    ['nar', '<b>Kadıköy is now Level II.</b> New quests: tasting, complaining politely, planning a dinner. New words and decorations have appeared.'] ],
    after: () => { const g = game(); g.dtier = g.dtier || {}; g.dtier.kadikoy = 2; persistGame(); if (W && CURMAP === 'kadikoy') W.st = paintStatic(); } },
);

/* the Istanbul map */
function dlgIMap() {
  const here = CURMAP;
  return `<div class="dh"><div class="plate">İstanbul<small>Choose a district — the numbers are the order I’d learn them in</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>
    <div class="imap">${DISTRICTS.map((d, i) => { const t = dtier(d.id), open = !d.soon && qDone('l6'), p = open ? tierProgress(d.id) : null;
      return `<button class="dist ${open ? '' : 'soon'} ${here === d.id ? 'here' : ''}" ${open && here !== d.id ? `data-act="g-travel" data-v="${d.id}"` : 'disabled'}><span class="n">${i + 1}</span><span class="tx"><b>${esc(d.name)} · ${esc(d.theme)}</b><small>${esc(d.en)} — ${esc(d.desc)}</small>${p ? `<small class="pg">Level ${'I'.repeat(t)} · quests ${p.qd}/${p.qn} · words calm ${p.wc}/${p.wn}</small>` : ''}</span><span class="st">${here === d.id ? 'You’re here' : open ? 'Go ▶' : 'Soon'}</span></button>`; }).join('')}</div>
    ${pickerBack(here)}`;
}
/* the picker's way back: the far end of each ferry into the picker, from anywhere else (the bag's map opens it too) */
function pickerBack(here) {
  const back = LINKS.filter(l => l.picker).map(l => MAPS[l.from].picker ? l.to : l.from).filter((a, i, A) => a !== here && MAPS[a] && A.indexOf(a) === i);
  return back.length ? `<div class="row end">${back.map(a => `<button class="btn alt" data-act="g-travel" data-v="${a}">Back to ${esc(MAPS[a].name)}</button>`).join('')}</div>` : '';
}
Object.assign(RIDE, { kadikoy: ['İstanbul’a mı? Vapura hoş geldin!', 'To Istanbul? Welcome aboard!', 'İstanbul’a gidelim!'], liman2: ['Limanlı’ya mı dönüyorsun? Buyur!', 'Back to Limanlı? Go ahead!', 'Limanlı’ya dönelim.'] });
RIDE.liman[2] = 'Limanlı’ya gidelim!'; RIDE.village[2] = 'Köye dönelim.';

DECOR_PAINT.bunting = decor3;
function decor3(x, R, d, X, Y) {
  if (d.k === 'bunting') { const cols = ['#e0533a', '#f1c40f', '#2f9fd0', '#2fa05a', '#ffffff']; for (let k = 0; k < 20 * 16; k += 2) R(X + k, Y - 10 + Math.round(Math.sin(k / 26) * 3), 2, 1, '#5b3a24'); for (let k = 4, c = 0; k < 20 * 16; k += 10, c++) { const yy = Y - 9 + Math.round(Math.sin(k / 26) * 3); R(X + k, yy, 5, 2, cols[c % 5]); R(X + k + 1, yy + 2, 3, 2, cols[c % 5]); R(X + k + 2, yy + 4, 1, 1, cols[c % 5]); } }
}
