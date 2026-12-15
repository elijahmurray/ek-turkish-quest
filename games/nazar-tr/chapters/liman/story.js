/* chapter story layer — see story.js for shapes and docs/STORY_BIBLE.md for canon */
/* ================= Chapter 2 · Limanlı (Writer 2) =================
   Cast: erol2, zeynep, selin, nuri, cem, fatma, burak, necati. Quests l1–l6 (l5e/l5m/l5c), DAILY dly0–dly7.
   Everything here patches data in place (same shapes as game3.js / game4.js) or fills the new story.js shapes.
   A few old-shape slots (ENC, AMB, TEACH, IDIOMS.erol2, REST.cem, TRADE.cem, NPC.cem.role) are defined as getters so
   the content is live today with the current engine; they read from the new shapes, so nothing is written twice.

   ENGINE REQUESTS
   1. PIECES: teachNext() should offer a piece only when PIECES[qid][i].by includes the NPC, and show hook[npc] above it.
      Bridge until then: TEACH.l1–l6 are getters that return PIECES as [tr, en] (fixes A3/L2: no more NPC lines taught
      as yours), but any NPC can still hand them out (A1) and they're still offered in `give` state (A2).
      l4 has 4 pieces (pain, since when, sleep, what to take); everything else has 3.
   2. ENCPOOL: read it natively (one moment per day, no repeats until the pool is used up, `once`, `after`), and save
      `gloss` (not `tip`) as the phrase card's English (U3, game.js:879). Bridge until then: ENC[id] for my cast is a
      getter that picks today's moment from ENCPOOL and returns the old shape [sit, tr, opts, tip]. It keeps its own
      state in game().encPick / encUsed / encDone; a `once` moment is retired only after it was answered that day.
   3. AMB: support a list per NPC with conditions (after a quest, time of day). Bridge: AMB[id] for my cast is a getter
      over LIM_AMB (stable per day and per 6-hour block, prefers lines unlocked by progress).
   4. VLINES: use busy (game.js:699, also needs siz for Selin/Zeynep), bye (game9.js:31), meet (game18.js:36,42) and
      point (townHelp in game10.js). `gate` is already wired for my quests via q.gate.
   5. Tokens: fill them in the English too (VLINES.point uses {kim} in both). Used here: {ad-bh} in the l1 win,
      {kim} in every VLINES.point.
   6. NPCX: put reg + knows into the AI prompt (game.js:671).
   7. (done, S3) Arrival card (audit L13): the Limanlı chapter's arrive card renders LIM_CARDS.arrive (chapters/liman.js).
   8. Cem shares the voice Iapetus with the male player (A9): please give him his own.
   9. dly6 (Necati's story): the AI path should accept any trip from {memleket}; the scripted model is now place-neutral.
   10. NUDGE.l1–l6 are added here (townHelp reads them); a `give`-state nudge for l2 shouldn't spoil the errand, so
       NUDGE.l2 only says Zeynep wants you. If you split NUDGE into give/open, use LIM_NUDGE_OPEN.l2.
   No test asserts Limanlı copy I changed (run_all passes), so no test edits are needed. */

/* ---------- people: roles (the AI prompt), register, what they know ---------- */
Object.assign(NPC.erol2, {
  role: 'the cheerful dolmuş driver from Çamlıköy, 42, always five minutes late and always in a hurry, now waiting at the Limanlı stop to drive people back to the village; speaks fast, simple sen, says "kardeşim", "Atla!", "Hadi hadi!", "Sabır, sabır…"; talks about the road, the goats that block it, arabesk on the radio and news from the village; knows you are Nermin’s grandchild because the whole village says so, and drove you here himself',
});
Object.assign(NPC.zeynep, {
  role: 'the owner of a small seaside pansiyon, 34, quick, organized, funny and always on the phone; speaks siz to guests and switches to sen once you are friends; says "Rahatınıza bakın", "Hemen hallederim", "Ay, inanmıyorum!"; talks about rooms, breakfast (kahvaltı on the terrace: menemen, pekmez, olives), plans for tomorrow and what you did yesterday, and likes to ask your opinion; about Nermin she knows only what Erol told her: you are her grandchild from Çamlıköy, looking for the pages of her book',
});
Object.assign(NPC.selin, {
  role: 'the town pharmacist (eczacı), 37, calm and precise, who explains things clearly and simply; always speaks siz and never switches; says "Geçmiş olsun", "Nasıl yardımcı olabilirim?", "Günde iki kere"; talks about health, sleep, the sun, medicine and her shy niece who wants to practise English; knows nothing about Nermin',
});
Object.assign(NPC.nuri, {
  role: 'a retired Turkish teacher (Nuri Hoca), 72, who plays tavla at the kıraathane all day and corrects grammar with a twinkle; speaks sen, says "evlat", "Aferin!", "Bir el daha?" and always has a question of the day; the only person in Limanlı who names grammar, in plain words ("past tense", "if…"), never jargon; talks about words, tavla, the kahvehane and the old days; about Nermin he knows only town gossip: you are the grandchild of the storyteller from Çamlıköy, gathering her book’s pages',
});
Object.defineProperty(NPC.cem, 'role', { configurable: true, enumerable: true, get() {
  const base = 'speaks sen, short and direct, says "Anlat bakalım" and "Ne fark yaratıyor?"; asks pointed questions and respects a clear answer; knows nothing about Nermin and judges you only by your work';
  return ({
    ent: `a former founder, 44, who now runs a coworking café on the harbor and makes angel investments; ${base}; uses a few business words (yatırım, sunum) and talks about startups, ideas and Istanbul’s investors`,
    mus: `the owner of the live-music bar on the harbor, 44, picky about who gets his stage; ${base}; uses a few stage words (sahne, set, ses kontrolü) and talks about music, Friday nights and Istanbul’s stages`,
    chef: `the owner of a busy harbor meyhane, 44, demanding but fair; ${base}; uses a few kitchen words (mutfak, meze, deneme) and talks about food, meze, the kitchen rush and Istanbul’s meyhanes`,
  })[game().career || 'ent'];
} });
Object.assign(NPC.fatma, {
  role: 'Fatma Hanım, 56, the loud, funny fishmonger at the harbor market who loves a good haggle; speaks sen and calls everyone "canım"; says "Gel gel gel!", "Taze taze!", "Senin hatırın için…", "Al, bu da benden!"; talks about fish (hamsi, çipura, lüfer, midye), prices, cooking and her son who is moving to Istanbul, and worries about him out loud; knows nothing about Nermin, only that you are Zeynep’s guest',
});
Object.assign(NPC.burak, {
  role: 'a chatty ferry deckhand, 22, who just got a full-time job and knows everyone on the harbor; speaks fast, friendly sen full of slang ("kanka", "valla", "aynen", "bak şimdi", "Benden!", "Naber?"); talks about the ferries, last night, plans for tonight (midye at the pier, a meyhane) and how scary Kaptan Necati is; knows nothing about Nermin',
});
Object.assign(NPC.necati, {
  role: 'the gruff but kind captain (kaptan) of the Istanbul ferry, 68, forty years at sea; speaks sen, few words, says "evlat", "Vapurumda torpil yok", "Hepsi bu mu?", "Hadi bakalım"; respects courage and a good story, talks about the sea, storms, the lodos and poyraz winds and old Istanbul, and quotes proverbs; as a small boy on his father’s ferry he saw young Nermin cross to Istanbul, always writing in her book, and he knows her brother Selim Bey',
});

Object.assign(NPCX, {
  erol2: { reg: 'sen', knows: 'You are Nermin’s grandchild (the whole village says so) and you are gathering her lost pages. He drove you to Limanlı. He knew Nermin only as the village storyteller.' },
  zeynep: { reg: 'siz→sen', knows: 'Only what Erol told her: you are Nermin Hanım’s grandchild from Çamlıköy, looking for the pages of an old book. She never met Nermin.' },
  selin: { reg: 'siz', knows: 'Nothing about Nermin. You are a new face in town.' },
  nuri: { reg: 'sen', knows: 'Only town gossip: you are the grandchild of Çamlıköy’s storyteller, gathering her book of words. He never met her and won’t invent memories.' },
  cem: { reg: 'sen', knows: 'Nothing about Nermin. He knows you by your work.' },
  fatma: { reg: 'sen', knows: 'Nothing about Nermin. You are Zeynep’s guest.' },
  burak: { reg: 'sen', knows: 'Nothing about Nermin. He has seen you around the pier.' },
  necati: { reg: 'sen', knows: 'As a small boy on his father’s ferry he saw young Nermin cross to Istanbul, always writing in her book. He knows her brother Selim Bey. Until the muhtar’s letter (end of l6) he doesn’t know you’re her grandchild.' },
});

