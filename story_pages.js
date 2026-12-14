/* ================= Nermin's book: the pages, the say-it-yourself moments, quest reasons, the second letter, the epilogue.
   Canon: docs/STORY_BIBLE.md · craft: docs/STORY_DESIGN_RESEARCH.md. Engine that reads this: book.js. Tokens as in story.js.

   PAGES[qid] = { by: npcId, title: [tr, en], lines: [[tr, en], …] }
     One of Nermin's own pages, handed to you when you win main quest qid, by the person who kept it since the storm.
     2–4 short lines in Nermin's voice (warm, wry, a teacher), A1–A2 Turkish that contains the quest's key phrase.
   MOMENTS[id] = { npc, after: qid, open: [tr, en], say: [tr, en], accept: ['variant', …], reply: [tr, en], gift?: qid-of-page }
     One emotional beat per chapter that the PLAYER says in Turkish (typed, or built from word tiles for beginners).
   QUEST_WHY[qid] = { need: [tr, en], why: [tr, en], change: [tr, en] }
     The three-line spine of a quest: who needs it, why you, what changes. Shown when the quest is offered.
   GATE_VOUCH[qid] = { by: npcId, line: [tr, en], hint: [tr, en] }   a person vouches for you instead of a counter.
   LETTER2 = { by: 'selim', pages: [[tr, en], …] }   Nermin's second letter, after the sofra (k9 / k_sofra).
   EPILOGUE = { title: [tr, en], lines: { npcId: [tr, en], … }, close: [tr, en] }   everyone you met says your name.
   CANON = ['fact', …]   short shared facts every AI villager may rely on (and nothing else about Nermin). */
const PAGES = {}, MOMENTS = {}, QUEST_WHY = {}, GATE_VOUCH = {}, CANON = [];
let LETTER2 = null, EPILOGUE = null;

/* Extra field on a page (optional for the engine): found: [tr, en] — the keeper's one hand-off line, ≤ 90 characters,
   saying where they found it after the storm. Where a page is a MOMENTS gift (q3, l6, k9), hand it over after the moment.
   The pages tell Nermin's life in order: village = childhood, summers and the day she left at nineteen; Limanlı = the
   night and the ferry; Kadıköy = arriving, teaching, Selim, fifty years of the market, the sofra. LETTER2 comes after. */

