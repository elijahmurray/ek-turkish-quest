/* chapter story layer — see story.js for shapes and docs/STORY_BIBLE.md for canon */
/* ================= The coast road · Sahil yolu (between Çamlıköy and Limanlı) =================
   The walk from the village to the harbor town: A1–A2, warm, slow. Everything that is CONTENT lives here; the map,
   walking between maps, goats, markers and the secrets are engine code in road.js (loaded later, after book.js).
   Loaded after story_pages.js (it adds PAGES / QUEST_WHY / EPILOGUE / CANON entries) and before story_engine.js
   (so tokens, ENCPOOL getters and AMB pools are wired for this cast like everyone else's).

   Cast (all new): sukriye (çay stand, knew Nermin), davut (shepherd), lena (lost tourist), ismail (fisherman at the cove),
   elif (sells figs at the bus stop; Davut's granddaughter).
   Quests (side, map 'road'): rq1 Yol çayı (Şükriye) · rq2 Ne tarafta? (Lena) · rq3 Beyaz keçi (Davut).
   Pages: rq1 "Okul yolu" (Şükriye kept it), rsec "Tepeden" (hidden under the bench on the hill; no keeper).
   New canon: as a girl Nermin walked this road every morning to the middle school in Limanlı and stopped for tea at the
   stand under the plane tree, where Şükriye's mother sold tea. */

const RNPCS = [
  { id: 'sukriye', x: 19, y: 12, name: 'Şükriye Nine', sub: 'çay ocağı · knew Nermin', where: 'at the tea stand under the big plane tree, halfway along the coast road',
    look: { scarf: '#7a4f9a', shirt: '#3a6f5a', apron: '#efe6d2', pants: '#4a4a55', skin: '#e2a87f' },
    role: 'Şükriye Nine, 82, keeps the little çay ocağı under the plane tree on the coast road, as her mother did before her; slow, sharp-eyed and funny, she has watched the whole valley walk past for seventy years; speaks sen and calls the learner "kuzum" or "yavrum"; says "Otur, otur", "Tavşan kanı!", "Yol uzun, çay sıcak"; talks about tea, the road, the weather and who walked by today; she and Nermin were girls together: Nermin walked this road every morning to the middle school in Limanlı, stopped for a glass of tea and wrote words in her notebook' },
  { id: 'davut', x: 26, y: 10, name: 'Çoban Davut', sub: 'shepherd · çoban', where: 'with his goats on the slope above the road, past the çeşme',
    look: { cap: '#4a3a2a', hair: '#cfcfd4', shirt: '#6b5a44', pants: '#3a3a44', skin: '#c98d66', stache: '#cfcfd4' },
    role: 'Davut, 66, the shepherd whose black goats graze the slope above the coast road and block Erol’s dolmuş every morning; a man of very few words, dry and kind; speaks sen and calls the learner "evlat"; says "Hı.", "Olur.", "Keçi bu, ne yaparsın"; talks about his goats, the hills, the weather, cheese and his granddaughter Elif; knows Nermin only as the lady from Çamlıköy who waved at his father’s goats from the road' },
  { id: 'lena', x: 36, y: 12, name: 'Lena', sub: 'turist · lost', where: 'on the road just before the bend up to Limanlı, frowning at a paper map',
    look: { hair: '#d9b25a', shirt: '#e0533a', pants: '#3a5a7a', skin: '#f4d0b0', long: 1, pack: '#2f8f6f' },
    role: 'Lena, 26, a backpacker from Hamburg on her first trip to Turkey, walking the coast with a paper map and a phrasebook; cheerful, a little lost, brave about speaking; speaks slow, simple, careful Turkish with siz (sen once you are friends) and sometimes searches for a word; says "Pardon…", "Bir dakika…", "Doğru mu?"; talks about her trip, her map, Turkish food and how hard (and how fun) Turkish is; she is a learner like the player and is happy to meet one; knows nothing about Nermin' },
  { id: 'ismail', x: 27, y: 17, name: 'İsmail Dayı', sub: 'fisherman at the cove', where: 'down in the little cove below the road, fishing off the rocks', stay: 1,
    look: { cap: '#2f4a6b', hair: '#d9d9de', shirt: '#e9e2cf', pants: '#4a5a6a', skin: '#c98d66', stache: '#d9d9de' },
    role: 'İsmail Dayı, 70, a retired harbor worker from Limanlı who fishes from the rocks of the little cove every day and rarely catches anything; calm, patient and a bit of a philosopher; speaks sen and calls the learner "evladım"; says "Sabır", "Deniz ne verirse", "Rast gele"; talks about the sea, fish, the wind and forty years at the Limanlı harbor; knows Nermin only from what Şükriye tells everyone: the storyteller walked this road to school as a girl' },
  { id: 'elif', x: 11, y: 12, name: 'Elif', sub: 'kid · sells figs', where: 'by the bus stop at the start of the coast road, with a basket of figs',
    look: { hair: '#3a2418', shirt: '#f1c40f', pants: '#7a4f9a', skin: '#e9b896', kid: 1, long: 1 },
    role: 'Elif, 9, Davut’s granddaughter, who sells figs from a basket at the bus stop on the coast road; bossy, quick and very good at counting money; speaks sen in short kid sentences and calls the learner "abi" (a man) or "abla" (a woman); says "İncir! Taze incir!", "Tanesi beş lira!", "Bal gibi!"; talks about figs, numbers, her grandfather’s goats and Ali from Çamlıköy, who she says cheats at football; knows Nermin only as "the old lady from the stories"; never formal' },
];
RNPCS.forEach(n => { NPC[n.id] = n; });

