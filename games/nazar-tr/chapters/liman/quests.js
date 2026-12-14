/* ================= Chapter 2: Limanlı: its people's registration, the ride lines, quests (LQ), encounters, words, orbs, the daily
   requests and the harbour's decor painter. Loaded right before engine/core/talk.js (which builds QMAP from QUESTS) ================= */
/* MAPS, useMap and travel are in world.js; Limanlı's map and people (LNPCS) are in world/areas/liman.js */
LNPCS.forEach(n => { NPC[n.id] = n; });
/* trainerId / trainerPlace (who trains you where) are the chapter's trainer: chapters.js */
const TRIALS2 = ['past', 'future', 'abil', 'dik', 'conditional', 'causative'];
const trialList = () => qDone('q8') ? [...TRIALS, ...TRIALS2] : TRIALS;
const RIDE = { liman: ['Limanlı’ya mı? Atla, kalkıyoruz!', 'To Limanlı? Hop in, we’re leaving!'], village: ['Köye mi dönüyoruz? Atla bakalım!', 'Back to the village? Hop in!'] };

/* the chapter 2 arrival card and its end card come from the chapter registry (chapters.js, chapters/liman.js) */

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
/* the ride (dialog() in hooks.js) */
dialog('ride', D => {
  const showEn = !!S.settings.showEn, n = D.n;
  const L = rideLine(D.link ? LINKS.find(l => l.id === D.link) : linkBetween(areaTop(), D.to), D.to); return `${dhead(n)}${line(L[0], L[1], showEn)}<div class="chs"><button class="ch" data-act="g-travel" data-v="${D.to}"><b>${esc(L[2])}</b><small>Go to ${esc(MAPS[D.to].name)}</small></button><button class="ch" data-act="g-close"><b>Biraz sonra.</b><small>In a bit.</small></button></div>`;
});
DECOR_PAINT.fishbox = DECOR_PAINT.ferry = DECOR_PAINT.parasol = decor2;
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