/* ================= PAGES · Chapter 1 · Çamlıköy (A1: present tense, short lines) ================= */
const CAREER_PAGE = {
  title: ['Hayaller', 'Dreams'],
  lines: [
    ['Bu köyde herkesin bir hayali var. Fırında, bakkalda, sahada.', 'Everyone in this village has a dream. At the bakery, at the shop, on the pitch.'],
    ['Benim hayalim küçük: torunum bir gün bu kitabı okuyabilir mi?', 'My dream is a small one: will my grandchild be able to read this book one day?'],
    ['Okuyabilir. Öğrenebilir. Ben ona inanıyorum.', 'They can. They can learn. I believe in them.'],
  ],
};
Object.assign(PAGES, {
  q1: {
    by: 'ayse', found: ['Fırtınadan sonra bahçemde buldum. Bu ilk sayfa, evladım. Onun yazısı.', 'After the storm I found it in my garden. This is the first page, dear. Her handwriting.'],
    title: ['İlk sayfa', 'The first page'],
    lines: [
      ['Benim adım Nermin. Sekiz yaşındayım. Çamlıköy’denim.', 'My name is Nermin. I’m eight. I’m from Çamlıköy.'],
      ['Bu benim kelime defterim. Her gün bir kelime yazıyorum.', 'This is my word notebook. Every day I write one word.'],
      ['Bugünün kelimesi: “Hoş geldin.” Cevabı da çok güzel: “Hoş bulduk.”', 'Today’s word: “Welcome.” Its answer is lovely too: “Glad to be here.”'],
      ['Bir gün biri gelir, ben de ona “Hoş geldin” derim.', 'One day someone will come, and I’ll say “Welcome” to them.'],
    ],
  },
  q2: {
    by: 'mehmet', found: ['Fırının çatısında buldum. Bakın, “fırıncı amca” yazıyor. O benim dedem!', 'I found it on the bakery roof. Look, it says “the baker”. That was my grandfather!'],
    title: ['Sıcak ekmek', 'Warm bread'],
    lines: [
      ['Annem diyor: “Nermin, fırından iki ekmek al.”', 'Mum says: “Nermin, get two loaves from the bakery.”'],
      ['“İki ekmek, lütfen. Ne kadar?” Fırıncı amca gülüyor: “Sana bir de simit!”', '“Two loaves, please. How much?” The baker laughs: “And a simit for you!”'],
      ['Eve iki ekmek götürüyorum. Yani… bir buçuk. Yol uzun, ekmek sıcak.', 'I take two loaves home. Well… one and a half. The road is long, the bread is warm.'],
    ],
  },
  q3: {
    by: 'hasan', found: ['Çay bahçesinde, bir masanın altındaydı. Benden bahsediyor. Oku bakalım!', 'It was under a table in the tea garden. It’s about me. Go on, read it!'],
    title: ['Okul arkadaşım', 'My schoolmate'],
    lines: [
      ['Okulda Hasan yanımda oturuyor. O hep konuşuyor, ben hep yazıyorum.', 'At school Hasan sits next to me. He always talks, I always write.'],
      ['Öğretmen soruyor: “Nermin, Hasan’ı tanıyor musun?” Ben: “Hayır, öğretmenim!”', 'The teacher asks: “Nermin, do you know Hasan?” Me: “No, teacher!”'],
      ['Elli yıl sonra Hasan’ın çay bahçesindeyim. “Bir çay, lütfen.” Hâlâ konuşuyor.', 'Fifty years later I’m at Hasan’s tea garden. “A tea, please.” He’s still talking.'],
    ],
  },
  q4: {
    by: 'ali', found: ['{abi}, bak! Kalenin ağında buldum. Nermin Teyze’nin yazısı bu, biliyorum!', 'Look! I found it in the goal net. That’s Nermin Teyze’s writing, I know it!'],
    title: ['Ne iş yapıyorsun?', 'What do you do?'],
    lines: [
      ['Köyün çocukları soruyor: “Nermin Teyze, ne iş yapıyorsun?”', 'The village kids ask: “Auntie Nermin, what do you do?”'],
      ['“Ben öğretmenim. Bir de kelime topluyorum.” “Kelime mi? Para eder mi?”', '“I’m a teacher. And I collect words.” “Words? Are they worth money?”'],
      ['Etmez. Ama ben çok zenginim.', 'They’re not. But I’m very rich.'],
    ],
  },
  /* the career side quests share one page (you only ever play one of them); each keeper found it somewhere of their own */
  qc_ent: { by: 'huseyin', found: ['Rafların arasında buldum, bir paket çayın arkasında. Sizin olmalı.', 'I found it between the shelves, behind a packet of tea. It must be yours.'], ...CAREER_PAGE },
  qc_mus: { by: 'ali', found: ['Bu da benden doğum günü hediyesi, {abi}! Ağaçta buldum.', 'And this is a birthday present from me! I found it in a tree.'], ...CAREER_PAGE },
  qc_chef: { by: 'mehmet', found: ['Tarifi verdim, bunu da vereyim. Un çuvalının içindeydi. Ayşe’ye söylemeyin!', 'I gave you the recipe, so have this too. It was in a flour sack. Don’t tell Ayşe!'], ...CAREER_PAGE },
  q5: {
    by: 'huseyin', found: ['Fırtınadan sonra dükkânın önündeydi. Nermin Hanım’ın yazısı, değil mi?', 'After the storm it was outside the shop. That’s Nermin Hanım’s writing, isn’t it?'],
    title: ['Bir şey lazım mı?', 'Do you need anything?'],
    lines: [
      ['Hüseyin’in bakkalında her şey var. “Var mı?” diyorsun, “Var tabii!” diyor.', 'Hüseyin’s shop has everything. You say “Have you got…?”, he says “Of course!”'],
      ['Oğlum her pazar arıyor: “Anne, bir şey lazım mı?”', 'My son calls every Sunday: “Mum, do you need anything?”'],
      ['Bana bir şey lazım değil, oğlum. Sen lazımsın. Bir de torunum.', 'I don’t need anything, son. I need you. And my grandchild.'],
    ],
  },
  /* Tarçın's secret (CAT_LINES in story_village.js) pays off here: Nermin named her */
  q6: {
    by: 'kemal', found: ['Teknemde buldum. Tarçın üstünde uyuyordu. Kedi vermedi, zor aldım!', 'Found it in my boat. Tarçın was asleep on it. The cat wouldn’t give it up!'],
    title: ['Tarçın', 'Tarçın'],
    lines: [
      ['Sabah dokuzda iskeledeyim. Turuncu bir kedi peynirimi çalıyor.', 'Nine in the morning, I’m on the dock. A ginger cat is stealing my cheese.'],
      ['Adını Tarçın koyuyorum. Rengi tarçın, huyu biber.', 'I’m naming her Tarçın (cinnamon). Cinnamon coloured, pepper tempered.'],
      ['Yarın saat kaçta gelir? Dokuzda. Hırsızlar hep dakiktir.', 'What time will she come tomorrow? At nine. Thieves are always punctual.'],
    ],
  },
  q7: {
    by: 'muhtar', found: ['Fırtınadan sonra bayrak direğindeydi. Muhtarlıkta sakladım. Buyurun.', 'After the storm it was on the flagpole. I kept it safe at the muhtarlık. Here you are.'],
    title: ['Neden İstanbul?', 'Why Istanbul?'],
    lines: [
      ['On dokuz yaşındayım. Babam soruyor: “Neden İstanbul?”', 'I’m nineteen. My father asks: “Why Istanbul?”'],
      ['“Çünkü okumak istiyorum. Çünkü köy küçük, kelimeler çok.”', '“Because I want to study. Because the village is small and the words are many.”'],
      ['Babam bir hafta konuşmuyor. Sonra bana bir kalem veriyor.', 'My father doesn’t speak for a week. Then he gives me a pen.'],
    ],
  },
  q8: {
    by: 'erol', found: ['Fırtınada dolmuşun camına yapıştı. Sakladım, kardeşim. Al bakalım!', 'In the storm it stuck to the dolmuş windscreen. I kept it, mate. Here you go!'],
    title: ['Tek bilet', 'One ticket'],
    lines: [
      ['“Limanlı’ya bir bilet, lütfen.” Tek gidiş.', '“One ticket to Limanlı, please.” One way.'],
      ['Annem ağlıyor, küçük Selim ağlıyor. Ben ağlamıyorum.', 'Mum is crying, little Selim is crying. I’m not crying.'],
      ['Otobüs kalkıyor. Şimdi ağlıyorum.', 'The bus pulls away. Now I’m crying.'],
    ],
  },
  qf1: {
    by: 'fadime', found: ['Kümeste buldum, kuzum. Tavuklar okudu, bir şey anlamadı!', 'Found it in the hen house, dear. The hens read it and understood nothing!'],
    title: ['Fadime', 'Fadime'],
    lines: [
      ['Fadime ile bahçedeyiz. Ben yazıyorum: yumurta, tavuk, ayran.', 'Fadime and I are in the garden. I write: egg, hen, ayran.'],
      ['Fadime gülüyor: “Yumurtayı yazma, ye!”', 'Fadime laughs: “Don’t write the egg, eat it!”'],
      ['Bir gün biri sorar: “Nermin çocukken nasıl biriydi?” Fadime hemen söyler: “İnatçı!”', 'One day someone will ask: “What was Nermin like as a child?” Fadime will say at once: “Stubborn!”'],
    ],
  },
  qf2: {
    by: 'yusuf', found: ['Şey… bir kovanın üstündeydi. Arılar… ona hiç dokunmadı.', 'Um… it was on top of a hive. The bees… never touched it.'],
    title: ['Bal', 'Honey'],
    lines: [
      ['Arıcının küçük oğlu her yaz bana bal getiriyor. Hiç konuşmuyor.', 'The beekeeper’s little boy brings me honey every summer. He never says a word.'],
      ['Bugün soruyorum: “Hangisi en iyisi?” Kızarıyor. “Kekik balı…” diyor.', 'Today I ask: “Which one is best?” He blushes. “Thyme honey…” he says.'],
      ['Bana ilk kelimesi bu. Hemen yazıyorum.', 'His first word to me. I write it down at once.'],
    ],
  },
});

/* ================= PAGES · Chapter 2 · Limanlı (A2: future, past, -DAn beri, -sA, promises) =================
   Nobody here knew Nermin except Necati. They found a page after the storm and kept it without knowing whose it was. */
