/* ================= Nazar's requests (rica): people ask you to do something, and you answer with the verb =================
   The engine is engine/activities/verbs.js (defineRica; docs/VERBS_ADJECTIVES_DESIGN.md, Option B). Every sentence the
   player hears or builds is made by the suffix engine from the verb, the noun and the stones they own; only the people's
   own small lines (lead, thanks, the shop's question, the goodbye) are written here.
   Loaded in pack.freq after words/verbs.js. ================= */

/* Ayşe's bakkal errand (once, after the bread): "Bakkaldan ayran alır mısın?" → Hüseyin → back to her */
defineRica({
  id: 'bakkal', npc: 'ayse', v: 'al', at: 'huseyin', place: 'bakkal', once: 1, open: () => qDone('q2b'),
  objs: ['ayran', 'süt', 'yumurta', 'peynir', 'zeytin', 'pekmez', 'bal', 'domates', 'su', 'çay', 'ekmek'],
  lead: ['Evladım, bir ricam daha var.', 'Dear, I have one more favour to ask.'],
  thanks: ['Sağ ol, kuzum! Hüseyin’in bakkalı meydanın doğusunda.', 'Thanks, dear! Hüseyin’s shop is on the east side of the square.'],
  doAsk: ['Hoş geldiniz! Ne lazım?', 'Welcome! What do you need?'],
  doDone: ['Buyurun! Ayşe Teyze’ye selam söyleyin.', 'Here you are! Say hello to Ayşe Teyze.'],
  done: ['Eline sağlık, evladım! Gel, bir çay iç.', 'Bless your hands, dear! Come, have a tea.'],
});

/* Fatma Hanım's daily requests in Limanlı (once you've met Zeynep, like the other daily requests): al and pişir */
defineRica({
  id: 'fatma-ilac', npc: 'fatma', v: 'al', at: 'selin', place: 'eczane', daily: 1, open: () => qDone('l1'),
  objs: ['ilaç', 'kolonya', 'su', 'limon'],
  lead: ['Of, başım ağrıyor. Tezgâhı bırakamam.', 'Ugh, my head aches. I can’t leave the stall.'],
  thanks: ['Çok yaşa! Selin eczanede.', 'Bless you! Selin is at the pharmacy.'],
  doAsk: ['Merhaba! Ne lazım?', 'Hello! What do you need?'],
  doDone: ['Buyurun. Fatma Hanım’a geçmiş olsun deyin.', 'Here you are. Tell Fatma Hanım I hope she feels better.'],
  done: ['Sağ ol, canım. Şimdiden iyiyim!', 'Thanks, dear. I feel better already!'],
});
defineRica({
  id: 'fatma-pisir', npc: 'fatma', v: 'pişir', at: 'zeynep', daily: 1, open: () => qDone('l1'), doForm: 'iyor1',
  objs: ['hamsi', 'çipura', 'levrek', 'lüfer', 'balık', 'midye'],
  lead: ['Bugün balık çok! Akşama misafirim var.', 'So much fish today! I have guests tonight.'],
  thanks: ['Süper! Zeynep’in mutfağı boş, ona söyle.', 'Great! Zeynep’s kitchen is free. Tell her.'],
  doAskEarly: ['Mutfak senin! Ne pişirirsin?', 'The kitchen’s yours! What will you cook?'],
  doAsk: ['Mutfak senin! Ne pişiriyorsun?', 'The kitchen’s yours! What are you cooking?'],
  doDone: ['Mmm, kokusu çok güzel!', 'Mmm, it smells wonderful!'],
  done: ['Ellerine sağlık! Misafirler bayılacak.', 'Bless your hands! The guests will love it.'],
});

/* Adjectives (stage 3): shops ask "which kind?" and you choose one of an opposite pair, on a noun you own. The first time you
   choose one, it is caught (a: card) and shows on that noun's card; the other one waits for another day. One a day each. */