/* ---------- quests on the road (side: none of them blocks Limanlı) ---------- */
const RQ = [
  { id: 'rq1', map: 'road', side: 1, npc: 'sukriye', after: ['q3'], lv: 1, xp: 100, title: 'Yol çayı', goal: 'Have a tea at Şükriye Nine’s stand and ask her how far Limanlı is.',
    success: 'the learner ordered or accepted a tea AND asked how far Limanlı is or how long the walk takes (e.g. uzak mı / ne kadar sürer / kaç dakika)',
    open: ['Gel kuzum, otur. Yorgunsun. Çay içer misin?', 'Come, dear, sit down. You look tired. Will you have a tea?'],
    opts: [['Evet, bir çay lütfen. Limanlı buradan uzak mı?', 'Yes, a tea please. Is Limanlı far from here?', 1], ['Hayır, yorgun değilim.', 'No, I’m not tired.', 0], ['Çay sıcak.', 'The tea is hot.', 0]],
    win: ['Uzak değil, yürüyerek yarım saat. Nermin de bu yoldan okula yürürdü. Al, bu onun.', 'Not far, half an hour on foot. Nermin used to walk this road to school. Here, this is hers.'],
    nudge: ['Çayın geliyor. Bir şey sormak ister misin?', 'Your tea’s coming. Anything you want to ask me?'],
    learn: [['Buradan uzak mı?', 'Is it far from here?'], ['Yürüyerek ne kadar sürer?', 'How long is it on foot?'], ['Yürüyerek yarım saat.', 'Half an hour on foot.']], words: ['yol'] },
  { id: 'rq2', map: 'road', side: 1, npc: 'lena', after: ['q4'], lv: 2, xp: 110, title: 'Ne tarafta?', goal: 'Lena is lost. Tell her how to get to Limanlı: straight on, then left at the bend.',
    success: 'the learner gave directions to Limanlı with at least one direction word (düz, sağ, sol, dön, ileride, viraj) or a time or distance',
    open: ['Pardon… Limanlı ne tarafta? Galiba kayboldum.', 'Excuse me… Which way is Limanlı? I think I’m lost.'],
    opts: [['Düz gidin, sonra sola dönün. Yirmi dakika.', 'Go straight on, then turn left. Twenty minutes.', 1], ['Ben de turistim.', 'I’m a tourist too.', 0], ['Limanlı çok güzel.', 'Limanlı is lovely.', 0]],
    win: ['Düz, sonra sol. Tamam! Çok teşekkür ederim. Türkçeniz çok güzel!', 'Straight, then left. Got it! Thank you so much. Your Turkish is really good!'],
    nudge: ['Sağ mı, sol mu? Düz mü gideyim?', 'Right or left? Should I go straight?'],
    learn: [['Düz gidin.', 'Go straight on.'], ['Sola dönün.', 'Turn left.'], ['Ne tarafta?', 'Which way is it?']], words: ['harita'] },
  { id: 'rq3', map: 'road', side: 1, npc: 'davut', after: ['q8'], lv: 2, xp: 120, title: 'Beyaz keçi', goal: 'Davut’s white goat ran off. You saw her up on the hill, by the bench. Tell him where she is.',
    success: 'the learner said where the goat is (e.g. tepede, bankın yanında, kayaların yanında); any place on the coast road is fine',
    open: ['Beyaz keçim yine kaçtı. Sen gördün mü?', 'My white goat ran off again. Have you seen her?'],
    opts: [['Evet, tepede gördüm. Bankın yanında.', 'Yes, I saw her on the hill. Next to the bench.', 1], ['Keçiler çok güzel.', 'The goats are lovely.', 0], ['Hayır, keçi sevmem.', 'No, I don’t like goats.', 0]],
    win: ['Tepede mi? Hep oraya kaçar. Manzarayı sever, benim gibi. Sağ ol, evlat.', 'On the hill? She always runs off up there. She loves the view, like me. Thanks, kid.'],
    nudge: ['Hı. Nerede gördün? Tepede mi, koyda mı?', 'Hm. Where did you see her? On the hill, or down at the cove?'],
    learn: [['Tepede gördüm.', 'I saw her on the hill.'], ['Bankın yanında.', 'Next to the bench.'], ['Gördün mü?', 'Did you see?']], words: ['tepe'] },
];
QUESTS.push(...RQ); RQ.forEach(q => { QMAP[q.id] = q; });
/* the hidden page on the hill isn't a quest; this entry only tells the book which chapter it belongs to */
QMAP.rsec = { id: 'rsec', map: 'road', side: 1, title: 'Tepeden' };