const CEM_PAGE = {
  by: 'cem', found: ['Fırtınadan sonra kapımın önündeydi. Yazısı güzel, duvara astım. Al, senin.', 'After the storm it was at my door. Nice handwriting, I hung it on the wall. Here, it’s yours.'],
  title: ['Ne yapacaksın?', 'What will you do?'],
  lines: [
    ['Vapurda bir adam soruyor: “İstanbul’da ne yapacaksın, kızım?”', 'On the ferry a man asks: “What will you do in Istanbul, dear?”'],
    ['“Çocuklar için okuma kitapları yazacağım. Okuyabilen her çocuk biraz daha özgür.”', '“I’ll write reading books for children. Every child who can read is a little freer.”'],
    ['Adam gülüyor. Ben gülmüyorum. Defterime yazıyorum: “Söz.”', 'The man laughs. I don’t. I write in my notebook: “Promise.”'],
  ],
};
Object.assign(PAGES, {
  l1: {
    by: 'zeynep', found: ['Fırtınadan sonra terastaki çamaşır ipindeydi. Kimin, hiç bilmiyordum.', 'After the storm it was on the terrace washing line. I had no idea whose it was.'],
    title: ['Limanlı’da bir gece', 'One night in Limanlı'],
    lines: [
      ['Limanlı’da küçük bir pansiyondayım. Kadın soruyor: “Kaç gece kalacaksın?”', 'I’m in a little pansiyon in Limanlı. The woman asks: “How many nights will you stay?”'],
      ['“Bir gece kalacağım. Yarın vapura bineceğim.” Sesim büyük çıkıyor, kalbim küçük.', '“One night. Tomorrow I’ll take the ferry.” My voice comes out big, my heart small.'],
      ['İstanbul’da okuyacağım, öğretmen olacağım. Bu gece hiç uyumayacağım.', 'In Istanbul I’ll study and become a teacher. Tonight I won’t sleep at all.'],
    ],
  },
  l2: {
    by: 'fatma', found: ['Tezgâhın altındaydı, canım. Biraz balık kokuyor, kusura bakma!', 'It was under my stall, dear. It smells a bit of fish, sorry!'],
    title: ['İlk pazarlık', 'My first haggle'],
    lines: [
      ['Vapur için simit lazım. Simitçi fiyatı söylüyor. Biraz pahalı!', 'I need simit for the ferry. The seller names his price. A bit expensive!'],
      ['“İki tane alacağım. Biraz indirim olur mu?” Adam gülüyor: “Köylü ama akıllı!”', '“I’ll take two. Can you knock a bit off?” He laughs: “A village girl, but a sharp one!”'],
      ['İlk pazarlığım. Kazancım: beş kuruş ve bir gülümseme.', 'My first haggle. My winnings: five kuruş and a smile.'],
    ],
  },
  l3: {
    by: 'burak', found: ['Kanka, bunu iskelede denizden çıkardım. Kuruttum, valla bak, okunuyor!', 'Mate, I fished this out of the sea at the pier. I dried it, look, you can read it!'],
    title: ['Dün', 'Yesterday'],
    lines: [
      ['Dün ne yaptım? Önce annemi öptüm. Sonra otobüse bindim.', 'What did I do yesterday? First I kissed my mother. Then I got on the bus.'],
      ['Sonra çok ağladım. Sonra bir simit yedim. Geçti.', 'Then I cried a lot. Then I ate a simit. It passed.'],
      ['Bugün vapurdayım. Deniz büyük, ben küçüğüm. Defterim yanımda.', 'Today I’m on the ferry. The sea is big, I am small. My notebook is with me.'],
    ],
  },
  l4: {
    by: 'selin', found: ['Fırtınadan sonra eczanenin kapısındaydı. Okudum ve gülümsedim.', 'After the storm it was at the pharmacy door. I read it and smiled.'],
    title: ['Deniz tuttu', 'Seasick'],
    lines: [
      ['Sabahtan beri başım dönüyor. Deniz beni sevmedi galiba.', 'My head’s been spinning since morning. I don’t think the sea likes me.'],
      ['Dün gece hiç uyuyamadım. Bugün hiçbir şey yiyemiyorum. Simit bile!', 'Last night I couldn’t sleep at all. Today I can’t eat a thing. Not even simit!'],
      ['Bir teyze limon veriyor: “Kokla, kızım.” Ne almam lazım? Bir limon ve biraz sabır.', 'An older lady hands me a lemon: “Smell it, dear.” What should I take? A lemon and a little patience.'],
    ],
  },
  l5e: CEM_PAGE, l5m: CEM_PAGE, l5c: CEM_PAGE,
  /* handed over after MOMENTS.limanli; the little boy on the page is Necati */
  l6: {
    by: 'necati', found: ['Fırtınada güverteme düştü. Oku… O küçük çocuk bendim, evlat.', 'It fell on my deck in the storm. Read it… That little boy was me, kid.'],
    title: ['Kaptanın oğlu', 'The captain’s son'],
    lines: [
      ['Kaptanın küçük oğlu yanıma geliyor: “Abla, ne yazıyorsun?”', 'The captain’s little boy comes over: “What are you writing, miss?”'],
      ['“Kelimeler. Sana da bir kelime yazayım mı?” Başını sallıyor. Yazıyorum: “cesaret.”', '“Words. Shall I write one for you?” He nods. I write: “courage.”'],
      ['“İstanbul’u sevmezsen ne yapacaksın?” diye soruyor. “Seveceğim. Söz veriyorum.”', '“What will you do if you don’t like Istanbul?” he asks. “I will like it. I promise.”'],
    ],
  },
});

/* ================= PAGES · Chapter 3 · Kadıköy (A2 at speed → B1) =================
   Ki (k2–k4) Selim sends you round her market · shō (k5–k6) you order for yourself · ten (k6–k8) the twist: Mert,
   Hatice and Nur knew her · ketsu (k9) the sofra, and the page you read aloud. */
