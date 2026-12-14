/* ================= PAGES · Chapter 1 · Çamlıköy (A1: present tense, short lines) ================= */
const CAREER_PAGE = {
  title: ['Hayaller', 'Dreams'],
  lines: [
    ['Bu köyde herkesin bir hayali var. Fırında, bakkalda, sahada.', 'Everyone in this village has a dream. At the bakery, at the shop, on the pitch.'],
    ['Benim hayalim küçük: torunum bir gün bu kitabı okuyabilir mi?', 'My dream is a small one: will my grandchild be able to read this book one day?'],
    ['Okuyabilir. Öğrenebilir. Benim torunum o. Bizde inat çoktur.', 'They can. They can learn. That’s my grandchild. We’re a stubborn family.'],
  ],
};
Object.assign(PAGES, {
  q1: {
    by: 'ayse', found: ['Fırtınadan sonra bahçemde buldum. Bu ilk sayfa, evladım. Onun yazısı.', 'After the storm I found it in my garden. This is the first page, dear. Her handwriting.'],
    title: ['İlk sayfa', 'The first page'],
    lines: [
      ['Benim adım Nermin. Sekiz yaşındayım. Çamlıköy’denim.', 'My name is Nermin. I’m eight. I’m from Çamlıköy.'],
      ['Bu benim kelime defterim. Her gün bir kelime yazıyorum.', 'This is my word notebook. Every day I write one word.'],
      ['Bugünün kelimesi: “Hoş geldin.” Cevabı daha da güzel: “Hoş bulduk.”', 'Today’s word: “Welcome.” The answer is even nicer: “Glad to be here.”'],
      ['Bir gün uzaktan biri gelir. Ben de ona “Hoş geldin” derim.', 'One day someone will come from far away. And I’ll be the one to say “Welcome.”'],
    ],
  },
  q2: {
    by: 'mehmet', found: ['Fırının çatısında buldum. Bakın, “fırıncı amca” yazıyor. O benim dedem!', 'I found it on the bakery roof. Look, it says “the baker”. That’s my grandfather!'],
    title: ['Sıcak ekmek', 'Warm bread'],
    lines: [
      ['Annem diyor: “Nermin, fırından iki ekmek al.”', 'Mum says: “Nermin, get two loaves from the bakery.”'],
      ['“İki ekmek, lütfen. Ne kadar?” Fırıncı amca gülüyor: “Sana bir de simit!”', '“Two loaves, please. How much?” The baker laughs: “And a simit for you!”'],
      ['Eve iki ekmek götürüyorum. Yani… bir buçuk. Yol uzun, ekmek sıcak.', 'I carry two loaves home. Well… one and a half. It’s a long road, and the bread is warm.'],
    ],
  },
  q3: {
    by: 'hasan', found: ['Çay bahçesinde buldum, bir masanın altında. İçinde ben varım! Oku bakalım.', 'I found it in the tea garden, under a table. I’m in it! Go on, read it.'],
    title: ['Okul arkadaşım', 'My schoolmate'],
    lines: [
      ['Okulda Hasan yanımda oturuyor. O hep konuşuyor, ben hep yazıyorum.', 'At school Hasan sits next to me. He’s always talking. I’m always writing.'],
      ['Öğretmen soruyor: “Nermin, Hasan’ı tanıyor musun?” Ben: “Hayır, öğretmenim!”', 'The teacher asks: “Nermin, do you know Hasan?” Me: “No, teacher!”'],
      ['Elli yıl sonra Hasan’ın çay bahçesindeyim. “Bir çay, lütfen.” O hâlâ konuşuyor, ben hâlâ yazıyorum.', 'Fifty years later I’m in Hasan’s tea garden. “A tea, please.” He’s still talking. I’m still writing.'],
    ],
  },
  q4: {
    by: 'ali', found: ['{abi}, bak! Kalenin ağında buldum. Nermin Teyze’nin yazısı bu, biliyorum!', 'Look! I found it in the goal net. That’s Nermin Teyze’s writing, I know it!'],
    title: ['Ne iş yapıyorsun?', 'What do you do?'],
    lines: [
      ['Köyün çocukları soruyor: “Nermin Teyze, ne iş yapıyorsun?”', 'The village children ask: “Nermin Teyze, what do you do?”'],
      ['“Ben öğretmenim. Bir de kelime topluyorum.” “Kelime mi? Para eder mi?”', '“I’m a teacher. And I collect words.” “Words? Are they worth anything?”'],
      ['Etmez. Ama ben çok zenginim.', 'Not a kuruş. But I’m very rich.'],
    ],
  },
  /* the career side quests share one page (you only ever play one of them); each keeper found it somewhere of their own */
  qc_ent: { by: 'huseyin', found: ['Rafların arasında buldum, bir paket çayın arkasında. Sizin olmalı.', 'I found it between the shelves, behind a packet of tea. It must be yours.'], ...CAREER_PAGE },
  qc_mus: { by: 'ali', found: ['Doğum günü benim ama hediye sana, {abi}! Ağaçta buldum.', 'It’s my birthday, but the present is for you! I found it up a tree.'], ...CAREER_PAGE },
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
      ['Adını Tarçın koyuyorum. Rengi tarçın, huyu biber.', 'I’m calling her Tarçın (cinnamon). Cinnamon for her colour. Her temper is pure pepper.'],
      ['Yarın saat kaçta gelir? Dokuzda. Hırsızlar hep dakiktir.', 'What time will she come tomorrow? At nine. Thieves are always punctual.'],
    ],
  },
  q7: {
    by: 'muhtar', found: ['Fırtınadan sonra bayrak direğindeydi. Muhtarlıkta sakladım. Buyurun.', 'After the storm it was on the flagpole. I kept it safe at the muhtarlık. Here you are.'],
    title: ['Neden İstanbul?', 'Why Istanbul?'],
    lines: [
      ['On dokuz yaşındayım. Babam soruyor: “Neden İstanbul?”', 'I’m nineteen. My father asks: “Why Istanbul?”'],
      ['“Çünkü okumak istiyorum. Çünkü köy küçük, kelimeler çok.”', '“Because I want to study. Because the village is small, and there are so many words.”'],
      ['Babam bir hafta konuşmuyor. Sonra bana bir kalem veriyor.', 'My father doesn’t speak for a week. Then he gives me a pen.'],
    ],
  },
  q8: {
    by: 'erol', found: ['Fırtınada dolmuşun camına yapıştı. Sakladım, kardeşim. Al bakalım!', 'In the storm it stuck to the dolmuş windscreen. I kept it, mate. Here you go!'],
    title: ['Tek bilet', 'One ticket'],
    lines: [
      ['“Limanlı’ya bir bilet, lütfen.” Tek gidiş.', '“One ticket to Limanlı, please.” One way.'],
      ['Annem ağlıyor, küçük Selim ağlıyor. Ben ağlamıyorum.', 'Mum is crying, little Selim is crying. I’m not crying.'],
      ['Otobüs kalkıyor. Şimdi ağlıyorum.', 'The bus pulls out. Now I’m crying.'],
    ],
  },
  qf1: {
    by: 'fadime', found: ['Kümeste buldum, kuzum. Tavuklar okudu, bir şey anlamadı!', 'Found it in the hen house, dear. The hens read it and understood nothing!'],
    title: ['Fadime', 'Fadime'],
    lines: [
      ['Fadime’yle bahçedeyiz. Ben yazıyorum: yumurta, tavuk, ayran.', 'Fadime and I are in the garden. I’m writing: egg, hen, ayran.'],
      ['Fadime gülüyor: “Yumurtayı yazma, ye!”', 'Fadime laughs: “Don’t write the egg, eat it!”'],
      ['Bir gün biri sorar: “Nermin çocukken nasıl biriydi?” Fadime hemen söyler: “İnatçı!”', 'One day someone will ask: “What was Nermin like as a child?” Fadime won’t even stop to think: “Stubborn!”'],
    ],
  },
  qf2: {
    by: 'yusuf', found: ['Şey… bir kovanın üstündeydi. Arılar… ona hiç dokunmadı.', 'Um… it was on top of a hive. The bees… never touched it.'],
    title: ['Bal', 'Honey'],
    lines: [
      ['Arıcının küçük oğlu her yaz bana bal getiriyor. Hiç konuşmuyor.', 'The beekeeper’s little boy brings me honey every summer. He never says a word.'],
      ['Bugün soruyorum: “Hangisi en iyisi?” Kızarıyor. “Kekik balı…” diyor.', 'Today I ask: “Which one is best?” He blushes. “Thyme honey…” he says.'],
      ['Bana ilk sözü bu. İki kelime! İkisini de yazıyorum.', 'The first thing he has ever said to me. Two words! I write them both down.'],
    ],
  },
});