/* ---------- lesson pieces: what YOU will say, taught by other people on the road (road.js teaches them) ---------- */
{
  const P = (tr, en, hooks) => ({ tr, en, by: Object.keys(hooks), hook: hooks });
  Object.assign(PIECES, {
    rq1: [
      P('Bir çay, lütfen.', 'A tea, please.', {
        elif: ['Şükriye Nine’nin çayı çok güzel! De ki:', 'Şükriye Nine’s tea is the best! Say:'],
        davut: ['Çay iç, dinlen. Şöyle iste:', 'Have a tea, rest. Ask like this:'] }),
      P('Limanlı buradan uzak mı?', 'Is Limanlı far from here?', {
        ismail: ['Yol mu soracaksın? Şöyle sor:', 'Asking about the road? Ask like this:'],
        lena: ['Ben de bunu sordum! Şöyle:', 'I asked that too! Like this:'] }),
      P('Yürüyerek ne kadar sürer?', 'How long is it on foot?', {
        elif: ['Ben koşarak gidiyorum! Sen sor:', 'I run there! You ask:'],
        ismail: ['Yaya mısın? Şunu da sor:', 'On foot? Ask this too:'] }),
    ],
    rq2: [
      P('Düz gidin.', 'Go straight on.', {
        davut: ['Yol tarif etmek kolay. Bak:', 'Giving directions is easy. Look:'],
        sukriye: ['Turistlere hep böyle derim:', 'I always tell tourists this:'] }),
      P('Sonra sola dönün.', 'Then turn left.', {
        sukriye: ['Viraja gelince sol. Şöyle de:', 'At the bend it’s left. Say:'],
        elif: ['Sol bu taraf! Şöyle de:', 'Left is this way! Say:'] }),
      P('Yirmi dakika.', 'Twenty minutes.', {
        ismail: ['Limanlı yirmi dakika. Söyle ona:', 'Limanlı is twenty minutes. Tell her:'],
        elif: ['Ben on dakikada koşarım! Ama de ki:', 'I run it in ten! But say:'] }),
    ],
    rq3: [
      P('Gördüm!', 'I saw her!', {
        elif: ['Dedem keçisini arıyor! De ki:', 'Grandpa’s looking for his goat! Say:'],
        ismail: ['Davut yine keçi arıyor. Şöyle de:', 'Davut’s looking for a goat again. Say:'] }),
      P('Tepede.', 'On the hill.', {
        sukriye: ['O keçi hep tepeye kaçar. De ki:', 'That goat always runs up the hill. Say:'],
        lena: ['Tepede beyaz bir keçi var! Çobana deyin:', 'There’s a white goat on the hill! Tell the shepherd:'] }),
      P('Bankın yanında.', 'Next to the bench.', {
        lena: ['Tepede bir bank var. Şöyle deyin:', 'There’s a bench on the hill. Say:'],
        elif: ['Tepedeki bankı biliyor musun? De ki:', 'Know the bench on the hill? Say:'] }),
    ],
  });
}

/* ---------- why each quest matters (book.js shows these when the quest is offered) ---------- */
Object.assign(QUEST_WHY, {
  rq1: { need: ['Yol uzun, sen yorgunsun. Şükriye Nine’nin çay ocağı tam yolun ortasında.', 'The road is long and you’re tired. Şükriye Nine’s tea stand is right at the halfway point.'],
    why: ['Şükriye Nine yoldan geçen herkesi tanır. Nermin’i de tanırdı.', 'Şükriye Nine knows everyone who walks this road. She knew Nermin too.'],
    change: ['Bir çay içersin, yol kısalır.', 'You have a tea, and the road gets shorter.'] },
  rq2: { need: ['Lena kayboldu. Haritası var ama tabelaları okuyamıyor.', 'Lena is lost. She has a map, but she can’t read the signs.'],
    why: ['Sen bu yolu biliyorsun. Limanlı ileride, virajdan sonra.', 'You know this road. Limanlı is up ahead, past the bend.'],
    change: ['Lena yolunu bulur. Sen de ilk kez birine yol tarif edersin.', 'Lena finds her way. And for the first time, you give someone directions.'] },
  rq3: { need: ['Davut’un beyaz keçisi yine kaçtı. Sürü onsuz gitmiyor.', 'Davut’s white goat ran off again. The herd won’t move without her.'],
    why: ['Davut yaşlı, tepe yüksek. Senin gözlerin genç.', 'Davut is old and the hill is high. Your eyes are young.'],
    change: ['Keçi eve döner. Yarın Erol’un dolmuşu da yolu açık bulur!', 'The goat goes home. And tomorrow Erol’s dolmuş finds the road clear!'] },
});