Object.assign(PAGES, {
  k1: {
    by: 'selim', found: ['Kenan iskelede buldu, bana getirdi. Senin için sakladım, yeğenim.', 'Kenan found it at the pier and brought it to me. I kept it for you, dear.'],
    title: ['Kadıköy iskelesi', 'Kadıköy pier'],
    lines: [
      ['Önce Limanlı’ya gittim, sonra vapurla geldim. İşte Kadıköy!', 'First I went to Limanlı, then I came by ferry. Here’s Kadıköy!'],
      ['İskelede kimseyi tanımıyorum. Herkes çok hızlı konuşuyor, çok hızlı yürüyor.', 'I don’t know anyone at the pier. Everyone talks fast and walks fast.'],
      ['Bir simitçi “Hoş geldin abla” diyor. Ben “Hoş bulduk” diyorum. Artık buralıyım.', 'A simit seller says “Welcome, miss.” I say “Glad to be here.” Now I belong here.'],
    ],
  },
  k2: {
    by: 'gul', found: ['Fırtınadan sonra domateslerin arasındaydı! Selim Hoca “ablamın yazısı” dedi.', 'After the storm it was in with the tomatoes! Selim Hoca said “my sister’s handwriting”.'],
    title: ['Pazar', 'The market'],
    lines: [
      ['Köyde her şey bahçeden geliyor. Burada her şey kiloyla.', 'In the village everything comes from the garden. Here everything is by the kilo.'],
      ['“Ne vereyim abla?” “Yarım kilo domates, iki tane salatalık, bir demet maydanoz.”', '“What can I get you, miss?” “Half a kilo of tomatoes, two cucumbers, a bunch of parsley.”'],
      ['Domatesler köyünkü kadar güzel değil. Manava söylemiyorum.', 'The tomatoes aren’t as good as the village ones. I don’t tell the grocer.'],
    ],
  },
  k3: {
    by: 'can', found: ['Fırtınadan sonra camıma yapıştı. Çerçeveletip duvara astım, harbiden. Al, senin.', 'After the storm it stuck to my window. I framed it for the wall, seriously. Here, it’s yours.'],
    title: ['Kahve', 'Coffee'],
    lines: [
      ['Selim kahvesini şekersiz içiyor, ben orta şekerli. Kırk yıldır aynı tartışma.', 'Selim has his coffee without sugar, I have mine medium-sweet. Forty years, the same argument.'],
      ['Kahve nasıl olsun? Küçük olsun, sıcak olsun. Sohbet büyük olsun.', 'How should coffee be? Small, and hot. And the chat should be big.'],
      ['Kahve bahane, sohbet şahane.', 'Coffee is the excuse; the chat is the treat.'],
    ],
  },
  k4: {
    by: 'emre', found: ['Büfenin tentesine takılmıştı, {abi}. Selim Hoca’yı yazmış, oku da gül!', 'It was caught on my stall’s awning. It’s about Selim Hoca: read it and laugh!'],
    title: ['Soğansız', 'No onions'],
    lines: [
      ['Selim üniversite için geldi, bende kalıyor. Her yemeğe “Soğansız olsun!” diyor.', 'Selim has come for university and is staying with me. At every meal he says “No onions!”'],
      ['Ben de soğanı çok küçük doğruyorum. Görmüyor. Afiyetle yiyor.', 'So I chop the onion very small. He doesn’t see it. He eats it all happily.'],
      ['Bu sırrı bilen tek şey bu defter. Bir de artık sen.', 'The only one who knows this secret is this notebook. And now you.'],
    ],
  },
  k5: {
    by: 'nur', found: ['Fırtınadan sonra camımda buldum. “Perşembe” yazıyor… Selim Bey de perşembe gelir.', 'After the storm I found it on my window. It says “Thursday”… Selim Bey comes on Thursdays too.'],
    title: ['Perşembe', 'Thursday'],
    lines: [
      ['Her perşembe okuldan sonra köşedeki lokantaya gidiyorum.', 'Every Thursday after school I go to the lokanta on the corner.'],
      ['“Bugün ne var?” diye soruyorum. Cevap hep aynı: “Size kuru fasulye var, hocam.”', '“What’s on today?” I ask. The answer is always the same: “White beans for you, teacher.”'],
      ['Kuru fasulye alayım, tabii. Lokantacının küçük kızı ödevini masamda yapıyor.', 'I’ll have the white beans, of course. The owner’s little girl does her homework at my table.'],
    ],
  },
  k6: {
    by: 'mert', found: ['Kasanın altında buldum. Okudum… Sanırım o genç kasiyer benim.', 'I found it under the till. I read it… I think that young cashier is me.'],
    title: ['Kasada', 'At the till'],
    lines: [
      ['Marketteki genç kasiyer her gün soruyor: “Poşet ister misiniz? Fiş lazım mı?”', 'The young cashier at the supermarket asks every day: “Would you like a bag? Need the receipt?”'],
      ['Ben her gün başka bir cevap veriyorum. Bugün: “Fiş lazım değil, şiir lazım.”', 'I give a different answer every day. Today: “No receipt needed. I need a poem.”'],
      ['İlk kez güldü. Kartla ödedim, bir de gülümseme aldım.', 'He laughed for the first time. I paid by card and got a smile as well.'],
    ],
  },
  k7: {
    by: 'hatice', found: ['Tezgâhıma uçtu, {oğlum}. Elli yıl benden peynir aldı, elli yıl tartıştık.', 'It flew onto my stall. Fifty years she bought cheese from me; fifty years we argued.'],
    title: ['Peynir', 'Cheese'],
    lines: [
      ['Hatice’nin tezgâhında iki peynir. “Tadına bak!” diyor. Bakıyorum.', 'Two cheeses on Hatice’s stall. “Have a taste!” she says. I do.'],
      ['Bence Ezine daha lezzetli, çünkü köyümün tadı var. Hatice’ye göre tulum. Tabii.', 'I think Ezine is tastier, because it tastes of my village. Hatice says tulum. Of course.'],
      ['Elli yıldır tartışıyoruz. İkimiz de kazanıyoruz: iki yüz elli gram, her hafta.', 'We’ve argued for fifty years. We both win: two hundred and fifty grams, every week.'],
    ],
  },
  k8: {
    by: 'nur', found: ['Bunu da ben sakladım. Size söylemedim: Nermin Hanım benim öğretmenimdi.', 'I kept this one too. I never told you: Nermin Hanım was my teacher.'],
    title: ['Kibar şikâyet', 'A polite complaint'],
    lines: [
      ['Öğrencilerime öğretiyorum: Bir sorun varsa “Kusura bakmayın ama…” diye başla.', 'I teach my pupils: if something’s wrong, start with “Sorry, but…”'],
      ['Sonra açıkça söyle. Kibar olmak, susmak demek değil.', 'Then say it clearly. Being polite doesn’t mean keeping quiet.'],
      ['Nur en iyi öğrencim. Bugün dedi ki: “Kusura bakmayın ama hocam, ödevim yok.”', 'Nur is my best pupil. Today she said: “Sorry, but teacher, I haven’t got my homework.”'],
    ],
  },
  /* the Sofra page: the player reads its first line aloud in MOMENTS.kadikoy, then Selim gives it to them */
  k9: {
    by: 'selim', found: ['Bu sayfa fırtınadan sonra balkonuma düştü. O gün anladım: kitap dağılmış.', 'This page fell onto my balcony after the storm. That day I understood: the book was scattered.'],
    title: ['Sofra', 'The table'],
    lines: [
      ['Bir sofra kur, kapını aç. Kelimeler kendiliğinden gelir.', 'Set a table, open your door. The words will come on their own.'],
      ['Çorba yapalım. Sen ekmek alırsın, komşu tatlı yapar. Kimse yalnız yemesin.', 'Let’s make soup. You’ll bring bread, the neighbour makes dessert. Nobody should eat alone.'],
      ['Bu kitabın en güzel kelimesi: sofra. Çünkü herkes sığar.', 'The loveliest word in this book: sofra. Because everyone fits.'],
    ],
  },
});

/* ================= MOMENTS · one beat per chapter that the PLAYER says ================= */
Object.assign(MOMENTS, {
  /* grief acknowledged: after q3, at the tea garden (follows the 'tame' cut) */
  village: {
    npc: 'hasan', after: 'q3', gift: 'q3',
    open: ['Nermin benim en eski arkadaşımdı. Başın sağ olsun, evlat.', 'Nermin was my oldest friend. I’m so sorry for your loss, kid.'],
    say: ['Dostlar sağ olsun. O benim babaannem.', 'Thank you (lit. may her friends be well). She’s my grandmother.'],
    accept: ['dostlar sağ olsun', 'dostlar sag olsun', 'dostlar sağolsun', 'dostlar sagolsun', 'dostlar sağ olsunlar',
      'dostlar sağ olsun o benim babaannem', 'dostlar sag olsun o benim babaannem', 'dostlar sağolsun o benim babaannem',
      'dostlar sagolsun o benim babaannem', 'dostlar sag olsun o benim babaanem', 'dostlar sağ olsun babaannem'],
    reply: ['Aferin, evlat. O senin babaannen, benim de en eski dostum. Bir çay daha?', 'Well said, kid. She’s your grandmother, and my oldest friend. Another tea?'],
  },
  /* her past becomes yours: after Necati agrees (l6), the reason that's really yours */
  limanli: {
    npc: 'necati', after: 'l6', gift: 'l6',
    open: ['Bir şey daha soracağım, evlat. Neden benim vapurum? Başka vapur da var.', 'One more question, kid. Why my ferry? There are other ferries.'],
    say: ['Babaannem bu vapurla gitti. Ben de gideceğim.', 'My grandmother left on this ferry. I’m going too.'],
    accept: ['babaannem bu vapurla gitti ben de gideceğim', 'babaannem bu vapurla gitti ben de gidecegim', 'babaannem bu vapurla gitti',
      'babaannem bu vapurla istanbula gitti', 'babaannem bu vapurla istanbula gitti ben de gideceğim', 'babaannem bu vapurla istanbula gitti ben de gidecegim',
      'babaannem bu vapurla gitti ben de gideceğim söz veriyorum', 'babaannem bu vapurla gitti ben de gidecegim soz veriyorum',
      'babaanem bu vapurla gitti ben de gidecegim', 'babaannem de bu vapurla gitti', 'babaannem bu vapurla gitti ben de'],
    reply: ['…Bu güverte çok insan taşıdı, evlat. Seni de taşır. Hadi bakalım.', '…This deck has carried a lot of people, kid. It’ll carry you too. Come on, then.'],
  },
  /* belonging: at Selim's table (follows the k_sofra cut, which ends with Selim handing you the page) */
  kadikoy: {
    npc: 'selim', after: 'k9', gift: 'k9',
    open: ['Herkes sussun. Bu sayfayı ben okumayacağım. Sen oku, yeğenim.', 'Quiet, everyone. I won’t read this page. You read it, dear.'],
    say: ['Bir sofra kur, kapını aç. Kelimeler kendiliğinden gelir.', 'Set a table, open your door. The words will come on their own.'],
    accept: ['bir sofra kur kapını aç kelimeler kendiliğinden gelir', 'bir sofra kur kapini ac kelimeler kendiliginden gelir',
      'bir sofra kur kapını aç', 'bir sofra kur kapini ac', 'sofra kur kapını aç kelimeler kendiliğinden gelir', 'sofra kur kapini ac kelimeler kendiliginden gelir',
      'bir sofra kur kapını aç kelimeler gelir', 'bir sofra kur kapini ac kelimeler gelir', 'bir sofra kur kapıni ac kelimeler kendiliginden gelir'],
    reply: ['Ablam bu masada otururdu. Şimdi sen oturuyorsun. Bu sofra artık senin de sofran.', 'My sister used to sit at this table. Now you do. This table is yours now too.'],
  },
});