/* ---------- quests l1–l6: words, not systems (ids, order, gates unchanged) ---------- */
Object.assign(QMAP.l1, {
  goal: 'Get a room at Zeynep’s pansiyon: say how many nights you’ll stay and ask whether breakfast is included.',
  success: 'the learner said how many nights they will stay (future tense, e.g. kalacağım) and asked about breakfast (kahvaltı) or the price',
  open: ['Hoş geldiniz! Erol sizden bahsetti. Pansiyonumuz denize sıfır. Kaç gece kalacaksınız?', 'Welcome! Erol told me about you. Our pansiyon is right on the sea. How many nights will you stay?'],
  opts: [['Üç gece kalacağım. Kahvaltı dahil mi?', 'I’ll stay three nights. Is breakfast included?', 1], ['Denizi çok seviyorum.', 'I really love the sea.', 0], ['Dün gece geldim.', 'I arrived last night.', 0]],
  win: ['Dahil tabii! Kahvaltı terasta, sekizden ona kadar. Odanız hazır, {ad-bh}!', 'Of course it’s included! Breakfast is on the terrace, eight to ten. Your room’s ready!'],
  nudge: ['Kaç gece düşünüyorsunuz? Kahvaltıyı da sorabilirsiniz.', 'How many nights are you thinking? You can ask about breakfast too.'],
  learn: [['Üç gece kalacağım.', 'I’ll stay three nights.'], ['Kahvaltı dahil mi?', 'Is breakfast included?'], ['Oda ne kadar?', 'How much is the room?']],
});
Object.assign(QMAP.l2, {
  give: ['Akşam balık yapacağım. Pazardan iki levrek alır mısınız? Pazarlık şart!', 'I’m cooking fish tonight. Could you get two sea bass at the market? Haggling is a must!'],
  accept: ['Tamam, hallederim!', 'Okay, I’ll take care of it!'],
  goal: 'Buy two sea bass (levrek) from Fatma Hanım, and talk the price down.',
  success: 'the learner asked for two sea bass (levrek) and bargained: said it was expensive, asked for a discount or offered a lower price',
  open: ['Gel gel gel! Balıklar sabah tutuldu. Levreğin kilosu dört yüz lira, canım.', 'Come, come, come! The fish were caught this morning. Sea bass is four hundred lira a kilo, dear.'],
  opts: [['İki tane alacağım ama biraz pahalı. Üç yüz elliye olur mu?', 'I’ll take two, but it’s a bit expensive. Would three-fifty work?', 1], ['Balık çok güzel kokuyor.', 'The fish smells really nice.', 0], ['Kilosu kaç lira?', 'How much is it a kilo?', 0]],
  win: ['Vay, pazarlıkçı çıktın! Peki, senin hatırın için üç yüz elli. Yarın çipura da gelir. Zeynep’e selam söyle!', 'Well, you turned out to be a haggler! Fine, three-fifty, just for you. Sea bream comes in tomorrow too. Say hi to Zeynep!'],
  nudge: ['Kaç tane istiyorsun canım? Fiyatı da konuşalım mı?', 'How many do you want, dear? Shall we talk price too?'],
  learn: [['Biraz pahalı.', 'It’s a bit expensive.'], ['Üç yüz elliye olur mu?', 'Would three hundred and fifty work?'], ['İki tane alacağım.', 'I’ll take two.']],
});
Object.assign(QMAP.l3, {
  goal: 'Burak wants to know what you did yesterday. Tell him at least two things, in order.',
  success: 'the learner described at least two things they did yesterday, in the past tense (-DI), ideally linked with sonra',
  open: ['Selam kanka! Dün seni iskelede gördüm valla. Dün ne yaptın?', 'Hey, mate! I saw you at the pier yesterday, I swear. What did you do yesterday?'],
  opts: [['Dün dolmuşla geldim. Sonra pansiyona yerleştim, akşam denize girdim.', 'I came by dolmuş yesterday. Then I checked into the pansiyon, and swam in the evening.', 1], ['Bugün denize gireceğim.', 'I’ll go for a swim today.', 0], ['Her gün yüzerim.', 'I swim every day.', 0]],
  win: ['Vay, dolu dolu bir gün! Akşam iskelede balık ekmek ya da midye yiyelim mi? Benden!', 'Wow, a packed day! Fish sandwiches or mussels at the pier tonight? My treat!'],
  nudge: ['Hadi anlat kanka! Önce ne yaptın, sonra?', 'Come on, tell me, mate! What did you do first, and then?'],
  learn: [['Dün dolmuşla geldim.', 'I came by dolmuş yesterday.'], ['Sonra pansiyona yerleştim.', 'Then I checked into the pansiyon.'], ['Akşam denize girdim.', 'In the evening I went for a swim.']],
});
Object.assign(QMAP.l4, {
  goal: 'You’ve had a headache since yesterday and couldn’t sleep. Tell the pharmacist and ask what you should take.',
  success: 'the learner described the problem (e.g. başım ağrıyor, uyuyamadım), ideally said since when (-DAn beri), and asked what to take or do',
  open: ['İyi günler, buyurun. Nasıl yardımcı olabilirim?', 'Good afternoon, go ahead. How can I help?'],
  opts: [['Dünden beri başım ağrıyor, hiç uyuyamadım. Ne almam lazım?', 'I’ve had a headache since yesterday, I couldn’t sleep at all. What should I take?', 1], ['Uyumak istiyorum.', 'I want to sleep.', 0], ['Bu ilaç güzel mi?', 'Is this medicine nice?', 0]],
  win: ['Geçmiş olsun. Bunu tok karnına alın, bol su için. Geçmezse doktora görünün.', 'Get well soon. Take this on a full stomach and drink lots of water. If it doesn’t pass, see a doctor.'],
  nudge: ['Neyiniz var? Ne zamandan beri?', 'What’s wrong? Since when?'],
  learn: [['Başım ağrıyor.', 'I have a headache.'], ['Dünden beri', 'since yesterday'], ['Hiç uyuyamadım.', 'I couldn’t sleep at all.'], ['Ne almam lazım?', 'What should I take?']],
});
Object.assign(QMAP.l5e, {
  goal: 'Cem invests in small companies. Tell him what yours makes, who it’s for and why it helps.',
  success: 'the learner explained what their company makes and who it is for (… için), or what problem it solves',
  open: ['Bir şirketin varmış, duydum. Anlat bakalım: tam olarak ne yapıyorsunuz?', 'I hear you have a company. Go on, then: what exactly do you do?'],
  opts: [['Küçük işletmeler için bir uygulama yapıyoruz. İşlerini kolaylaştırıyor.', 'We make an app for small businesses. It makes their work easier.', 1], ['Şirketim çok güzel.', 'My company is very nice.', 0], ['Bana para lazım.', 'I need money.', 0]],
  win: ['Güzel, net anlattın! İstanbul’a gidince beni ara. Belki birkaç kişiyle tanıştırırım.', 'Nice, clear pitch! Call me when you get to Istanbul. Maybe I’ll introduce you to a few people.'],
  nudge: ['Güzel, ama biraz aç. Kimin için? Ne fark yaratıyor?', 'Nice, but open it up a bit. Who’s it for? What difference does it make?'],
  learn: [['Bir uygulama yapıyoruz.', 'We make an app.'], ['Küçük işletmeler için', 'for small businesses'], ['İşlerini kolaylaştırıyor.', 'It makes their work easier.']],
});
Object.assign(QMAP.l5m, {
  goal: 'Cem runs the harbor bar. Tell him what you play and ask for a Friday slot.',
  success: 'the learner said what they play and asked to play a set or proposed a time (e.g. çalabilir miyim?)',
  open: ['Müzisyenmişsin, öyle mi? Ne tür müzik yapıyorsun? Sahnem herkese açık değil.', 'So you’re a musician, huh? What kind of music do you make? My stage isn’t open to just anyone.'],
  opts: [['Bağlama çalıyorum, halk müziği. Cuma akşamı bir set çalabilir miyim?', 'I play the bağlama, folk music. Could I play a set on Friday evening?', 1], ['Müziği çok seviyorum.', 'I really love music.', 0], ['Gitarım yok.', 'I don’t have a guitar.', 0]],
  win: ['Tamam, cuma saat dokuzda sahne senin! Beğenirlerse her hafta gelirsin.', 'Okay, Friday at nine, the stage is yours! If they like you, you come every week.'],
  nudge: ['Peki, ne çalıyorsun? Benden ne istiyorsun?', 'So what do you play? And what do you want from me?'],
  learn: [['Bağlama çalıyorum.', 'I play the bağlama.'], ['Cuma akşamı', 'on Friday evening'], ['Bir set çalabilir miyim?', 'Could I play a set?']],
});
Object.assign(QMAP.l5c, {
  goal: 'Cem runs a meyhane. Tell him what you can cook and ask for a trial evening in his kitchen.',
  success: 'the learner said what they can cook (-Abiliyorum) and asked to do a trial (deneme) or to work in the kitchen',
  open: ['Aşçıymışsın, öyle mi? Bizim mutfakta iş hiç bitmez. Ne pişirebiliyorsun?', 'So you’re a cook, huh? The work never ends in our kitchen. What can you cook?'],
  opts: [['Meze ve balık yapabiliyorum. Bir akşam deneme yapabilir miyim?', 'I can make meze and fish. Could I do a trial one evening?', 1], ['Yemek yemeyi seviyorum.', 'I love eating.', 0], ['Mutfak çok büyük.', 'The kitchen is very big.', 0]],
  win: ['Olur! Yarın akşam altıda gel, önlüğünü de getir. Bakalım elin ne kadar hızlı.', 'Sure! Come tomorrow at six, and bring your apron. Let’s see how quick your hands are.'],
  nudge: ['Peki, ne yapabiliyorsun? Benden ne istiyorsun?', 'So what can you make? And what do you want from me?'],
  learn: [['Meze ve balık yapabiliyorum.', 'I can make meze and fish.'], ['Bir akşam', 'one evening'], ['Deneme yapabilir miyim?', 'Could I do a trial?']],
});
Object.assign(QMAP.l6, {
  goal: 'The Istanbul ferry is full. Convince Kaptan Necati: if he takes you, what will you do? Promise it.',
  success: 'the learner made a convincing case about what they will do in Istanbul if he takes them, ideally with a condition (-sA / -rsA) and a promise (-AcAğIm, söz veriyorum)',
  open: ['Vapur dolu evlat, yer yok. Neden bu kadar acelen var?', 'The ferry’s full, kid, there’s no room. Why are you in such a hurry?'],
  opts: [['Beni alırsanız İstanbul’da hayalimdeki işi kuracağım. Söz veriyorum!', 'If you take me, I’ll build my dream job in Istanbul. I promise!', 1], ['İstanbul çok büyük bir şehir.', 'Istanbul is a very big city.', 0], ['Vapurları seviyorum.', 'I like ferries.', 0]],
  copt: {
    ent: ['Beni alırsanız İstanbul’da şirketimi büyüteceğim. Söz veriyorum!', 'If you take me, I’ll grow my company in Istanbul. I promise!'],
    mus: ['Beni alırsanız Kadıköy’de konser vereceğim. Söz veriyorum!', 'If you take me, I’ll play a concert in Kadıköy. I promise!'],
    chef: ['Beni alırsanız İstanbul’da kendi meyhanemi açacağım. Söz veriyorum!', 'If you take me, I’ll open my own meyhane in Istanbul. I promise!'],
  },
  win: ['Ha! Peki, ikna oldum. Kaptan köşkünde sana yer var. Yarın sabah yedide burada ol! Lodos çıkmazsa tabii.', 'Ha! Fine, I’m convinced. There’s a spot for you in the wheelhouse. Be here at seven tomorrow! If the lodos doesn’t blow, that is.'],
  nudge: ['Hepsi bu mu? Seni alırsam ne olacak, onu söyle.', 'Is that all? Tell me what happens if I take you.'],
  sgate: ['Vapurumda torpil yok evlat. Önce Nuri Hoca’dan Ek taşlarını topla, sonra konuşuruz.', 'No favours on my ferry, kid. First collect Ek stones from Nuri Hoca, then we’ll talk.'],
  learn: [['Beni alırsanız…', 'If you take me…'], ['Söz veriyorum!', 'I promise!'], ['Size bir çay borcum olur.', 'I’ll owe you a tea.']],
});