defineRica({
  id: 'mehmet-taze', npc: 'mehmet', adjs: ['taze', 'bayat'], daily: 1, open: () => qDone('q2'),
  objs: ['ekmek', 'simit', 'börek', 'pide', 'yufka'],
  lead: ['Günaydın! Fırın sıcak sıcak.', 'Morning! The oven’s nice and hot.'],
  replies: { taze: ['Taze tabii! Daha yeni çıktı.', 'Fresh, of course! It just came out.'], bayat: ['Bayat mı? Ha, kuşlar için! Yarı fiyatına.', 'Stale? Ah, for the birds! Half price.'] },
});
defineRica({
  id: 'mehmet-sicak', npc: 'mehmet', adjs: ['sıcak', 'soğuk'], daily: 1, open: () => qDone('q2'),
  objs: ['ekmek', 'simit', 'börek', 'süt', 'çay'],
  lead: ['Buyurun, buyurun!', 'Come in, come in!'],
  replies: { sıcak: ['Sıcak sıcak, fırından yeni!', 'Piping hot, fresh from the oven!'], soğuk: ['Soğuk mu? Dolapta var, buyurun.', 'Cold? There’s some in the fridge, here you are.'] },
});
defineRica({
  id: 'gul-buyuk', npc: 'gul', adjs: ['büyük', 'küçük'], daily: 1,
  objs: ['karpuz', 'nar', 'elma', 'domates', 'limon', 'salatalık', 'incir', 'kestane'],
  lead: ['Gel, gel! Bugün her şey taze!', 'Come, come! Everything’s fresh today!'],
  replies: { büyük: ['Büyük, tatlı, sulu! Buyurun.', 'Big, sweet and juicy! Here you are.'], küçük: ['Küçük ama çok lezzetli, bak!', 'Small but so tasty, look!'] },
});
defineRica({
  id: 'gul-olgun', npc: 'gul', adjs: ['olgun', 'ham'], daily: 1,
  objs: ['domates', 'karpuz', 'nar', 'elma', 'incir', 'dut', 'kiraz', 'armut', 'muz', 'üzüm'],
  lead: ['Bugün ne lazım, canım?', 'What do you need today, dear?'],
  replies: { olgun: ['Olgun, hemen yenir! Buyurun.', 'Ripe, ready to eat! Here you are.'], ham: ['Ham mı? Birkaç gün bekletirsin, olur.', 'Unripe? Leave it a few days, it’ll be fine.'] },
});

/* ================= stage 4: every story quest names one or two verbs (winning it catches them), and the people who ask for
   things each have a daily request. One-step requests (no `at`) end at your answer: the short, everyday kind. ================= */