/* ================= QUEST_WHY · who needs it / why you / what changes ================= */
const L5_WHY = {
  need: ['Necati “İstanbul’da ne yapacaksın?” diye soracak. Cevabın lazım.', 'Necati will ask “What will you do in Istanbul?” You need an answer.'],
  why: ['Cem limanın en sert dinleyicisi. Onu ikna edersen herkesi edersin.', 'Cem is the toughest listener on the harbour. Convince him and you can convince anyone.'],
  change: ['Hayalin artık bir plan. Necati’ye söyleyecek sözün var.', 'Your dream is a plan now. You have something to tell Necati.'],
};
Object.assign(QUEST_WHY, {
  /* Çamlıköy */
  q2: {
    need: ['Ayşe Teyze bu akşam sana hoş geldin sofrası kuruyor.', 'Ayşe Teyze is setting a welcome dinner for you tonight.'],
    why: ['Ekmek bitti, o da ocağın başından ayrılamıyor.', 'The bread has run out, and she can’t leave the stove.'],
    change: ['Ekmek sıcak gelir. Mehmet Usta seni tanır, Ayşe Teyze seni bütün köye anlatır.', 'The bread arrives warm. Mehmet Usta meets you, and Ayşe Teyze tells the whole village.'],
  },
  q4: {
    need: ['Ali her şeyi merak ediyor. Muhtar Bey de herkese bunu sorar.', 'Ali is curious about everything. The muhtar asks everyone this too.'],
    why: ['Köyde yeni olan sensin. Ali ilk soran olmak istiyor.', 'You’re the new one in the village. Ali wants to be the first to ask.'],
    change: ['Ali bütün köye anlatır. Muhtar Bey’in sorusuna da hazırsın.', 'Ali tells the whole village. And you’re ready for the muhtar’s question.'],
  },
  q5: {
    need: ['Baban, annesinin evini görmek istiyor. Telefonun bitmek üzere.', 'Your father wants to see his mother’s house. Your phone is nearly dead.'],
    why: ['Köyde şarj aleti satan tek yer Hüseyin’in bakkalı.', 'Hüseyin’s bakkal is the only place in the village that sells chargers.'],
    change: ['Babana evin fotoğrafını gönderirsin. Köyden yıllar sonra bir haber.', 'You send your father a photo of the house. News from the village, after all these years.'],
  },
  q6: {
    need: ['Limanlı’ya gitmen lazım, ama otobüsün saatini bilmiyorsun.', 'You need to get to Limanlı, but you don’t know when the bus leaves.'],
    why: ['Kemal salı günleri o otobüsle balık pazarına gider.', 'Kemal rides that bus to the fish market every Tuesday.'],
    change: ['Saati öğrenirsin. Yol artık açık: önce muhtar, sonra Erol.', 'You learn the time. The road is open now: the muhtar first, then Erol.'],
  },
  q8: {
    need: ['Muhtar Bey mektubunu yazdı. Şimdi yola çıkma vakti.', 'The muhtar has written your letter. Now it’s time to set off.'],
    why: ['Limanlı dolmuşunu Erol sürüyor. Bileti de o kesiyor.', 'Erol drives the Limanlı dolmuş. He sells the tickets too.'],
    change: ['Yarın sabah Nermin’in yolundasın: önce Limanlı, sonra vapur.', 'Tomorrow morning you’re on Nermin’s road: first Limanlı, then the ferry.'],
  },
  qf2: {
    need: ['Ayşe Teyze kahvaltıda kekik balı ister. Kavanoz boş.', 'Ayşe Teyze likes thyme honey at breakfast. The jar is empty.'],
    why: ['Yusuf çok utangaç. Ama Nermin’in torunuyla konuşur.', 'Yusuf is very shy. But he’ll talk to Nermin’s grandchild.'],
    change: ['Yusuf biriyle ilk kez uzun konuşur. Belki iki cümle!', 'Yusuf has a long talk with someone for the first time. Maybe two whole sentences!'],
  },
  /* Limanlı */
  l1: {
    need: ['Vapurda yer ne zaman çıkar, belli değil. Kalacak bir yer lazım.', 'Nobody knows when there’ll be room on the ferry. You need somewhere to stay.'],
    why: ['Erol seni Zeynep’e yolladı: “En iyi pansiyon onunki.”', 'Erol sent you to Zeynep: “Hers is the best pansiyon.”'],
    change: ['Bir odan, bir anahtarın, bir ev sahibin olur. Limanlı’da yalnız değilsin.', 'You get a room, a key and a host. You’re not alone in Limanlı.'],
  },
  l2: {
    need: ['Zeynep bu akşam misafirlerine balık pişirecek.', 'Zeynep is cooking fish for her guests tonight.'],
    why: ['Telefon elinden düşmüyor. Pazara sen gidiyorsun. Pazarlık şart!', 'She’s glued to her phone, so you go to the market. Haggling is a must!'],
    change: ['Fatma seni tanır, Zeynep’e selam yollar. Akşam sen de sofradasın.', 'Fatma gets to know you and sends Zeynep her regards. Tonight you’re at the table too.'],
  },
  l3: {
    need: ['Burak yeni işinde yalnız. İskelede konuşacak birini arıyor.', 'Burak is new to his job and lonely. He wants someone to talk to at the pier.'],
    why: ['Dün seni iskelede gördü. Çok merak ediyor.', 'He saw you at the pier yesterday. He’s dying to know more.'],
    change: ['Limanlı’da ilk arkadaşın olur. Bir de Kaptan Necati için tavsiye.', 'You make your first friend in Limanlı. Plus some advice about Kaptan Necati.'],
  },
  l4: {
    need: ['Dünden beri başın ağrıyor. Vapur için iyi olman lazım.', 'You’ve had a headache since yesterday. You need to be well for the ferry.'],
    why: ['Limanlı’nın tek eczanesi Selin’in. Sakin dinler, net anlatır.', 'Selin runs Limanlı’s only pharmacy. She listens calmly and explains clearly.'],
    change: ['İyileşirsin. Bir sorunu Türkçe anlattın: bu büyük bir adım.', 'You get better. You explained a problem in Turkish: that’s a big step.'],
  },
  l5e: L5_WHY, l5m: L5_WHY, l5c: L5_WHY,
  /* Kadıköy · one arc: Selim sends you round his sister's market, and everyone you buy from comes to Saturday's sofra */
  k2: {
    need: ['Selim Bey sana ablasının pazarını göstermek istiyor. İlk durak: Gül.', 'Selim Bey wants to show you his sister’s market. First stop: Gül.'],
    why: ['Nermin hep Gül’ün tezgâhından alırdı. Gül seni görmek istiyor.', 'Nermin always shopped at Gül’s stall. Gül wants to meet you.'],
    change: ['Akşam salatası sende. Cumartesi sofrasının ilk misafiri de belli: Gül.', 'Tonight’s salad is on you. And Saturday’s table has its first guest: Gül.'],
  },
  k3: {
    need: ['Can’ın kafesinde, duvarda Nermin’in yazısı asılı.', 'At Can’s café, Nermin’s handwriting hangs on the wall.'],
    why: ['Can sayfayı sadece müşterisine verir. Önce kahveni ısmarla!', 'Can only gives the page to a customer. Order your coffee first!'],
    change: ['Sayfa sana gelir. Can da cumartesi sofraya kahve getirir.', 'The page comes to you. And Can will bring coffee to Saturday’s table.'],
  },
  k4: {
    need: ['Selim Hoca Emre’yi de cumartesi sofrasına çağırıyor.', 'Selim Hoca is inviting Emre to Saturday’s table too.'],
    why: ['Davetiyeyi sen götürüyorsun. Aç gitme, bir dürüm ye!', 'You’re taking the invitation. Don’t go hungry: have a wrap!'],
    change: ['Emre sofraya gelir, geç ama dönerle. Bir de Selim’in sırrını öğrenirsin.', 'Emre will come, late but with döner. And you’ll learn Selim’s secret.'],
  },
  k5: {
    need: ['Selim Bey her perşembe Nur Hanım’ın lokantasında yer.', 'Every Thursday Selim Bey has lunch at Nur Hanım’s lokanta.'],
    why: ['Bugün siparişi sen vereceksin. Selim Bey sadece dinleyecek.', 'Today you order. Selim Bey will only listen.'],
    change: ['Nur Hanım seni tanır. Cumartesi ekmeği o getirecek.', 'Nur Hanım gets to know you. She’ll bring the bread on Saturday.'],
  },
  k6: {
    need: ['Sofra için su, yağ ve pirinç lazım. Market çok kalabalık.', 'The table needs water, oil and rice. The supermarket is packed.'],
    why: ['Selim Bey kasada hep şaşırır, hep fazla ekmek alır. “Sen hallet” diyor.', 'Selim Bey always gets flustered at the till and buys too much bread. “You handle it,” he says.'],
    change: ['Kasada artık hızlısın. Mert bile gülümser.', 'You’re quick at the till now. Even Mert smiles.'],
  },
  k7: {
    need: ['Sofraya peynir lazım. Selim Bey peyniri sadece Hatice Teyze’den alır.', 'The table needs cheese. Selim Bey only buys cheese from Hatice Teyze.'],
    why: ['Hatice Teyze tatmadan satmaz. Sen tadacaksın, sen seçeceksin.', 'Hatice Teyze won’t sell what you haven’t tasted. You taste, you choose.'],
    change: ['Hatice Teyze bir şey hatırlar: elli yıl önce, genç bir kadın…', 'Hatice Teyze remembers something: fifty years ago, a young woman…'],
  },
  k8: {
    need: ['Çorban soğuk geldi, tatlıda fındık olabilir. Senin alerjin var.', 'Your soup came cold, and the dessert might have hazelnuts. You’re allergic.'],
    why: ['Nur Hanım her şeyi duymak ister. Kibarca söylersen çok sever.', 'Nur Hanım wants to hear everything. Say it politely and she’ll love you for it.'],
    change: ['Nur Hanım özür diler. Sonra sana bir sır söyler.', 'Nur Hanım apologises. Then she tells you a secret.'],
  },
  k9: {
    need: ['Cumartesi sofrası: yolda tanıştığın herkes gelecek.', 'Saturday’s table: everyone you met along the way is coming.'],
    why: ['Selim Bey menüyü seninle yapmak istiyor. Ablası da hep böyle yapardı.', 'Selim Bey wants to plan the menu with you. His sister always did it this way.'],
    change: ['Nermin’in sofrası yeniden kurulur. Bu sefer başında sen varsın.', 'Nermin’s table is set again. This time you’re at the head of it.'],
  },
});