/* who may teach what: the player's lines only, never the quest NPC's own lines (bible §6) */
const LIM_CAREER_PROMISE = { ent: ['İstanbul’da şirketimi büyüteceğim.', 'I’ll grow my company in Istanbul.'], mus: ['Kadıköy’de konser vereceğim.', 'I’ll play a concert in Kadıköy.'], chef: ['İstanbul’da meyhanemi açacağım.', 'I’ll open my meyhane in Istanbul.'] };
Object.assign(PIECES, {
  l1: [
    { tr: 'Üç gece kalacağım.', en: 'I’ll stay three nights.', by: ['erol2', 'nuri'], hook: {
      erol2: ['Zeynep “Kaç gece?” diye sorar. De ki:', 'Zeynep will ask “How many nights?” Say:'],
      nuri: ['Gelecek zaman: “kalacağım”. Mesela:', 'Future tense: “kalacağım”, I will stay. For example:'] } },
    { tr: 'Kahvaltı dahil mi?', en: 'Is breakfast included?', by: ['burak', 'erol2'], hook: {
      burak: ['Kanka, önce kahvaltıyı sor. Bak şimdi:', 'Mate, ask about breakfast first. Look:'],
      erol2: ['Zeynep’in kahvaltısı meşhurdur. Sor bakalım:', 'Zeynep’s breakfast is famous. Go on, ask:'] } },
    { tr: 'Oda ne kadar?', en: 'How much is the room?', by: ['fatma', 'burak'], hook: {
      fatma: ['Canım, fiyatı sormadan yerleşme! De ki:', 'Dear, don’t move in without asking the price! Say:'],
      burak: ['Fiyatı sor kanka, yazın her şey tuzlu:', 'Ask the price, mate. In summer everything’s pricey:'] } },
  ],
  l2: [
    { tr: 'Biraz pahalı.', en: 'It’s a bit expensive.', by: ['burak', 'zeynep'], hook: {
      burak: ['Fatma Abla’nın ilk fiyatını ödeme! De ki:', 'Never pay Fatma Abla’s first price! Say:'],
      zeynep: ['Fatma Hanım fiyat söyleyince şöyle deyin:', 'When Fatma Hanım names a price, say:'] } },
    { tr: 'Üç yüz elliye olur mu?', en: 'Would three hundred and fifty work?', by: ['nuri', 'cem'], hook: {
      nuri: ['Pazarlıkta: rakam, sonra “-e olur mu?”', 'Haggling: a number, then “-e olur mu?” (would … work?)'],
      cem: ['Pazarlıkta rakamı önce sen söyle:', 'When you haggle, name your number first:'] } },
    { tr: 'İki tane alacağım.', en: 'I’ll take two.', by: ['zeynep'], hook: {
      zeynep: ['İki levrek lazım. Fatma Hanım’a deyin:', 'We need two sea bass. Tell Fatma Hanım:'] } },
  ],
  l3: [
    { tr: 'Dün dolmuşla geldim.', en: 'I came by dolmuş yesterday.', by: ['erol2', 'nuri'], hook: {
      erol2: ['Dün seni ben getirdim ya! De ki:', 'I’m the one who drove you here! Say:'],
      nuri: ['Geçmiş zaman: geldim, gittim. Mesela:', 'Past tense: geldim, gittim (I came, I went). For example:'] } },
    { tr: 'Sonra pansiyona yerleştim.', en: 'Then I checked into the pansiyon.', by: ['zeynep', 'nuri'], hook: {
      zeynep: ['Dün pansiyonuma yerleştiniz ya. Şöyle anlatın:', 'You checked in with me yesterday. Tell it like this:'],
      nuri: ['“Sonra” deyince hikâye devam eder:', 'Say “sonra” (then) and the story goes on:'] } },
    { tr: 'Akşam denize girdim.', en: 'In the evening I went for a swim.', by: ['fatma'], hook: {
      fatma: ['Dün seni denizde gördüm canım! De ki:', 'I saw you in the sea yesterday, dear! Say:'] } },
  ],
  l4: [
    { tr: 'Başım ağrıyor.', en: 'I have a headache.', by: ['zeynep', 'fatma'], hook: {
      zeynep: ['Yüzünüz solgun. Eczanede şöyle deyin:', 'You look pale. At the pharmacy, say:'],
      fatma: ['Başın mı ağrıyor canım? Selin’e de ki:', 'Headache, dear? Tell Selin:'] } },
    { tr: 'Dünden beri', en: 'since yesterday', by: ['nuri'], hook: {
      nuri: ['Ne zamandan beri? “-den beri” ile söyle:', 'Since when? Say it with “-den beri”:'] } },
    { tr: 'Hiç uyuyamadım.', en: 'I couldn’t sleep at all.', by: ['zeynep', 'burak'], hook: {
      zeynep: ['Gece ışığınız yanıyordu. Deyin ki:', 'Your light was on all night. Say:'],
      burak: ['Uykusuz musun kanka? Şöyle de:', 'No sleep, mate? Say it like this:'] } },
    { tr: 'Ne almam lazım?', en: 'What should I take?', by: ['burak', 'cem'], hook: {
      burak: ['Selin Abla’ya sadece şunu sor:', 'Just ask Selin Abla this:'],
      cem: ['Derdini anlat, sonra şunu sor:', 'Say what’s wrong, then ask:'] } },
  ],
  l5e: [
    { tr: 'Bir uygulama yapıyoruz.', en: 'We make an app.', by: ['nuri'], hook: {
      nuri: ['“Biz” için: yapıyoruz. Mesela:', 'For “we”: yapıyoruz. For example:'] } },
    { tr: 'Küçük işletmeler için', en: 'for small businesses', by: ['burak'], hook: {
      burak: ['Cem hep “Kimin için?” diye sorar. De ki:', 'Cem always asks “Who’s it for?” Say:'] } },
    { tr: 'İşlerini kolaylaştırıyor.', en: 'It makes their work easier.', by: ['zeynep'], hook: {
      zeynep: ['Benim gibi küçük işletmeler için mi? Deyin:', 'For small businesses like mine? Then say:'] } },
  ],
  l5m: [
    { tr: 'Bağlama çalıyorum, halk müziği.', en: 'I play the bağlama, folk music.', by: ['nuri'], hook: {
      nuri: ['Enstrüman “çalınır”, evlat. Mesela:', 'You “çalmak” (play) an instrument, kid. For example:'] } },
    { tr: 'Cuma akşamı', en: 'on Friday evening', by: ['burak'], hook: {
      burak: ['Cuma akşamları iskele dolu kanka. Söyle:', 'Friday nights the pier is packed, mate. Say:'] } },
    { tr: 'Bir set çalabilir miyim?', en: 'Could I play a set?', by: ['zeynep'], hook: {
      zeynep: ['Cem’den kibarca izin isteyin:', 'Ask Cem for permission, politely:'] } },
  ],
  l5c: [
    { tr: 'Meze ve balık yapabiliyorum.', en: 'I can make meze and fish.', by: ['nuri', 'fatma'], hook: {
      nuri: ['Ne yapabilirsin? “-ebiliyorum” ile söyle:', 'What can you do? Say it with “-ebiliyorum”:'],
      fatma: ['Balığı benden al, Cem’e de ki:', 'Get your fish from me, and tell Cem:'] } },
    { tr: 'Bir akşam', en: 'one evening', by: ['burak'], hook: {
      burak: ['Cem akşamları mutfakta kanka. De ki:', 'Cem’s in the kitchen evenings, mate. Say:'] } },
    { tr: 'Deneme yapabilir miyim?', en: 'Could I do a trial?', by: ['zeynep'], hook: {
      zeynep: ['Cem’e bir deneme teklif edin:', 'Offer Cem a trial shift:'] } },
  ],
  l6: [
    { tr: 'Beni alırsanız…', en: 'If you take me…', by: ['nuri'], hook: {
      nuri: ['Kaptana bir şart söyle: “-ırsanız”. Mesela:', 'Give the captain an “if”: “-ırsanız”. For example:'] } },
    { get tr() { return LIM_CAREER_PROMISE[game().career || 'ent'][0]; }, get en() { return LIM_CAREER_PROMISE[game().career || 'ent'][1]; }, by: ['burak'], hook: {
      burak: ['Kaptan hayalleri sever kanka. Söyle:', 'The captain likes a dream, mate. Tell him:'] } },
    { tr: 'Söz veriyorum!', en: 'I promise!', by: ['fatma', 'zeynep'], hook: {
      fatma: ['Necati söze önem verir canım. De ki:', 'Necati sets great store by a promise, dear. Say:'],
      zeynep: ['Kaptan söz ister. Şöyle deyin:', 'The captain wants a promise. Say:'] } },
  ],
});
/* bridge (engine request 1): today's engine reads TEACH */
['l1', 'l2', 'l3', 'l4', 'l5e', 'l5m', 'l5c', 'l6'].forEach(id => Object.defineProperty(TEACH, id, { configurable: true, enumerable: true, get: () => PIECES[id].map(p => [p.tr, p.en]) }));