defineQuestVerbs({
  q2: ['al'], q2b: ['ye'], q3: ['iç'], q4: ['çalış'], q5: ['ara', 'bul'], q6: ['bin', 'tut'], q7: ['yaz', 'oku'], q8: ['taşı', 'getir'],
  qf1: ['gör'], qf2: ['sat'], qc_chef: ['pişir'], qc_ent: ['ver'], qc_mus: ['dinle'],
  rq1: ['otur'], rq2: ['bak'], rq3: ['bekle'],
  l1: ['iste'], l2: ['sat'], l3: ['git', 'gel'], l4: ['ver'], l5e: ['izle'], l5m: ['dinle'], l5c: ['pişir', 'kes'], l6: ['bin'],
  k1: ['sev'], k2: ['yıka'], k3: ['getir'], k4: ['ye'], k5: ['temizle'], k6: ['ver'], k7: ['tut'], k8: ['kapat'], k9: ['aç'],
});
const RICA_DAY = [
  /* Çamlıköy, once you've had tea with Hasan */
  ['hasan', 'iç', ['çay', 'su', 'ayran'], ['Otur, evlat, otur!', 'Sit, kid, sit!'], ['Aferin! Çaydanlık hep sıcak.', 'Well done! The teapot’s always hot.']],
  ['huseyin', 'taşı', ['kutu', 'poşet', 'karpuz', 'çanta'], ['Of, bu sabah çok mal geldi.', 'Ugh, so much stock came this morning.'], ['Çok sağ olun! İşim kolaylaştı.', 'Thanks so much! What a help.']],
  ['kemal', 'tut', ['balık', 'hamsi', 'levrek', 'lüfer', 'çipura'], ['Oltayı al, bak!', 'Take the rod, look!'], ['Hah! İşte balıkçı!', 'Ha! There’s a fisherman!']],
  ['fadime', 'yıka', ['domates', 'elma', 'salatalık', 'üzüm'], ['Bahçeden yeni topladım.', 'I just picked these from the garden.'], ['Eline sağlık, canım!', 'Bless your hands, dear!']],
  ['ali', 'getir', ['top', 'su', 'simit'], ['Maç başlıyor! Çabuk!', 'The match is starting! Quick!'], ['Süpersin! Hadi, oyna bizimle!', 'You’re great! Come on, play with us!']],
  /* Limanlı, once you've met Zeynep */
  ['burak', 'getir', ['çay', 'su', 'simit', 'ayran', 'midye'], ['Of, iskelede bütün gün çalıştım.', 'Ugh, I worked on the pier all day.'], ['Sen bir harikasın!', 'You’re a star!']],
  ['zeynep', 'aç', ['pencere', 'kapı'], ['Burası çok sıcak!', 'It’s so hot in here!'], ['Oh, serinledik. Sağ ol!', 'Ah, that’s cooler. Thanks!']],
  ['selin', 'iç', ['su', 'çay', 'ayran'], ['Biraz yorgun görünüyorsun.', 'You look a little tired.'], ['Aferin. Sağlık her şeyden önce gelir.', 'Good. Health comes first.']],
  ['cem', 'izle', ['maç', 'film'], ['Bu akşam boşum.', 'I’m free tonight.'], ['Tamam! Ben de geliyorum.', 'Great! I’m coming too.']],
  /* Kadıköy */
  ['nur', 'kes', ['domates', 'ekmek', 'salatalık', 'limon', 'karpuz'], ['Mutfakta yardım lazım!', 'I need help in the kitchen!'], ['Ellerine sağlık! Bugün yemek benden.', 'Bless your hands! Lunch is on me today.']],
  ['hatice', 'ye', ['peynir', 'zeytin', 'sucuk', 'pastırma', 'bal'], ['Bunu bir dene!', 'Try this!'], ['Nasıl? Köyden geldi!', 'Well? It came from the village!']],
  ['emre', 'ye', ['döner', 'dürüm', 'lahmacun', 'kumpir', 'pide'], ['Acıktın mı? Ocak sıcak!', 'Hungry? The grill’s hot!'], ['Afiyet olsun! Bir de ayran?', 'Enjoy! And an ayran?']],
  ['can', 'iç', ['kahve', 'çay', 'su'], ['Yeni çekirdek geldi.', 'New beans just came in.'], ['Güzel, değil mi? Bir tane daha?', 'Nice, isn’t it? Another one?']],
];
const RICA_OPEN = { hasan: () => qDone('q3'), huseyin: () => qDone('q3'), kemal: () => qDone('q3'), fadime: () => qDone('q3'), ali: () => qDone('q4'),
  burak: () => qDone('l1'), zeynep: () => qDone('l1'), selin: () => qDone('l1'), cem: () => qDone('l1') };
/* these ask about a specific one ("Pencereyi açar mısın?"): heard with the accusative, answered with it once you own that stone */
const RICA_DEF = ['huseyin-taşı', 'fadime-yıka', 'ali-getir', 'zeynep-aç', 'nur-kes'];
RICA_DAY.forEach(([npc, v, objs, lead, thanks]) => defineRica({ id: `${npc}-${v}`, npc, v, objs, lead, thanks, daily: 1, open: RICA_OPEN[npc], def: RICA_DEF.includes(`${npc}-${v}`) ? 1 : 0 }));