/* ---------- Nermin's pages on the road ---------- */
Object.assign(PAGES, {
  rq1: {
    by: 'sukriye', found: ['Fırtınadan sonra çınarın dalındaydı. Yazısını hemen tanıdım, kuzum.', 'After the storm it was caught in the plane tree. I knew her writing at once, dear.'],
    title: ['Okul yolu', 'The road to school'],
    lines: [
      ['Okulum Limanlı’da. Her sabah bu yoldan yürüyorum. Bir saat sürüyor.', 'My school is in Limanlı. Every morning I walk this road. It takes an hour.'],
      ['Yolun ortasında bir çınar var. Altında Şükriye’nin annesi çay satıyor.', 'Halfway there’s a plane tree. Under it, Şükriye’s mother sells tea.'],
      ['Şükriye bana çay veriyor, ben ona kelime veriyorum: rüzgâr, dalga, yol.', 'Şükriye gives me tea, and I give her words: wind, wave, road.'],
      ['O gülüyor: “Kelime içilmez ki!” Ama yol kısalıyor.', 'She laughs: “You can’t drink words!” But the road gets shorter.'],
    ],
  },
  rsec: {
    title: ['Tepeden', 'From the hill'],
    lines: [
      ['Bugün okula gitmedim. Tepeye çıktım. Kimseye söyleme!', 'I didn’t go to school today. I climbed the hill. Don’t tell anyone!'],
      ['Buradan her şey görünüyor: köyüm, yol, Limanlı, deniz.', 'From up here you can see everything: my village, the road, Limanlı, the sea.'],
      ['Denizin bittiği yere “ufuk” diyorlar. Bir gün oraya gideceğim.', 'Where the sea ends, they call it the “horizon”. One day I’ll go there.'],
      ['Ama her yaz bu tepeye döneceğim. Söz.', 'But every summer I’ll come back to this hill. Promise.'],
    ],
  },
});
CANON.push('As a girl Nermin walked the coast road every morning to the middle school in Limanlı. Halfway, under a big plane tree, Şükriye’s mother sold tea; Şükriye (now 82) was her friend and still keeps the tea stand.');
Object.assign(EPILOGUE.lines, {
  sukriye: ['Otur {ad}, kuzum. Çayın tavşan kanı, tam senin için. Yol uzun, çay sıcak.', 'Sit, {ad}, dear. Your tea is just the right colour, just for you. The road is long, the tea is hot.'],
  davut: ['Hı. {ad}. Beyaz keçi seni sordu.', 'Hm. {ad}. The white goat was asking about you.'],
  lena: ['{ad}! Bak, artık rüyalarım da Türkçe!', '{ad}! Guess what, now I even dream in Turkish!'],
  ismail: ['Otur şu taşa, {ad}. Balık yok ama sohbet var.', 'Sit on that rock, {ad}. No fish, but there’s a chat.'],
  elif: ['{ad} {abi}! Sana en güzel inciri ayırdım. Bedava! Bu seferlik.', '{ad}! I saved you the best fig. Free! Just this once.'],
});

/* ---------- register and what they know (AI prompt) ---------- */
Object.assign(NPCX, {
  sukriye: { reg: 'sen', knows: 'You and Nermin were girls together. She walked this coast road every morning to the middle school in Limanlı, stopped at your mother’s tea stand under the plane tree, drank one glass of tea and wrote words in her notebook. After she moved to Istanbul you saw her in the summers. After the storm you found one of her pages in the plane tree.' },
  davut: { reg: 'sen', knows: 'Only that she was the storyteller from Çamlıköy who waved at your father’s goats from the road.' },
  lena: { reg: 'siz→sen', knows: 'Nothing. You have never heard of her.' },
  ismail: { reg: 'sen', knows: 'Only what Şükriye tells everyone: the storyteller walked this road to school as a girl.' },
  elif: { reg: 'sen', knows: 'Only that she was “the old lady from the stories” in Çamlıköy.' },
});

/* ---------- per-character lines ---------- */
Object.assign(VLINES, {
  sukriye: { busy: ['Kuzum, çaylar demleniyor. Sonra gel, olur mu?', 'Dear, the tea is brewing. Come back in a bit, all right?'], bye: ['Yolun açık olsun, kuzum!', 'Safe travels, dear!'],
    gate: ['Önce biraz dinlen, sonra konuşuruz.', 'Rest a little first, then we’ll talk.'], meet: ['Gel, otur kuzum. Seni bir tanıyayım.', 'Come, sit down, dear. Let me get to know you.'], point: ['Onu {kim} bilir. Bir sor, kuzum.', '{kim} would know that. Go ask, dear.'] },
  davut: { busy: ['Keçiler kaçıyor. Sonra, evlat.', 'The goats are getting away. Later, kid.'], bye: ['Hadi, yolun açık olsun.', 'Go on, safe travels.'],
    gate: ['Daha erken, evlat.', 'Too soon, kid.'], meet: ['Hı. Sen kimsin?', 'Hm. Who are you?'], point: ['Bilmem. {kim} bilir.', 'Don’t know. {kim} would.'] },
  lena: { busy: ['Pardon, haritama bakıyorum. Sonra konuşalım mı?', 'Sorry, I’m looking at my map. Can we talk later?'], bye: ['Görüşürüz! İyi yolculuklar!', 'See you! Have a good trip!'],
    gate: ['Bir dakika… Sonra, lütfen.', 'One moment… Later, please.'], meet: ['Merhaba! Ben de burada yeniyim. Siz kimsiniz?', 'Hello! I’m new here too. Who are you?'], point: ['Bilmiyorum, ama {kim} biliyor galiba.', 'I don’t know, but I think {kim} does.'] },
  ismail: { busy: ['Şşş… Balık geliyor. Sonra, evladım.', 'Shh… a fish is coming. Later, dear.'], bye: ['Güle güle, evladım. Yine gel.', 'Bye, dear. Come again.'],
    gate: ['Acele etme. Deniz bekler.', 'No hurry. The sea will wait.'], meet: ['Hoş geldin, evladım. Otur şu taşa.', 'Welcome, dear. Sit on that rock.'], point: ['Onu {kim} bilir, evladım.', '{kim} would know that, dear.'] },
  elif: { busy: ['{abi}, müşteri var! Sonra gel!', 'Hey, I’ve got a customer! Come back later!'], bye: ['Görüşürüz! İncir lazım olursa buradayım!', 'See you! If you need figs, I’m here!'],
    gate: ['Daha olmaz! Sonra!', 'Not yet! Later!'], meet: ['Merhaba! Sen kimsin? İncir ister misin?', 'Hi! Who are you? Want a fig?'], point: ['Onu {kim} bilir! Hadi, sor!', '{kim} knows that! Go on, ask!'] },
});