/* ================= GATE_VOUCH · a person vouches for you instead of a counter ================= */
Object.assign(GATE_VOUCH, {
  /* replaces FGATE's "2 friends or 6 calmed words" — the hint keeps the same two roads */
  q7: { by: 'hasan', line: ['Muhtar Bey seni sordu: “Köy onu tanıyor mu?” Köy seni biraz daha tanısın, evlat.', 'The muhtar asked about you: “Does the village know them?” Let the village get to know you, kid.'],
    hint: ['İki komşunla dost ol, ya da Nermin’in masasında kelimelerini çalış.', 'Make friends with two neighbours, or study your words at Nermin’s desk.'] },
  l1: { by: 'erol2', line: ['Zeynep’e seni anlattım, kardeşim. Biraz daha Türkçe, sonra oda senin!', 'I told Zeynep about you, mate. A bit more Turkish, then the room is yours!'],
    hint: ['Nuri Hoca’nın kıraathanesinde biraz çalış.', 'Practise a little at Nuri Hoca’s kıraathane.'] },
  l2: { by: 'zeynep', line: ['Fatma Hanım’a sizi ben söyledim. Ama sayıları bilmeden gitmeyin!', 'I told Fatma Hanım about you. But don’t go without your numbers!'],
    hint: ['Büyük sayıları Nuri Hoca’yla çalış: üç yüz, dört yüz elli…', 'Practise big numbers with Nuri Hoca: three hundred, four hundred and fifty…'] },
  l3: { by: 'fatma', line: ['Burak iyi çocuktur ama çok hızlı konuşur! Biraz daha alış, canım.', 'Burak’s a good lad, but he talks so fast! Get used to it a bit more, dear.'],
    hint: ['Nuri Hoca’yla geçmiş zamanı çalış: gittim, yaptım, yedim.', 'Practise the past tense with Nuri Hoca: I went, I did, I ate.'] },
  l4: { by: 'burak', line: ['Kanka, Selin Abla çok kibar ama her şeyi net ister. Bir el daha çalış!', 'Mate, Selin is really nice, but she likes things clear. Practise one more round!'],
    hint: ['Nuri Hoca’yla çalış: “dünden beri”, “uyuyamadım”.', 'Practise with Nuri Hoca: “since yesterday”, “I couldn’t sleep”.'] },
  l5e: { by: 'nuri', line: ['Cem’e “Bu evlat işini bilir” derim. Ama önce bana anlat bakalım.', 'I’ll tell Cem “This one knows their stuff.” But tell me first.'],
    hint: ['Nuri Hoca’nın masasında işini anlatmayı çalış.', 'Practise talking about your work at Nuri Hoca’s table.'] },
  l5m: { by: 'nuri', line: ['Cem’e “Bu evlat işini bilir” derim. Ama önce bana anlat bakalım.', 'I’ll tell Cem “This one knows their stuff.” But tell me first.'],
    hint: ['Nuri Hoca’nın masasında müziğini anlatmayı çalış.', 'Practise talking about your music at Nuri Hoca’s table.'] },
  l5c: { by: 'nuri', line: ['Cem’e “Bu evlat işini bilir” derim. Ama önce bana anlat bakalım.', 'I’ll tell Cem “This one knows their stuff.” But tell me first.'],
    hint: ['Nuri Hoca’nın masasında yemeklerini anlatmayı çalış.', 'Practise talking about your cooking at Nuri Hoca’s table.'] },
  /* the stone gate: Nuri and Necati have played tavla for forty years */
  l6: { by: 'nuri', line: ['Necati’yle kırk yıldır tavla oynarız. “Hazır” dersem dinler. Önce taşlarını kazan.', 'Necati and I have played tavla for forty years. If I say “ready”, he listens. Win your stones first.'],
    hint: ['Kıraathanede Ek taşı denemelerine gir.', 'Take the Ek stone trials at the kıraathane.'] },
  k1: { by: 'kenan', line: ['Selim Hoca her sabah sizi soruyor. Biraz hazırlanın, sonra koşun yanına!', 'Selim Hoca asks after you every morning. Get ready a little, then run to him!'],
    hint: ['Yolculuğunu anlatmayı çalış: önce, sonra, vapurla.', 'Practise telling your journey: first, then, by ferry.'] },
  k2: { by: 'selim', line: ['Gül’e seni söyledim. Ama “yarım kilo” demeyi öğren, yoksa sana bir kasa verir!', 'I told Gül about you. But learn to say “half a kilo”, or she’ll give you a whole crate!'],
    hint: ['Selim’in bankında miktarları çalış: yarım kilo, bir demet, iki tane.', 'Practise amounts on Selim’s bench: half a kilo, a bunch, two of them.'] },
  k3: { by: 'selim', line: ['Can’a “Yeğenim geliyor” dedim. Ama orada herkes çok hızlı. Biraz alış.', 'I told Can “My niece or nephew is coming.” But everyone there is quick. Get used to it.'],
    hint: ['Selim’in bankında “… olsun” ile sipariş vermeyi çalış.', 'Practise ordering with “… olsun” on Selim’s bench.'] },
  k4: { by: 'can', line: ['Emre’ye seni anlattım, harbiden. Ama o çok hızlı, sen de biraz hızlan!', 'I told Emre about you, seriously. But he’s fast, so speed up a little!'],
    hint: ['Selim’in bankında “acısız, soğansız” gibi istekleri çalış.', 'Practise requests like “no chili, no onions” on Selim’s bench.'] },
  k5: { by: 'selim', line: ['Nur Hanım’a “Perşembe geliyoruz” dedim. Bir iki tekrar, sonra oturalım.', 'I told Nur Hanım “We’re coming Thursday.” A couple of run-throughs, then we sit down.'],
    hint: ['Selim’in bankında “Bugün ne var?” ve “… alayım” çalış.', 'Practise “What’s on today?” and “I’ll have …” on Selim’s bench.'] },
  k6: { by: 'gul', line: ['Mert iyi çocuk ama hep aynı soruları sorar, hızlı hızlı. Hazırlan, canım.', 'Mert’s a good kid, but he fires the same questions, fast. Get ready, dear.'],
    hint: ['Poşet, fiş, kart: kasa sorularını Selim’in bankında çalış.', 'Bag, receipt, card: practise the till questions on Selim’s bench.'] },
  k7: { by: 'gul', line: ['Hatice Teyze’ye seni ben söyledim. Ama onu ikna etmek zor, canım!', 'I told Hatice Teyze about you. But she’s hard to win over, dear!'],
    hint: ['Selim’in bankında karşılaştırmayı çalış: daha tuzlu, bence, çünkü.', 'Practise comparing on Selim’s bench: saltier, I think, because.'] },
  k8: { by: 'hatice', line: ['Nur’a mı gidiyorsun? Kibar ol, ama susma. Biraz daha hazırlan, evladım.', 'Off to Nur’s? Be polite, but don’t keep quiet. Get a bit more ready, dear.'],
    hint: ['Selim’in bankında “Kusura bakmayın ama…” ile kibar şikâyeti çalış.', 'Practise a polite complaint with “Sorry, but…” on Selim’s bench.'] },
  k9: { by: 'nur', line: ['Selim Bey sofrayı sizinle kuracak. Biraz daha çalışın, plan uzun!', 'Selim Bey will plan the table with you. Practise a little more, it’s a long plan!'],
    hint: ['Selim’in bankında çalış: “… yapalım”, “Ben … alırım”.', 'Practise on Selim’s bench: “Let’s make …”, “I’ll get …”.'] },
});

