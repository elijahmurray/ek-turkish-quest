/* chapter story layer — see story.js for shapes and docs/STORY_BIBLE.md for canon */
/* ================= Chapter 1 · Çamlıköy (Writer 1) =================
   Everything here patches data in place (same shapes as the originals) or fills the new story.js shapes.
   It all runs inside one IIFE so no top-level names are added to the shared block scope.

   ENGINE REQUESTS (things this file can't do without touching other files)
   1. Tokens. Fill {ad} {ad-bh} {nereden} {memleket} {abi} {oğlum} {mesleğim} ({kim} in VLINES.point) at render AND
      before TTS, in: quest give/accept/open/win/nudge/gate/opts, ENC lines, AMB lines, PIECES/TEACH, VLINES, and in
      anything passed to learnPhrases(). Until this lands, these village lines show a literal {abi}: q4 open/nudge/gate,
      qc_mus open/win/nudge, and TEACH q1 shows {ad} / {nereden} (it showed ___ before).
   2. PIECES.q4 has three career lines, each tagged `career: 'ent' | 'mus' | 'chef'`. Only teach the one that matches
      game().career. (Legacy TEACH.q4 / q4mus / q4chef are already split by career below.)
   3. ENCPOOL: pick one moment per NPC per day, no repeats until the pool is used up; skip `after` moments until that
      quest is done and `once` moments after they've been answered. Save [opts[0], gloss] as the phrase card (U3 —
      today game.js:879 saves the tip sentence as the English). ENC[id] below is set to the first everyday moment of
      each pool so the current engine shows something sensible meanwhile.
   4. AMB pools: every village AMB[id] is still a [tr, en] pair (what the engine reads today), with an extra
      `.pool` array of { tr, en, after?, time?: 'morning'|'evening' } lines. Rotate by day; prefer a matching `after`
      (the latest done quest wins) or time of day.
   5. VLINES. Per-NPC busy / bye / gate / meet / point. The shared fallback is VLINES._default (non-enumerable, so
      storyCheck doesn't flag it as an unknown NPC). Wire them into: busy → game.js:699 out-of-patience line;
      bye → game9.js:31 ("Güle güle! Yine bekleriz." is shop talk, wrong for Ali, Kemal, the muhtar);
      meet → game18.js:36,42 (the muhtar must not say "seni tanıyayım"); gate → q.gate || VLINES[n].gate || GATE;
      point → townHelp() when NUDGE has nothing.
   6. identityLines() (game17.js:130) owns q1.opts[0], q1.win, q1.learn[1] and BOSS2[0..1]; this file leaves them
      alone. Please change its copy so q1 really answers "Adın ne? Nerelisin?":
        intro (with name): `Benim adım ${nm}. ${from}`   (today "Ben ${nm}." — fine, but the piece taught is "Benim adım")
        win  (with name and home): `Ne güzel! Hoş geldin ${nm}. ${abl} buraya, ha? Evimiz senin evin.`
             (name, no home): `Ne güzel! Hoş geldin ${nm}. Çok uzaktan, ha? Evimiz senin evin.`
             English: `How lovely! Welcome, ${nm}. All the way from ${fr}, eh? Our home is your home.`
      tests/shoot40.py asserts today's exact strings ("Ben Deniz. Paris’ten geliyorum. | Ne güzel! Hoş geldin Deniz.
      Evimiz senin evin."), so it needs updating in the same change.
   7. The muhtar's sen slips live in function bodies: "Mektubunu hemen yazıyorum" in game17.js:34 and :95 and
      game2.js:192 → "Tamam, ikna oldum! Mektubunuzu hemen yazıyorum. Yolunuz açık olsun!" /
      "All right, I’m convinced! I’m writing your letter right away. Safe travels!"
   8. Stale "Hasan Amca trains you" copy in function bodies: game2.js:249 Ek-stones sheet ("Hasan Amca in Çamlıköy")
      → "Nermin’s desk in Çamlıköy"; game3.js:46 trainerPlace has a dead `|| 'Hasan Amca’s tea garden'`.
   9. Career picker (game2.js:207): "…and how your journey ends in Istanbul" promises endings that don't exist →
      "It changes some quests and the words you find." Bag screen (game.js:745) prints "goal:" before CAREERS.goal —
      the goals below are now modest dreams, so "dream:" reads better.
  10. Out-of-patience card (game9.js:30) says "ask the villagers" in every town → "ask around" + trainerPlace().
  11. NPCX.reg / NPCX.knows into the NPC prompt (game.js:671): "Address the learner with {reg}. About Nermin you know
      only: {knows}." The role strings below already say the register too.
  12. Tarçın has no NPC entry, so she gets no VLINES/ENCPOOL; her lines are CAT_LINES / CATSAY only.
  13. Old BOSS (game2.js:162) is dead but applyIdentity still writes to it — delete it (C26).
  14. Nermin's desk ENC: none. Fine as is.
*/
(() => {
  /* ---------- small helpers (local to this file) ---------- */
  const Q = id => QMAP[id];
  const amb = (tr, en, pool) => Object.assign([tr, en], { pool: pool || [] });
  const legacyEnc = list => { const m = list.find(x => !x.once && !x.after) || list[0]; return [m.sit, m.line[0], m.opts.slice(), m.tip || m.gloss]; };

  /* =====================================================================
     1. NPCs: role (the AI prompt), sub, register and what they know
     ===================================================================== */
  Object.assign(NPC.ayse, { sub: 'your host', role: 'Ayşe Teyze, 66, the learner’s host and Nermin’s neighbor and younger friend (Nermin taught her to read as a girl); warm, talkative, bossy about food, quick to cry and quicker to laugh; speaks sen and calls the learner "evladım" or "kuzum"; says "Aa!", "Ay, ne güzel!", "Hadi bakalım", "Ye, ye!"; talks about food, home, family and the village; she was here in the storm, kept Nermin’s pouch and the key to her house, and has a friendly börek rivalry with Mehmet Usta' });
  Object.assign(NPC.muhtar, { sub: 'village head', role: 'Muhtar Rıza Bey, 61, the village head; dignified, a little vain about his stamp (mühür) and his flag, kind underneath; ALWAYS speaks siz, even to children, and calls the learner by name with Bey or Hanım; says "Buyurun", "Efendim?", "Tabii efendim", in full, slightly formal sentences; talks about the village, what it needs and official matters; knew Nermin Hanım as the respected elder and knows her brother Selim Bey in Istanbul; writes letters of introduction on muhtarlık paper with his stamp' });
  Object.assign(NPC.erol, { sub: 'dolmuş driver', role: 'Erol, 42, the cheerful dolmuş driver between Çamlıköy and Limanlı, always five minutes late and always in a hurry; speaks sen, fast but simple, and calls the learner "kardeşim"; says "Atla!", "Hadi hadi!", "Sabır, sabır…"; talks about the road, times, tickets, arabesk on the radio and the goats that block his route; old friends with Kemal; knows Nermin only as the storyteller everyone in the village loved' });
  Object.assign(NPC.mehmet, { sub: 'baker', role: 'Mehmet Usta, 52, the village baker, up at four, proud and gruff before noon and soft after; speaks siz to customers (sen once friendly); says "Buyurun", "Sıcak sıcak!", "Taze taze!", "Afiyet olsun"; talks about bread, simit, prices and the oven; secretly wants an apprentice; jokes that his börek beats Ayşe’s; knows Nermin only as "the lady with the book"' });
  Object.assign(NPC.hasan, { sub: 'tea garden', role: 'Hasan Amca, 81, runs the tea garden and is the oldest man in the village; slow, clear and kind, sneezes like a cannon and tells the same three stories; speaks sen and calls the learner "evlat"; says "Otur, otur", "Bir çay daha?", "Bizim zamanımızda…"; talks about tea, the old days and the village; went to school with Nermin (she was the clever one, he was the naughty one), heard some of her pages flew to Istanbul, and arranges the learner’s meeting with the muhtar; he does not give lessons' });
  Object.assign(NPC.huseyin, { sub: 'grocer · bakkal', role: 'Hüseyin, 36, runs the village bakkal; practical, friendly, a bit worried about business; speaks siz (sen once friendly); says "Buyurun, ne lazım?", "Var tabii!", "Şu rafta", "Başka bir şey?"; talks about shopping, prices and everyday things, and asks everyone what they do for work; knows Nermin only as the storyteller everyone loved' });
  Object.assign(NPC.ali, { sub: 'kid · footballer', role: 'Ali, a ten-year-old boy, pure energy: football, games and endless questions; the village’s errand boy and spy; speaks sen in short kid sentences and calls the learner "abi" (a man) or "abla" (a woman); says "Vay be!", "Süper!", "Hadi!", "Bak bak!"; talks about football, counting, school and what he wants to be when he grows up; knows Nermin as the old lady who told the best stories; never formal, never tells an adult to study' });
  Object.assign(NPC.kemal, { sub: 'fisherman', role: 'Kemal, 47, a laid-back fisherman on the dock whose fish get bigger every time he tells the story; speaks sen, fast when excited; says "Hayırdır?", "Boş ver", "… var ya"; talks about the sea, fish, his boat and the bus (he takes the nine o’clock bus to the Limanlı fish market on Tuesdays); old friends with Erol; knows Nermin only as the storyteller everyone loved' });

  /* =====================================================================
     2. Quests q1–q8 (same ids, order, gates — new words)
     ===================================================================== */
  /* q1: opts[0], win and learn[1] are written by applyIdentity() (game17) from the player's name and home — see ENGINE REQUEST 6 */
  Object.assign(Q('q1'), {
    goal: 'Ayşe Teyze asks your name and where you’re from. Tell her.',
    success: 'the learner said their name and where they are from (any place, or "far away")',
    open: ['Aa, misafirim geldi! Hoş geldin, evladım. Ben Ayşe. Adın ne? Nerelisin?', 'Oh, my guest is here! Welcome, dear. I’m Ayşe. What’s your name? Where are you from?'],
    nudge: ['Ay, ne güzel! Peki, adın ne? Nerelisin?', 'Oh, how nice! But what’s your name? Where are you from?'],
  });
  /* “Hoş bulduk” is the right answer to “Hoş geldin”, so it can't be a wrong option (C12) */
  Q('q1').opts[1] = ['Teşekkür ederim.', 'Thank you.', 0];
  Q('q1').opts[2] = ['Ekmek var mı?', 'Is there any bread?', 0];
  Q('q1').learn[0] = ['Nerelisin?', 'Where are you from?'];
  Q('q1').learn[2] = ['Evimiz senin evin.', 'Our home is your home.'];

  Object.assign(Q('q2'), {
    give: ['Kesen hazır! Bahçede, yolda kelimeler var. Birkaç tane topla, sonra fırına uğra: akşam sofrası için ekmek lazım.', 'Your pouch is ready! There are words in the garden and along the lane. Catch a few, then stop by the bakery: we need bread for tonight’s dinner.'],
    accept: ['Tamam, hemen!', 'Okay, right away!'],
    goal: 'Buy bread at the bakery for Ayşe’s dinner. Even just “ekmek” works.',
    success: 'the learner asked for bread: just the word "ekmek" or "iki ekmek" counts (a price question is a bonus, not required)',
    open: ['Buyurun! Sıcak sıcak ekmek var. Ne istersiniz?', 'Come in! Bread, hot from the oven. What would you like?'],
    opts: [['İki ekmek, lütfen. Ne kadar?', 'Two loaves, please. How much?', 1], ['Bir çay, lütfen.', 'A tea, please.', 0], ['Merhaba!', 'Hello!', 0]],
    win: ['İki ekmek, otuz lira. Buyurun, sıcak sıcak! Ayşe Teyze’ye selam söyleyin.', 'Two loaves, thirty lira. Here you are, piping hot! My regards to Ayşe Teyze.'],
    nudge: ['Ekmek mi? Kaç tane?', 'Bread? How many?'],
    learn: [['Buyurun.', 'Here you go / come in.'], ['İki ekmek, lütfen.', 'Two loaves, please.'], ['Ne kadar?', 'How much is it?']],
  });

  Object.assign(Q('q2b'), {
    open: ['Aa, ekmekler geldi! Hâlâ sıcak. Sağ ol, evladım.', 'Oh, the bread’s here! Still warm. Thank you, dear.'],
    opts: [['Rica ederim!', 'You’re welcome!', 1], ['Hoş bulduk!', 'Glad to be here!', 0], ['Geçmiş olsun.', 'Get well soon.', 0]],
    why: '“Rica ederim” is how you answer “thank you”.',
  });

  Object.assign(Q('q3'), {
    goal: 'Order a tea, then ask Hasan Amca if he knew Nermin.',
    success: 'the learner ordered tea in Turkish AND asked whether he knew Nermin (e.g. Nermin’i tanıyor musunuz?)',
    open: ['Hoş geldin, evlat! Otur, otur. Ne içersin?', 'Welcome, kid! Sit, sit. What’ll you have?'],
    opts: [['Bir çay, lütfen. Nermin’i tanıyor musunuz? O benim babaannem.', 'A tea, please. Do you know Nermin? She’s my grandmother.', 1], ['Bir çay, lütfen.', 'A tea, please.', 0], ['İyiyim, teşekkürler.', 'I’m fine, thanks.', 0]],
    win: ['Nermin mi?… Tabii tanırım. Okul arkadaşımdı. Otur evlat, anlatayım.', 'Nermin?… Of course I know her. We were at school together. Sit down, kid. Let me tell you.'],
    nudge: ['Çayın geliyor, evlat. Başka bir şey?', 'Your tea’s coming, kid. Anything else?'],
    learn: [['Bir çay, lütfen.', 'A tea, please.'], ['Nermin’i tanıyor musunuz?', 'Do you know Nermin?'], ['O benim babaannem.', 'She’s my grandmother.']],
  });

  /* q4: CAREER_Q4 fills opts[0] and win when you open it — the career line is plain and generic now (no hard-coded company) */
  Object.assign(CAREER_Q4, {
    ent: ['Ben girişimciyim. Bir şirket kuruyorum.', 'I’m an entrepreneur. I’m starting a company.', 'Vay be! Patron musun yani? Süper!', 'Wow! So you’re the boss? Awesome!'],
    mus: ['Ben müzisyenim. Bağlama çalıyorum.', 'I’m a musician. I play the bağlama.', 'Vay be! Bana bir şarkı çalar mısın?', 'Wow! Will you play me a song?'],
    chef: ['Ben aşçıyım. Türk yemekleri yapıyorum.', 'I’m a chef. I cook Turkish food.', 'Vay be! Ayşe Teyze’den iyi mi? Ona söylemem!', 'Wow! Better than Ayşe Teyze? I won’t tell her!'],
  });
  Object.assign(Q('q4'), {
    goal: 'Ali wants to know what you do. Tell him.',
    success: 'the learner said what they do (their job or what they are working on) in at least one sentence',
    open: ['{abi}! Muhtar Bey seni arıyor. Ama önce söyle: ne iş yapıyorsun?', 'Hey, {bro}! The muhtar is looking for you. But first, tell me: what do you do?'],
    opts: [[CAREER_Q4.ent[0], CAREER_Q4.ent[1], 1], ['Muhtar Bey nerede?', 'Where is the muhtar?', 0], ['Bilmiyorum.', 'I don’t know.', 0]],
    win: [CAREER_Q4.ent[2], CAREER_Q4.ent[3]],
    nudge: ['Hadi {abi}, söyle! Ne iş yapıyorsun?', 'Come on, tell me! What do you do?'],
    gate: ['Şimdi maç var, {abi}! Sonra gel, konuşuruz.', 'There’s a match on now! Come back later and we’ll talk.'],
    learn: [['Ne iş yapıyorsun?', 'What do you do (for work)?'], ['Vay be!', 'Wow!'], ['Süper!', 'Awesome!']],
  });

  Object.assign(Q('q5'), {
    goal: 'Your father wants a photo of Nermin’s house, and your phone is nearly dead. Ask Hüseyin for a charger.',
    open: ['Buyurun, ne lazım? Her şey var!', 'Come in, what do you need? I’ve got everything!'],
    opts: [['Bana bir şarj aleti lazım. Var mı?', 'I need a phone charger. Do you have one?', 1], ['Geçmiş olsun.', 'Get well soon.', 0], ['Ne kadar?', 'How much?', 0]],
    win: ['Var tabii! Şu rafta, buyurun. İki yüz lira.', 'Of course! On that shelf, here you go. Two hundred lira.'],
    nudge: ['Ne lazım? Söyleyin, bulurum.', 'What do you need? Tell me, I’ll find it.'],
    learn: [['Bana bir şarj aleti lazım.', 'I need a phone charger.'], ['Var mı?', 'Do you have one?'], ['Şu rafta.', 'On that shelf.']],
  });

  /* q6: why ask a fisherman? Because Kemal rides that bus to the fish market every Tuesday (C11). No letter for tickets (P3). */
  Object.assign(Q('q6'), {
    goal: 'Kemal goes to Limanlı on Tuesdays. Ask him what time the bus leaves.',
    success: 'the learner asked when the bus to Limanlı (or the town) leaves',
    open: ['Salı günleri Limanlı’ya balık götürürüm. Sen de mi gidiyorsun?', 'On Tuesdays I take fish to Limanlı. Are you going too?'],
    opts: [['Evet! Limanlı otobüsü saat kaçta kalkıyor?', 'Yes! What time does the Limanlı bus leave?', 1], ['Balık var mı?', 'Are there any fish?', 0], ['Deniz çok güzel.', 'The sea is lovely.', 0]],
    win: ['Sabah dokuzda kalkar. Ama Erol hep beş dakika geç gelir!', 'It leaves at nine in the morning. But Erol is always five minutes late!'],
    nudge: ['Bir yere mi gidiyorsun? Nereye?', 'Going somewhere? Where to?'],
    learn: [['Saat kaçta?', 'At what time?'], ['Sabah dokuzda.', 'At nine in the morning.'], ['Limanlı’ya', 'to Limanlı']],
  });

  /* q7: the muhtar is always siz, and the reason for Istanbul is Nermin first, the career second (P4, C5–C7) */
  Object.assign(Q('q7'), {
    goal: 'The muhtar will interview you before he writes your letter of introduction. Win him over.',
    success: 'the learner gave a reason for going to Istanbul, e.g. "Çünkü Nermin’in sayfaları orada" or "… istiyorum"',
    open: ['Buyurun, oturun. İstanbul’a gitmek istiyorsunuz, değil mi? Neden?', 'Please, have a seat. You want to go to Istanbul, don’t you? Why?'],
    opts: [['Çünkü Nermin’in sayfaları orada.', 'Because Nermin’s pages are there.', 1], ['Evet, istiyorum.', 'Yes, I want to.', 0], ['Bilmiyorum.', 'I don’t know.', 0]],
    copt: {
      ent: ['Nermin’in sayfaları orada. Bir de orada bir şirket kurmak istiyorum.', 'Nermin’s pages are there. And I want to start a company there.'],
      mus: ['Nermin’in sayfaları orada. Bir de orada müzik yapmak istiyorum.', 'Nermin’s pages are there. And I want to make music there.'],
      chef: ['Nermin’in sayfaları orada. Bir de orada bir lokantada çalışmak istiyorum.', 'Nermin’s pages are there. And I want to work in a restaurant there.'],
    },
    win: ['Güzel! Tamam, mektubunuzu hemen yazıyorum. Yolunuz açık olsun!', 'Very good! All right, I’m writing your letter right away. Safe travels!'],
    nudge: ['Anlıyorum. Ama neden İstanbul?', 'I see. But why Istanbul?'],
    gate: ['Önce Türkçenizi biraz geliştirin, sonra konuşalım. Nermin Hanım’ın masasında çalışın.', 'First improve your Turkish a little, then we’ll talk. Study at Nermin Hanım’s desk.'],
    learn: [['İstanbul’a gitmek istiyorum.', 'I want to go to Istanbul.'], ['Çünkü…', 'Because…'], ['Yolunuz açık olsun!', 'Safe travels! (lit. may your road be open)']],
  });

  /* q8: the letter is an introduction, not a ticket requirement (P3). The dolmuş is full: Erol sends you walking down the
     coast road (road.js / story_road.js) and takes your bag; once you've walked it, the dolmuş is fast travel. */
  Object.assign(Q('q8'), {
    goal: 'Buy a ticket to Limanlı for tomorrow morning.',
    open: ['Nereye gidiyorsun, kardeşim?', 'Where are you headed, mate?'],
    opts: [['Limanlı’ya bir bilet, lütfen. Yarın sabah.', 'One ticket to Limanlı, please. Tomorrow morning.', 1], ['İstanbul’a gidiyorum!', 'I’m going to Istanbul!', 0], ['Merhaba!', 'Hello!', 0]],
    win: ['Bilet mi? Dolmuş bugün dolu, kardeşim! Sahil yolundan yürü, çok güzel. Çantanı ben getiririm.', 'A ticket? The dolmuş is full today, mate! Walk the coast road, it’s beautiful. I’ll bring your bag.'],
    nudge: ['İstanbul’a direkt otobüs yok. Önce Limanlı’ya gitmen lazım. Bilet ister misin?', 'There’s no direct bus to Istanbul. You have to go to Limanlı first. Want a ticket?'],
  });

  /* ---------- career side quests ---------- */
  Object.assign(Q('qc_ent'), {
    open: ['Ah, işler bu ara biraz yavaş…', 'Ah, business is a bit slow these days…'],
    opts: [['İşler nasıl? İnternetten de satabilirsiniz!', 'How’s business? You could sell online too!', 1], ['Afiyet olsun!', 'Enjoy your meal!', 0], ['Geçmiş olsun.', 'Get well soon.', 0]],
    win: ['Vay, iyi fikir! Bana yardım eder misiniz?', 'Oh, good idea! Will you help me?'],
    nudge: ['Hıh… Siz ne düşünüyorsunuz?', 'Hmm… What do you think?'],
  });
  Object.assign(Q('qc_mus'), {
    open: ['{abi}, bugün benim doğum günüm! On yaşındayım!', 'Guess what, today’s my birthday! I’m ten!'],
    opts: [['İyi ki doğdun Ali! Sana bir şarkı çalayım mı?', 'Happy birthday, Ali! Shall I play you a song?', 1], ['Geçmiş olsun!', 'Get well soon!', 0], ['Afiyet olsun!', 'Enjoy your meal!', 0]],
    win: ['Evet evet! Çal {abi}, çal!', 'Yes, yes! Play, play!'],
    nudge: ['Hadi {abi}, bir şey söyle!', 'Come on, say something!'],
  });
  Object.assign(Q('qc_chef'), {
    open: ['Benim böreğim Ayşe’ninkinden iyi, biliyor musunuz?', 'My börek is better than Ayşe’s, you know?'],
    opts: [['Tarifinizi öğrenebilir miyim?', 'May I learn your recipe?', 1], ['Afiyet olsun!', 'Enjoy your meal!', 0], ['Ne kadar?', 'How much?', 0]],
    win: ['Hmm… Peki, söyleyeyim. Ama Ayşe’ye söylemeyin!', 'Hmm… All right, I’ll tell you. But don’t tell Ayşe!'],
    nudge: ['Bir şey mi istiyorsunuz?', 'Is there something you’d like?'],
    learn: [['Tarifinizi öğrenebilir miyim?', 'May I learn your recipe?'], ['Kimseye söylemem!', 'I won’t tell anyone!']],
  });

  /* ---------- Fadime and Yusuf ---------- */
  Object.assign(NPC.fadime, { sub: 'farmer · knew Nermin', role: 'Fadime Nine, 83, a tiny, sharp farmer and Nermin’s childhood best friend; always feeding people; speaks sen and calls the learner "kuzum" or "yavrum"; says "Al, ye" and a proverb a day; talks about her garden, her hens, food and Nermin as a girl: curious and stubborn, she wrote every word she heard in a notebook' });
  Object.assign(NPC.yusuf, { sub: 'arıcı · beekeeper', role: 'Yusuf, 24, a shy young beekeeper (arıcı) on the hill who knows every flower; blushes and trails off with "…", brave only with bees; speaks siz; says "Bal ister misiniz?", "Korkmayın…"; talks about bees, thyme honey, flowers and the hill; knows Nermin only from the stories she told the village children' });
  Object.assign(Q('qf1'), {
    goal: 'Fadime Nine grew up with Nermin. Ask her what Nermin was like as a girl.',
    open: ['Sen Nermin’in torunusun! Aynı onun gibi bakıyorsun.', 'You’re Nermin’s grandchild! You look at things just the way she did.'],
    opts: [['Evet! Nermin çocukken nasıl biriydi?', 'Yes! What was Nermin like as a child?', 1], ['Çiftlik çok güzel.', 'The farm is lovely.', 0], ['Bir yumurta, lütfen.', 'An egg, please.', 0]],
    win: ['Çok meraklıydı, çok da inatçı! Her kelimeyi bir deftere yazardı. Sen de ona benziyorsun.', 'So curious, and so stubborn! She wrote every word in a notebook. You take after her.'],
    nudge: ['Ne öğrenmek istersin, kuzum?', 'What would you like to know, dear?'],
    learn: [['Nasıl biriydi?', 'What was she like?'], ['çocukken', 'as a child'], ['Ona benziyorsun.', 'You take after her.']],
  });
  Object.assign(Q('qf2'), {
    open: ['Merhaba… Bal ister misiniz?', 'Hi… Would you like some honey?'],
    win: ['Kekik balı en iyisi… Bir kavanoz iki yüz lira. Ama size… yüz seksen olsun.', 'Thyme honey is the best… A jar is two hundred lira. But for you… one-eighty.'],
    nudge: ['Hangi bal…? Kaç kavanoz…?', 'Which honey…? How many jars…?'],
  });

  /* careers: dreams people mention, not promised endings (P6) */
  Object.assign(CAREERS.ent, { blurb: 'You’re building a company. People will ask you about it everywhere.', goal: 'a company of your own, one day' });
  Object.assign(CAREERS.mus, { blurb: 'You play the bağlama and guitar. Music opens doors in every town.', goal: 'a stage of your own, one day' });
  Object.assign(CAREERS.chef, { blurb: 'You cook. Every kitchen in Turkey has something to teach you.', goal: 'a kitchen of your own, one day' });

  /* =====================================================================
     3. BOSS2 — the muhtar's interview asks only what the village taught.
        [0] name and [1] home: right answers come from applyIdentity(); only the wrong ones are set here.
     ===================================================================== */
  BOSS2[0][3] = ['Ben iyiyim.', 'Adınız çok güzel.'];
  BOSS2[1][3] = ['Ekmek, lütfen.', 'İstanbul’a gidiyorum.'];
  BOSS2.splice(2, BOSS2.length - 2,
    ['Ne iş yapıyorsunuz?', 'What do you do?', { ent: ['Ben girişimciyim. Bir şirket kuruyorum.', 'I’m an entrepreneur. I’m starting a company.'], mus: ['Ben müzisyenim. Bağlama çalıyorum.', 'I’m a musician. I play the bağlama.'], chef: ['Ben aşçıyım. Türk yemekleri yapıyorum.', 'I’m a chef. I cook Turkish food.'] }, ['Ne iş yapıyorsun?', 'Çay içiyorum.']],
    ['Nermin Hanım’ı nereden tanıyorsunuz?', 'How do you know Nermin Hanım?', ['O benim babaannem.', 'She’s my grandmother.'], ['Teşekkürler!', 'Bir çay, lütfen.']],
    ['Benim adım Rıza. Bu köyün muhtarıyım.', 'My name is Rıza. I’m this village’s muhtar.', ['Memnun oldum.', 'Pleased to meet you.'], ['Rica ederim.', 'Afiyet olsun.']],
    ['Çay ister misiniz?', 'Would you like some tea?', ['Evet, lütfen. Şekersiz olsun.', 'Yes, please. No sugar.'], ['Benim adım çay.', 'Ne kadar?']],
    ['Neden İstanbul’a gitmek istiyorsunuz?', 'Why do you want to go to Istanbul?', ['Çünkü Nermin’in sayfaları orada.', 'Because Nermin’s pages are there.'], ['İstanbul’dan geldim.', 'Ne kadar?']]);

  /* =====================================================================
     4. PIECES — what the player will say, who may teach it, and why they tell you
     ===================================================================== */
  const P = (tr, en, hooks, extra) => ({ tr, en, by: Object.keys(hooks), hook: hooks, ...(extra || {}) });
  Object.assign(PIECES, {
    q1: [
      P('Merhaba! Hoş bulduk!', 'Hello! Glad to be here! (the answer to “Hoş geldin”)', {
        erol: ['Ayşe Teyze “Hoş geldin” der. Sen şöyle de:', 'Ayşe Teyze will say “Welcome”. You say this:'],
        hasan: ['“Hoş geldin”in cevabı şu, evlat:', 'Here’s the answer to “Welcome”, kid:'] }),
      P('Benim adım {ad}.', 'My name is (your name).', {
        muhtar: ['Kendinizi böyle tanıtın:', 'Introduce yourself like this:'],
        erol: ['Adını söyle, kardeşim. Şöyle:', 'Tell her your name, mate. Like this:'] }),
      P('{nereden} geliyorum.', 'I’m from (your home). (lit. I come from …)', {
        hasan: ['Köyde herkes sorar: “Nerelisin?” De ki:', 'Everyone in the village asks “Where are you from?” Say:'],
        kemal: ['Ben buralıyım. Sen nerelisin? Şöyle de:', 'I’m from here. Where are you from? Say it like this:'] }),
    ],
    q2: [
      P('İki ekmek, lütfen.', 'Two loaves of bread, please.', {
        ayse: ['Fırında şöyle de, evladım:', 'At the bakery, say this, dear:'],
        ali: ['Ben her sabah ekmek alırım! Şöyle:', 'I buy bread every morning! Like this:'] }),
      P('Ne kadar?', 'How much is it?', {
        huseyin: ['Fiyatı böyle sorun:', 'Ask the price like this:'],
        ali: ['Fiyat sormak kolay! Şöyle:', 'Asking the price is easy! Like this:'] }),
      P('Teşekkürler!', 'Thanks!', {
        kemal: ['Fırına mı? Çıkarken şunu de:', 'Off to the bakery? On your way out, say this:'],
        erol: ['Kısa ve tatlı, kardeşim:', 'Short and sweet, mate:'] }),
    ],
    q3: [
      P('Bir çay, lütfen.', 'A tea, please.', {
        kemal: ['Hasan Amca’nın çayı çok güzel. De ki:', 'Hasan Amca’s tea is great. Say:'],
        erol: ['Çay bahçesinde ilk iş şu:', 'First thing at the tea garden:'] }),
      P('Nermin’i tanıyor musunuz?', 'Do you know Nermin?', {
        ayse: ['Hasan Amca Nermin’i tanır. Ona sor:', 'Hasan Amca knows Nermin. Ask him:'],
        fadime: ['Hasan ile Nermin okul arkadaşıydı. Sor:', 'Hasan and Nermin were schoolmates. Ask him:'] }),
      P('O benim babaannem.', 'She’s my grandmother (my father’s mother).', {
        ayse: ['Nermin kim? Senin babaannen! Söyle:', 'Who’s Nermin? Your grandmother! Say it:'],
        fadime: ['Başını kaldır, söyle, kuzum:', 'Chin up and say it, dear:'] }),
    ],
    q4: [
      P('Ben {mesleğim}.', 'I’m a … (your work).', {
        kemal: ['Ben balıkçıyım. Sen? Şöyle de:', 'I’m a fisherman. You? Say it like this:'],
        mehmet: ['Ben fırıncıyım. Siz? Şöyle söyleyin:', 'I’m a baker. And you? Say it like this:'] }),
      P('Bir şirket kuruyorum.', 'I’m starting a company.', {
        hasan: ['Bir cümle daha ekle, evlat:', 'Add one more sentence, kid:'],
        ayse: ['Ali’ye bunu da söyle, kuzum:', 'Tell Ali this too, dear:'] }, { career: 'ent' }),
      P('Bağlama çalıyorum.', 'I play the bağlama.', {
        hasan: ['Bir cümle daha ekle, evlat:', 'Add one more sentence, kid:'],
        ayse: ['Ali’ye bunu da söyle, kuzum:', 'Tell Ali this too, dear:'] }, { career: 'mus' }),
      P('Türk yemekleri yapıyorum.', 'I cook Turkish food.', {
        hasan: ['Bir cümle daha ekle, evlat:', 'Add one more sentence, kid:'],
        ayse: ['Ali’ye bunu da söyle, kuzum:', 'Tell Ali this too, dear:'] }, { career: 'chef' }),
      P('Sen ne olmak istiyorsun?', 'And what do you want to be?', {
        huseyin: ['Ali’ye siz de sorun. Çok sever:', 'Ask Ali back. He loves that:'],
        erol: ['Ali’ye sen de sor, kardeşim:', 'Ask Ali back, mate:'] }),
    ],
    q7: [
      P('İstanbul’a gitmek istiyorum.', 'I want to go to Istanbul.', {
        hasan: ['Muhtar “Ne istiyorsunuz?” der. De ki:', 'The muhtar will ask what you want. Say:'],
        erol: ['Muhtara açık açık söyle, kardeşim:', 'Tell the muhtar straight, mate:'] }),
      P('Çünkü Nermin’in sayfaları orada.', 'Because Nermin’s pages are there.', {
        hasan: ['Muhtar “Neden?” diye sorar. De ki:', 'The muhtar will ask “Why?”. Say:'],
        ayse: ['Neden gidiyorsun? Bunu söyle, kuzum:', 'Why are you going? Say this, dear:'] }),
      P('Memnun oldum.', 'Pleased to meet you.', {
        erol: ['Muhtarla tanışınca şunu de:', 'When you meet the muhtar, say this:'],
        huseyin: ['Muhtar Bey resmîdir. Şöyle deyin:', 'The muhtar is formal. Say this:'] }),
      P('Evet, lütfen. Şekersiz olsun.', 'Yes, please. No sugar.', {
        hasan: ['Muhtar çay ikram eder. De ki:', 'The muhtar will offer you tea. Say:'] }),
    ],
    qf1: [
      P('Nermin çocukken nasıl biriydi?', 'What was Nermin like as a child?', {
        ayse: ['Fadime Nine onu en iyi tanır. Sor:', 'Fadime Nine knew her best. Ask:'],
        hasan: ['Fadime onun çocukluk arkadaşı. Ona sor:', 'Fadime was her childhood friend. Ask her:'] }),
      P('Anlatır mısınız?', 'Would you tell me about it?', {
        hasan: ['Fadime anlatmayı sever. Şöyle iste:', 'Fadime loves telling stories. Ask like this:'],
        yusuf: ['Fadime Nine… güzel anlatır. Sorun…', 'Fadime Nine… tells it beautifully. Ask her…'] }),
    ],
    qf2: [
      P('Hangisi en iyisi?', 'Which one is the best?', {
        huseyin: ['Emin değil misiniz? Şöyle sorun:', 'Not sure? Ask like this:'],
        ayse: ['Yusuf’un balı meşhur! Sor bakalım:', 'Yusuf’s honey is famous! Go on, ask:'] }),
      P('Bir kavanoz kaç lira?', 'How much is a jar?', {
        huseyin: ['Fiyatı önce sorun. Şöyle:', 'Ask the price first. Like this:'],
        mehmet: ['Bal pahalıdır. Önce fiyatı sorun:', 'Honey is pricey. Ask the price first:'] }),
    ],
  });
  /* legacy TEACH (what today's engine reads) mirrors PIECES; q4 is split by career with {mesleğim} filled in */
  const tPairs = qid => PIECES[qid].filter(p => !p.career).map(p => [p.tr, p.en]);
  const q4For = (car, job, en) => [[`Ben ${job}.`, en], ...PIECES.q4.filter(p => p.career === car).map(p => [p.tr, p.en]), [PIECES.q4[4].tr, PIECES.q4[4].en]];
  Object.assign(TEACH, {
    q1: tPairs('q1'), q2: tPairs('q2'), q3: tPairs('q3'), q7: tPairs('q7'), qf1: tPairs('qf1'), qf2: tPairs('qf2'),
    q4: q4For('ent', 'girişimciyim', 'I’m an entrepreneur.'), q4mus: q4For('mus', 'müzisyenim', 'I’m a musician.'), q4chef: q4For('chef', 'aşçıyım', 'I’m a chef.'),
    q5: [['Bana … lazım.', 'I need …'], ['şarj aleti', 'phone charger'], ['Var mı?', 'Do you have one?']],
    q6: [['Otobüs saat kaçta kalkıyor?', 'What time does the bus leave?'], ['Limanlı’ya', 'to Limanlı'], ['sabah dokuzda', 'at nine in the morning']],
    q8: [['Limanlı’ya bir bilet, lütfen.', 'One ticket to Limanlı, please.'], ['yarın sabah', 'tomorrow morning'], ['Teşekkürler!', 'Thanks!']],
  });

  /* why someone is waiting, said the way a neighbor would — anyone may say these, so they name the place (C25) */
  Object.assign(NUDGE, {
    q1: ['Ayşe Teyze seni bekliyor. Kırmızı çatılı ev.', 'Ayşe Teyze is waiting for you — the red-roofed house, west along the lane.'],
    q2: ['Fırın meydanda, batı tarafında.', 'The bakery is on the west side of the square — Mehmet Usta.'],
    q2b: ['Ayşe Teyze ekmekleri bekliyor!', 'Ayşe Teyze is waiting for her bread!'],
    q3: ['Hasan Amca Nermin’i tanırdı. Çay bahçesine git.', 'Hasan Amca knew Nermin — go to the tea garden, just north of the square.'],
    q4: ['Ali seni arıyor. Futbol sahasında.', 'Ali is looking for you — he’s on the football field.'],
    q7: ['Muhtar Bey seni bekliyor. Hazır mısın?', 'The muhtar is expecting you. He’ll ask your name, home, work, Nermin, and why Istanbul.'],
    q8: ['Bilet Erol’da. Otobüsün yanında.', 'Erol has the tickets — he’s by the minibus at the top of the road.'],
  });

  /* =====================================================================
     5. TRADE — words of the day from each villager's own life
     ===================================================================== */
  const T = (tr, en, h, he) => ({ tr, en, hook: [h, he] });
  Object.assign(TRADE, {
    ayse: [
      T('Afiyet olsun!', 'Enjoy your meal!', 'Sofrada hep bunu deriz:', 'At the table we always say this:'),
      T('Eline sağlık!', 'Thanks, that was lovely (lit. health to your hand)', 'Yemeği beğendin mi? Bunu söyle:', 'Liked the food? Say this:'),
      T('babaanne', 'grandmother (your father’s mother)', 'Nermin senin neyin? Babaannen!', 'What was Nermin to you? Your grandmother!'),
      T('torun', 'grandchild', 'Sen onun torunusun. Torun!', 'You’re her grandchild. Torun!'),
    ],
    muhtar: [
      T('muhtarlık', 'the village office', 'Burası muhtarlık. Köyün ofisi.', 'This is the muhtarlık. The village office.'),
      T('mühür', 'official stamp', 'Bu benim mührüm. Çok önemli!', 'This is my stamp. Very important!'),
      T('Buyurun.', 'Please, go ahead / come in.', 'Her kapıda duyarsınız: “Buyurun.”', 'You’ll hear it at every door: “Buyurun.”'),
      T('bayrak', 'flag', 'Bayrağımıza bakın. Ne güzel, değil mi?', 'Look at our flag. Lovely, isn’t it?'),
    ],
    erol: [
      T('Atla!', 'Hop in!', 'Dolmuşta ilk kelime bu:', 'First word on the dolmuş:'),
      T('Müsait bir yerde!', 'Let me off anywhere here!', 'İnmek mi istiyorsun? Böyle bağır:', 'Want to get off? Shout this:'),
      T('Sabır, sabır…', 'Patience, patience…', 'Keçiler yolda. Benim sözüm şu:', 'Goats on the road. My motto:'),
      T('Nereye?', 'Where to?', 'Benim en çok sorduğum soru:', 'The question I ask most:'),
    ],
    mehmet: [
      T('taze', 'fresh', 'Bugünün kelimesi: taze. Ekmeğim gibi!', 'Today’s word: fresh. Like my bread!'),
      T('Tanesi on beş lira.', 'Fifteen lira each.', 'Fırında fiyat böyle söylenir:', 'This is how a bakery says a price:'),
      T('sıcak sıcak', 'piping hot', 'Fırından yeni çıktı. Sıcak sıcak!', 'Just out of the oven. Piping hot!'),
      T('Kolay gelsin!', 'Hope the work goes easy!', 'Fırıncıya ne denir? Şu:', 'What do you say to a baker? This:'),
    ],
    hasan: [
      T('Açık olsun.', 'Make it weak (tea)', 'Çayı nasıl içersin? Açık mı?', 'How do you take your tea? Weak?'),
      T('Demli olsun.', 'Make it strong (tea)', 'Ben demli içerim, evlat:', 'I drink it strong, kid:'),
      T('Çok yaşa! Sen de gör!', 'Bless you! And you too! (lit. live long! you see it too!)', 'Ben çok hapşırırım. Bunu bil:', 'I sneeze a lot. Know this one:'),
      T('Bizim zamanımızda…', 'In our day…', 'En sevdiğim söz, evlat:', 'My favorite words, kid:'),
    ],
    huseyin: [
      T('Başka bir şey yok, teşekkürler.', 'Nothing else, thanks.', 'Ben “Başka?” derim. Siz şöyle deyin:', 'I always ask “Anything else?”. You say:'),
      T('poşet', 'plastic bag', 'Poşet ister misiniz? Bu kelime lazım:', 'Want a bag? You’ll need this word:'),
      T('Para üstü', 'the change (money back)', 'Para üstünüz, buyurun. Yani:', 'Your change, here you go. That is:'),
      T('Su var mı?', 'Do you have water?', 'Bakkalda her şey sorulur. Mesela:', 'At a bakkal you ask for anything. Like:'),
    ],
    ali: [
      T('Hadi oynayalım!', 'Come on, let’s play!', 'En sevdiğim cümle!', 'My favorite sentence!'),
      T('Bir, iki, üç… koş!', 'One, two, three… run!', 'Saymayı biliyor musun? Ben biliyorum!', 'Can you count? I can!'),
      T('Kaç yaşındasın?', 'How old are you?', 'Bana sor bakalım!', 'Go on, ask me!'),
      T('Helal olsun!', 'Respect! Well done!', 'Gol atınca herkes bunu der!', 'When I score, everyone says this!'),
    ],
    kemal: [
      T('Rast gele!', 'Good luck with the catch! (said to fishermen)', 'Balıkçıya hep bunu de:', 'Always say this to a fisherman:'),
      T('Tekrar eder misin?', 'Could you say that again?', 'Hızlı konuşurum, biliyorum. Bunu de:', 'I talk fast, I know. Say this:'),
      T('Yavaş konuşur musun?', 'Could you speak slowly?', 'Ben hızlıyım. Sen bunu sor:', 'I’m fast. You ask this:'),
      T('tekne', 'boat', 'Bu benim teknem. Güzel, değil mi?', 'This is my boat. Nice, isn’t it?'),
    ],
    fadime: [
      T('Çok naziksin, sağ ol!', 'You’re very kind, thank you!', 'Hediye alınca böyle denir, kuzum:', 'When you get a gift, you say this, dear:'),
      T('yumurta', 'egg', 'Tavuklarım bugün çok iyi. Bak:', 'My hens did well today. Look:'),
      T('bahçe', 'garden', 'Gel, bahçemi gör, yavrum.', 'Come and see my garden, sweetheart.'),
      T('Al, ye!', 'Here, eat!', 'Bu köyde en çok bunu duyarsın:', 'You’ll hear this most in this village:'),
    ],
    yusuf: [
      T('arı', 'bee', 'Bunlar… arılarım. Arı.', 'These are… my bees. Arı.'),
      T('kekik', 'thyme', 'Tepede çok kekik var… Kokusu güzel.', 'There’s lots of thyme on the hill… It smells lovely.'),
      T('Korkmuyorum!', 'I’m not afraid!', 'Arılar… cesur insanları sever. Deyin:', 'Bees… like brave people. Say:'),
      T('çiçek', 'flower', 'Arılar çiçek sever… ben de.', 'Bees love flowers… so do I.'),
    ],
  });

  /* =====================================================================
     6. VLINES — per-character busy / bye / gate / meet / point, and the shared fallback
     ===================================================================== */
  Object.defineProperty(VLINES, '_default', { enumerable: false, configurable: true, writable: true, value: {
    busy: ['Kusura bakma, şimdi işim var. Sonra konuşalım!', 'Sorry, I’m busy right now. Let’s talk later!'],
    bye: ['Güle güle! Yine gel.', 'Bye! Come again.'],
    gate: ['Şimdi olmaz. Biraz sonra gel, olur mu?', 'Not right now. Come back a bit later, okay?'],
    meet: ['Hoş geldin! Sen Ayşe Teyze’nin misafiri olmalısın. Evi şurada, kırmızı çatılı.', 'Welcome! You must be Ayşe Teyze’s guest. Her house is just over there, with the red roof.'],
    point: ['Bunu {kim} bilir. Ona sor!', 'Ask {kim} — they’ll know.'],
  } });
  Object.assign(VLINES, {
    ayse: { busy: ['Ay, ocakta yemek var! Sonra konuşalım, kuzum.', 'Oh, I’ve got food on the stove! Let’s talk later, dear.'],
      bye: ['Güle güle, evladım! Akşam yemeğe gel!', 'Bye, dear! Come for dinner tonight!'],
      gate: ['Daha erken, kuzum. Biraz gez, sonra gel.', 'It’s still early, dear. Look around a bit, then come back.'],
      meet: ['Aa, misafirim geldi! Gel evladım, gel.', 'Oh, my guest is here! Come in, dear, come in.'],
      point: ['Bunu {kim} bilir, kuzum. Ona sor!', '{kim} knows that one, dear. Ask!'] },
    muhtar: { busy: ['Kusura bakmayın, şimdi işim var. Sonra konuşalım.', 'I’m sorry, I’m busy just now. Let’s talk later.'],
      bye: ['Güle güle. Yine buyurun.', 'Goodbye. Do come again.'],
      gate: ['Henüz erken. Biraz sonra buyurun.', 'It’s a little early. Please come back later.'],
      meet: ['Hoş geldiniz! Ben Muhtar Rıza. Siz Ayşe Hanım’ın misafiri olmalısınız. Evi şurada, kırmızı çatılı.', 'Welcome! I’m Muhtar Rıza. You must be Ayşe Hanım’s guest. Her house is just there, with the red roof.'],
      point: ['Bunu {kim} bilir. Ona sorun.', 'Ask {kim}, please. They’ll know.'] },
    erol: { busy: ['Kardeşim, geç kaldım! Sonra konuşuruz!', 'Mate, I’m late! We’ll talk later!'],
      bye: ['Hadi, görüşürüz kardeşim!', 'Right, see you, mate!'],
      gate: ['Sabır, sabır, kardeşim! Daha erken.', 'Patience, patience, mate! It’s still early.'],
      meet: ['Hoş geldin, kardeşim! Ben Erol. Ayşe Teyze’nin misafiri sen misin? Hadi, seni bekliyor. Kırmızı çatılı ev!', 'Welcome, mate! I’m Erol. Are you Ayşe Teyze’s guest? Go on, she’s waiting for you. The red-roofed house!'],
      point: ['Bunu {kim} bilir, kardeşim!', '{kim} knows that one, mate!'] },
    mehmet: { busy: ['Kusura bakmayın, fırın dolu! Sonra gelin.', 'Sorry, the oven’s full! Come back later.'],
      bye: ['Güle güle! Yarın ekmek yine taze!', 'Bye! The bread’s fresh again tomorrow!'],
      gate: ['Daha erken. Ekmek bile hazır değil!', 'It’s too early. Even the bread isn’t ready!'],
      meet: ['Buyurun! Yeni bir yüz… Ayşe Teyze’nin misafiri siz misiniz? Sizi bekliyor. Kırmızı çatılı ev.', 'Come in! A new face… Are you Ayşe Teyze’s guest? She’s expecting you. The red-roofed house.'],
      point: ['Ben ekmekten anlarım. Bunu {kim} bilir.', 'I know bread. {kim} knows that one.'] },
    hasan: { busy: ['Biraz yoruldum, evlat. Sonra yine otur.', 'I’m a bit tired, kid. Come and sit again later.'],
      bye: ['Güle güle, evlat. Çay hep burada.', 'Bye, kid. The tea is always here.'],
      gate: ['Acele etme, evlat. Önce bir çay iç.', 'Don’t rush, kid. Have a tea first.'],
      meet: ['Hoş geldin, evlat! Sen Ayşe’nin misafirisin, değil mi? Önce ona git, sonra çaya gel.', 'Welcome, kid! You’re Ayşe’s guest, aren’t you? Go to her first, then come for tea.'],
      point: ['Bunu {kim} bilir, evlat. Ona sor.', '{kim} knows that one, kid. Ask.'] },
    huseyin: { busy: ['Kusura bakmayın, müşteri var. Sonra konuşalım.', 'Sorry, I’ve got a customer. Let’s talk later.'],
      bye: ['Güle güle! Yine bekleriz.', 'Bye! Come again.'],
      gate: ['Bu biraz erken. Sonra uğrayın.', 'That’s a bit early. Drop by later.'],
      meet: ['Buyurun, hoş geldiniz! Ayşe Teyze’nin misafiri siz misiniz? Evi şurada, kırmızı çatılı.', 'Come in, welcome! Are you Ayşe Teyze’s guest? Her house is just there, with the red roof.'],
      point: ['O bende yok. {kim} bilir.', 'I don’t have that one. {kim} will know.'] },
    ali: { busy: ['Maç var, {abi}! Sonra konuşuruz!', 'There’s a match on! Talk later!'],
      bye: ['Hadi bay bay, {abi}!', 'Bye-bye!'],
      gate: ['Şimdi maç var, {abi}! Sonra gel, oynarız!', 'There’s a match on now! Come back later and we’ll play!'],
      meet: ['Sen Ayşe Teyze’nin misafiri misin? Seni bekliyor! Kırmızı çatılı ev, hadi!', 'Are you Ayşe Teyze’s guest? She’s waiting for you! The red-roofed house, go on!'],
      point: ['Ben bilmem, {abi}. {kim} bilir!', 'Dunno! {kim} knows!'] },
    kemal: { busy: ['Balık geldi, balık! Sonra konuşuruz!', 'A fish is biting! Talk later!'],
      bye: ['Hadi eyvallah! Yine gel.', 'Cheers, then! Come again.'],
      gate: ['Boş ver, acele etme. Sonra gel.', 'Never mind, no rush. Come back later.'],
      meet: ['Hayırdır? Ha, Ayşe Teyze’nin misafiri sensin! Önce ona uğra, kırmızı çatılı ev.', 'What’s up? Oh, you’re Ayşe Teyze’s guest! Drop by hers first: the red-roofed house.'],
      point: ['Ben balıktan anlarım. Bunu {kim} bilir.', 'I know fish. {kim} knows that one.'] },
    fadime: { busy: ['Tavuklar kaçtı, kuzum! Sonra gel.', 'The hens got out, dear! Come back later.'],
      bye: ['Güle güle, yavrum. Yine gel, aç kalma!', 'Bye, sweetheart. Come again — don’t go hungry!'],
      gate: ['Sabır, yavrum. Her şeyin bir vakti var.', 'Patience, sweetheart. Everything has its time.'],
      meet: ['Gel yavrum, gel! Sen Ayşe’nin misafirisin, değil mi? Önce ona uğra, yavrum.', 'Come, sweetheart, come! You’re Ayşe’s guest, aren’t you? Drop by hers first, sweetheart.'],
      point: ['Bunu {kim} bilir, kuzum.', '{kim} knows that one, dear.'] },
    yusuf: { busy: ['Şey… arılar huzursuz. Sonra… gelir misiniz?', 'Um… the bees are restless. Could you… come back later?'],
      bye: ['İyi günler… Yine gelin.', 'Have a nice day… Come again.'],
      gate: ['Şey… biraz erken. Sonra… olur mu?', 'Um… it’s a bit early. Later… okay?'],
      meet: ['Merhaba… Ben Yusuf. Siz… Ayşe Teyze’nin misafiri misiniz? Evi… şurada.', 'Hi… I’m Yusuf. Are you… Ayşe Teyze’s guest? Her house is… over there.'],
      point: ['Bilmiyorum… ama {kim} bilir.', 'I don’t know… but {kim} does.'] },
  });
  /* the shared lines today's engine reads (game.js:585–586); arrays are const but their contents aren't */
  GATE[0] = VLINES._default.gate[0]; GATE[1] = VLINES._default.gate[1];
  STONEGATE[0] = 'Limanlı zor bir yer, kardeşim. Önce birkaç Ek taşı kazan.'; STONEGATE[1] = 'Limanlı is a tough place, mate. Win a few Ek stones first.';

  /* =====================================================================
     7. ENCPOOL — quick reactions from each villager's own life (≥4 each)
     ===================================================================== */
  const M = (sit, tr, en, opts, gloss, tip, extra) => ({ sit, line: [tr, en], opts, gloss, tip, ...(extra || {}) });
  const G = { kolay: 'Hope it goes easy!', gecmis: 'Hope it gets better soon (lit. may it pass)', eline: 'Thanks, it’s lovely (lit. health to your hand)', afiyet: 'Enjoy your meal!', hayirli: 'Congratulations on the new thing! (lit. may it bring good)', rica: 'You’re welcome.' };
  const TIP = { kolay: '“Kolay gelsin” is for anyone in the middle of work.', gecmis: '“Geçmiş olsun” — may it pass — for an illness or a mishap.', afiyet: '“Afiyet olsun” is for anyone eating or about to eat.', hayirli: '“Hayırlı olsun” is for anything new: a job, a house, a baby, even a stamp.', rica: '“Rica ederim” answers “thank you”.' };
  Object.assign(ENCPOOL, {
    ayse: [
      M('You’ve just finished Ayşe Teyze’s börek. It was amazing.', 'Beğendin mi? Bir tane daha?', 'Did you like it? Another one?', ['Eline sağlık!', 'Kolay gelsin!', 'Geçmiş olsun.'], G.eline, '“Eline sağlık” thanks whoever cooked or made something.'),
      M('Ayşe Teyze is rolling out dough on the kitchen table, flour up to her elbows.', 'Of, bu börek beni yordu!', 'Phew, this börek is wearing me out!', ['Kolay gelsin!', 'Afiyet olsun!', 'Hoş bulduk!'], G.kolay, TIP.kolay),
      M('You come home in the evening. Ayşe Teyze is at the door.', 'Aa, geldin mi? Hoş geldin!', 'Oh, you’re back? Welcome home!', ['Hoş bulduk!', 'Güle güle!', 'Afiyet olsun!'], 'Glad to be here (the answer to “Hoş geldin”)', 'Answer “Hoş geldin” with “Hoş bulduk.”'),
      M('Ayşe Teyze touches the hot pan by mistake.', 'Ay! Elimi yaktım!', 'Ow! I burned my hand!', ['Geçmiş olsun!', 'Eline sağlık!', 'Afiyet olsun!'], G.gecmis, TIP.gecmis, { once: 1 }),
      M('Ayşe Teyze shows you an old photo: young Nermin, laughing, holding a notebook.', 'Bak, bu Nermin. On sekiz yaşında.', 'Look, this is Nermin. Eighteen years old.', ['Ne güzel!', 'Kolay gelsin!', 'Afiyet olsun!'], 'How lovely!', '“Ne güzel!” — how lovely — works for photos, food, news, almost anything nice.', { after: 'q1' }),
      M('Ayşe Teyze and Mehmet Usta are arguing about whose börek is better. They both turn to you.', 'Söyle! Benim böreğim mi, Mehmet’inki mi?', 'Tell us! My börek or Mehmet’s?', ['İkisi de çok güzel!', 'Geçmiş olsun.', 'Hoş bulduk!'], 'They’re both lovely!', 'When two neighbors ask you to pick a side, “İkisi de” — both — keeps the peace.', { after: 'q2' }),
    ],
    muhtar: [
      M('The muhtar is fixing the flag outside the muhtarlık. The wind is not helping.', 'Bu bayrak yine düştü. Rüzgâr!', 'This flag has fallen down again. The wind!', ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], G.kolay, TIP.kolay),
      M('The muhtar greets you outside the muhtarlık.', 'Hoş geldiniz!', 'Welcome!', ['Hoş bulduk!', 'Hoş geldiniz!', 'Rica ederim.'], 'Glad to be here (the answer to “Hoş geldiniz”)', 'The fixed reply to “Hoş geldin(iz)” is “Hoş bulduk.”'),
      M('The muhtar proudly shows you his brand-new stamp.', 'Yeni mührüm! Nasıl, güzel mi?', 'My new stamp! What do you think, nice?', ['Hayırlı olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], G.hayirli, TIP.hayirli, { once: 1 }),
      M('The muhtar has a cold. His voice is a croak.', 'Biraz hastayım. Önemli değil.', 'I’m a bit ill. It’s nothing.', ['Geçmiş olsun.', 'Hayırlı olsun!', 'Kolay gelsin!'], G.gecmis, TIP.gecmis, { once: 1 }),
      M('The muhtar holds out his hand, very formally.', 'Ben Muhtar Rıza. Memnun oldum.', 'I’m Muhtar Rıza. Pleased to meet you.', ['Ben de memnun oldum.', 'Afiyet olsun.', 'Güle güle.'], 'Pleased to meet you too.', 'Answer “Memnun oldum” with “Ben de memnun oldum.”', { once: 1, until: 'q7' }),
    ],
    erol: [
      M('You help Erol lift a heavy box into the minibus.', 'Sağ ol kardeşim!', 'Thanks, mate!', ['Rica ederim.', 'Afiyet olsun!', 'Çok yaşa!'], G.rica, TIP.rica),
      M('Erol is washing the dolmuş, sleeves rolled up.', 'Of, bu toz hiç bitmiyor!', 'Ugh, this dust never ends!', ['Kolay gelsin!', 'Afiyet olsun!', 'Güle güle!'], G.kolay, TIP.kolay),
      M('Erol is on his break, a simit in one hand and tea in the other.', 'Mola! Simit, çay, tamam.', 'Break time! Simit, tea, done.', ['Afiyet olsun!', 'Kolay gelsin!', 'Geçmiş olsun.'], G.afiyet, TIP.afiyet),
      M('Erol hums along to an old arabesk song on the radio, eyes half closed.', 'Ah, bu şarkı… Çok güzel, değil mi?', 'Ah, this song… Lovely, isn’t it?', ['Çok güzel!', 'Geçmiş olsun.', 'Hoş bulduk!'], 'Very lovely!', 'Agreeing is easy: “Çok güzel!”'),
      M('Erol shows you a photo on his phone: a tiny new baby.', 'Yeğenim oldu! Dün doğdu!', 'I’m an uncle! Born yesterday!', ['Hayırlı olsun!', 'Geçmiş olsun!', 'Afiyet olsun!'], 'Congratulations! (lit. may it bring good)', TIP.hayirli, { once: 1 }),
    ],
    mehmet: [
      M('Mehmet Usta is pulling hot bread out of the oven.', 'Of, çok sıcak!', 'Phew, it’s hot!', ['Kolay gelsin!', 'Afiyet olsun!', 'Geçmiş olsun.'], G.kolay, TIP.kolay),
      M('A tray of simit comes out a little too dark. Mehmet Usta stares at it.', 'Eyvah, yandı!', 'Oh no, they’re burnt!', ['Geçmiş olsun!', 'Elinize sağlık!', 'Afiyet olsun!'], 'Bad luck! (lit. may it pass)', '“Geçmiş olsun” is for any mishap — even burnt simit.'),
      M('Mehmet Usta is shaping dough at top speed.', 'Bugün düğün var. Yüz ekmek lazım!', 'There’s a wedding today. I need a hundred loaves!', ['Kolay gelsin!', 'Çok yaşa!', 'Hoş bulduk!'], G.kolay, TIP.kolay),
      M('Mehmet Usta hands you a warm simit, just out of the oven.', 'Buyurun, benden! Sıcak sıcak.', 'Here, on me! Nice and hot.', ['Elinize sağlık!', 'Kolay gelsin!', 'Geçmiş olsun.'], 'Thanks, it’s lovely (lit. health to your hands)', 'He made it, so: “Elinize sağlık.”'),
      M('Someone bought the last loaf. Mehmet Usta wipes his hands. The day’s work is done.', 'Bitti! Bugünlük bu kadar.', 'All gone! That’s it for today.', ['İyi dinlenmeler!', 'Kolay gelsin!', 'Afiyet olsun!'], 'Have a good rest!', '“İyi dinlenmeler” — rest well — for someone who has finished work. “Kolay gelsin” is for work still going on.'),
    ],
    hasan: [
      M('Hasan Amca pours you a glass of tea.', 'Buyur, taze demledim.', 'Here you go, freshly brewed.', ['Eline sağlık, Hasan Amca!', 'Kolay gelsin!', 'Hoş bulduk!'], G.eline, '“Eline sağlık” thanks someone for something they made — tea counts.'),
      M('Hasan Amca sneezes like a cannon. The tea glasses rattle.', 'Hapşu!', 'Achoo!', ['Çok yaşa!', 'Afiyet olsun!', 'Geçmiş olsun.'], 'Bless you! (lit. live long)', 'After a sneeze: “Çok yaşa!” He’ll answer “Sen de gör!”', { once: 1 }),
      M('Hasan Amca is wiping tables, humming. The tea garden is full today.', 'Bugün herkes burada!', 'Everyone’s here today!', ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], G.kolay, TIP.kolay),
      M('Hasan Amca starts his favorite story again: the winter the sea froze.', 'Bizim zamanımızda deniz dondu, evlat!', 'In our day, the sea froze, kid!', ['Yok artık!', 'Geçmiş olsun.', 'Afiyet olsun.'], 'No way!', '“Yok artık!” — no way! — the perfect answer to a tall tale.'),
    ],
    huseyin: [
      M('Hüseyin is stacking boxes of tomatoes. A big delivery just came.', 'Of, bu kutular çok ağır!', 'Ugh, these boxes are so heavy!', ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], G.kolay, TIP.kolay),
      M('You hold the door while Hüseyin carries in a crate.', 'Çok sağ olun!', 'Thanks so much!', ['Rica ederim.', 'Hoş bulduk.', 'Çok yaşa!'], G.rica, TIP.rica),
      M('Hüseyin is having lunch behind the counter: bread, cheese, tomatoes.', 'Buyurun, siz de alın!', 'Please, have some too!', ['Afiyet olsun!', 'Kolay gelsin!', 'Geçmiş olsun.'], G.afiyet, 'Someone eating offers you some? “Afiyet olsun” is the polite answer.'),
      M('Hüseyin looks pale. He says he had the flu all week.', 'Bütün hafta hastaydım.', 'I was ill all week.', ['Geçmiş olsun.', 'Kolay gelsin!', 'Elinize sağlık!'], 'Hope you’re better now (lit. may it pass)', TIP.gecmis, { once: 1 }),
      M('Hüseyin has painted a new sign over the shop. It’s very green.', 'Yeni tabela! Nasıl?', 'New sign! What do you think?', ['Hayırlı olsun!', 'Geçmiş olsun.', 'Afiyet olsun!'], G.hayirli, TIP.hayirli, { once: 1 }),
    ],
    ali: [
      M('Ali juggles the ball twenty times without dropping it.', 'Bak bak! Yirmi oldu!', 'Look, look! That’s twenty!', ['Maşallah!', 'Geçmiş olsun.', 'Afiyet olsun.'], 'Wow, well done! (admiring)', '“Maşallah” admires something — especially a child’s skill — without jinxing it.'),
      M('Ali trips over the ball and scrapes his knee. He is trying very hard not to cry.', 'Ay, dizim!', 'Ow, my knee!', ['Geçmiş olsun!', 'Maşallah!', 'Kolay gelsin!'], G.gecmis, TIP.gecmis),
      M('Ali scores against three bigger kids.', 'Goool! Gördün mü {abi}?', 'Goooal! Did you see that?', ['Helal olsun!', 'Geçmiş olsun!', 'Afiyet olsun!'], 'Respect! Well earned!', '“Helal olsun” shows respect for something someone achieved.'),
      M('Ali is eating a huge slice of watermelon. There is juice everywhere.', 'Çok tatlı! İster misin?', 'So sweet! Want some?', ['Afiyet olsun!', 'Kolay gelsin!', 'Çok yaşa!'], G.afiyet, TIP.afiyet),
      M('Ali runs up, out of breath, with the village news.', '{abi}! Kemal Amca kocaman bir balık tuttu!', 'Hey, {bro}! Kemal Amca caught a huge fish!', ['Vay be!', 'Geçmiş olsun.', 'Rica ederim.'], 'Wow!', '“Vay be!” — wow — for big news, big fish and big goals.'),
    ],
    kemal: [
      M('Kemal tells a long, fast story. You caught about three words.', '…ve o balık var ya, böyle kocaman…', '…and that fish, I tell you, this big…', ['Tekrar eder misin?', 'Afiyet olsun!', 'Hoş bulduk!'], 'Could you say that again?', 'When you’re lost, ask: “Tekrar eder misin?”'),
      M('Kemal is untangling a huge knot in his net.', 'Of, bu ağ! Hiç bitmiyor!', 'Ugh, this net! It never ends!', ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], G.kolay, TIP.kolay),
      M('Kemal is about to cast his line into the sea.', 'Hadi bakalım, şansımı deneyeyim.', 'Right, let’s try my luck.', ['Rast gele!', 'Afiyet olsun!', 'Geçmiş olsun.'], 'Good luck with the catch! (said to fishermen)', '“Rast gele!” is what you wish a fisherman.'),
      M('Kemal talks at full speed about last night’s wind.', 'Dün akşam rüzgâr çıktı, dalgalar böyle, tekne de böyle…', 'Last night the wind got up, the waves like this, the boat like that…', ['Yavaş konuşur musun?', 'Kolay gelsin!', 'Hoş bulduk!'], 'Could you speak slowly?', '“Yavaş konuşur musun?” — could you slow down? — works on everyone, even Kemal.'),
      M('Kemal holds up a fish. It is… quite small. He insists it is huge.', 'Bak, kocaman! Değil mi?', 'Look, huge! Right?', ['Maşallah!', 'Geçmiş olsun.', 'Hoş bulduk.'], 'Wow, look at that! (admiring)', '“Maşallah” admires something — even a small fish, if you’re kind.'),
    ],
    fadime: [
      M('Fadime Nine hands you a warm gözleme she just made.', 'Al, ye! Daha sıcacık.', 'Here, eat! Still warm.', ['Eline sağlık, Fadime Nine!', 'Geçmiş olsun!', 'Hoş bulduk!'], G.eline, '“Eline sağlık” thanks someone for something they made or cooked.'),
      M('Fadime Nine gives you an egg, still warm from the coop.', 'Al kuzum, bu senin.', 'Here, dear, this is for you.', ['Çok naziksin, sağ ol!', 'Afiyet olsun!', 'Geçmiş olsun!'], 'You’re very kind, thank you!', 'For a gift: “Çok naziksin, sağ ol!” Save “Eline sağlık” for things someone made.'),
      M('Fadime Nine is weeding her garden on her knees. She is eighty-three.', 'Bu otlar hiç bitmez!', 'These weeds never end!', ['Kolay gelsin!', 'Afiyet olsun!', 'Hayırlı olsun!'], G.kolay, TIP.kolay),
      M('Fadime Nine is having lunch on the bench: bread, olives, cheese.', 'Gel, otur! Beraber yiyelim.', 'Come, sit! Let’s eat together.', ['Afiyet olsun!', 'Kolay gelsin!', 'Çok yaşa!'], G.afiyet, TIP.afiyet),
      M('Fadime Nine is beaming. Her granddaughter just got engaged.', 'Torunum nişanlandı!', 'My granddaughter got engaged!', ['Allah mesut etsin!', 'Geçmiş olsun!', 'Afiyet olsun!'], 'May they be happy! (for an engagement or wedding)', '“Allah mesut etsin” — may God make them happy — for engagements and weddings.', { once: 1 }),
    ],
    yusuf: [
      M('A bee lands on Yusuf’s nose. He doesn’t even blink.', 'Korkmayın… sokmaz.', 'Don’t be afraid… it won’t sting.', ['Vay, çok cesursunuz!', 'Afiyet olsun!', 'Geçmiş olsun!'], 'Wow, you’re so brave!', '“Cesur” means brave.'),
      M('Yusuf is opening a hive in his veil and gloves, moving very slowly.', 'Şey… biraz meşgulüm…', 'Um… I’m a bit busy…', ['Kolay gelsin!', 'Afiyet olsun!', 'Hoş bulduk!'], G.kolay, TIP.kolay),
      M('Yusuf got stung on the hand. He pretends it’s nothing.', 'Ah… önemli değil… Biraz acıyor.', 'Ah… it’s nothing… It stings a bit.', ['Geçmiş olsun!', 'Maşallah!', 'Kolay gelsin!'], G.gecmis, TIP.gecmis),
      M('Yusuf offers you a spoonful of thyme honey from his own hives.', 'Tadına bakın… benim balım.', 'Have a taste… my honey.', ['Elinize sağlık!', 'Geçmiş olsun!', 'Hoş bulduk!'], 'Thanks, it’s lovely (lit. health to your hands)', 'He made it, so: “Elinize sağlık.”'),
      M('Yusuf shows you a brand-new hive he built himself.', 'Yeni kovan… Ben yaptım.', 'A new hive… I built it.', ['Hayırlı olsun!', 'Geçmiş olsun!', 'Afiyet olsun!'], G.hayirli, TIP.hayirli, { once: 1 }),
    ],
  });
  /* today's engine reads one moment per NPC: give it the best everyday one from each pool */
  for (const id of ['ayse', 'muhtar', 'erol', 'mehmet', 'hasan', 'huseyin', 'ali', 'kemal', 'fadime', 'yusuf']) ENC[id] = legacyEnc(ENCPOOL[id]);

  /* =====================================================================
     8. NPCX — register and what each person knows about Nermin (goes into the AI prompt)
     ===================================================================== */
  Object.assign(NPCX, {
    ayse: { reg: 'sen', knows: 'Her neighbor and friend for decades; Nermin taught her to read; she was here in the storm; she kept Nermin’s pouch and the key to her house.' },
    muhtar: { reg: 'siz', knows: 'The respected elder and village storyteller, "Nermin Hanım"; her younger brother Selim Bey lives in Kadıköy, Istanbul, and has waited years for the book.' },
    erol: { reg: 'sen', knows: 'Only that she was the village storyteller everyone loved.' },
    mehmet: { reg: 'siz→sen', knows: 'Only "the lady with the book" who bought bread from him every summer.' },
    hasan: { reg: 'sen', knows: 'They went to school together (she was the clever one); people say some of her pages flew to Istanbul.' },
    huseyin: { reg: 'siz→sen', knows: 'Only that she was the village storyteller everyone loved.' },
    ali: { reg: 'sen', knows: 'The old lady who told the best stories to the village kids.' },
    kemal: { reg: 'sen', knows: 'Only that she was the village storyteller everyone loved.' },
    fadime: { reg: 'sen', knows: 'Her childhood best friend: curious and stubborn, she wrote every word she heard in a notebook; she left for Istanbul at nineteen on the Limanlı ferry and came back every summer.' },
    yusuf: { reg: 'siz', knows: 'Only the stories she told the village children when he was small.' },
  });

  /* =====================================================================
     9. Ambient lines (legacy pair + .pool for rotation), rest, proverbs, chats, word-of-encounter
     ===================================================================== */
  Object.assign(AMB, {
    ayse: amb('Acıktın mı? Yemek birazdan hazır.', 'Hungry? Food’s nearly ready.', [
      { tr: 'Günaydın, kuzum! Kahvaltı hazır.', en: 'Morning, dear! Breakfast is ready.', time: 'morning' },
      { tr: 'Mehmet’in ekmeği iyi… ama böreği benimki gibi değil!', en: 'Mehmet’s bread is good… but his börek isn’t like mine!', after: 'q2' },
      { tr: 'Hasan Amca Nermin’i anlattı mı? Ah, Nermin…', en: 'Did Hasan Amca tell you about Nermin? Ah, Nermin…', after: 'q3' },
      { tr: 'Muhtar mektup yazdı mı? Ay, ne güzel!', en: 'The muhtar wrote you a letter? Oh, how lovely!', after: 'q7' },
      { tr: 'Akşam oldu. Hadi, sofraya!', en: 'It’s evening. Come on, to the table!', time: 'evening' }]),
    muhtar: amb('Köyümüzü beğendiniz mi?', 'Do you like our village?', [
      { tr: 'Bayrağımız güzel, değil mi? Her sabah ben asarım.', en: 'Our flag is lovely, isn’t it? I hang it up every morning.', time: 'morning' },
      { tr: 'Ali size söyledi mi? Sizi bekliyorum.', en: 'Did Ali tell you? I’m expecting you.', after: 'q4' },
      { tr: 'Mektubunuz hazır. Selim Bey’e selamlar!', en: 'Your letter is ready. My regards to Selim Bey!', after: 'q7' }]),
    erol: amb('Limanlı’ya mı? Önce köyde işini bitir, kardeşim.', 'Going to Limanlı? Finish your business in the village first, mate.', [
      { tr: 'Radyoda arabesk var. Dinle, dinle!', en: 'There’s arabesk on the radio. Listen, listen!' },
      { tr: 'Yine keçiler yolu kapattı. Sabır, sabır…', en: 'The goats blocked the road again. Patience, patience…' },
      { tr: 'Sahil yolu doğuda, kardeşim. Bir gün yürü, çok güzel!', en: 'The coast road is to the east, mate. Walk it one day, it’s beautiful!', after: 'q8' }]),
    mehmet: amb('Ekmeklerimiz her sabah taze. Buyurun!', 'Our bread is fresh every morning. Come in!', [
      { tr: 'Sabah dörtten beri buradayım. Sıcak sıcak!', en: 'I’ve been here since four. Piping hot!', time: 'morning' },
      { tr: 'Ayşe Teyze ekmeği beğendi mi?', en: 'Did Ayşe Teyze like the bread?', after: 'q2' },
      { tr: 'Öğleden sonra simit kalmaz. Erken gelin!', en: 'There’s no simit left by the afternoon. Come early!', time: 'evening' }]),
    hasan: amb('Bir çay daha? Otur biraz, evlat.', 'Another tea? Sit a while, kid.', [
      { tr: 'Bizim zamanımızda çay beş kuruştu!', en: 'In our day, tea cost five kuruş!' },
      { tr: 'Muhtar Bey’e söyledim. Seni bekliyor, evlat.', en: 'I told the muhtar. He’s expecting you, kid.', after: 'q3' },
      { tr: 'Demek İstanbul’a gidiyorsun… Nermin de giderdi.', en: 'So you’re off to Istanbul… Nermin used to go too.', after: 'q7' }]),
    huseyin: amb('Buyurun, ne lazım? Her şey var.', 'Come in, what do you need? I have everything.', [
      { tr: 'Şu rafta her şey var. Gerçekten!', en: 'There’s everything on that shelf. Really!' },
      { tr: 'İşler biraz yavaş bu ara…', en: 'Business is a bit slow lately…' },
      { tr: 'Şarj aleti iş görüyor mu?', en: 'Is the charger doing its job?', after: 'q5' }]),
    ali: amb('Top oynayalım mı? Hadi!', 'Shall we play ball? Come on!', [
      { tr: '{abi}, bil bakalım kaç gol attım? Beş!', en: 'Guess how many goals I scored? Five!' },
      { tr: 'Muhtar Bey’in bayrağı yine düştü. Ben gördüm!', en: 'The muhtar’s flag fell down again. I saw it!' },
      { tr: 'Büyüyünce ben de senin gibi olacağım!', en: 'When I grow up, I’ll be like you!', after: 'q4' }]),
    kemal: amb('Deniz bugün çok sakin.', 'The sea is very calm today.', [
      { tr: 'Balıklar bugün naz yapıyor.', en: 'The fish are playing hard to get today.' },
      { tr: 'Salı günleri Limanlı’ya giderim. Balık pazarı!', en: 'On Tuesdays I go to Limanlı. The fish market!' },
      { tr: 'Erol yine geç kaldı, eminim!', en: 'Erol’s late again, I bet!', after: 'q6' }]),
    fadime: amb('Gel kuzum, bir ayran iç.', 'Come, dear, have an ayran.', [
      { tr: 'Ye, ye! Çok zayıfsın, kuzum.', en: 'Eat, eat! You’re too thin, dear.' },
      { tr: 'Tavuklar bugün çok yumurtladı!', en: 'The hens laid lots of eggs today!', time: 'morning' },
      { tr: 'Nermin de burada otururdu. Tam senin yerinde.', en: 'Nermin used to sit here too. Right where you are.', after: 'qf1' }]),
    yusuf: amb('Bu bal kekik balı… Tadına bakın.', 'This is thyme honey… Have a taste.', [
      { tr: 'Arılar bugün mutlu… Çiçekler açtı.', en: 'The bees are happy today… The flowers are out.' },
      { tr: 'Şey… Korkmayın. Arılar sakin.', en: 'Um… Don’t be afraid. The bees are calm.' }]),
  });
  Object.assign(REST, {
    hasan: ['Bir çay iç', 'Have a tea', 3], ayse: ['Börek ye, biraz dinlen', 'Eat some börek and rest', 2], mehmet: ['Sıcak simit ye', 'Eat a warm simit', 2],
    fadime: ['Ayran iç', 'Drink an ayran', 2], yusuf: ['Bir kaşık bal ye', 'Have a spoonful of honey', 2],
  });
  /* Hasan gets a proverb that fits Nermin's old schoolmate (C24); the rest were checked and are right for their speakers */
  IDIOMS.hasan = ['Eski dost düşman olmaz.', 'An old friend never becomes an enemy.', 'Old friendships last.'];
  Object.assign(MYCHATS, {
    ayse: ['Ask how she makes her famous börek', 'Ask what Nermin was like when they were young', 'Tell her about the place you come from'],
    erol: ['Ask about the goats on his route', 'Ask which song he always plays on the radio', 'Tell him where you would love to travel'],
    kemal: ['Ask about the biggest fish he ever caught', 'Ask where the best fishing spot is', 'Tell him about the sea or a lake near your home'],
  });

  /* =====================================================================
     10. The opening letter, and the story cuts: pouch, tame, selim, nhouse
     ===================================================================== */
  /* Nermin's first letter (game6.js LETTER, patched in place: same six rows, the last one is the signature).
     “I have so much to tell you” is the setup; LETTER2 in story_pages.js (“At last, we’re talking”) is the payoff. */
  LETTER.splice(0, LETTER.length,
    ['Sevgili torunum,', 'My dear grandchild,'],
    ['Ben Çamlıköy’de doğdum. Bütün kelimelerimi bir kitaba yazdım: Kelimeler Kitabı.', 'I was born in Çamlıköy. I wrote all my words in one book: the Book of Words.'],
    ['Bir gün büyük bir fırtına çıktı. Sayfalar uçtu, kelimeler dağıldı.', 'One day a great storm came. The pages flew away, and the words scattered.'],
    ['Sana anlatacak çok şeyim var. Hepsi o sayfalarda.', 'I have so much to tell you. It’s all in those pages.'],
    ['Nazar boncuğum artık senin. Çamlıköy’e git. Kelimelerimi bul.', 'My nazar bead is yours now. Go to Çamlıköy. Find my words.'],
    ['Seni seven babaannen, Nermin', 'With love, your grandmother, Nermin']);
  const cut = id => STORY.find(s => s.id === id);
  cut('pouch').pages = [
    /* one scene with q1 and the q2 hand-off (game18.js flowAfterQ1): kept to three pages */
    ['n', 'Bir dakika… Bu nazar… Nermin’in nazarı! Sen onun torunusun, değil mi? Gözlerin onun gözleri.', 'Wait a minute… This nazar… it’s Nermin’s! You’re her grandchild, aren’t you? You have her eyes.'],
    ['n', 'Nermin her kelimeyi kitabına yazardı. Fırtınada sayfalar uçtu. Al, bu onun kesesi. Artık senin.', 'Nermin wrote every word in her book. In the storm, the pages flew away. Here, this is her pouch. It’s yours now.'],
    ['nar', 'You got <b>Nermin’s pouch</b>! It holds <b>5 wild words</b>. Words hide in tall grass, pots and bushes: walk through, then catch what jumps out.'] ];
  cut('tame').pages = [
    ['n', 'Demek Nermin’in torunusun… Aynı sırada otururduk.', 'So you’re Nermin’s grandchild… She and I shared a desk at school.'],
    ['n', 'Sınıfın en akıllısı oydu. En yaramazı? Ben!', 'She was the cleverest in the class. The naughtiest? Me!'],
    ['n', 'Derler ki bazı sayfalar İstanbul’a kadar uçtu.', 'They say some of the pages flew all the way to Istanbul.'],
    ['n', 'Muhtar Bey’e söylerim. Sana bir mektup yazar. Mühürlü!', 'I’ll have a word with the muhtar. He’ll write you a letter. Stamp and all!'],
    ['nar', 'Hasan Amca’s tea restores your <b>energy</b>. To practise and calm wild words, study at <b>Nermin’s desk</b> in her old house, east along the lane.'] ];
  cut('selim').pages = [
    ['n', 'Bir şey daha… Nermin Hanım’ın kardeşi İstanbul’da yaşıyor. Adı Selim Bey.', 'One more thing… Nermin Hanım’s brother lives in Istanbul. His name is Selim Bey.'],
    ['n', 'Fırtınadan beri o kitabın haberini bekliyor. Kelimeleri toplayın, kitabı ona götürün.', 'Ever since the storm he’s been waiting for news of that book. Gather the words and take the book to him.'],
    ['n', 'Bu mektup sizi tanıtır. Kaptan Necati de, Selim Bey de size güvenir.', 'This letter introduces you. Captain Necati and Selim Bey will both trust you.'],
    ['nar', 'You got <b>the muhtar’s letter</b>, stamped and signed. New goal: gather Nermin’s words and bring the <b>Kelimeler Kitabı</b> to <b>Selim Bey</b> in Istanbul.'] ];
  cut('nhouse').pages = [
    ['nar', 'Nermin’s old house. The shutters are closed and the paint is peeling. Under the doormat: a folded page, in her handwriting.'],
    ['nar', '<span class="trl" style="font-size:20px">“Kelimeler insanı insana bağlar.”</span><br><span class="mute">Words bind people to one another.</span>'],
    ['nar', 'One word on the page glows: <b>hasret</b> — longing for someone or somewhere you love. It slips into your pouch.'] ];

  /* =====================================================================
     11. Doors, the cat, tips
     ===================================================================== */
  /* the west building with the chimney is the bakery; the east one is the bakkal; tea is served in the square (P7) */
  Object.assign(DOORS, {
    'village:2,3': ['Ayşe Teyze’nin evi', 'Your room is upstairs. The whole house smells of börek.', 'nap'],
    'village:9,3': ['Muhtarlık', 'Kapalı. Muhtar Bey dışarıda. · Closed — the muhtar is outside.'],
    'village:2,10': ['Fırın', 'It smells amazing in there. Mehmet Usta sells at the door.'],
    'village:15,10': ['Bakkal', 'Hüseyin has a bit of everything on the shelves.'],
  });
  /* Tarçın: dry, vain, a little sarcastic, and she only promises what the game delivers (P10) */
  CAT_LINES.splice(0, CAT_LINES.length,
    ['Miyav. Sıkıldım. Hadi bir şey yapalım.', 'Meow. I’m bored. Let’s do something.'],
    ['Hasan Amca’nın çayı güzel ama ben süt isterim.', 'Hasan Amca’s tea is nice, but I’d prefer milk.'],
    ['Köpekler mi? Onlardan korkmam. Pek.', 'Dogs? I’m not afraid of them. Much.'],
    ['Kelimeler nerede mi? Çalılara bak. Ben her şeyi bilirim.', 'Where are the words? Check the bushes. I know everything.'],
    ['Kemal bana balık verir. Kemal iyi insan.', 'Kemal gives me fish. Kemal is a good person.'],
    ['Nermin bana hep peynir verirdi. Sen de verebilirsin.', 'Nermin always gave me cheese. You could too.'],
    /* the secret pays off: Kemal hands over the q6 page, the one where Nermin names her */
    ['Bir sırrım var. Kemal’in teknesinde, bir sayfanın üstünde uyudum. Sor bakalım.', 'I have a secret. I slept on a page in Kemal’s boat. Go on, ask him.']);
  Object.assign(TIPS, {
    energy: ['Enerji', 'Low energy. Hasan Amca’s tea or Ayşe Teyze’s börek restores it, and it refills every morning.'],
    catch: ['Yabani', 'New words are wild. Answer them again later — or study at Nermin’s desk — to calm them.'],
  });
})();