/* why someone is waiting, said the way a neighbor would (townHelp) */
const LIM_NUDGE_OPEN = { l2: ['Pazar meydanın altında. Fatma Hanım’ın tezgâhı orada.', 'The market is at the bottom of the square — Fatma Hanım’s stall is there.'] };
Object.assign(NUDGE, {
  l1: ['Zeynep’in pansiyonu batıda, beyaz bina.', 'Zeynep’s pansiyon is the white building to the west. She’ll sort you a room.'],
  l2: ['Zeynep seni arıyordu. Bir işi var galiba.', 'Zeynep was looking for you. I think she has an errand.'],
  l3: ['Burak seni soruyordu. İskelede.', 'Burak was asking about you. He’s on the quay by the pier.'],
  l4: ['Yüzün solgun. Eczane yukarıda, yeşil tabelalı.', 'You look pale. The pharmacy is at the top of town, with the green sign.'],
  l5e: ['Cem seninle iş konuşmak istiyor.', 'Cem wants to talk business. His place is on the east side of the square.'],
  l5m: ['Cem seninle iş konuşmak istiyor.', 'Cem wants to talk business. His place is on the east side of the square.'],
  l5c: ['Cem seninle iş konuşmak istiyor.', 'Cem wants to talk business. His place is on the east side of the square.'],
  l6: ['Kaptan Necati iskelenin ucunda. Hazır mısın?', 'Kaptan Necati is at the end of the pier. Ready to convince him?'],
});

/* ---------- daily requests (ids are by position: keep the order) ---------- */
const LIM_DAILY = [
  { npc: 'fatma', title: 'Bugünün balığı', goal: 'Ask Fatma Hanım which fish is best today and how you should cook it.',
    open: ['Gel gel gel! Bugün ne arıyorsun, canım?', 'Come, come, come! What are you after today, dear?'],
    opts: [['Bugün hangi balık iyi? Nasıl pişirmeliyim?', 'Which fish is good today? How should I cook it?', 1], ['Balık sevmem.', 'I don’t like fish.', 0], ['Dün buradaydım.', 'I was here yesterday.', 0]],
    win: ['Bugün çipura çok iyi. Izgara yap, üstüne biraz limon sık, yeter!', 'Sea bream is great today. Grill it, squeeze a little lemon on top, and that’s it!'],
    nudge: ['Ne istiyorsun canım? Sor bakalım!', 'What do you want, dear? Go on, ask!'],
    learn: [['Bugün hangi balık iyi?', 'Which fish is good today?'], ['Nasıl pişirmeliyim?', 'How should I cook it?']] },
  { npc: 'fatma', title: 'Oğlum İstanbul’a gidiyor', goal: 'Fatma Hanım’s son is moving to Istanbul. Give her two pieces of advice for him.',
    open: ['Oğlum İstanbul’a taşınıyor, çok endişeliyim. Sence ne yapmalı?', 'My son is moving to Istanbul and I’m so worried. What should he do, do you think?'],
    opts: [['Bence önce işine yakın bir ev bulmalı. Bir de vapuru kullansın.', 'I think first he should find a place near his work. And he should take the ferry.', 1], ['İstanbul büyük.', 'Istanbul is big.', 0], ['Endişelenme.', 'Don’t worry.', 0]],
    win: ['Ah, ne güzel söyledin. Ona aynen böyle söyleyeceğim!', 'Ah, you put that so well. I’ll tell him exactly that!'],
    nudge: ['Peki ama ne yapmalı? Bir tavsiye ver!', 'But what should he do? Give me some advice!'],
    learn: [['İşine yakın bir ev bulmalı.', 'He should find a place near his work.'], ['Vapuru kullansın.', 'He should take the ferry.']] },
  { npc: 'burak', title: 'Bu akşam', goal: 'Burak is bored. Suggest a plan for tonight and agree on a time and place.',
    open: ['Of kanka, çok sıkıldım. Bu akşam ne yapsak?', 'Ugh, mate, I’m so bored. What should we do tonight?'],
    opts: [['Saat sekizde sahilde yürüyelim mi? Sonra bir şey içeriz.', 'Shall we walk along the shore at eight? Then we’ll grab a drink.', 1], ['Dün sinemaya gittim.', 'I went to the cinema yesterday.', 0], ['Ben de sıkıldım.', 'I’m bored too.', 0]],
    win: ['Aynen, süper fikir! Sekizde iskelede buluşalım.', 'Yes, great idea! Let’s meet at the pier at eight.'],
    nudge: ['Hadi bir fikir ver! Ne yapalım, saat kaçta?', 'Come on, give me an idea! What should we do, and when?'],
    learn: [['Sahilde yürüyelim mi?', 'Shall we walk along the shore?'], ['Sekizde iskelede buluşalım.', 'Let’s meet at the pier at eight.']] },
  { npc: 'zeynep', title: 'Mavi mi, beyaz mı?', goal: 'Zeynep wants your opinion: should she paint the pansiyon blue or white? Say what you think, and why.',
    open: ['Pansiyonu boyatacağım. Sizce mavi mi olsun, beyaz mı?', 'I’m having the pansiyon painted. Do you think it should be blue or white?'],
    opts: [['Bence beyaz olsun, çünkü deniz kenarında daha ferah görünür.', 'I think white, because it looks fresher by the sea.', 1], ['Mavi bir renk.', 'Blue is a colour.', 0], ['Boyamak zor.', 'Painting is hard.', 0]],
    win: ['Haklısınız, beyaz daha ferah. Kapıları da mavi yaparız!', 'You’re right, white is fresher. We’ll do the doors in blue!'],
    nudge: ['Siz hangisini seçerdiniz? Neden?', 'Which would you choose? Why?'],
    learn: [['Bence beyaz olsun.', 'I think it should be white.'], ['Çünkü daha ferah görünür.', 'Because it looks fresher.']] },
  { npc: 'selin', title: 'Yeğenim', goal: 'Selin’s niece wants to practise English. Offer to help and suggest when you could meet.',
    open: ['Yeğenim İngilizce pratik yapmak istiyor ama çok utangaç.', 'My niece wants to practise English, but she’s very shy.'],
    opts: [['İsterseniz ona yardım edebilirim. Cumartesi buluşabiliriz.', 'If you like, I can help her. We could meet on Saturday.', 1], ['İngilizce zor.', 'English is hard.', 0], ['Utangaç mısınız?', 'Are you shy?', 0]],
    win: ['Çok sevinir! Cumartesi saat üçte eczanenin önünde olur mu?', 'She’ll be so happy! Saturday at three, in front of the pharmacy?'],
    nudge: ['Bir fikriniz var mı? Nasıl yardımcı olabilirsiniz?', 'Any ideas? How could you help?'],
    learn: [['Ona yardım edebilirim.', 'I can help her.'], ['Cumartesi buluşabiliriz.', 'We could meet on Saturday.']] },
  { npc: 'cem', title: 'Köy mü, şehir mi?', goal: 'Cem asks what you think of Limanlı so far. Compare it with the village.',
    open: ['Limanlı’yı nasıl buldun? Köyden farklı mı?', 'How are you finding Limanlı? Is it different from the village?'],
    opts: [['Limanlı köyden daha kalabalık, ama daha eğlenceli.', 'Limanlı is busier than the village, but more fun.', 1], ['Köy güzel.', 'The village is nice.', 0], ['Limanlı’dayım.', 'I’m in Limanlı.', 0]],
    win: ['Aynen öyle! Ama köyün huzuru da bambaşka, değil mi?', 'Exactly! But the peace of the village is something else, right?'],
    nudge: ['Peki, neresi daha güzel? Neden?', 'So which is nicer? Why?'],
    learn: [['Köyden daha kalabalık.', 'Busier than the village.'], ['Köyden farklı.', 'Different from the village.']] },
  { npc: 'necati', title: 'Bir hikâye', goal: 'Kaptan Necati wants a story. Tell him about a journey you made.',
    open: ['Hadi evlat, bir hikâye anlat. Hiç uzun bir yolculuk yaptın mı?', 'Come on, kid, tell me a story. Have you ever made a long journey?'],
    opts: [['Bir kere gemiyle bir adaya gittim. Fırtına çıktı ama çok güzeldi!', 'Once I went to an island by boat. A storm blew up, but it was wonderful!', 1], ['Yolculuk güzel.', 'Travel is nice.', 0], ['Yarın gideceğim.', 'I’ll go tomorrow.', 0]],
    win: ['Vay, fırtına ha! Ben de gençken Marsilya’ya gittim. O da başka bir hikâye…', 'Wow, a storm, eh! I went to Marseille when I was young. That’s another story…'],
    nudge: ['Nereye gittin? Ne oldu? Anlat!', 'Where did you go? What happened? Tell me!'],
    learn: [['Bir kere … gittim.', 'Once I went to …'], ['Fırtına çıktı.', 'A storm blew up.']] },
  { npc: 'nuri', title: 'Piyango', goal: 'Nuri Hoca’s question of the day: what would you do if you won the lottery?',
    open: ['Bugünün sorusu: piyangoyu kazansan ne yapardın?', 'Today’s question: what would you do if you won the lottery?'],
    opts: [['Piyangoyu kazansam Ege’de denize bakan bir ev alırdım.', 'If I won the lottery, I’d buy a house on the Aegean facing the sea.', 1], ['Piyango pahalı.', 'The lottery is expensive.', 0], ['Kazandım!', 'I won!', 0]],
    win: ['Aferin! Ben kazansam bu kıraathaneyi alırdım. Tavla bedava olurdu!', 'Well done! If I won, I’d buy this kıraathane. Tavla would be free!'],
    nudge: ['Hadi, hayal et! Kazansan ne yapardın?', 'Go on, dream! What would you do if you won?'],
    learn: [['Kazansam … alırdım.', 'If I won, I’d buy …'], ['Ne yapardın?', 'What would you do?']] },
];
LIM_DAILY.forEach((d, i) => { if (DAILY[i] && DAILY[i].npc === d.npc) Object.assign(DAILY[i], d); });