/* ================= LETTER2 · Nermin's second letter, left with Selim, read after the sofra (A2) ================= */
LETTER2 = {
  by: 'selim',
  pages: [
    ['Sevgili torunum, bu mektubu sana Selim verdiyse, sen geldin demektir. Hoş geldin.', 'My dear grandchild, if Selim gave you this letter, it means you came. Welcome.'],
    ['Fırtına kitabımı aldı. Üzülmedim. Rüzgâr kelimeleri gereken yere götürür.', 'The storm took my book. I wasn’t sad. The wind carries words where they are needed.'],
    ['Seninle hiç doğru dürüst konuşamadık. Benim İngilizcem azdı, senin Türkçen azdı.', 'We never really got to talk. My English was small, and so was your Turkish.'],
    ['Şimdi Türkçe konuşuyorsun. Her “Hoş bulduk” dediğinde ben de oradayım.', 'Now you speak Turkish. Every time you say “Hoş bulduk”, I’m there too.'],
    ['Artık bir köyün, bir limanın, bir sofran var. Buralısın, torunum. Oralısın da.', 'Now you have a village, a harbour and a table. You belong here, my grandchild. And there too.'],
    ['Kitabın son sayfaları boş. Onları sen doldur. Seni seven babaannen, Nermin', 'The book’s last pages are blank. You fill them. With love, your grandmother, Nermin'],
  ],
};