/* ---------- quick reactions: ≥4 moments each, from their own life; distractors are real formulas that are wrong HERE ---------- */
Object.assign(ENCPOOL, {
  sukriye: [
    { sit: 'Şükriye Nine pours you a glass of tea, deep red like rabbit’s blood.', line: ['Buyur kuzum, taze demledim.', 'Here you go, dear, I just brewed it.'], opts: ['Eline sağlık!', 'Geçmiş olsun.', 'Hayırlı olsun!'], gloss: 'Thanks, that’s lovely (lit. health to your hand)', tip: 'Tea someone brewed for you: “Eline sağlık.”' },
    { sit: 'Şükriye Nine carries a heavy tray of glasses to the tables.', line: ['Of, bu tepsi çok ağır!', 'Phew, this tray is so heavy!'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for anyone working right now.' },
    { sit: 'The smoke from her little stove makes Şükriye Nine sneeze.', line: ['Hapşu! Bu duman…', 'Achoo! This smoke…'], opts: ['Çok yaşa!', 'Kolay gelsin!', 'Geçmiş olsun.'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze: “Çok yaşa!” She’ll answer “Sen de gör!”' },
    { sit: 'Şükriye Nine finally sits down with a glass of her own.', line: ['Ben de bir çay içeyim artık.', 'Time I had a tea myself.'], opts: ['Afiyet olsun!', 'Eline sağlık!', 'Hoş bulduk!'], gloss: 'Enjoy!', tip: '“Afiyet olsun” is for someone eating or drinking.' },
    { sit: 'You arrive at the tea stand, dusty from the road.', line: ['Hoş geldin kuzum! Otur, otur.', 'Welcome, dear! Sit, sit.'], opts: ['Hoş bulduk!', 'Hoş geldin!', 'Rica ederim.'], gloss: 'Glad to be here!', tip: 'The answer to “Hoş geldin” is always “Hoş bulduk.”', once: 1 },
  ],
  davut: [
    { sit: 'A goat is chewing the corner of Davut’s newspaper.', line: ['Yine gazetemi yedi!', 'She ate my newspaper again!'], opts: ['Boş ver!', 'Eline sağlık!', 'Hayırlı olsun!'], gloss: 'Never mind!', tip: '“Boş ver”: let it go, never mind.' },
    { sit: 'A baby goat was born this morning. Davut shows her to you, beaming.', line: ['Bak, bu sabah doğdu!', 'Look, she was born this morning!'], opts: ['Maşallah! Çok tatlı.', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'How wonderful! She’s so sweet.', tip: '“Maşallah” admires something lovely without jinxing it.' },
    { sit: 'Davut is driving the goats up the slope in the midday heat.', line: ['Hadi, hadi! Yukarı!', 'Come on, come on! Up you go!'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Hoş bulduk!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for anyone hard at work.' },
    { sit: 'Davut twisted his ankle on a stone yesterday.', line: ['Dün ayağım burkuldu.', 'I twisted my ankle yesterday.'], opts: ['Geçmiş olsun!', 'Kolay gelsin!', 'Maşallah!'], gloss: 'I hope it gets better soon!', tip: '“Geçmiş olsun” (may it pass) is for illness or a small accident.', once: 1 },
    { sit: 'Behind the goats, Erol’s dolmuş is honking and honking.', line: ['Erol yine korna çalıyor!', 'Erol is honking again!'], opts: ['Sabır, sabır…', 'Afiyet olsun!', 'Çok yaşa!'], gloss: 'Patience, patience…', tip: '“Sabır” means patience. People often say it twice.' },
  ],
  lena: [
    { sit: 'Lena proudly tells you she ordered her first tea in Turkish.', line: ['İlk kez Türkçe çay söyledim!', 'I ordered tea in Turkish for the first time!'], opts: ['Helal olsun!', 'Geçmiş olsun.', 'Hoş bulduk!'], gloss: 'Well done, respect!', tip: '“Helal olsun”: respect, you earned it.' },
    { sit: 'The olive pollen makes Lena sneeze.', line: ['Hapşu! Pardon!', 'Achoo! Sorry!'], opts: ['Çok yaşayın!', 'Kolay gelsin!', 'Afiyet olsun!'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze: “Çok yaşa(yın)!” — with siz, “yaşayın”.' },
    { sit: 'The strap of Lena’s backpack has just snapped.', line: ['Ah, çantam koptu!', 'Oh no, my bag strap broke!'], opts: ['Geçmiş olsun!', 'Maşallah!', 'Hayırlı olsun!'], gloss: 'Oh no, sorry about that!', tip: '“Geçmiş olsun” is for any small mishap.' },
    { sit: 'Lena is eating a fig she bought from Elif.', line: ['Mmm, incir çok tatlı!', 'Mmm, the fig is so sweet!'], opts: ['Afiyet olsun!', 'Eline sağlık!', 'Kolay gelsin!'], gloss: 'Enjoy!', tip: '“Afiyet olsun” to someone eating. “Eline sağlık” is for whoever made the food.' },
    { sit: 'Lena reads an email and gasps: she got the job she wanted back home.', line: ['Yeni işi aldım!', 'I got the new job!'], opts: ['Hayırlı olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Congratulations! (may it bring luck)', tip: '“Hayırlı olsun” greets anything new: a job, a home.', once: 1 },
  ],
  ismail: [
    { sit: 'İsmail Dayı casts his line into the cove.', line: ['Bakalım bugün ne çıkacak.', 'Let’s see what bites today.'], opts: ['Rast gele!', 'Afiyet olsun!', 'Geçmiş olsun.'], gloss: 'Good luck! (said to people fishing)', tip: 'To anyone fishing, say “Rast gele!”' },
    { sit: 'İsmail Dayı unwraps his lunch on a rock: bread, cheese, tomatoes.', line: ['Gel, beraber yiyelim.', 'Come, let’s eat together.'], opts: ['Afiyet olsun!', 'Kolay gelsin!', 'Çok yaşa!'], gloss: 'Enjoy your meal!', tip: '“Afiyet olsun” to someone about to eat.' },
    { sit: 'İsmail Dayı is mending his net in the sun.', line: ['Bu ağ hep yırtılıyor.', 'This net keeps tearing.'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Hayırlı olsun!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for anyone working right now.' },
    { sit: 'İsmail Dayı gets a hook caught in his thumb.', line: ['Ah, parmağım!', 'Ow, my thumb!'], opts: ['Geçmiş olsun!', 'Rast gele!', 'Maşallah!'], gloss: 'Ouch, I hope it’s okay!', tip: '“Geçmiş olsun” is for any small accident.' },
  ],
  elif: [
    { sit: 'Elif shows you a basket full to the brim.', line: ['Bak, otuz incir topladım!', 'Look, I picked thirty figs!'], opts: ['Maşallah!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Wow, well done!', tip: '“Maşallah” admires something, especially a child’s work.' },
    { sit: 'Elif presses a fig into your hand.', line: ['Al, bu senin. Bedava!', 'Here, this one’s yours. Free!'], opts: ['Çok naziksin, sağ ol!', 'Eline sağlık!', 'Kolay gelsin!'], gloss: 'That’s very kind, thanks!', tip: 'For a small gift: “Çok naziksin.” “Eline sağlık” is for something someone made.' },
    { sit: 'Elif fell off the wall and scraped her knee.', line: ['Dizim kanadı…', 'My knee is bleeding…'], opts: ['Geçmiş olsun!', 'Maşallah!', 'Afiyet olsun!'], gloss: 'Oh no, I hope it gets better!', tip: '“Geçmiş olsun” is for any small accident.' },
    { sit: 'Elif bites into a fig that was too soft to sell.', line: ['Bu çok yumuşak. Bunu ben yerim!', 'This one’s too soft. I’ll eat it!'], opts: ['Afiyet olsun!', 'Kolay gelsin!', 'Hoş bulduk!'], gloss: 'Enjoy!', tip: '“Afiyet olsun” to someone eating.' },
  ],
});
Object.assign(ENCW, { sukriye: 'çınar', davut: 'çoban', lena: 'turist', ismail: 'olta', elif: 'incir' });

/* ---------- words of the day from their own lives ---------- */
{
  const T = (tr, en, h, he) => ({ tr, en, hook: [h, he] });
  Object.assign(TRADE, {
    sukriye: [
      T('Tavşan kanı', 'just right (tea the colour of rabbit’s blood)', 'Çayın en güzel rengi:', 'The best colour for tea:'),
      T('Açık mı, demli mi?', 'Light or strong?', 'Çay verirken hep sorarım:', 'I always ask this when I pour:'),
      T('ince belli bardak', 'the tulip-shaped tea glass (lit. thin-waisted)', 'Çay bunda içilir:', 'Tea is drunk from this:'),
      T('Yol uzun, çay sıcak.', 'The road is long, the tea is hot.', 'Annem hep derdi:', 'My mother always said:'),
    ],
    davut: [
      T('sürü', 'herd, flock', 'Bunların hepsi benim:', 'All of these are mine:'),
      T('oğlak', 'kid (a baby goat)', 'Bak, bu daha bebek:', 'Look, this one’s still a baby:'),
      T('otlak', 'pasture', 'Keçiler burada yer:', 'The goats eat here:'),
      T('keçi gibi inatçı', 'stubborn as a goat', 'Benim keçiler gibi:', 'Like my goats:'),
    ],
    lena: [
      T('Kayboldum.', 'I’m lost.', 'İlk öğrendiğim cümle bu:', 'The first sentence I learned:'),
      T('harita', 'map', 'Bu benim en iyi arkadaşım:', 'This is my best friend:'),
      T('Tabelada ne yazıyor?', 'What does the sign say?', 'Ben bunu hep soruyorum:', 'I ask this all the time:'),
      T('sırt çantası', 'backpack', 'Çok ağır! Adı da uzun:', 'So heavy! Long name, too:'),
    ],
    ismail: [
      T('Rast gele!', 'Good luck! (said to people fishing)', 'Balıkçıya hep bunu de:', 'Always say this to someone fishing:'),
      T('olta', 'fishing rod', 'Benim tek arkadaşım:', 'My only friend:'),
      T('yem', 'bait', 'Balık bunu sever:', 'The fish love this:'),
      T('Deniz ne verirse.', 'Whatever the sea gives.', 'Benim felsefem bu:', 'That’s my philosophy:'),
    ],
    elif: [
      T('incir', 'fig', 'En güzel meyve bu!', 'This is the best fruit!'),
      T('Tanesi beş lira!', 'Five lira each!', 'Ben hep böyle bağırırım:', 'I always shout this:'),
      T('Bal gibi!', 'Sweet as honey!', 'İncirlerim böyle:', 'My figs are like this:'),
      T('Kaç tane?', 'How many?', 'Müşteriye bunu sorarım:', 'I ask customers this:'),
    ],
  });
}

/* ---------- ambient lines (rotating pools, like the village; story_engine turns .pool into a getter) ---------- */
{
  const amb = (tr, en, pool) => Object.assign([tr, en], { pool });
  Object.assign(AMB, {
    sukriye: amb('Otur kuzum, bir çay iç. Yol uzun.', 'Sit, dear, have a tea. The road is long.', [
      { tr: 'Günaydın kuzum! Çay yeni demlendi.', en: 'Morning, dear! The tea’s just brewed.', time: 'morning' },
      { tr: 'Bugün yoldan kimler geçti, bir bilsen!', en: 'If you knew who walked past today!' },
      { tr: 'Akşam deniz pembe olur. Buradan izle.', en: 'In the evening the sea turns pink. Watch it from here.', time: 'evening' },
      { tr: 'Nermin’in sayfasını okudun mu? Yazısı hep güzeldi.', en: 'Have you read Nermin’s page? Her handwriting was always lovely.', after: 'rq1' }]),
    davut: amb('Hı. Keçilere dikkat et.', 'Hm. Mind the goats.', [
      { tr: 'Erol yine korna çaldı. Keçiler sağır değil ki!', en: 'Erol honked again. The goats aren’t deaf, you know!' },
      { tr: 'Tepedeki bankta oturdun mu? Herkes orada bir şey bulur.', en: 'Have you sat on the bench up on the hill? Everyone finds something up there.' },
      { tr: 'Sabah erken çıkarız. Keçi beklemez.', en: 'We head out early. Goats don’t wait.', time: 'morning' },
      { tr: 'Beyaz keçi evde. Sağ ol, evlat.', en: 'The white goat’s home. Thanks, kid.', after: 'rq3' }]),
    lena: amb('Türkçe zor ama çok güzel, değil mi?', 'Turkish is hard, but it’s so beautiful, isn’t it?', [
      { tr: 'Bu yol harika! Deniz çok mavi.', en: 'This road is amazing! The sea is so blue.' },
      { tr: 'Dün “teşekkürler” yerine “tebrikler” dedim. Ayıp oldu!', en: 'Yesterday I said “congratulations” instead of “thanks”. So embarrassing!' },
      { tr: 'Limanlı’ya gitmeden önce manzarayı çiziyorum.', en: 'Before I go on to Limanlı, I’m drawing the view.', after: 'rq2' }]),
    ismail: amb('Deniz bugün sakin. Balık da sakin.', 'The sea’s calm today. So are the fish.', [
      { tr: 'Koyun köşesinde bazen bir şey parlıyor. Gördün mü?', en: 'Sometimes something glows in the corner of the cove. Have you seen it?' },
      { tr: 'Kırk yıl limanda çalıştım. Şimdi sadece balık tutuyorum.', en: 'I worked forty years at the harbor. Now I just fish.' },
      { tr: 'Sabah balığı en iyisidir.', en: 'Morning fish is the best fish.', time: 'morning' }]),
    elif: amb('İncir! Taze incir! Tanesi beş lira!', 'Figs! Fresh figs! Five lira each!', [
      { tr: 'Dedem keçilerle yukarıda. Ben de burada çalışıyorum!', en: 'Grandpa’s up the hill with the goats. I’m working down here!' },
      { tr: 'Ali’yi tanıyor musun? Futbolda hep hile yapıyor!', en: 'Do you know Ali? He always cheats at football!' },
      { tr: 'Dolmuş yine geç! Erol Abi hep geç kalır.', en: 'The dolmuş is late again! Erol is always late.' }]),
  });
}
Object.assign(REST, { sukriye: ['Bir çay iç', 'Have a tea', 2], elif: ['Bir incir ye', 'Eat a fig', 1] });
Object.assign(IDIOMS, {
  sukriye: ['Gülü seven dikenine katlanır.', 'Whoever loves the rose puts up with its thorns.', 'If you love something, you accept the hard parts too.'],
  davut: ['Sürüden ayrılanı kurt kapar.', 'The wolf catches the one that leaves the flock.', 'Stay close to your people.'],
  lena: ['Sora sora Bağdat bulunur.', 'By asking and asking, you find Baghdad.', 'Keep asking and you’ll get anywhere.'],
  ismail: ['Sabır acıdır, meyvesi tatlıdır.', 'Patience is bitter, but its fruit is sweet.', 'Waiting is hard, but it pays off.'],
  elif: ['Bugünün işini yarına bırakma.', 'Don’t leave today’s work for tomorrow.', 'Do it now.'],
});
Object.assign(MYCHATS, {
  sukriye: ['Ask how she brews her tea', 'Ask what the road was like when she was young', 'Tell her about the road you walked today'],
  davut: ['Ask how many goats he has', 'Ask what the goats eat on the hill', 'Tell him about an animal you like'],
  lena: ['Ask where she is from and where she is going', 'Ask which Turkish word she likes best', 'Tell her how you are learning Turkish'],
  ismail: ['Ask what he caught today', 'Ask about his years at the harbor', 'Tell him about the sea or a lake near your home'],
  elif: ['Ask how many figs she sold today', 'Ask what she wants to be when she grows up', 'Tell her which fruit you like best'],
});
Object.assign(NPC_VOICE, { sukriye: 'Gacrux', davut: 'Orus', lena: 'Autonoe', ismail: 'Charon', elif: 'Despina' });
Object.assign(MORNWHO, { road: 'sukriye' });
Object.assign(MORNLINE, { sukriye: ['Günaydın{n}! Çay hazır, kuzum.', 'Good morning{n}! The tea’s ready, dear.'] });

/* ---------- lines the road engine (road.js) uses ---------- */
const ROAD_TXT = {
  erolWalk: ['Sahil yolu doğuda, arıların oradan. Yürü kardeşim, çok güzel!', 'The coast road starts to the east, past the beehives. Walk it, mate. It’s beautiful!'],
  busFull: ['Dolmuş bugün dolu, kardeşim! Sahil yolundan yürü. Çantan bende.', 'The dolmuş is full today, mate! Walk the coast road. I’ve got your bag.'],
  tooEarly: ['Sahil yolu', 'The coast road leads to Limanlı. Say hello to Ayşe Teyze first: she’s expecting you, in the red-roofed house.'],
  notYet: ['Limanlı · henüz değil', 'Limanlı is just ahead. But there’s nothing for you there yet: finish what you came to do in Çamlıköy first. Erol will tell you when.'],
  sign: { cam: ['Çamlıköy ←', 'Çamlıköy, back along the road'], lim: ['Limanlı →', 'Limanlı, one kilometre'], vil: ['Sahil yolu · Limanlı →', 'The coast road to Limanlı'] },
};
STORY.push(
  { id: 'road1', n: 'sukriye', when: () => CURMAP === 'road', pages: [
    ['nar', '<b>Sahil yolu</b> · the coast road. Pines and olive trees on one side, the sea on the other. Goats somewhere up the hill. An hour’s walk to Limanlı, if you don’t stop.'],
    ['nar', 'People walk this road. Talk to them on the way: the tall grass hides words, and the old roads keep old stories.'] ] },
  { id: 'rwalk', n: 'erol2', when: () => CURMAP === 'liman' && !!game().walked, get pages() {
    return game().walkOld
      ? [['n', 'Yürüyerek mi geldin? Helal olsun, kardeşim!', 'You came on foot? Respect, mate!'], ['n', 'Ben olsam dolmuşla gelirdim. Ama manzara güzel, değil mi?', 'I’d have taken the dolmuş. But the view’s lovely, isn’t it?']]
      : [['n', 'Yürüdün mü? Helal! Artık dolmuşla da gidebilirsin, kardeşim.', 'You walked it? Respect! From now on you can ride the dolmuş too, mate.'], ['n', 'Çantanı Zeynep’in pansiyonuna bıraktım. Hadi, git yerleş!', 'I dropped your bag at Zeynep’s pansiyon. Go on, get settled in!'],
        ['nar', 'From now on the dolmuş is <b>fast travel</b>: Erol drives between Çamlıköy and Limanlı whenever you like. The coast road is always there for a walk.']];
  } },
  { id: 'rsec', n: 'sukriye', when: () => CURMAP === 'road' && !!game().rsec, pages: [
    ['nar', 'The top of the hill. Below you: Çamlıköy, the whole coast road, the harbor of Limanlı. Under the old bench, held down by a flat stone: a folded page.'],
    ['nar', '<span class="trl" style="font-size:20px">“Denizin bittiği yere ufuk diyorlar.”</span><br><span class="mute">Where the sea ends, they call it the horizon.</span>'],
    ['nar', 'One word on the page glows: <b>ufuk</b>, the horizon. It slips into your pouch, and the page goes into Nermin’s book.'] ],
    after: () => roadSecretFound() },
);

/* ---------- Limanlı lines that assumed you came by dolmuş: if you walked in, they say so ---------- */
{
  const walkedIn = () => { try { const g = game(); return !!g.walked && !g.walkOld; } catch (e) { return false; } };
  const swap = (obj, key, alt) => { if (!obj || !(key in obj)) return; const v0 = obj[key]; Object.defineProperty(obj, key, { configurable: true, enumerable: true, get: () => walkedIn() ? alt : v0 }); };
  const p = (PIECES.l3 || [])[0];
  if (p && p.tr === 'Dün dolmuşla geldim.') {
    swap(p, 'tr', 'Dün sahil yolundan yürüdüm.'); swap(p, 'en', 'Yesterday I walked the coast road.');
    swap(p.hook, 'erol2', ['Dün yürüdün ya! Şöyle anlat:', 'You walked here yesterday! Tell it like this:']);
  }
  const q = QMAP.l3;
  if (q && q.opts && /dolmuşla/.test(q.opts[0][0])) swap(q.opts, 0, ['Dün sahil yolundan yürüdüm. Sonra pansiyona yerleştim, akşam denize girdim.', 'Yesterday I walked the coast road. Then I checked into the pansiyon, and swam in the evening.', 1]);
  if (q && q.learn && /dolmuşla/.test(q.learn[0][0])) swap(q.learn, 0, ['Dün sahil yolundan yürüdüm.', 'Yesterday I walked the coast road.']);
  const r0 = NPC.erol2.role; if (typeof r0 === 'string') swap(NPC.erol2, 'role', r0.replace('and drove you here himself', 'and took your bag to Limanlı in his dolmuş while you walked the coast road'));
  const x = NPCX.erol2; if (x && typeof x.knows === 'string') swap(x, 'knows', x.knows.replace('He drove you to Limanlı.', 'You walked the coast road to Limanlı; he took your bag in his dolmuş.'));
}