/* ---------- daily texture ---------- */
const LIM_DAY = () => Math.floor(Date.parse(dkey()) / 864e5);
const LIM_SEED = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/* quick reactions: ≥4 moments each, from their own life; distractors are real formulas that are wrong HERE */
Object.assign(ENCPOOL, {
  erol2: [
    { sit: 'A herd of goats has blocked Erol’s dolmuş on the road again.', line: ['Bu keçiler her gün yolda!', 'These goats are on the road every day!'], opts: ['Sabır, sabır…', 'Hayırlı olsun!', 'Afiyet olsun!'], gloss: 'Patience, patience…', tip: '“Sabır” means patience. People often say it twice, to themselves as much as anyone.' },
    { sit: 'Erol is wiping down the dolmuş in the midday heat.', line: ['Of, araba fırın gibi!', 'Ugh, the car’s like an oven!'], opts: ['Kolay gelsin!', 'Çok yaşa!', 'Hoş bulduk!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for anyone working right now.' },
    { sit: 'Erol is on his break, eating a simit at the wheel.', line: ['Mola verdim, simit yiyorum.', 'I’m on a break, having a simit.'], opts: ['Afiyet olsun!', 'Eline sağlık!', 'Geçmiş olsun.'], gloss: 'Enjoy your food!', tip: '“Afiyet olsun” is for someone eating. “Eline sağlık” would be for whoever made it.' },
    { sit: 'Erol bangs his head on the dolmuş door.', line: ['Ah, kafam!', 'Ow, my head!'], opts: ['Geçmiş olsun!', 'Kolay gelsin!', 'Maşallah!'], gloss: 'Ouch, I hope it’s okay!', tip: '“Geçmiş olsun” (may it pass) is for any small accident or illness.' },
    { sit: 'Erol has just driven in from Çamlıköy with news.', line: ['Ayşe Teyze sana selam söyledi!', 'Ayşe Teyze says hi!'], opts: ['Sağ olsun! Benden de selam söyle.', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Bless her! Say hi from me too.', tip: 'Answer a “selam” with “Sağ olsun!”, and send one back: “Benden de selam söyle.”' },
  ],
  zeynep: [
    { sit: 'Zeynep opens your balcony shutters: the whole bay is right there.', line: ['Nasıl, manzarayı beğendiniz mi?', 'Well, do you like the view?'], opts: ['Bayıldım!', 'Geçmiş olsun.', 'Kolay gelsin!'], gloss: 'I love it!', tip: '“Bayıldım”, literally “I fainted”, means “I love it!”' },
    { sit: 'Zeynep sets down the menemen she cooked for breakfast.', line: ['Menemeni ben yaptım. Nasıl olmuş?', 'I made the menemen myself. How is it?'], opts: ['Elinize sağlık, çok güzel olmuş!', 'Geçmiş olsun.', 'Hoş bulduk!'], gloss: 'Thank you, it’s lovely! (lit. health to your hands)', tip: '“Elinize sağlık” thanks whoever cooked or made something.' },
    { sit: 'Zeynep is juggling two phones and a booking book.', line: ['Ay, bugün telefon hiç susmadı!', 'Oh, the phone hasn’t stopped all day!'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for someone busy working.' },
    { sit: 'Zeynep hands you a beach towel on your way out.', line: ['Plaj havlunuz, buyurun.', 'Here’s your beach towel.'], opts: ['Çok naziksiniz, sağ olun!', 'Elinize sağlık!', 'Afiyet olsun!'], gloss: 'That’s very kind, thank you!', tip: 'For a small kindness: “Çok naziksiniz.” “Elinize sağlık” is only for something she made.' },
    { sit: 'A painter has just hung the pansiyon’s brand-new sign.', line: ['Yeni tabelamızı astık!', 'We’ve hung our new sign!'], opts: ['Hayırlı olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Congratulations, may it bring luck!', tip: '“Hayırlı olsun” greets anything new: a sign, a job, a home.', once: 1 },
  ],
  selin: [
    { sit: 'Selin is locking up the pharmacy after a long shift.', line: ['Of, bugün çok yoğundu. Kapatıyorum.', 'Phew, it was so busy today. I’m closing up.'], opts: ['İyi dinlenmeler, iyi akşamlar!', 'Kolay gelsin!', 'Afiyet olsun!'], gloss: 'Rest well, good evening!', tip: '“İyi dinlenmeler” (rest well) is for someone whose work is done. “Kolay gelsin” is for work still going on.' },
    { sit: 'A delivery has arrived. Selin is counting boxes of medicine.', line: ['Yeni ilaçlar geldi, hepsini sayıyorum.', 'New medicine came in, I’m counting it all.'], opts: ['Kolay gelsin!', 'İyi dinlenmeler!', 'Hayırlı olsun!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for work in progress.' },
    { sit: 'Selin sneezes behind the counter.', line: ['Hapşu! Pardon.', 'Achoo! Sorry.'], opts: ['Çok yaşayın!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze: “Çok yaşa(yın)!” She’ll answer “Siz de görün!”' },
    { sit: 'It’s hot. Selin pours you a glass of water while you wait.', line: ['Buyurun, bir bardak su. Bugün çok sıcak.', 'Here, a glass of water. It’s very hot today.'], opts: ['Çok naziksiniz, teşekkürler.', 'Elinize sağlık!', 'Kolay gelsin!'], gloss: 'That’s very kind, thank you.', tip: 'For a small kindness: “Çok naziksiniz.” Save “Elinize sağlık” for things someone made.' },
    { sit: 'Selin is beaming at her phone: news from her niece.', line: ['Yeğenim İngilizce sınavını geçti!', 'My niece passed her English exam!'], opts: ['Helal olsun, tebrikler!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Well done her, congratulations!', tip: '“Helal olsun” is respect for something someone achieved.', once: 1, after: 'l4' },
  ],
  nuri: [
    { sit: 'Nuri Hoca beats you at tavla for the third time in a row.', line: ['Bir el daha?', 'Another round?'], opts: ['Yok, pes ediyorum!', 'Afiyet olsun!', 'Hoş bulduk!'], gloss: 'No, I give up!', tip: '“Pes ediyorum” means “I give up”. Useful against Nuri Hoca.' },
    { sit: 'Nuri Hoca pours you a tea he brewed himself.', line: ['Çayı ben demledim. İç bakalım.', 'I brewed the tea myself. Go on, drink.'], opts: ['Elinize sağlık, hocam!', 'Afiyet olsun!', 'Kolay gelsin!'], gloss: 'Thank you, it’s lovely! (lit. health to your hands)', tip: '“Elinize sağlık” thanks whoever made it. “Afiyet olsun” is what HE says to YOU.' },
    { sit: 'Nuri Hoca finally beats his old rival at tavla, and does a little dance.', line: ['Sonunda Rıfat’ı yendim!', 'I finally beat Rıfat!'], opts: ['Helal olsun, hocam!', 'Geçmiş olsun.', 'Kolay gelsin!'], gloss: 'Well done, sir!', tip: '“Helal olsun” is respect for something someone achieved.' },
    { sit: 'You walk into the kıraathane. Nuri Hoca waves you over.', line: ['Hoş geldin evlat!', 'Welcome, kid!'], opts: ['Hoş bulduk, hocam!', 'Hoş geldiniz!', 'Rica ederim.'], gloss: 'Glad to be here, sir! (the fixed reply)', tip: 'The fixed answer to “Hoş geldin” is “Hoş bulduk”. “Hocam” is how you address a teacher.' },
    { sit: 'Nuri Hoca shows you a photo: his grandson’s first day at school.', line: ['Torunum bugün okula başladı!', 'My grandson started school today!'], opts: ['Hayırlı olsun, hocam!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'May it go well, sir!', tip: '“Hayırlı olsun” greets any new beginning.', once: 1 },
  ],
  cem: [
    { sit: 'The power has gone out at Cem’s place, again.', line: ['Yine elektrik kesildi, inanamıyorum!', 'The power’s out again, I can’t believe it!'], opts: ['Boş ver, olur böyle şeyler.', 'Maşallah!', 'Eline sağlık!'], gloss: 'Never mind, these things happen.', tip: '“Boş ver” (let it go) is for small annoyances.' },
    { sit: 'Cem is carrying crates in for a packed evening.', line: ['Bu akşam her yer dolu!', 'Every seat is booked tonight!'], opts: ['Kolay gelsin!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for anyone working right now.' },
    { sit: 'It’s four in the afternoon and Cem is finally eating lunch.', line: ['Ancak şimdi yemek yiyebiliyorum.', 'I only get to eat now.'], opts: ['Afiyet olsun!', 'Eline sağlık!', 'Kolay gelsin!'], gloss: 'Enjoy your meal!', tip: '“Afiyet olsun” is for someone eating.' },
    { sit: 'Cem grabs a hot pot without a cloth.', line: ['Ah, elim yandı!', 'Ow, I burned my hand!'], opts: ['Geçmiş olsun!', 'Eline sağlık!', 'Hayırlı olsun!'], gloss: 'Ouch, I hope it’s okay!', tip: '“Geçmiş olsun” is for small accidents too. (“Eline sağlık” is about hands, but it means “well made”.)' },
    { sit: 'Cem waves a newspaper: his place got a glowing write-up.', line: ['Gazetede bizden bahsettiler!', 'The paper wrote about us!'], opts: ['Helal olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Well done, you earned it!', tip: '“Helal olsun” is respect for an achievement.', once: 1 },
  ],
  fatma: [
    { sit: 'Fatma Hanım slips a free lemon into your bag.', line: ['Al, bu da benden!', 'Here, this one’s on me!'], opts: ['Çok naziksiniz, sağ olun!', 'Rica ederim.', 'Afiyet olsun!'], gloss: 'That’s very kind, thank you!', tip: 'For a small gift: “Çok naziksiniz” (you’re very kind). “Rica ederim” answers thanks; it doesn’t give them.' },
    { sit: 'Fatma Hanım has been shouting prices since dawn. Her voice is going.', line: ['Sabahtan beri bağırıyorum, sesim kısıldı!', 'I’ve been shouting since morning, I’m losing my voice!'], opts: ['Kolay gelsin, Fatma Hanım!', 'Afiyet olsun!', 'Hoş bulduk!'], gloss: 'Hope it goes easy, Fatma Hanım!', tip: '“Kolay gelsin” is for someone hard at work.' },
    { sit: 'Fatma Hanım nicks her finger cleaning a fish.', line: ['Ay, parmağımı kestim!', 'Ow, I cut my finger!'], opts: ['Geçmiş olsun!', 'Eline sağlık!', 'Kolay gelsin!'], gloss: 'Ouch, I hope it’s okay!', tip: '“Geçmiş olsun” is for any small accident.' },
    { sit: 'A street cat runs off with a fish from Fatma Hanım’s stall. She laughs.', line: ['Bak şu hırsıza! Yine balık kaptı!', 'Look at that thief! Grabbed a fish again!'], opts: ['Afiyet olsun ona!', 'Hayırlı olsun!', 'Çok yaşa!'], gloss: 'Enjoy your meal, cat!', tip: 'You can wish “Afiyet olsun” to anyone eating. Even a thief with whiskers.' },
    { sit: 'Fatma Hanım waves her phone: her son found a job in Istanbul.', line: ['Oğlum İstanbul’da iş buldu!', 'My son found a job in Istanbul!'], opts: ['Hayırlı olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Congratulations, may it bring luck!', tip: '“Hayırlı olsun” greets anything new, like a job.', once: 1 },
  ],
  burak: [
    { sit: 'Burak is grinning: the ferry company just made him full-time.', line: ['Kanka, artık tam zamanlıyım!', 'Mate, I’m full-time now!'], opts: ['Hayırlı olsun!', 'Geçmiş olsun.', 'Çok yaşa!'], gloss: 'Congratulations, may it bring luck!', tip: '“Hayırlı olsun” greets anything new: a job, a home, a car.', once: 1 },
    { sit: 'Burak is coiling heavy mooring ropes on the quay.', line: ['Bu halatlar çok ağır, valla.', 'These ropes are so heavy, honestly.'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Hoş bulduk!'], gloss: 'Hope it goes easy!', tip: '“Kolay gelsin” is for anyone working right now.' },
    { sit: 'Kaptan Necati has just shouted at Burak. He looks crushed.', line: ['Kaptan yine bana bağırdı…', 'The captain yelled at me again…'], opts: ['Boş ver, kafana takma.', 'Hayırlı olsun!', 'Afiyet olsun!'], gloss: 'Never mind, don’t let it get to you.', tip: '“Kafana takma” (don’t let it get to you) goes well with “Boş ver”.' },
    { sit: 'Burak is eating a balık ekmek on the pier.', line: ['Balık ekmek yiyorum, efsane!', 'I’m having a fish sandwich, it’s legendary!'], opts: ['Afiyet olsun!', 'Eline sağlık!', 'Kolay gelsin!'], gloss: 'Enjoy your food!', tip: '“Afiyet olsun” is for someone eating.' },
    { sit: 'Burak backflips off the pier into the sea, and surfaces grinning.', line: ['Gördün mü? Takla attım!', 'Did you see? I did a flip!'], opts: ['Helal olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Respect!', tip: '“Helal olsun” is respect for something someone pulled off.' },
  ],
  necati: [
    { sit: 'Kaptan Necati looks out at the bay.', line: ['Kırk yıldır denizdeyim.', 'I’ve been at sea for forty years.'], opts: ['Vay be, helal olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'Wow, respect!', tip: '“Helal olsun” is respect for something someone has earned.' },
    { sit: 'The ferry limps in after a rough crossing.', line: ['Fırtınaya yakalandık ama döndük.', 'We got caught in a storm, but we made it back.'], opts: ['Geçmiş olsun, kaptanım!', 'Hayırlı olsun!', 'Afiyet olsun!'], gloss: 'I’m glad you’re safe, captain!', tip: '“Geçmiş olsun” is for any trouble, at sea or on land. “Kaptanım” is a warm way to address a captain.' },
    { sit: 'Kaptan Necati is eating his lunch in the wheelhouse.', line: ['Ekmek, peynir, domates. Yeter!', 'Bread, cheese, tomato. That’s plenty!'], opts: ['Afiyet olsun, kaptanım!', 'Eline sağlık!', 'Kolay gelsin!'], gloss: 'Enjoy your meal, captain!', tip: '“Afiyet olsun” is for someone eating.' },
    { sit: 'Kaptan Necati is repainting the ferry’s railings.', line: ['Vapur boyanacak, iş çok.', 'The ferry needs painting. Lots of work.'], opts: ['Kolay gelsin, kaptanım!', 'Geçmiş olsun.', 'Hayırlı olsun!'], gloss: 'Hope it goes easy, captain!', tip: '“Kolay gelsin” is for work in progress.' },
  ],
});
Object.assign(ENCW, { zeynep: 'manzara', fatma: 'limon', burak: 'tekne', selin: 'eczane', cem: 'kahve', necati: 'kaptan', nuri: 'tavla', erol2: 'keçi' });

/* bridge (engine request 2): today's engine reads ENC[id] = [sit, tr, opts, tip] */
function limEncToday(id) {
  const pool = ENCPOOL[id]; if (!pool || !pool.length) return null;
  const g = game(), today = dkey(), P = g.encPick || (g.encPick = {}), U = g.encUsed || (g.encUsed = {}), Dn = g.encDone || (g.encDone = {});
  let c = P[id];
  if (!c || c.d !== today || !pool[c.i]) {
    const live = pool.map((_, i) => i).filter(i => (!pool[i].after || qDone(pool[i].after)) && !(pool[i].once && Dn[id + ':' + i]));
    if (!live.length) return null;
    const order = live.slice().sort((a, b) => LIM_SEED(id + a) - LIM_SEED(id + b));
    let used = (U[id] || []).filter(i => live.includes(i)), fresh = order.filter(i => !used.includes(i));
    if (!fresh.length) { used = []; fresh = order; }
    const i = fresh.find(k => pool[k].once) ?? fresh[(LIM_DAY() + LIM_SEED(id)) % fresh.length]; /* news first, while it's news */
    U[id] = [...used, i]; c = P[id] = { d: today, i };
  }
  const m = pool[c.i];
  if (m.once && g.enc[id] === today) Dn[id + ':' + c.i] = 1;
  return [m.sit, m.line[0], m.opts, m.tip || m.gloss];
}
Object.keys(ENCPOOL).filter(id => LNPCS.some(n => n.id === id)).forEach(id => Object.defineProperty(ENC, id, { configurable: true, enumerable: true, get: () => limEncToday(id) }));

/* ambient lines: rotate daily, react to progress and the time of day */
const LIM_AMB = {
  erol2: [
    { t: ['Köye dönmek istersen söyle, götürürüm.', 'If you want to go back to the village, just say. I’ll take you.'] },
    { t: ['Ayşe Teyze seni sordu. “İyi yemek yiyor mu?” dedi.', 'Ayşe Teyze asked about you. “Is our guest eating properly?” she said.'] },
    { t: ['Bu sabah yine keçiler yüzünden geç kaldım!', 'Late again this morning, thanks to the goats!'] },
    { t: ['Demek İstanbul’a gidiyorsun! Köyü unutma, kardeşim.', 'So you’re off to Istanbul! Don’t forget the village, mate.'], c: () => qDone('l6') },
  ],
  zeynep: [
    { t: ['Kahvaltı terasta, sabah sekizden ona kadar.', 'Breakfast is on the terrace, eight to ten.'], h: [5, 12] },
    { t: ['Ay, bugün telefon hiç susmadı! Yaz geldi.', 'Oh, the phone hasn’t stopped today! Summer’s here.'] },
    { t: ['Akşam terasta oturun. Gün batımı buradan çok güzel.', 'Sit on the terrace this evening. The sunset is lovely from here.'], h: [16, 24] },
    { t: ['Levrekler harikaydı! Siz de iyi pazarlık yapıyorsunuz.', 'The sea bass was wonderful! You haggle well too.'], c: () => qDone('l2') },
  ],
  selin: [
    { t: ['Bir şeye ihtiyacınız olursa buradayım.', 'If you need anything, I’m here.'] },
    { t: ['Güneşe dikkat edin. Bol su için, şapka takın.', 'Watch out for the sun. Drink lots of water, wear a hat.'] },
    { t: ['Akşam yedide kapatıyoruz. Nöbetçi eczane kapıda yazıyor.', 'We close at seven. The on-duty pharmacy is posted on the door.'] },
    { t: ['Başınız nasıl? Geçti mi?', 'How’s your head? Has it passed?'], c: () => qDone('l4') },
  ],
  nuri: [
    { t: ['Gel evlat, otur. Bugün ne çalışıyoruz?', 'Come, kid, sit. What are we studying today?'] },
    { t: ['Bugünün sorusu hazır. Ama önce bir el tavla!', 'Today’s question is ready. But first, a round of tavla!'] },
    { t: ['Türkçe ek ek büyür, evlat. Acele yok.', 'Turkish grows one suffix at a time, kid. No hurry.'] },
    { t: ['Burak’a dününü anlatmışsın. Geçmiş zaman tamam, aferin!', 'I hear you told Burak about your day. Past tense: done. Well done!'], c: () => qDone('l3') },
  ],
  cem: [
    { t: ['Gel, otur. Bugün nasıl gidiyor?', 'Come, sit. How’s today going?'] },
    { t: ['Kahve mi, çay mı? Bugün ne içiyoruz?', 'Coffee or tea? What are we drinking today?'], k: 'ent' },
    { t: ['Bu akşam sahnede kim var, biliyor musun? Ben de bilmiyorum!', 'Know who’s on stage tonight? Neither do I!'], k: 'mus' },
    { t: ['Mutfaktan kokular geliyor, değil mi? Bugün balık var.', 'Smell that from the kitchen? Fish today.'], k: 'chef' },
    { t: ['İstanbul’a gidince haber ver, unutma!', 'Let me know when you get to Istanbul. Don’t forget!'], c: () => ['l5e', 'l5m', 'l5c'].some(qDone) },
  ],
  fatma: [
    { t: ['Balık al, balık! Taze taze!', 'Fish, get your fish! Nice and fresh!'] },
    { t: ['Gel gel gel! Bugün çipura da var, levrek de!', 'Come, come, come! Sea bream today, and sea bass too!'] },
    { t: ['Oğlum aramadı bugün… Neyse, iştedir.', 'My son hasn’t called today… Oh well, he must be at work.'] },
    { t: ['Pazarlıkçı geldi! Bugün ne alıyoruz, canım?', 'Here comes the haggler! What are we buying today, dear?'], c: () => qDone('l2') },
  ],
  burak: [
    { t: ['Akşamları iskele çok güzel oluyor, valla.', 'The pier gets really nice in the evenings, honestly.'] },
    { t: ['Kanka, kaptan bugün çok sinirli. Sessiz ol!', 'Mate, the captain’s really grumpy today. Keep it down!'] },
    { t: ['Naber kanka? Ben de seni arıyordum!', 'What’s up, mate? I was looking for you!'] },
    { t: ['Balık ekmek sözüm duruyor, unutmadım!', 'My fish sandwich offer still stands. I haven’t forgotten!'], c: () => qDone('l3') },
  ],
  necati: [
    { t: ['İstanbul vapuru haftada iki kere kalkıyor.', 'The Istanbul ferry leaves twice a week.'] },
    { t: ['Deniz bugün sakin. Ama deniz bu, belli olmaz.', 'The sea’s calm today. But it’s the sea. You never know.'] },
    { t: ['Bu iskeleyi avucumun içi gibi bilirim.', 'I know this pier like the back of my hand.'] },
    { t: ['Yarın sabah yedide, unutma evlat!', 'Tomorrow at seven, don’t forget, kid!'], c: () => qDone('l6') },
  ],
};
function limAmb(id) {
  const hr = new Date().getHours(), car = game().career || 'ent';
  const live = LIM_AMB[id].filter(a => (!a.c || a.c()) && (!a.k || a.k === car) && (!a.h || (hr >= a.h[0] && hr < a.h[1])));
  const news = live.filter(a => a.c), pool = news.length && (LIM_DAY() + LIM_SEED(id)) % 2 === 0 ? news : live; /* progress lines show up often */
  return pool[(LIM_DAY() + LIM_SEED(id) + Math.floor(hr / 6)) % pool.length].t;
}
Object.keys(LIM_AMB).forEach(id => Object.defineProperty(AMB, id, { configurable: true, enumerable: true, get: () => limAmb(id) }));

/* rest spots and sayings */
Object.defineProperty(REST, 'cem', { configurable: true, enumerable: true, get: () => ({ ent: ['Bir kahve iç', 'Have a coffee', 3], mus: ['Bir çay iç', 'Have a tea at the bar', 3], chef: ['Bir şeyler atıştır', 'Have a bite in the kitchen', 3] })[game().career || 'ent'] });
Object.assign(REST, { burak: ['İskelede biraz otur', 'Sit on the pier for a while', 2] });
Object.assign(IDIOMS, {
  zeynep: ['Misafir umduğunu değil, bulduğunu yer.', 'A guest eats what they find, not what they hoped for.', 'Be grateful for what you’re given.'],
  fatma: ['Balık baştan kokar.', 'A fish rots from the head.', 'Problems start at the top.'],
  burak: ['Gülme komşuna, gelir başına.', 'Don’t laugh at your neighbour: it’ll happen to you.', 'What goes around comes around.'],
  selin: ['Sağlık her şeyin başıdır.', 'Health is the head of everything.', 'Health comes first.'],
  cem: ['Sabreden derviş muradına ermiş.', 'The patient dervish got his wish.', 'Good things come to those who wait.'],
  necati: ['Bin bilsen de bir bilene danış.', 'Even if you know a thousand things, ask someone who knows one.', 'Always ask someone with experience.'],
  nuri: ['Bir lisan bir insan, iki lisan iki insan.', 'One language, one person; two languages, two people.', 'Every language you learn makes you someone new.'],
});
Object.defineProperty(IDIOMS, 'erol2', { configurable: true, enumerable: true, get: () => IDIOMS.erol }); /* same Erol, same saying */

/* words of the day from their own trade (when no lesson piece fits them) */
const LIM_CEM_TRADE = {
  ent: [{ tr: 'yatırım', en: 'investment', hook: ['Benim işim bu:', 'This is my line of work:'] }, { tr: 'Ne fark yaratıyor?', en: 'What difference does it make?', hook: ['Her girişimciye bunu sorarım:', 'I ask every founder this:'] }, { tr: 'sunum', en: 'pitch, presentation', hook: ['Yatırımcı önce bunu ister:', 'Investors want this first:'] }],
  mus: [{ tr: 'sahne', en: 'stage', hook: ['Burada en önemli yer:', 'The most important place in here:'] }, { tr: 'Ses kontrolü', en: 'sound check', hook: ['Konserden önce şart:', 'A must before any gig:'] }, { tr: 'Bir şarkı daha!', en: 'One more song!', hook: ['Seyirci bunu bağırırsa, başardın:', 'If the crowd shouts this, you made it:'] }],
  chef: [{ tr: 'meze', en: 'meze, small shared dishes', hook: ['Meyhanenin kalbi:', 'The heart of a meyhane:'] }, { tr: 'Servis!', en: 'Order up!', hook: ['Mutfakta bunu bağırırız:', 'In the kitchen we shout this:'] }, { tr: 'Tadı tuzu yerinde.', en: 'It’s perfectly seasoned.', hook: ['En sevdiğim iltifat:', 'My favourite compliment:'] }],
};
Object.assign(TRADE, {
  erol2: [
    { tr: 'Müsait bir yerde!', en: 'At the next good spot, please! (to get off a dolmuş)', hook: ['Dolmuştan inmek için şunu söyle:', 'To get off a dolmuş, call out:'] },
    { tr: 'Parayı uzatır mısın?', en: 'Could you pass the fare along?', hook: ['Dolmuşta para elden ele gider:', 'On a dolmuş, the fare goes hand to hand:'] },
    { tr: 'Atla!', en: 'Hop in!', hook: ['En sevdiğim kelime:', 'My favourite word:'] },
    { tr: 'Sabır, sabır…', en: 'Patience, patience…', hook: ['Keçiler yolu kapatınca derim ki:', 'When goats block the road, I say:'] },
  ],
  zeynep: [
    { tr: 'denize sıfır', en: 'right on the sea (lit. zero to the sea)', hook: ['Pansiyonumun en güzel yanı:', 'The best thing about my pansiyon:'] },
    { tr: 'oda anahtarı', en: 'room key', hook: ['Misafirler bunu hep kaybeder:', 'Guests always lose this:'] },
    { tr: 'Rahatınıza bakın.', en: 'Make yourself comfortable.', hook: ['Misafire hep bunu söylerim:', 'I always say this to guests:'] },
    { tr: 'Hemen hallederim.', en: 'I’ll sort it right away.', hook: ['Telefonda en çok bunu derim:', 'On the phone I say this most:'] },
  ],
  selin: [
    { tr: 'tok karnına', en: 'on a full stomach', hook: ['İlaç alırken bunu unutmayın:', 'Don’t forget this when taking medicine:'] },
    { tr: 'günde iki kere', en: 'twice a day', hook: ['Reçetede en çok bunu yazarız:', 'We write this on prescriptions most:'] },
    { tr: 'nöbetçi eczane', en: 'the on-duty pharmacy (open at night)', hook: ['Gece eczane lazım olursa:', 'If you need a pharmacy at night:'] },
    { tr: 'Geçmiş olsun.', en: 'Get well soon (lit. may it pass).', hook: ['Eczanede en çok duyulan söz:', 'The words you hear most in a pharmacy:'] },
  ],
  nuri: [
    { tr: 'Pes ediyorum.', en: 'I give up.', hook: ['Tavlada bana karşı lazım olur:', 'You’ll need this playing tavla against me:'] },
    { tr: 'Bir el daha?', en: 'Another round?', hook: ['Tavlacının sorusu:', 'The tavla player’s question:'] },
    { tr: 'Zar at!', en: 'Roll the dice!', hook: ['Tavlada ilk kelime:', 'The first word in tavla:'] },
    { tr: 'yavaş yavaş', en: 'little by little', hook: ['Türkçe için en iyi tavsiyem:', 'My best advice for learning Turkish:'] },
  ],
  fatma: [
    { tr: 'Taze taze!', en: 'Nice and fresh!', hook: ['Pazarda en çok bunu bağırırım:', 'At the market I shout this most:'] },
    { tr: 'Kilosu kaç?', en: 'How much a kilo?', hook: ['Pazarda ilk soru:', 'The first question at the market:'] },
    { tr: 'Son fiyat?', en: 'Final price?', hook: ['Pazarlığın sihirli sorusu:', 'The magic haggling question:'] },
    { tr: 'Al, bu da benden!', en: 'Here, this one’s on me!', hook: ['Sevdiğim müşteriye derim:', 'I say this to customers I like:'] },
  ],
  burak: [
    { tr: 'kanka', en: 'mate, buddy (slang)', hook: ['Bak şimdi, en önemli kelime:', 'Look, the most important word:'] },
    { tr: 'valla', en: 'honestly, I swear', hook: ['Her cümleye eklerim:', 'I add it to every sentence:'] },
    { tr: 'Aynen!', en: 'Exactly! Totally!', hook: ['Katılıyorsan tek kelime yeter:', 'If you agree, one word does it:'] },
    { tr: 'Benden!', en: 'My treat!', hook: ['Arkadaşa ısmarlarken:', 'When you treat a friend:'] },
  ],
  necati: [
    { tr: 'Torpil yok.', en: 'No favours, no strings pulled.', hook: ['Vapurumun kuralı:', 'The rule on my ferry:'] },
    { tr: 'Hava bozacak.', en: 'The weather’s turning.', hook: ['Denizci gökyüzüne bakar, der ki:', 'A sailor looks at the sky and says:'] },
    { tr: 'fırtına', en: 'storm', hook: ['Kırk yılda çok gördüm:', 'I’ve seen plenty in forty years:'] },
    { tr: 'Rüzgârın bol olsun!', en: 'Fair winds! (a sailor’s goodbye)', hook: ['Denizciler böyle vedalaşır:', 'Sailors say goodbye like this:'] },
  ],
});
Object.defineProperty(TRADE, 'cem', { configurable: true, enumerable: true, get: () => LIM_CEM_TRADE[game().career || 'ent'] });

/* per-character shared lines: out of patience, goodbye, level gate, first-talk greeting, pointing you on */
Object.assign(VLINES, {
  erol2: {
    busy: ['Kusura bakma kardeşim, dolmuş kalkıyor! Sonra konuşuruz.', 'Sorry, mate, the dolmuş is leaving! We’ll talk later.'],
    bye: ['Hadi, yolun açık olsun!', 'Go on, safe travels!'],
    gate: ['Acele etme kardeşim. Biraz çalış, sonra gel!', 'No rush, mate. Practise a bit, then come back!'],
    meet: ['Hoş geldin! Atla bakalım, önce bir tanışalım.', 'Welcome! Hop in. Let’s get to know each other first.'],
    point: ['Onu {kim} bilir, kardeşim. Bir sor!', '{kim} knows that, mate. Go ask!'],
  },
  zeynep: {
    busy: ['Ay, kusura bakmayın, telefon çalıyor! Sonra konuşalım.', 'Oh, sorry, the phone’s ringing! Let’s talk later.'],
    bye: ['Görüşmek üzere! Anahtarınız yanınızda mı?', 'See you soon! Have you got your key?'],
    gate: ['Bunun için biraz daha Türkçe lazım. Nuri Hoca’ya uğrayın!', 'You’ll need a bit more Turkish for this. Drop in on Nuri Hoca!'],
    meet: ['Hoş geldiniz! Önce sizi bir kaydedeyim.', 'Welcome! Let me check you in first.'],
    point: ['Onu {kim} bilir. Bir sorun, hemen söyler.', '{kim} would know. Ask, they’ll tell you right away.'],
  },
  selin: {
    busy: ['Kusura bakmayın, sırada bekleyenler var. Sonra konuşalım.', 'I’m sorry, there are people waiting. Let’s talk later.'],
    bye: ['Kendinize iyi bakın. İyi günler.', 'Take care of yourself. Have a good day.'],
    gate: ['Bunu anlatmak için biraz daha kelime lazım. Nuri Hoca yardım eder.', 'You’ll need a few more words to explain this. Nuri Hoca can help.'],
    meet: ['İyi günler. Önce sizi biraz tanıyayım.', 'Good day. Let me get to know you a little first.'],
    point: ['Bu konuda {kim} size yardımcı olur.', '{kim} can help you with that.'],
  },
  nuri: {
    busy: ['Şimdi zar atıyorum evlat, sonra konuşalım!', 'I’m about to roll the dice, kid. Later!'],
    bye: ['Hadi güle güle evlat. Yarın yine gel, bir el tavla oynarız.', 'Off you go, kid. Come back tomorrow and we’ll play a round of tavla.'],
    gate: ['Acele yok evlat. Otur, biraz çalışalım, sonra gidersin.', 'No hurry, kid. Sit, let’s practise a bit, then off you go.'],
    meet: ['Gel evlat, otur. Önce bir tanışalım.', 'Come, kid, sit. Let’s get acquainted first.'],
    point: ['Onu {kim} bilir evlat. Git, sor.', '{kim} knows that, kid. Go and ask.'],
  },
  cem: {
    busy: ['Şimdi çok yoğunum. Sonra konuşalım, tamam mı?', 'I’m swamped right now. Let’s talk later, okay?'],
    bye: ['Görüşürüz! Bir dahaki sefere benden.', 'See you! Next time’s on me.'],
    gate: ['Önce Türkçeni biraz geliştir, sonra iş konuşuruz.', 'Polish your Turkish a bit first, then we’ll talk business.'],
    meet: ['Merhaba! Seni tanımıyorum. Anlat bakalım, kimsin?', 'Hi! I don’t know you. Go on, then: who are you?'],
    point: ['Bunu {kim} daha iyi bilir. Ona sor.', '{kim} knows this better. Ask them.'],
  },
  fatma: {
    busy: ['Canım, bak kuyruk var! Sonra gel, konuşuruz.', 'Dear, look, there’s a queue! Come back later and we’ll chat.'],
    bye: ['Hadi güle güle canım! Zeynep’e selam söyle!', 'Bye-bye, dear! Say hi to Zeynep!'],
    gate: ['Canım, pazarlık için biraz daha Türkçe lazım! Çalış da gel.', 'Dear, haggling takes a bit more Turkish! Go practise, then come back.'],
    meet: ['Gel gel gel! Yeni bir yüz! Kimmiş bu bakalım?', 'Come, come, come! A new face! Let’s see who this is.'],
    point: ['Onu {kim} bilir canım. Hadi, sor!', '{kim} knows that, dear. Go on, ask!'],
  },
  burak: {
    busy: ['Kanka şimdi olmaz, kaptan bakıyor! Sonra konuşalım.', 'Not now, mate, the captain’s watching! Talk later.'],
    bye: ['Hadi eyvallah kanka! Görüşürüz.', 'Cheers, mate! See you.'],
    gate: ['Kanka, bunun için biraz daha Türkçe lazım. Nuri Hoca’ya git, valla işe yarıyor.', 'Mate, you need a bit more Turkish for this. Go see Nuri Hoca. Honestly, it works.'],
    meet: ['Selam! Buralarda yeni misin? Tanışalım!', 'Hey! New around here? Let’s meet!'],
    point: ['Bak şimdi: onu {kim} bilir. Ona sor, kanka.', 'Look: {kim} knows that. Ask them, mate.'],
  },
  necati: {
    busy: ['Şimdi işim var evlat. Vapur beklemez.', 'I’m busy now, kid. The ferry doesn’t wait.'],
    bye: ['Hadi bakalım. Rüzgârın bol olsun.', 'Off you go. Fair winds.'],
    gate: ['Vapurumda torpil yok evlat. Önce Türkçeni geliştir.', 'No favours on my ferry, kid. Improve your Turkish first.'],
    meet: ['Sen kimsin bakalım? Anlat, dinliyorum.', 'And who might you be? Go on, I’m listening.'],
    point: ['Bin bilsen de bir bilene danış. {kim} ile konuş.', 'Ask someone who knows. Talk to {kim}.'],
  },
});
['l1', 'l2', 'l3', 'l4', 'l5e', 'l5m', 'l5c', 'l6'].forEach(id => { const q = QMAP[id]; if (VLINES[q.npc]) q.gate = VLINES[q.npc].gate; });

/* chat topics that fit the person */
Object.assign(MYCHATS, {
  erol2: ['Ask how the road from the village was today', 'Ask what music he plays on the radio', 'Tell him what you did in Limanlı today'],
  zeynep: ['Ask how she started the pansiyon', 'Ask what you should see around Limanlı', 'Tell her about the nicest place you have ever stayed'],
  selin: ['Ask why she became a pharmacist', 'Ask how her niece is doing with English', 'Tell her how you have been sleeping lately'],
  nuri: ['Ask which Turkish word he loves most', 'Ask where and how long he taught', 'Tell him which Turkish sound is hardest for you'],
  cem: ['Ask how he started his place', 'Ask what makes a good night at his place', 'Tell him what you want to do in Istanbul'],
  fatma: ['Ask how to tell if a fish is fresh', 'Ask about her son in Istanbul', 'Tell her what fish people eat where you come from'],
  burak: ['Ask what the best part of the ferry job is', 'Ask where young people go out at night', 'Tell him about something funny that happened to you'],
  necati: ['Ask about the worst storm he has seen at sea', 'Ask what Istanbul was like when he was young', 'Tell him about a journey you will never forget'],
});

/* ---------- story: the captain remembers ---------- */
Object.assign(STORY.find(s => s.id === 'necati'), { pages: [
  ['n', 'Muhtarın mektubunu okudum. Demek Nermin Hanım’ın torunusun…', 'I read the muhtar’s letter. So you’re Nermin Hanım’s grandchild…'],
  ['n', 'Ben küçükken babam bu hatta kaptandı. Nermin Hanım’ı hatırlıyorum.', 'When I was little, my father captained this route. I remember Nermin Hanım.'],
  ['n', 'Gençti. İstanbul’a kadar bütün yol yazdı. Elinde hep o kitap vardı.', 'She was young. She wrote the whole way to Istanbul. That book was always in her hands.'],
  ['n', 'Selim Bey’e haber veririm, seni bekler. Yarın sabah yedide, unutma!', 'I’ll send word to Selim Bey. He’ll be expecting you. Tomorrow at seven, don’t forget!'],
] });

/* ---------- getting around ---------- */
Object.assign(RIDE, {
  liman: ['Limanlı’ya mı? Atla! Keçiler izin verirse yarım saatte oradayız.', 'To Limanlı? Hop in! Goats permitting, we’ll be there in half an hour.', 'Limanlı’ya gidelim!'],
  village: ['Köye mi? Atla! Ayşe Teyze’ye selam söyle.', 'Back to the village? Hop in! Say hi to Ayşe Teyze.', 'Köye dönelim.'],
});
Object.assign(BLOCK, {
  bus: ['Önce köyde işini bitir kardeşim, sonra konuşuruz!', 'Finish your business in the village first, mate. Then we’ll talk!'],
  ferry: ['Vapur dolu evlat. Beni ikna etmeden binemezsin!', 'The ferry’s full, kid. You’re not getting on unless you convince me!'],
});
/* engine request 7: the arrival card's text, as data (the chapter's cards.arrive, chapters/liman.js) */
const LIM_CARDS = {
  arrive: ['Gulls, ferry horns, fishmongers shouting prices. Things move faster here. From this harbor the ferry sails to Istanbul… if you can talk your way on.', 'First: a room at Zeynep’s pansiyon. Later, look for daily requests around town.'],
};