/* ================= EPILOGUE · everyone you met says your name ================= */
EPILOGUE = {
  title: ['Herkes adını biliyor', 'Everyone knows your name'],
  lines: {
    ayse: ['Odan hazır {ad}, börek sıcak. Ne zaman gelirsen, kapı açık.', 'Your room’s ready {ad}, the börek’s warm. Whenever you come, the door is open.'],
    muhtar: ['{ad-bh}, köyümüz sizinle gurur duyuyor. Mührüm de öyle.', '{ad-bh}, our village is proud of you. So is my stamp.'],
    erol: ['Atla {ad}, kardeşim! Bu sefer ben bile beş dakika erken geldim.', 'Hop in {ad}, mate! This time even I came five minutes early.'],
    mehmet: ['Sıcak sıcak {ad}! Simidin her sabah hazır. Böreğim de Ayşe’ninkinden iyi.', 'Piping hot {ad}! Your simit is ready every morning. And my börek beats Ayşe’s.'],
    hasan: ['Otur {ad}, otur. Nermin’in sandalyesi artık senin. Bir çay daha?', 'Sit {ad}, sit. Nermin’s chair is yours now. Another tea?'],
    huseyin: ['Buyurun {ad}! Ne lazım? Sizin için her şey var. Şarj aleti de.', 'Come in {ad}! What do you need? I’ve got everything for you. Chargers too.'],
    ali: ['Bak {ad}, gol! Büyüyünce ben de senin gibi olacağım. Söz!', 'Look {ad}, goal! When I grow up, I’ll be like you. Promise!'],
    kemal: ['Rast gele {ad}! Bugün bir balık tuttum, şu kadar! Yok, şu kadar!', 'Rast gele {ad}! Caught a fish today, this big! No, THIS big!'],
    fadime: ['Al ye {ad}, kuzum. Nermin’in inadı sende de var. İyi ki var.', 'Here, eat {ad}, dear. You’ve got Nermin’s stubbornness. Thank goodness.'],
    yusuf: ['Şey… {ad}… Bu kavanoz sizin için. Kekik balı… en iyisi.', 'Um… {ad}… This jar is for you. Thyme honey… the best one.'],
    zeynep: ['Odan hep hazır {ad}! Kahvaltı dahil, tabii. Ay, seni özledik!', 'Your room’s always ready {ad}! Breakfast included, of course. Oh, we missed you!'],
    selin: ['{ad-bh}, sizi sağlıklı görmek ne güzel. Yeğenim de selam söylüyor.', '{ad-bh}, how nice to see you well. My niece says hello too.'],
    nuri: ['Aferin {ad}! Gelecek zaman, geçmiş zaman… hepsi sende. Bir el tavla?', 'Well done {ad}! Future tense, past tense… you’ve got them all. A game of tavla?'],
    cem: ['İstanbul’da işler nasıl {ad}? Anlat bakalım, ama net anlat.', 'How are things in Istanbul {ad}? Go on, tell me, but keep it clear.'],
    fatma: ['Gel gel {ad}, canım! Senin hatırın için bugün balık bedava. Yok, yarı fiyat!', 'Come, come {ad}, dear! For you, the fish is free today. No, half price!'],
    burak: ['Kanka {ad}! Kaptan senden bahsediyor, valla. Benden hiç bahsetmez!', 'Mate {ad}! The captain talks about you, I swear. He never talks about me!'],
    necati: ['Vapurumda yerin hep var {ad}. Torpil değil, hak ettin.', 'There’s always a place for you on my ferry {ad}. Not a favour: you earned it.'],
    selim: ['Yeğenim {ad}… Ablam seni görüyor, eminim. Hadi, sofra kuruldu!', 'My dear {ad}… My sister can see you, I’m sure. Come, the table is set!'],
    gul: ['Al bakalım {ad}! Domatesler bal gibi. Yarım kilo, değil mi?', 'Here you go {ad}! The tomatoes are sweet as honey. Half a kilo, right?'],
    can: ['Efsane {ad}! Kahven hazır: büyük, şekersiz. Sohbet de bizden.', 'Legend {ad}! Your coffee’s ready: large, no sugar. The chat’s on us.'],
    mert: ['İyi günler {ad-bh}. Bir poşet, fiş yok, kartla. Ezberledim.', 'Good afternoon {ad-bh}. One bag, no receipt, by card. I know it by heart.'],
    nur: ['Hoş geldiniz {ad-bh}. Nermin Hoca’nın masası sizin. Bugün kuru fasulye var.', 'Welcome {ad-bh}. Nermin Hoca’s table is yours. There are white beans today.'],
    hatice: ['Gel {ad}, tadına bak! Nermin gibi tartışıyorsun. Bayıldım.', 'Come {ad}, have a taste! You argue just like Nermin. I love it.'],
    emre: ['Dürümün hazır {ad}! Acısız, soğansız. Selim Hoca’nınki soğanlı; ona söyleme!', 'Your wrap’s ready {ad}! No chili, no onions. Selim Hoca’s has onions; don’t tell him!'],
    kenan: ['İyi yolculuklar {ad}! Vapur her yarım saatte bir. Nereye istersen.', 'Have a good trip {ad}! A ferry every half hour. Wherever you like.'],
  },
  close: ['Kitabın son sayfaları boş. Onlar senin, {ad}. Kelimeler insanı insana bağlar.', 'The book’s last pages are blank. They’re yours, {ad}. Words bind people to one another.'],
};

/* ================= CANON · the only facts about Nermin and the world every AI villager may rely on ================= */
CANON.push(
  'Nermin was born in 1944 in Çamlıköy, a small Aegean village. She is the player’s babaanne (father’s mother).',
  'Her younger brother is Selim Bey (74), a retired literature teacher who lives in Kadıköy, Istanbul.',
  'As a girl she wrote every word she loved in a notebook. It grew into her handmade Kelimeler Kitabı (Book of Words).',
  'Her motto: “Kelimeler insanı insana bağlar.” (Words bind people to one another.)',
  'At nineteen she took the bus to Limanlı and the ferry to Istanbul to study. Kaptan Necati, then a small boy on his father’s ferry, saw her writing.',
  'She lived in Kadıköy all her adult life, taught primary school there for many years, married, and raised one son, who moved abroad: the player’s father.',
  'She came back to Çamlıköy every summer. The village children called her “Nermin Teyze”; she was the village storyteller (masalcı) and taught Ayşe to read.',
  'Her oldest friends: Fadime (childhood best friend) and Hasan (schoolmate) in Çamlıköy; in Kadıköy, Hatice sold her cheese for fifty years and Nur was once her pupil.',
  'She loved setting a table (sofra) for everyone. “Kimse yalnız yemesin.” (Nobody should eat alone.)',
  'Last summer, while she was in Çamlıköy, a great storm blew the book’s pages away: most around the village, some to Limanlı, the last ones to Istanbul.',
  'People say the wind took the pages where they were needed. Those who found one kept it, often without knowing whose it was, until her grandchild came.',
  'She died peacefully last winter, abroad with her family. She left the grandchild a letter and her nazar bead, and a second letter with Selim.',
  'She and her grandchild never really got to talk: her English and their Turkish were both small. That is why the grandchild is learning.',
  'She named the ginger street cat Tarçın (who stole her cheese) and always gave her cheese.',
  'The muhtar’s letter is only a letter of introduction, read by Kaptan Necati and Selim Bey. It is not a ticket and opens no archive.',
  'The player’s work (a company, music or cooking) is a dream people ask about, never a promised outcome.',
  'Never invent anything else about Nermin: no other relatives, no husband’s name, no new dates, places or memories.',
);
