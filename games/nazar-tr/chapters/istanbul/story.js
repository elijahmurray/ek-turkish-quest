/* chapter story layer — see story.js for shapes and docs/STORY_BIBLE.md for canon */
/* ================= Chapter 3 · İstanbul / Kadıköy (Writer 3) =================
   Cast: selim, gul, can, mert, nur, hatice, emre, kenan. Quests k1–k9. Chapter 3 is about SPEED, not new grammar:
   short, quick, colloquial esnaf lines. Tier 1 (k1–k6) is A2 at natural speed; tier 2 (k7–k9) is B1+ with idioms.

   ENGINE REQUESTS (things this file can't do with data alone)
   1. TOKENS. k4 (Emre) and k7 (Hatice) now use {abi} / {oğlum} in open/win/nudge, as do some VLINES, ENCPOOL and
      PIECES hooks. Until the engine fills tokens at render + before TTS, these print literally. Fill them in
      quest lines, ENC/ENCPOOL lines, VLINES (both tr and en: VLINES.point uses {kim} in the English too) and hooks.
   2. (done, S3) The hand-off card is the Limanlı chapter's end card (chapters/liman.js, dialog 'chapterEnd'), rendered
      from K3CARD below: lead, h2, p, note, and the button (btn tr, small btnEn).
   3. END OF CURRENT CONTENT. New STORY entry 'k_sofra' (below). It triggers by itself through storyNext() once k9 is
      done and you're in Kadıköy (when: qDone('k9') && CURMAP === 'kadikoy'), so the k9 win line no longer announces
      the chapter itself. Please also (a) show the objective text K3CARD.endObj instead of game.js:161's
      "calm more of its words, or try another district" once seen.k_sofra is set, and (b) optionally follow the cut
      with a chapter card like 'chapter2' using K3CARD.end (lead/h2/p/note), button "Tamam ▶" closes.
      (S3: K3CARD.end is the İstanbul chapter's end card, chapters/istanbul.js; it's in the storybook, nothing opens it
      in play yet. (a) endObj is not shown yet: after the ending the pill says the book's END_OBJ.)
   4. (done) The ferry's objective lines both ways are the ferry link's `hint` (world/links.js), set below.
   5. AMBIENT POOLS. AMB keeps its one-pair shape (current engine). K3AMB[id] = [{ tr, en, after?, time? }] holds 3–4
      rotating lines per NPC, some gated on progress (after: quest id) or time of day ('morning' | 'evening').
      Pick by day hash like ENCPOOL; fall back to AMB[id].
   6. ENC. ENC[id] (old single-moment shape) is now derived from the first repeatable ENCPOOL moment and stores the
      short gloss as its 4th item, so the phrase card's English is a gloss, not a tip (fixes U3 for this cast).
      When the pool engine lands, ENCPOOL replaces it. Note the tip then needs its own slot (ENCPOOL has `tip`).
   7. TEACH k1–k9 is set from PIECES as a stop-gap so the old engine stops teaching NPCs' own lines (A3/K2). The old
      teachNext ignores `by`, so anyone still teaches; delete the TEACH.k* lines once teachNext reads PIECES.
   8. CURRICULUM CHANGE (audit K3): k5 no longer asks for order + bill in one breath. k5 is now "ask what's on, order,
      say the portion" (Bugün ne var? / Kuru fasulye alayım. / Yarım porsiyon olsun.). "Hesap, lütfen." moved to Nur's
      and Emre's TRADE (words of the day). The bible §6 row for k5 should be updated to match.
   9. "Başın sağ olsun" → "Dostlar sağ olsun" is Selim's once-only ENCPOOL moment (bible §7 allows Hasan or Selim).
      Story editor: make sure Writer 1 doesn't also give it to Hasan.
  10. CANON (confirmed in story_pages.js): Hatice Teyze (78) sold Nermin cheese for fifty years and keeps the k7 page;
      Nur Hanım was Nermin's pupil and keeps the k5 and k8 pages; Mert keeps the k6 page (see CANON and NPCX).
  11. VOICE: Kenan shares Algieba with Kemal (game18.js NPC_VOICE). Every Chirp 3 HD male voice is already taken, so
      this needs a pitch/rate offset or a different voice family.
  12. TESTS: none assert the old Kadıköy copy (checked with run_all). Shared UI strings still say "ask around the
      village" (game10.js notesFor) in Kadıköy: please make it "ask around" (audit U2).
*/

/* ---------- the cast: who they are (the AI prompt), how they're labelled ---------- */
Object.assign(NPC.selim, { sub: 'your great-uncle · trainer',
  role: 'Selim Bey, 74, Nermin’s younger brother and the learner’s great-uncle, a retired literature teacher in Kadıköy who loves markets, long dinners and quoting poets, cries easily about his sister and then laughs at himself; speaks sen and calls the learner "yeğenim" or "canım"; says "Hadi, gezelim", "Afiyet bal şeker olsun"; talks about food (baklava, künefe, salep and boza in winter), the city, its sahafs, sofra culture, family, idioms, and may name grammar in plain words like a teacher; knows Nermin as his big sister (abla) who came to Kadıköy at nineteen on the Limanlı ferry, lived here, set tables for everyone and always carried her book of words; Necati sent word that her grandchild was coming' });
Object.assign(NPC.gul, { sub: 'manav · greengrocer',
  role: 'Gül Abla, 46, a quick, cheerful greengrocer (manav) in the Kadıköy market who weighs everything by the half kilo and throws in cooking tips; speaks sen and calls people "canım"; says "Ne vereyim?", "Taze taze!", "Al bakalım"; talks about vegetables, what is in season, quantities (yarım kilo, bir demet, tane), prices and what to cook tonight; knows Nermin only as Selim Hoca’s big sister who loved this market' });
Object.assign(NPC.can, { sub: 'kahveci · coffee shop',
  role: 'Can, 28, a trendy barista who owns a tiny specialty coffee shop and has opinions about beans and everything else; speaks sen from the start, casual and slangy ("harbiden", "efsane", "Nasıl olsun?"); talks about coffee, sizes, milk and sugar, his grandmother’s cezve and coffee-cup fal, the Wi-Fi, music and the neighborhood; never met Nermin and knows Selim Hoca only as the regular who drinks Turkish coffee and recites poems' });
Object.assign(NPC.mert, { sub: 'market · cashier',
  role: 'Mert, 20, a polite, slightly bored supermarket cashier who runs the same checkout script all day and studies in the evenings; always speaks siz and never switches; says "Poşet ister misiniz?", "Fiş lazım mı?", "Kartla mı, nakit mi?"; talks about the checkout, bags, receipts, payment, this week’s discounts and his exams; knows nothing about Nermin' });
Object.assign(NPC.nur, { sub: 'esnaf lokantası · home cooking',
  role: 'Nur Hanım, 58, the proud owner of an esnaf lokantası who treats today’s dishes like her children and apologizes properly when something goes wrong; speaks siz; says "Buyurun, oturun", "Afiyet olsun", "Çok özür dilerim"; talks about today’s pots (with pilav, menemen in the morning, sütlaç after), ingredients, allergies, portions and the bill; knows Nermin only through Selim Bey, a Thursday regular who talks about his sister and her tables' });
Object.assign(NPC.hatice, { sub: 'peynirci · cheese & olives',
  role: 'Hatice Teyze, 78, an elderly cheese and olive seller who won’t sell you anything you haven’t tasted, a grandmother of many, a gossip and a matchmaker; speaks sen and calls people "evladım" (or "oğlum"/"kızım" by their gender); says "Tadına bak!", "Damak zevkin varmış"; talks about cheeses and olives, sucuk and pastırma, lokum for guests, grams, comparing tastes (daha tuzlu, bence, çünkü), her grandchildren and proverbs; faintly remembers young Nermin buying white cheese here and asking the name of everything' });
Object.assign(NPC.emre, { sub: 'büfe · döner',
  role: 'Emre, 31, a fast-talking döner maker at a busy street büfe; speaks sen and calls the learner "abi" (to a man) or "abla" (to a woman); says "Tamamdır", "Ne yapalım?", "Karnım zil çalıyor"; talks about döner, lahmacun, kokoreç, pide, şalgam, chili, onions, sauces, paying by card, the lunch rush and football; knows nothing about Nermin and knows Selim Hoca as the regular who always wants extra parsley' });
Object.assign(NPC.kenan, { sub: 'iskele · ferry tickets',
  role: 'Kenan, 50, the friendly, unflappable ticket man at the Kadıköy ferry pier and the learner’s map to the other districts; speaks siz at first and sen once friendly; says "Olsun", "Her yarım saatte bir", "İyi yolculuklar"; talks about ferries, times, delays (rötar), İstanbulkart, the old Moda tramvay, the simitçi on the pier, directions and the other districts; knows only that Selim Hoca’s sister came to Istanbul long ago on the Limanlı ferry' });

/* ---------- quests k1–k9: words, not systems (same ids, order, gates) ---------- */
Object.assign(QMAP.k1, {
  goal: 'Selim wants to hear about your journey. Tell him where you went first, where next, and how you got here.',
  success: 'the learner described their journey in the past tense: at least two places in order (önce … sonra …) or how they came (vapurla)',
  open: ['Otur yanıma. Anlat bakalım, yolculuk nasıl geçti?', 'Sit by me. Go on, tell me, how was the journey?'],
  opts: [['Önce Çamlıköy’e gittim, sonra Limanlı’ya. Dün vapurla geldim.', 'First I went to Çamlıköy, then to Limanlı. I came by ferry yesterday.', 1], ['İstanbul çok büyük.', 'Istanbul is very big.', 0], ['Yarın vapurla gideceğim.', 'I’ll go by ferry tomorrow.', 0]],
  win: ['Maşallah! Nermin seninle gurur duyardı… Of, yine ağlıyorum. Hadi, çarşıya!', 'Wonderful! Nermin would have been so proud of you… Oh, I’m crying again. Come on, to the market!'],
  nudge: ['Önce nereye gittin? Sonra? Buraya nasıl geldin?', 'Where did you go first? Then? How did you get here?'],
  learn: [['Önce Çamlıköy’e gittim.', 'First I went to Çamlıköy.'], ['Dün vapurla geldim.', 'I came by ferry yesterday.'], ['gurur duymak', 'to be proud']],
});
Object.assign(QMAP.k2, {
  give: ['Akşama salata! Gül’den yarım kilo domates, iki salatalık, bir demet maydanoz alır mısın?', 'Salad tonight! Could you get half a kilo of tomatoes, two cucumbers and a bunch of parsley from Gül?'],
  accept: ['Tabii, hemen alırım!', 'Sure, I’ll get them right away!'],
  open: ['Buyur canım, ne vereyim? Domatesler bugün bal gibi!', 'Go ahead, dear, what can I get you? The tomatoes are sweet as honey today!'],
  opts: [['Yarım kilo domates, iki salatalık, bir demet de maydanoz lütfen.', 'Half a kilo of tomatoes, two cucumbers and a bunch of parsley, please.', 1], ['Domatesler taze mi?', 'Are the tomatoes fresh?', 0], ['Bir kilo, lütfen.', 'One kilo, please.', 0]],
  win: ['Al bakalım, hepsi taze! Altmış beş lira. Selim Hoca’ya selam söyle!', 'Here you go, all fresh! Sixty-five lira. Say hi to Selim Hoca for me!'],
  nudge: ['Ne kadar istiyorsun canım? Kaç tane?', 'How much do you want, dear? How many?'],
  learn: [['Yarım kilo domates, lütfen.', 'Half a kilo of tomatoes, please.'], ['Bir demet maydanoz', 'A bunch of parsley'], ['İki tane salatalık', 'Two cucumbers']],
});
Object.assign(QMAP.k3, {
  goal: 'Order a coffee your way (size, sugar) and ask for the Wi-Fi password.',
  open: ['Selam, hoş geldin! Ne içiyoruz bugün?', 'Hi, welcome! What are we drinking today?'],
  opts: [['Bir latte alayım; büyük olsun, şekersiz olsun. Wi-Fi şifresi ne?', 'I’ll have a latte: large, no sugar. What’s the Wi-Fi password?', 1], ['Kahveyi çok seviyorum.', 'I love coffee.', 0], ['İnternet var mı?', 'Is there internet?', 0]],
  win: ['Efsane seçim! Şifre “kadikoy1923”, hepsi küçük harf.', 'Legendary choice! The password is “kadikoy1923”, all lowercase.'],
  nudge: ['Nasıl olsun? Büyük mü, küçük mü? Şekerli mi?', 'How do you want it? Large or small? With sugar?'],
  learn: [['Büyük olsun.', 'A large one, please.'], ['Şekersiz olsun.', 'No sugar, please.'], ['Wi-Fi şifresi ne?', 'What’s the Wi-Fi password?']],
});
Object.assign(QMAP.k4, {
  goal: 'Order a döner wrap your way (no chili? no onions?) and ask to pay by card.',
  open: ['Buyur {abi}, ne yapalım? Dürüm mü, ekmek arası mı?', 'Go ahead, what are we making? A wrap or in bread?'],
  opts: [['Bir dürüm; acısız, soğansız olsun. Kartla ödeyebilir miyim?', 'One wrap, no chili, no onions. Can I pay by card?', 1], ['Döner güzel kokuyor.', 'The döner smells good.', 0], ['Ne kadar?', 'How much is it?', 0]],
  win: ['Tamamdır {abi}! Acısız, soğansız bir döner dürüm. Kart olur, buyur.', 'Done! One döner wrap, no chili, no onions. Card’s fine, here you go.'],
  nudge: ['Nasıl olsun {abi}? Acılı mı? Soğan? Ödeme nasıl?', 'How do you want it? Chili? Onions? How are you paying?'],
  learn: [['Acısız olsun.', 'No chili, please.'], ['Soğansız olsun.', 'No onions, please.'], ['Kartla ödeyebilir miyim?', 'Can I pay by card?']],
});
Object.assign(QMAP.k5, {
  goal: 'Ask what’s on today, order a dish, and say how big a portion you want.',
  success: 'the learner asked what there is today (Bugün ne var?) and ordered a dish (… alayım), ideally with a portion size (yarım porsiyon)',
  open: ['Hoş geldiniz, buyurun oturun. Tencere yemeklerimiz bugün çok güzel.', 'Welcome, please sit down. Our stews are very good today.'],
  opts: [['Bugün ne var? … Peki, kuru fasulye alayım. Yarım porsiyon olsun.', 'What’s on today? … Okay, I’ll have the white beans. A half portion, please.', 1], ['Aç değilim.', 'I’m not hungry.', 0], ['Çorba sıcak mı?', 'Is the soup hot?', 0]],
  win: ['Çok güzel seçim! Fasulyemiz bugün nefis, yanına da pilav. Afiyet olsun!', 'Great choice! Our beans are wonderful today, with rice on the side. Enjoy your meal!'],
  nudge: ['Vitrine bakın isterseniz. Ne alırsınız?', 'Have a look at the counter if you like. What will you have?'],
  learn: [['Bugün ne var?', 'What’s on today?'], ['Kuru fasulye alayım.', 'I’ll have the white beans.'], ['Yarım porsiyon olsun.', 'A half portion, please.']],
});
Object.assign(QMAP.k6, {
  goal: 'Pay at the supermarket checkout and answer the cashier’s questions: bag? receipt? card or cash?',
  open: ['İyi günler. Poşet ister misiniz? Fiş lazım mı?', 'Good afternoon. Would you like a bag? Do you need the receipt?'],
  opts: [['Bir poşet, lütfen. Fiş lazım değil. Kartla ödeyeceğim.', 'One bag, please. No receipt needed. I’ll pay by card.', 1], ['Market çok büyük.', 'The supermarket is very big.', 0], ['Teşekkürler, iyi günler.', 'Thanks, have a nice day.', 0]],
  win: ['Bir poşet, fiş yok, kartla. Toplam yüz kırk lira. İyi günler!', 'One bag, no receipt, by card. A hundred and forty lira in total. Have a nice day!'],
  nudge: ['Poşet ister misiniz? Kartla mı, nakit mi?', 'Would you like a bag? Card or cash?'],
  learn: [['Bir poşet, lütfen.', 'One bag, please.'], ['Fiş lazım değil.', 'I don’t need the receipt.'], ['Kartla ödeyeceğim.', 'I’ll pay by card.']],
});
Object.assign(QMAP.k7, {
  goal: 'Taste two cheeses, say which you prefer and why, and buy 250 grams.',
  open: ['Gel {oğlum}, tadına bak! Bu Ezine, bu da tulum. Hangisini beğendin?', 'Come, have a taste! This one’s Ezine, this one’s tulum. Which did you like?'],
  opts: [['Bence Ezine daha lezzetli, çünkü tulum daha tuzlu. İki yüz elli gram!', 'I think Ezine is tastier, because tulum is saltier. Two hundred and fifty grams!', 1], ['Peynir güzel.', 'Cheese is nice.', 0], ['Hangisi daha ucuz?', 'Which one is cheaper?', 0]],
  win: ['Damak zevkin varmış! İki yüz elli gram Ezine, üstüne birkaç zeytin hediye. Sucuğu da gelecek sefere tadarsın!', 'You’ve got good taste! 250 grams of Ezine, and a few olives on the house. You’ll taste the sucuk next time!'],
  nudge: ['Hangisi daha güzel sence, {oğlum}? Neden?', 'Which one do you think is better? Why?'],
  learn: [['Tulum daha tuzlu.', 'Tulum is saltier.'], ['Bence … daha lezzetli, çünkü …', 'I think … is tastier, because …'], ['İki yüz elli gram, lütfen.', 'Two hundred and fifty grams, please.']],
  words: ['peynir', 'sucuk'],
});
Object.assign(QMAP.k8, {
  goal: 'Your soup came cold, and you’re allergic to hazelnuts. Say so politely and ask what’s in the dessert.',
  success: 'the learner politely said the soup is cold (Kusura bakmayın ama …), mentioned a hazelnut allergy (fındık alerjim var) and asked what is in the dessert',
  open: ['Her şey yolunda mı? Tatlı getireyim mi? Bugün sütlaç var.', 'Is everything all right? Shall I bring dessert? There’s rice pudding today.'],
  opts: [['Kusura bakmayın ama çorba soğuk. Fındık alerjim var; içinde ne var?', 'Sorry, but the soup is cold. I’m allergic to hazelnuts: what’s in it?', 1], ['Çorba çok güzeldi, ellerinize sağlık.', 'The soup was lovely, thank you.', 0], ['Tatlı istemiyorum.', 'I don’t want dessert.', 0]],
  win: ['Çok özür dilerim, hemen ısıtıyorum! Sütlaçta fındık yok, gönül rahatlığıyla yiyin.', 'I’m so sorry, I’ll heat it right up! There are no hazelnuts in the rice pudding. Eat it with peace of mind.'],
  nudge: ['Bir sorun mu var? Lütfen söyleyin, çekinmeyin.', 'Is something wrong? Please tell me, don’t be shy.'],
  learn: [['Kusura bakmayın ama…', 'Sorry, but…'], ['Fındık alerjim var.', 'I’m allergic to hazelnuts.'], ['İçinde ne var?', 'What’s in it?']],
});
Object.assign(QMAP.k9, {
  goal: 'Selim’s friends are coming to dinner on Saturday. Plan it with him: suggest dishes and who buys or makes what.',
  open: ['Cumartesi arkadaşlarım yemeğe geliyor. Ne pişirelim, kim ne alsın?', 'My friends are coming to dinner on Saturday. What shall we cook, and who buys what?'],
  opts: [['Çorba ve zeytinyağlı yapalım. Ben sebze alırım, sen de tatlı yaparsın.', 'Let’s make soup and olive-oil vegetables. I’ll buy the vegetables, and you make dessert.', 1], ['Yemek güzel.', 'Food is nice.', 0], ['Kaç kişi geliyor?', 'How many people are coming?', 0]],
  win: ['Harika plan! Tatlıya da baklava alırız. Nermin de tam böyle sofralar kurardı, biliyor musun?', 'Great plan! We’ll get baklava for dessert. Nermin used to set tables exactly like this, you know.'],
  nudge: ['Peki ne pişirelim? Kim ne alacak?', 'So what shall we cook? Who’ll buy what?'],
  learn: [['Mercimek çorbası yapalım.', 'Let’s make lentil soup.'], ['Ben pazardan sebze alırım.', 'I’ll get vegetables at the market.'], ['Sen de tatlı yaparsın.', 'And you’ll make dessert.']],
});

/* ---------- lesson pieces: the PLAYER's lines, taught by people with a reason to teach them ---------- */
Object.assign(PIECES, {
  k1: [
    { tr: 'Önce Çamlıköy’e gittim.', en: 'First I went to Çamlıköy.', by: ['kenan'],
      hook: { kenan: ['Selim Hoca yolculuğunuzu sorar. Şöyle başlayın:', 'Selim Hoca will ask about your trip. Start like this:'] } },
    { tr: 'Sonra Limanlı’ya gittim.', en: 'Then I went to Limanlı.', by: ['emre'],
      hook: { emre: ['Hikâye mi anlatacaksın? “Sonra” de, akar:', 'Telling a story? Say “sonra” and it flows:'] } },
    { tr: 'Dün vapurla geldim.', en: 'I came by ferry yesterday.', by: ['kenan', 'can'],
      hook: { kenan: ['Vapurla geldiniz, değil mi? Öyle söyleyin:', 'You came by ferry, right? Say it like this:'], can: ['Harbiden vapurla mı geldin? Efsane. De ki:', 'You really came by ferry? Legendary. Say:'] } },
  ],
  k2: [
    { tr: 'Yarım kilo domates, lütfen.', en: 'Half a kilo of tomatoes, please.', by: ['selim', 'hatice'],
      hook: { selim: ['Manavda böyle istersin, yeğenim:', 'At the greengrocer you ask like this, dear:'], hatice: ['Gül’ün domatesi iyidir. Şöyle iste:', 'Gül’s tomatoes are good. Ask like this:'] } },
    { tr: 'Bir demet maydanoz', en: 'A bunch of parsley', by: ['hatice'],
      hook: { hatice: ['Maydanoz demetle satılır, evladım. De ki:', 'Parsley is sold by the bunch, dear. Say:'] } },
    { tr: 'İki tane salatalık', en: 'Two cucumbers', by: ['mert'],
      hook: { mert: ['Bizde de salatalık tane tane. Şöyle deyin:', 'Here too, cucumbers go by the piece. Say:'] } },
  ],
  k3: [
    { tr: 'Büyük olsun.', en: 'A large one, please.', by: ['emre'],
      hook: { emre: ['Kahve mi? Bence büyük olsun. De ki:', 'Coffee? Get a large, I say. Say:'] } },
    { tr: 'Şekersiz olsun.', en: 'No sugar, please.', by: ['emre', 'selim'],
      hook: { emre: ['Can şeker sorar. Sen şöyle de:', 'Can will ask about sugar. You say:'], selim: ['Can’ın kahvesi şekersiz içilir. De ki:', 'Can’s coffee is drunk without sugar. Say:'] } },
    { tr: 'Wi-Fi şifresi ne?', en: 'What’s the Wi-Fi password?', by: ['kenan', 'mert'],
      hook: { kenan: ['İskelede internet yok. Can’a sorun:', 'No internet at the pier. Ask Can:'], mert: ['Bize de herkes sorar. Şöyle sorun:', 'Everyone asks us too. Ask like this:'] } },
  ],
  k4: [
    { tr: 'Acısız olsun.', en: 'No chili, please.', by: ['can'],
      hook: { can: ['Emre’nin acısı efsane yakar. De ki:', 'Emre’s chili burns like crazy. Say:'] } },
    { tr: 'Soğansız olsun.', en: 'No onions, please.', by: ['gul'],
      hook: { gul: ['Soğanı benden al, dürüme koydurma! De ki:', 'Buy your onions from me, not in a wrap! Say:'] } },
    { tr: 'Kartla ödeyebilir miyim?', en: 'Can I pay by card?', by: ['mert'],
      hook: { mert: ['Büfelerde kart sorulur. Şöyle sorun:', 'At a büfe you ask about cards. Ask like this:'] } },
  ],
  k5: [
    { tr: 'Bugün ne var?', en: 'What’s on today?', by: ['selim'],
      hook: { selim: ['Nur Hanım’da menü yok. Önce sor:', 'Nur Hanım has no menu. Ask first:'] } },
    { tr: 'Kuru fasulye alayım.', en: 'I’ll have the white beans.', by: ['hatice'],
      hook: { hatice: ['Nur’un fasulyesi meşhurdur, evladım. De ki:', 'Nur’s beans are famous, dear. Say:'] } },
    { tr: 'Yarım porsiyon olsun.', en: 'A half portion, please.', by: ['gul'],
      hook: { gul: ['Az mı yersin? Şöyle de, canım:', 'Not a big eater? Say this, dear:'] } },
  ],
  k6: [
    { tr: 'Bir poşet, lütfen.', en: 'One bag, please.', by: ['gul'],
      hook: { gul: ['Domatesler ezilmesin! Kasada şöyle de:', 'Don’t squash the tomatoes! At the till say:'] } },
    { tr: 'Fiş lazım değil.', en: 'I don’t need the receipt.', by: ['can'],
      hook: { can: ['Fişi kimse saklamaz, harbiden. De ki:', 'Nobody keeps the receipt, seriously. Say:'] } },
    { tr: 'Kartla ödeyeceğim.', en: 'I’ll pay by card.', by: ['emre'],
      hook: { emre: ['Mert “Kartla mı, nakit mi?” der. De ki:', 'Mert will say “Card or cash?” Say:'] } },
  ],
  k7: [
    { tr: 'Tulum daha tuzlu.', en: 'Tulum is saltier.', by: ['gul'],
      hook: { gul: ['Tadına bak, sonra karşılaştır. Mesela:', 'Taste, then compare. For example:'] } },
    { tr: 'Bence Ezine daha lezzetli, çünkü…', en: 'I think Ezine is tastier, because…', by: ['selim'],
      hook: { selim: ['Fikrini söyle, sebebini de. Hatice sever:', 'Give your opinion, and your reason. Hatice loves that:'] } },
    { tr: 'İki yüz elli gram, lütfen.', en: 'Two hundred and fifty grams, please.', by: ['gul', 'mert'],
      hook: { gul: ['Peynir gramla alınır, canım. De ki:', 'Cheese is bought by the gram, dear. Say:'], mert: ['Şarküteride gramla istenir. Şöyle deyin:', 'At the deli counter you ask in grams. Say:'] } },
  ],
  k8: [
    { tr: 'Kusura bakmayın ama…', en: 'Sorry, but…', by: ['selim'],
      hook: { selim: ['Şikâyet de kibar olur. Böyle başla:', 'Even a complaint can be polite. Start like this:'] } },
    { tr: 'Fındık alerjim var.', en: 'I’m allergic to hazelnuts.', by: ['can'],
      hook: { can: ['Tatlılarda hep fındık olur. Hemen söyle:', 'Desserts always have hazelnuts. Say it right away:'] } },
    { tr: 'İçinde ne var?', en: 'What’s in it?', by: ['hatice'],
      hook: { hatice: ['Ne yediğini bil, evladım. Sor:', 'Know what you’re eating, dear. Ask:'] } },
  ],
  k9: [
    { tr: 'Mercimek çorbası yapalım.', en: 'Let’s make lentil soup.', by: ['gul', 'nur'],
      hook: { gul: ['Sofraya çorba şart! Selim Hoca’ya de ki:', 'A table needs soup! Tell Selim Hoca:'], nur: ['Sofranın başı çorbadır. Şöyle önerin:', 'Soup heads the table. Suggest it like this:'] } },
    { tr: 'Ben pazardan sebze alırım.', en: 'I’ll get vegetables at the market.', by: ['hatice'],
      hook: { hatice: ['Sebzeyi sen al, peynir benden! De ki:', 'You get the vegetables, the cheese is on me! Say:'] } },
    { tr: 'Sen de tatlı yaparsın.', en: 'And you’ll make dessert.', by: ['nur'],
      hook: { nur: ['Selim Bey’in sütlacı meşhurdur. Ona deyin:', 'Selim Bey’s rice pudding is famous. Tell him:'] } },
  ],
});
/* stop-gap until teachNext reads PIECES (ENGINE REQUESTS 7): the old engine teaches TEACH[q.id] */
['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 'k9'].forEach(k => { TEACH[k] = PIECES[k].map(p => [p.tr, p.en]); });

/* ---------- words of the day, from each person's own life ---------- */
Object.assign(TRADE, {
  selim: [
    { tr: 'sofra kurmak', en: 'to set the table (and gather people round it)', hook: ['Ablamın en sevdiği iş buydu:', 'It was my sister’s favorite thing:'] },
    { tr: 'Afiyet bal şeker olsun!', en: 'Enjoy your meal! (lit. may it be honey and sugar)', hook: ['Sofrada büyükler şöyle der:', 'At the table, the old folks say:'] },
    { tr: 'Önce …, sonra …', en: 'First …, then …', hook: ['Hikâye anlatmak için bunlar lazım:', 'To tell a story, you need these:'] },
    { tr: 'Kelimeler insanı insana bağlar.', en: 'Words connect people to people.', hook: ['Nermin hep şöyle derdi:', 'Nermin always used to say:'] },
  ],
  gul: [
    { tr: 'yarım kilo', en: 'half a kilo', hook: ['Bende her şey yarım kilo:', 'With me, everything’s by the half kilo:'] },
    { tr: 'bir demet', en: 'a bunch (of herbs)', hook: ['Maydanoz, dereotu, nane: hepsi demetle!', 'Parsley, dill, mint: all by the bunch!'] },
    { tr: 'Şimdi neyin mevsimi?', en: 'What’s in season now?', hook: ['Mevsiminde al, canım. Sor:', 'Buy what’s in season, dear. Ask:'] },
    { tr: 'Taze taze!', en: 'Fresh, fresh! (what market sellers call out)', hook: ['Pazarda böyle bağırırız:', 'At the market we shout it like this:'] },
  ],
  can: [
    { tr: 'Sütsüz olsun.', en: 'No milk, please.', hook: ['Süt istemiyorsan şöyle de:', 'If you don’t want milk, say:'] },
    { tr: 'Götürmek için.', en: 'To take away, please.', hook: ['Acelen varsa şöyle de:', 'If you’re in a hurry, say:'] },
    { tr: 'efsane', en: 'legendary (slang: awesome)', hook: ['Benim en sevdiğim kelime:', 'My favorite word:'] },
    { tr: 'harbiden', en: 'seriously, for real (slang)', hook: ['Gençler hep bunu der, harbiden:', 'Young people say it all the time, seriously:'] },
  ],
  mert: [
    { tr: 'indirim', en: 'discount, sale', hook: ['Bu hafta indirim var. Etikete bakın:', 'There’s a sale this week. Check the label:'] },
    { tr: 'Nakit ödeyeceğim.', en: 'I’ll pay cash.', hook: ['Kart geçmezse şöyle deyin:', 'If the card doesn’t work, say:'] },
    { tr: 'Bu kasa açık mı?', en: 'Is this till open?', hook: ['Kuyruk uzunsa şöyle sorun:', 'If the queue is long, ask:'] },
    { tr: 'Bir de bu, lütfen.', en: 'This too, please.', hook: ['Unuttuğunuzu kasada ekleyin. Deyin ki:', 'Forgot something? Add it at the till:'] },
  ],
  nur: [
    { tr: 'Hesap, lütfen.', en: 'The bill, please.', hook: ['Yemekten sonra şöyle dersiniz:', 'After the meal, you say:'] },
    { tr: 'Ellerinize sağlık.', en: 'Thank you, that was lovely (to the cook; lit. health to your hands)', hook: ['Yemekten sonra aşçıya söylenir:', 'You say this to the cook after a meal:'] },
    { tr: 'tencere yemeği', en: 'home-style stew, cooked in a pot', hook: ['Esnaf lokantasının kalbi budur:', 'This is the heart of an esnaf lokantası:'] },
    { tr: 'Paket yapar mısınız?', en: 'Could you pack it to take away?', hook: ['Bitiremezseniz şöyle sorun:', 'If you can’t finish, ask:'] },
  ],
  hatice: [
    { tr: 'Tadına bakabilir miyim?', en: 'May I taste it?', hook: ['Bende tatmadan alınmaz. Sor:', 'Nobody buys from me without tasting. Ask:'] },
    { tr: 'Biraz tuzlu.', en: 'It’s a bit salty.', hook: ['Tuz fazlaysa çekinme, söyle:', 'If it’s too salty, don’t be shy, say:'] },
    { tr: 'yüz gram', en: 'a hundred grams', hook: ['Az al, taze ye, evladım:', 'Buy a little, eat it fresh, dear:'] },
    { tr: 'kahvaltılık', en: 'breakfast things (cheese, olives, jam…)', hook: ['Kahvaltı sofrası bunlarsız olmaz:', 'No breakfast table without these:'] },
  ],
  emre: [
    { tr: 'Bir ayran, lütfen.', en: 'An ayran, please.', hook: ['Dürümün yanına ayran şart:', 'A wrap needs an ayran on the side:'] },
    { tr: 'Ekmek arası olsun.', en: 'In bread, please.', hook: ['Dürüm istemezsen şöyle de:', 'If you don’t want a wrap, say:'] },
    { tr: 'Karnım zil çalıyor.', en: 'I’m starving (lit. my stomach is ringing the bell)', hook: ['Acıktın mı? Şöyle denir:', 'Hungry? Here’s how you say it:'] },
    { tr: 'Hesap ne kadar?', en: 'How much is the bill?', hook: ['Yedin, doydun? Sor bakalım:', 'Eaten your fill? Go on, ask:'] },
  ],
  kenan: [
    { tr: 'Vapur kaçta kalkıyor?', en: 'What time does the ferry leave?', hook: ['İskelede en çok bu sorulur:', 'This is the pier’s most asked question:'] },
    { tr: 'rötar', en: 'delay', hook: ['Vapurun bazen rötarı olur. Olsun:', 'Ferries are sometimes late. Never mind:'] },
    { tr: 'Olsun, beklerim.', en: 'Never mind, I’ll wait.', hook: ['Rötar olunca sakin olun. Deyin ki:', 'When there’s a delay, stay calm. Say:'] },
    { tr: 'İyi yolculuklar!', en: 'Have a good trip!', hook: ['Yolcuyu böyle uğurlarız:', 'This is how we send travellers off:'] },
  ],
});

/* ---------- quick reactions: a pool per person, one a day (formula canon, bible §7) ---------- */
Object.assign(ENCPOOL, {
  selim: [
    { sit: 'Selim Bey drops his glasses into his tea.', line: ['Eyvah, gözlüğüm çaya düştü!', 'Oh no, my glasses fell in my tea!'], opts: ['Geçmiş olsun!', 'Afiyet olsun!', 'Hayırlı olsun!'], gloss: 'Oh dear, sorry about that! (lit. may it pass)', tip: '“Geçmiş olsun” works for small mishaps too, not just illness.' },
    { sit: 'Selim Bey cooked his sister’s karnıyarık for you. Your plate is empty.', line: ['Nasıldı? Ablamın tarifi.', 'How was it? My sister’s recipe.'], opts: ['Ellerine sağlık, çok güzeldi!', 'Kolay gelsin!', 'Çok yaşa!'], gloss: 'Thank you, that was lovely! (lit. health to your hands)', tip: 'Thank whoever cooked for you with “Ellerine sağlık”.' },
    { sit: 'Selim Bey sneezes twice, then laughs at himself.', line: ['Hapşu! Hapşu! Bu Kadıköy rüzgârı…', 'Achoo! Achoo! This Kadıköy wind…'], opts: ['Çok yaşa!', 'Afiyet olsun!', 'Kolay gelsin!'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze say “Çok yaşa!” The answer is “Sen de gör.”' },
    { sit: 'Selim Bey shows you a poetry book he just found at a second-hand bookshop.', line: ['Bak, sahafta buldum! Yeni kitabım.', 'Look, I found it at the second-hand bookshop! My new book.'], opts: ['Güle güle oku!', 'Geçmiş olsun!', 'Allah mesut etsin!'], gloss: 'Enjoy it! (for something new; lit. read it smiling)', tip: 'For something new: “Güle güle kullan”, or “oku” for a book, “giy” for clothes.' },
    { sit: 'Selim Bey takes your hand. His eyes are wet.', line: ['Başın sağ olsun, yeğenim. Ablam seni çok severdi.', 'I’m so sorry for your loss, dear. My sister loved you very much.'], opts: ['Dostlar sağ olsun.', 'Sen de gör.', 'Hoş bulduk.'], gloss: 'Thank you (the answer to condolences; lit. may friends be well)', tip: 'When someone says “Başın sağ olsun”, answer “Dostlar sağ olsun.”', once: 1, after: 'k1' },
  ],
  gul: [
    { sit: 'Gül Abla hands you a free bunch of mint.', line: ['Al, bu da benden! Çayına koyarsın.', 'Here, this one’s on me! Put it in your tea.'], opts: ['Çok naziksin, sağ ol!', 'Eline sağlık!', 'Afiyet olsun!'], gloss: 'That’s so kind, thanks!', tip: 'Thank a small gift with “Çok naziksin” and “Sağ ol”. “Eline sağlık” is for something someone made.' },
    { sit: 'Gül Abla is unloading a crate of watermelons on her own.', line: ['Of, bu karpuzlar taş gibi ağır!', 'Ugh, these watermelons are heavy as rocks!'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Güle güle!'], gloss: 'Hope it goes easy! (to someone working)', tip: 'Say “Kolay gelsin” to anyone hard at work.' },
    { sit: 'Gül Abla nicks her finger trimming leeks.', line: ['Ay! Parmağımı kestim.', 'Ouch! I cut my finger.'], opts: ['Geçmiş olsun!', 'Eline sağlık!', 'Hayırlı olsun!'], gloss: 'Oh no, hope it heals fast! (lit. may it pass)', tip: '“Geçmiş olsun” is for any small accident or illness.' },
    { sit: 'Gül Abla is having a quick simit behind the crates.', line: ['Kusura bakma canım, öğle yemeği!', 'Sorry, dear, lunch break!'], opts: ['Afiyet olsun!', 'Eline sağlık!', 'Çok yaşa!'], gloss: 'Enjoy your meal!', tip: 'Say “Afiyet olsun” to anyone eating.' },
    { sit: 'Gül Abla says her son just opened his own shop in Moda.', line: ['Oğlum Moda’da dükkân açtı!', 'My son opened a shop in Moda!'], opts: ['Hayırlı olsun!', 'Geçmiş olsun!', 'Allah mesut etsin!'], gloss: 'Congratulations! (for something new; lit. may it bring good)', tip: 'A new job, shop or home: “Hayırlı olsun!”', once: 1, after: 'k2' },
  ],
  can: [
    { sit: 'Can just poured a perfect latte-art heart.', line: ['Nasıl, güzel olmuş mu?', 'Well? Did it come out nice?'], opts: ['Ellerine sağlık, harika!', 'Geçmiş olsun.', 'Hayırlı olsun!'], gloss: 'Lovely work, thanks! (lit. health to your hands)', tip: '“Ellerine sağlık” praises anything someone made for you.' },
    { sit: 'Can is grinding beans. Six people are waiting.', line: ['Bugün herkes kahve istiyor, harbiden!', 'Everyone wants coffee today, seriously!'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Sen de gör!'], gloss: 'Hope it goes easy! (to someone working)', tip: 'Say “Kolay gelsin” to anyone hard at work.' },
    { sit: 'Can sneezes, very nearly into the grinder.', line: ['Hapşu! Pardon, çekirdek tozu…', 'Achoo! Sorry, it’s the bean dust…'], opts: ['Çok yaşa!', 'Ellerine sağlık!', 'Hoş bulduk!'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze: “Çok yaşa!”' },
    { sit: 'Can shows off a shiny new espresso machine.', line: ['Yeni makine geldi! Efsane, değil mi?', 'The new machine’s here! Legendary, right?'], opts: ['Güle güle kullan!', 'Geçmiş olsun!', 'Afiyet olsun!'], gloss: 'Enjoy it! (for something new; lit. use it smiling)', tip: 'Someone shows you something new they bought: “Güle güle kullan!”', once: 1, after: 'k3' },
  ],
  mert: [
    { sit: 'Mert is restocking the shelves on his own.', line: ['Of, bugün çok yoğun.', 'Phew, it’s really busy today.'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Çok yaşa!'], gloss: 'Hope it goes easy! (to someone working)', tip: 'Say “Kolay gelsin” to anyone hard at work.' },
    { sit: 'Mert sneezes behind the till.', line: ['Hapşu! Pardon, efendim.', 'Achoo! Excuse me.'], opts: ['Çok yaşa!', 'Afiyet olsun!', 'Hayırlı olsun!'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze: “Çok yaşa!”' },
    { sit: 'Mert hangs up his work vest. His shift is over.', line: ['Mesaim bitti, nihayet!', 'My shift’s over, finally!'], opts: ['İyi dinlenmeler!', 'Kolay gelsin!', 'Hoş geldiniz!'], gloss: 'Have a good rest!', tip: '“Kolay gelsin” is for work in progress. When someone finishes, say “İyi dinlenmeler.”' },
    { sit: 'Mert is back after a week off sick.', line: ['Bir hafta grip oldum, yeni döndüm.', 'I had the flu for a week, I just got back.'], opts: ['Geçmiş olsun!', 'Hayırlı olsun!', 'Çok yaşa!'], gloss: 'Glad you’re better! (lit. may it pass)', tip: '“Geçmiş olsun” for an illness, even one that’s nearly over.', once: 1 },
    { sit: 'Mert tells you, almost smiling, that he passed his university exam.', line: ['Sınavı geçtim! Üniversiteye başlıyorum.', 'I passed the exam! I’m starting university.'], opts: ['Helal olsun, tebrikler!', 'Geçmiş olsun!', 'Afiyet olsun!'], gloss: 'Well done, congratulations!', tip: 'Respect for an achievement: “Helal olsun!”', once: 1, after: 'k6' },
  ],
  nur: [
    { sit: 'You just finished Nur Hanım’s stuffed peppers.', line: ['Beğendiniz mi?', 'Did you like it?'], opts: ['Ellerinize sağlık, çok lezzetliydi!', 'Kolay gelsin!', 'Hoş bulduk!'], gloss: 'Thank you, it was delicious (lit. health to your hands)', tip: 'After a meal, thank the cook: “Ellerinize sağlık.”' },
    { sit: 'It’s three o’clock. Nur Hanım finally sits down to her own lunch.', line: ['Ancak şimdi oturabildim!', 'I’ve only just managed to sit down!'], opts: ['Afiyet olsun!', 'Ellerinize sağlık!', 'Hayırlı olsun!'], gloss: 'Enjoy your meal!', tip: 'Say “Afiyet olsun” to anyone eating, even the cook.' },
    { sit: 'The lunch rush. Nur Hanım carries four plates at once.', line: ['Bir dakika, hemen geliyorum!', 'One minute, I’m coming right away!'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Güle güle!'], gloss: 'Hope it goes easy! (to someone working)', tip: 'Say “Kolay gelsin” to anyone hard at work.' },
    { sit: 'Nur Hanım grabs a hot pot handle.', line: ['Ay, elim yandı!', 'Ow, I burned my hand!'], opts: ['Geçmiş olsun!', 'Ellerinize sağlık!', 'Kolay gelsin!'], gloss: 'Oh no, hope it heals fast! (lit. may it pass)', tip: '“Geçmiş olsun” is for any small accident.' },
    { sit: 'Nur Hanım hangs a framed newspaper article by the door.', line: ['Gazete bizden bahsetti!', 'The paper wrote about us!'], opts: ['Helal olsun, tebrikler!', 'Geçmiş olsun!', 'Afiyet olsun!'], gloss: 'Well done, congratulations!', tip: 'Respect for an achievement: “Helal olsun!”', once: 1, after: 'k5' },
  ],
  hatice: [
    { sit: 'Hatice Teyze says her granddaughter just got engaged.', line: ['Torunum nişanlandı! Damadı ben buldum, tabii.', 'My granddaughter got engaged! I found the groom, of course.'], opts: ['Allah mesut etsin!', 'Geçmiş olsun.', 'Afiyet olsun!'], gloss: 'May they be happy! (for an engagement or wedding)', tip: 'For an engagement or a wedding: “Allah mesut etsin.”', once: 1 },
    { sit: 'Hatice Teyze is slicing a big wheel of kaşar, slowly.', line: ['Bu bıçak da yaşlandı, benim gibi!', 'This knife’s got old, like me!'], opts: ['Kolay gelsin, teyzeciğim!', 'Çok yaşa!', 'Hayırlı olsun!'], gloss: 'Hope it goes easy, auntie!', tip: 'Say “Kolay gelsin” to anyone hard at work.' },
    { sit: 'Hatice Teyze sneezes into her scarf.', line: ['Hapşu! Kusura bakma, evladım.', 'Achoo! Excuse me, dear.'], opts: ['Çok yaşa!', 'Afiyet olsun!', 'Hayırlı olsun!'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze: “Çok yaşa!”' },
    { sit: 'Hatice Teyze gives you a black olive she cured herself.', line: ['Bu zeytinleri ben kurdum. Nasıl?', 'I cured these olives myself. Well?'], opts: ['Ellerine sağlık, çok güzel!', 'Kolay gelsin!', 'Geçmiş olsun!'], gloss: 'Lovely, thank you! (lit. health to your hands)', tip: 'She made it herself, so: “Ellerine sağlık.”' },
    { sit: 'Hatice Teyze’s grandson brings her lunch in a box.', line: ['Torunum yemek getirdi. Mantı!', 'My grandson brought me lunch. Mantı!'], opts: ['Afiyet olsun!', 'Hayırlı olsun!', 'Kolay gelsin!'], gloss: 'Enjoy your meal!', tip: 'Say “Afiyet olsun” to anyone about to eat.', after: 'k7' },
  ],
  emre: [
    { sit: 'The lunch rush: twenty people, one Emre.', line: ['Sırayla, sırayla! Tamamdır!', 'One at a time, one at a time! Got it!'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Hoş bulduk!'], gloss: 'Hope it goes easy! (to someone working)', tip: 'Say “Kolay gelsin” to anyone hard at work.' },
    { sit: 'Emre sneezes right over the grill.', line: ['Hapşu! Pardon {abi}, biberden!', 'Achoo! Sorry, it’s the chili!'], opts: ['Çok yaşa!', 'Afiyet olsun!', 'Kolay gelsin!'], gloss: 'Bless you! (lit. live long)', tip: 'After a sneeze: “Çok yaşa!”' },
    { sit: 'Four o’clock. Emre finally gets to eat a döner himself.', line: ['Karnım zil çalıyordu, nihayet!', 'My stomach was ringing the bell, at last!'], opts: ['Afiyet olsun!', 'Ellerine sağlık!', 'Geçmiş olsun!'], gloss: 'Enjoy your meal!', tip: 'Say “Afiyet olsun” to anyone eating.' },
    { sit: 'Emre’s team won last night. He is glowing.', line: ['Dün maçı kazandık {abi}! Üç sıfır!', 'We won the match yesterday! Three nil!'], opts: ['Helal olsun!', 'Geçmiş olsun!', 'Allah mesut etsin!'], gloss: 'Well done! (respect for a win)', tip: 'For a win or a big achievement: “Helal olsun!”' },
    { sit: 'Emre is opening a second stand on the corner.', line: ['İkinci büfeyi açıyorum {abi}! Köşede.', 'I’m opening a second stand! On the corner.'], opts: ['Hayırlı olsun!', 'Geçmiş olsun!', 'Çok yaşa!'], gloss: 'Congratulations! (for something new; lit. may it bring good)', tip: 'A new job, shop or home: “Hayırlı olsun!”', once: 1, after: 'k4' },
  ],
  kenan: [
    { sit: 'Kenan says the ferry is twenty minutes late.', line: ['Vapur yirmi dakika rötarlı.', 'The ferry is twenty minutes late.'], opts: ['Olsun, beklerim.', 'Hayırlı olsun!', 'Ellerinize sağlık!'], gloss: 'Never mind, I’ll wait.', tip: '“Olsun” means “never mind, that’s fine.”' },
    { sit: 'Kenan is having a simit and tea in his booth.', line: ['Bir dakika, simidimi bitireyim.', 'One minute, let me finish my simit.'], opts: ['Afiyet olsun!', 'Ellerinize sağlık!', 'Çok yaşa!'], gloss: 'Enjoy your meal!', tip: 'Say “Afiyet olsun” to anyone eating.' },
    { sit: 'The last ferry has gone. Kenan locks the ticket booth.', line: ['Bugünlük bu kadar. Eve gidiyorum!', 'That’s it for today. I’m off home!'], opts: ['İyi akşamlar, iyi dinlenmeler!', 'Günaydın!', 'Kolay gelsin!'], gloss: 'Good evening, have a good rest!', tip: 'When someone finishes work: “İyi dinlenmeler.”' },
    { sit: 'Gulls, horns, a crowd. Kenan is selling tickets nonstop.', line: ['Sıradaki, buyurun! İstanbulkart dolumu burada.', 'Next, please! İstanbulkart top-ups here.'], opts: ['Kolay gelsin!', 'Afiyet olsun!', 'Hoş bulduk!'], gloss: 'Hope it goes easy! (to someone working)', tip: 'Say “Kolay gelsin” to anyone hard at work.' },
    { sit: 'Kenan has a brand-new uniform with a name badge.', line: ['Yeni üniforma! Nasıl olmuş?', 'New uniform! How does it look?'], opts: ['Güle güle giyin!', 'Geçmiş olsun!', 'Afiyet olsun!'], gloss: 'Wear it in good health! (for new clothes)', tip: 'New clothes: “Güle güle giy(in)!”', once: 1, after: 'k1' },
  ],
});
/* the old one-moment ENC (current engine): first repeatable moment, with the short gloss as the phrase card's English */
for (const id of ['selim', 'gul', 'can', 'mert', 'nur', 'hatice', 'emre', 'kenan']) {
  const m = ENCPOOL[id].find(x => !x.once && !x.after) || ENCPOOL[id][0];
  ENC[id] = [m.sit, m.line[0], m.opts, m.gloss];
}
Object.assign(ENCW, { selim: 'sofra', gul: 'nane', can: 'fincan', mert: 'kasa', nur: 'tatlı', hatice: 'zeytin', emre: 'kaşık', kenan: 'iskele' });

/* ---------- ambient lines: AMB keeps one pair (current engine); K3AMB holds the rotating pools (ENGINE REQUESTS 5) ---------- */
const K3AMB = {
  selim: [
    { tr: 'Gel otur, bir çay içelim. Kitaptan haber var mı?', en: 'Come sit, let’s have a tea. Any news of the book?' },
    { tr: 'Şu martılara bak! Nermin onlara simit atardı.', en: 'Look at those gulls! Nermin used to throw them simit.' },
    { tr: 'Gül’e uğradın mı? Domatesleri bal gibidir.', en: 'Have you been to Gül’s? Her tomatoes are sweet as honey.', after: 'k1' },
    { tr: 'Cumartesi sofrası hâlâ aklımda. Ne güzeldi!', en: 'I’m still thinking about Saturday’s table. How lovely it was!', after: 'k9' },
  ],
  gul: [
    { tr: 'Domatesler, salatalıklar, taze taze!', en: 'Tomatoes, cucumbers, nice and fresh!' },
    { tr: 'Sabah erken gel canım, en güzeli sabah gelir.', en: 'Come early, dear, the best stuff arrives in the morning.', time: 'morning' },
    { tr: 'Akşam oldu, her şey yarı fiyatına!', en: 'It’s evening, everything’s half price!', time: 'evening' },
    { tr: 'Selim Hoca’nın salatası nasıldı? Maydanoz benden!', en: 'How was Selim Hoca’s salad? The parsley was mine!', after: 'k2' },
  ],
  can: [
    { tr: 'Bugün Etiyopya’dan yeni çekirdek geldi. Efsane!', en: 'New beans from Ethiopia today. Legendary!' },
    { tr: 'Sabah kahvesi olmadan konuşmam, harbiden.', en: 'I don’t talk before my morning coffee, seriously.', time: 'morning' },
    { tr: 'Şifreyi unuttun mu? “kadikoy1923”, küçük harf.', en: 'Forgot the password? “kadikoy1923”, lowercase.', after: 'k3' },
  ],
  mert: [
    { tr: 'Kasa burada, buyurun.', en: 'The till is here, go ahead.' },
    { tr: 'Bu hafta peynirde indirim var, efendim.', en: 'There’s a discount on cheese this week.' },
    { tr: 'Akşam sınavım var. Kasada ders çalışıyorum, gizlice.', en: 'I’ve got an exam tonight. I study at the till, secretly.', time: 'evening' },
  ],
  nur: [
    { tr: 'Bugün kuru fasulye, pilav ve cacık var.', en: 'Today there’s white beans, rice and cacık.' },
    { tr: 'Tencereler ocakta, birazdan hazır!', en: 'The pots are on the stove, ready soon!', time: 'morning' },
    { tr: 'Yarım porsiyon da olur, çekinmeyin.', en: 'A half portion is fine too, don’t be shy.', after: 'k5' },
  ],
  hatice: [
    { tr: 'Tadına bakmadan alma, evladım!', en: 'Don’t buy without tasting, dear!' },
    { tr: 'Bu zeytinler Ayvalık’tan. Bir tane al, ye!', en: 'These olives are from Ayvalık. Take one, eat!' },
    { tr: 'Sen evli misin, evladım? Bir torunum var…', en: 'Are you married, dear? I have a grandchild…', after: 'k7' },
  ],
  emre: [
    { tr: 'Dürüm mü, porsiyon mu? Buyur!', en: 'A wrap or a plate? Go ahead!' },
    { tr: 'Öğlen burası mahşer yeri, {abi}!', en: 'At noon this place is total chaos!', time: 'morning' },
    { tr: 'Acısız, soğansız, kartla. Seni unutmam!', en: 'No chili, no onions, by card. I don’t forget you!', after: 'k4' },
  ],
  kenan: [
    { tr: 'Vapur her yarım saatte bir kalkıyor.', en: 'The ferry leaves every half hour.' },
    { tr: 'Diğer semtler mi? Yakında, yakında. Olsun!', en: 'The other districts? Soon, soon. Never mind!' },
    { tr: 'Son vapur gece yarısı. Kaçırmayın!', en: 'The last ferry is at midnight. Don’t miss it!', time: 'evening' },
  ],
};
for (const id of Object.keys(K3AMB)) AMB[id] = [K3AMB[id][0].tr, K3AMB[id][0].en];

/* ---------- rest, proverbs ---------- */
Object.assign(REST, {
  selim: ['Selim’le çay iç', 'Have a tea with Selim', 3], can: ['Bir kahve iç', 'Have a coffee', 3],
  nur: ['Bir kâse çorba iç', 'Have a bowl of soup', 3], emre: ['Bir dürüm ye', 'Eat a wrap', 2], hatice: ['Peynir, zeytin ye', 'Have some cheese and olives', 2],
});
Object.assign(IDIOMS, {
  selim: ['Kervan yolda düzülür.', 'The caravan lines up on the road.', 'Just start, and it sorts itself out on the way.'],
  nur: ['Aç ayı oynamaz.', 'A hungry bear won’t dance.', 'Nobody works well on an empty stomach.'],
  hatice: ['Tatlı dil yılanı deliğinden çıkarır.', 'A sweet tongue draws the snake from its hole.', 'Kind words get you anywhere.'],
  emre: ['Ağlamayan çocuğa meme vermezler.', 'The baby who doesn’t cry doesn’t get fed.', 'If you don’t speak up, you don’t get served.'],
  mert: ['Ucuz etin yahnisi yavan olur.', 'Cheap meat makes a bland stew.', 'You get what you pay for.'],
  gul: ['Bir elin nesi var, iki elin sesi var.', 'What can one hand do? Two hands make a sound.', 'Things go better together.'],
  can: ['Kahve bahane, sohbet şahane.', 'The coffee is an excuse; the chat is wonderful.', 'Coffee is really about the conversation.'],
  kenan: ['Su akar, yatağını bulur.', 'Water flows and finds its bed.', 'Things work themselves out.'],
});

/* ---------- chat topics ---------- */
Object.assign(MYCHATS, {
  selim: ['Ask what Nermin was like as a big sister', 'Ask him which Kadıköy dish you must try', 'Tell him about your journey from Çamlıköy to here'],
  gul: ['Ask what’s in season right now', 'Ask her how to make a good shepherd’s salad (çoban salatası)', 'Tell her what you’re cooking tonight'],
  can: ['Ask where his coffee beans come from', 'Ask him where to hear live music in Kadıköy', 'Tell him how you take your coffee'],
  mert: ['Ask what’s on sale this week', 'Ask him what he’s studying', 'Tell him what you need to buy this week'],
  nur: ['Ask which dish she’s proudest of', 'Ask what’s in today’s stew', 'Tell her about a dish from your home'],
  hatice: ['Ask her the difference between two cheeses', 'Ask whether she remembers Nermin from the market', 'Tell her what people eat for breakfast where you come from'],
  emre: ['Ask him what people order most', 'Ask which football team he supports', 'Tell him how you like your döner'],
  kenan: ['Ask when the next ferry to Eminönü leaves', 'Ask which district he would visit first', 'Tell him how you travelled to Istanbul'],
});

/* ---------- per-person shared lines (busy, bye, level gate, first meeting, pointing you on) ---------- */
Object.assign(VLINES, {
  selim: { busy: ['Biraz yoruldum, canım. Yarın yine konuşuruz, olur mu?', 'I’m a bit tired, dear. We’ll talk again tomorrow, all right?'], bye: ['Hadi güle güle! Akşam yemeğe gel.', 'Off you go! Come for dinner tonight.'], gate: ['Bunun için biraz daha çalışalım. Gel, bankta otur.', 'Let’s practice a little more for this. Come, sit on the bench.'], meet: ['Hoş geldin, canım! Önce seni bir tanıyayım.', 'Welcome, dear! First let me get to know you.'], point: ['Bunu {kim} bilir, yeğenim. Git, ona sor.', '{kim} knows that, dear. Go and ask.'] },
  gul: { busy: ['Kusura bakma canım, kuyruk var! Sonra gel.', 'Sorry, dear, there’s a queue! Come back later.'], bye: ['Hadi güle güle, yine gel!', 'Bye now, come again!'], gate: ['Canım, bu biraz zor. Önce Selim Hoca’yla çalış.', 'Dear, this one’s a bit hard. Practice with Selim Hoca first.'], meet: ['Buyur canım! Yeni misin buralarda? Adın ne?', 'Go ahead, dear! New around here? What’s your name?'], point: ['Onu {kim} bilir canım, ona sor!', '{kim} knows that, dear. Ask them!'] },
  can: { busy: ['Şu an sipariş yağıyor, harbiden. Sonra konuşalım!', 'Orders are pouring in, seriously. Let’s talk later!'], bye: ['Görüşürüz! Yine bekleriz.', 'See you! Come again.'], gate: ['Bu bir üst seviye, harbiden. Biraz çalış, sonra gel!', 'That’s next level, seriously. Practice a bit, then come back!'], meet: ['Selam, hoş geldin! Yeni misin buralarda? Adın ne?', 'Hi, welcome! New around here? What’s your name?'], point: ['Bunu {kim} bilir, ona sor.', 'Ask {kim}, they’ll know.'] },
  mert: { busy: ['Kusura bakmayın, sıra var. Sıradaki!', 'Sorry, there’s a queue. Next, please!'], bye: ['İyi günler, yine bekleriz.', 'Have a nice day, see you again.'], gate: ['Kusura bakmayın, bunun için biraz daha pratik lazım.', 'Sorry, you’ll need a bit more practice for this.'], meet: ['İyi günler, hoş geldiniz. Adınızı alabilir miyim?', 'Good afternoon, welcome. May I have your name?'], point: ['Onu {kim} bilir, efendim. Ona sorun.', '{kim} would know. Please ask them.'] },
  nur: { busy: ['Kusura bakmayın, mutfak çok yoğun. Sonra konuşalım.', 'I’m sorry, the kitchen is very busy. Let’s talk later.'], bye: ['Güle güle, yine bekleriz!', 'Goodbye, come again!'], gate: ['Acele etmeyin. Önce Selim Bey’le biraz çalışın.', 'No rush. Practice a little with Selim Bey first.'], meet: ['Hoş geldiniz, buyurun oturun! Adınız ne?', 'Welcome, please sit down! What’s your name?'], point: ['Onu {kim} bilir, ona sorun.', '{kim} knows that. Ask them.'] },
  hatice: { busy: ['Kusura bakma {oğlum}, müşteri var. Sonra gel.', 'Sorry, dear, I have a customer. Come back later.'], bye: ['Güle güle, evladım! Yolun açık olsun.', 'Goodbye, dear! May your road be open.'], gate: ['Acele etme, evladım. Peynir de zamanla olgunlaşır.', 'No rush, dear. Cheese ripens with time too.'], meet: ['Gel evladım, gel! Sen kimlerdensin bakalım?', 'Come, dear, come! Now, whose family are you from?'], point: ['Onu {kim} bilir, evladım. Ona sor.', '{kim} knows that, dear. Ask them.'] },
  emre: { busy: ['Sıra var {abi}, kusura bakma! Sonra gel.', 'There’s a queue, sorry! Come back later.'], bye: ['Hadi eyvallah {abi}, yine gel!', 'Cheers, come again!'], gate: ['Bu iş biraz ağır {abi}. Önce Selim Hoca’ya bir uğra.', 'This one’s a bit heavy. Stop by Selim Hoca first.'], meet: ['Buyur {abi}! Yeni misin? Adın ne?', 'Go ahead! New here? What’s your name?'], point: ['Onu {kim} bilir {abi}, ona sor.', '{kim} knows that. Ask them.'] },
  kenan: { busy: ['Kusura bakmayın, vapur yanaşıyor. Sonra konuşalım.', 'Sorry, a ferry’s coming in. Let’s talk later.'], bye: ['İyi yolculuklar!', 'Have a good trip!'], gate: ['Olsun, acele yok. Biraz daha çalışın, sonra gelin.', 'Never mind, no rush. Practice a bit more, then come back.'], meet: ['Hoş geldiniz! İstanbul’da ilk defa mı? Adınız ne?', 'Welcome! First time in Istanbul? What’s your name?'], point: ['Onu {kim} bilir. Ona sorun.', '{kim} knows that. Ask them.'] },
});

/* ---------- what they know (into the AI prompt) ---------- */
Object.assign(NPCX, {
  selim: { reg: 'sen', knows: 'She is his big sister (abla). She came to Kadıköy at nineteen on the Limanlı ferry, lived here, raised a son, set tables for everyone and always carried her book of words. He hasn’t seen the book in years; Necati sent word that her grandchild was coming.' },
  gul: { reg: 'sen', knows: 'Only what Selim Hoca tells her: his big sister loved this market and wrote words in a book.' },
  can: { reg: 'sen', knows: 'Nothing about Nermin. Selim Hoca is a regular who drinks Turkish coffee and recites poems.' },
  mert: { reg: 'siz', knows: 'Not her name: an old lady who gave him a different answer at the till every day and once made him laugh; he found her page under his till after the storm. Selim Bey is a customer who always buys too much bread.' },
  nur: { reg: 'siz', knows: 'Nermin Hanım was her primary-school teacher; as a girl Nur did her homework at Nermin’s table in her mother’s lokanta. She keeps two of Nermin’s pages and tells the player only at k8. Selim Bey is a Thursday regular.' },
  hatice: { reg: 'sen', knows: 'Nermin, Selim’s sister from the Aegean, bought cheese at her stall for fifty years: always Ezine, always arguing for it, asking the name of everything. A page of hers blew onto the stall in the storm.' },
  emre: { reg: 'sen', knows: 'Nothing about Nermin. Selim Hoca always asks for extra parsley.' },
  kenan: { reg: 'siz→sen', knows: 'Only that Selim Hoca’s sister came to Istanbul long ago on the Limanlı ferry.' },
});

/* ---------- story: arrival, Level II, and the end of the current content ---------- */
Object.assign(STORY.find(s => s.id === 'selim1'), { pages: [
  ['n', 'Sen Nermin’in torunusun! Necati haber verdi. Gel buraya, sarılayım!', 'You’re Nermin’s grandchild! Necati sent word. Come here, let me hug you!'],
  ['n', 'Muhtarın mektubu mu? “Nermin Hanım’ın torunu, iyi bir insan.” Biliyorum, biliyorum!', 'The muhtar’s letter? “Nermin Hanım’s grandchild, a good person.” I know, I know!'],
  ['n', 'Ben Selim, Nermin’in küçük kardeşi. Bu günü yıllardır bekliyordum.', 'I’m Selim, Nermin’s little brother. I’ve waited years for this day.'],
  ['n', 'Ablam gençken burada, Kadıköy’de yaşadı. Kitabın son sayfaları İstanbul’a uçtu.', 'My sister lived here in Kadıköy when she was young. The book’s last pages flew to Istanbul.'],
  ['n', 'Önce Kadıköy. Burada herkes yemekten konuşur, hem de hızlı! Sen de konuşacaksın.', 'Kadıköy first. Everyone here talks about food, and fast! And so will you.'],
  ['nar', 'Istanbul is made of <b>districts</b>, each one a chapter of Nermin’s book. People here talk at real speed: that’s the lesson now. Do a district’s quests and calm its words and it <b>levels up</b>. Selim is your trainer: sit with him on the quay bench to practice.'] ] });
Object.assign(STORY.find(s => s.id === 'kadikoy2'), { pages: [
  ['n', 'Kadıköy seni sevdi! Esnaf artık seninle gerçekten konuşacak, yavaşlamadan.', 'Kadıköy has taken to you! The shopkeepers will talk to you for real now, no slowing down.'],
  ['n', 'Hatice Teyze bile “Bu çocuk Türkçeyi kaptı” diyor. Ondan iltifat zor çıkar!', 'Even Hatice Teyze says “That one’s got the hang of Turkish.” She doesn’t give compliments easily!'],
  ['nar', '<b>Kadıköy is now Level II.</b> New quests: tasting, complaining politely, planning a dinner. People use idioms now and expect longer answers.'] ] });
/* the sofra: this cut sets the table and ends with Selim handing you the Sofra page. Then MOMENTS.kadikoy (you read
   its first line aloud), the page itself (PAGES.k9), LETTER2 and the EPILOGUE, all in story_pages.js. */
STORY.push({ id: 'k_sofra', n: 'selim', when: () => qDone('k9') && CURMAP === 'kadikoy', pages: [
  ['nar', 'Saturday night. Selim’s table is full: Gül brought tomatoes, Hatice Teyze cheese, Nur Hanım bread.'],
  ['nar', 'Can brought coffee, Mert a spare bag, Kenan came from the pier. Emre came late, with döner for all.'],
  ['n', 'Bir dakika, herkes sussun. Bende Nermin’in bir sayfası var: “Sofra.”', 'One moment, quiet, everyone. I have one of Nermin’s pages: “Sofra.”'],
  ['n', 'Bu sayfayı ben okumayacağım. Al, yeğenim. Sen oku, yüksek sesle.', 'I won’t be the one to read it. Here, dear. You read it, out loud.'] ] });

/* ---------- the chapter-2 → 3 hand-off card and the end card (ENGINE REQUESTS 2, 3) ---------- */
const K3CARD = {
  lead: '2. Bölüm bitti · Chapter 2 complete', h2: 'Limanlı → İstanbul',
  p: 'You talked your way onto Kaptan Necati’s ferry. Tomorrow at seven: the Bosphorus, and Turkish at full speed.',
  note: 'Selim Bey, Nermin’s little brother, is waiting in Kadıköy. He has never met you.',
  btn: 'Vapura bin ▶', btnEn: 'Board the ferry',
  endObj: 'Kadıköy is yours. The blank pages of Nermin’s book are yours to fill.',
  end: { lead: 'Şimdiye kadar · The story so far', h2: 'Sofra', p: 'You crossed the sea with your grandmother’s words and sat at her table in Kadıköy.', note: 'The book’s last pages are blank. They’re yours.' },
};

/* ---------- districts, ferries, travel hints ---------- */
[['kadikoy', 'Order, buy, pay and eat like a local, at local speed. Selim and the market are waiting.'],
 ['beyoglu', 'Trams, tickets, directions, and asking strangers the way.'],
 ['moda', 'Small talk, new friends, making plans, saying how you feel.'],
 ['cihangir', 'Renting a flat, bills, repairs, the bank and your phone line.'],
 ['sisli', 'Doctors, symptoms, pharmacies, and getting help fast.'],
 ['levent', 'Meetings, colleagues, emails, and talking about your work.'],
].forEach(([id, desc]) => { const d = DISTRICTS.find(x => x.id === id); if (d) d.desc = desc; });
Object.assign(RIDE, {
  kadikoy: ['İstanbul’a mı, evlat? Bin bakalım, kalkıyoruz.', 'To Istanbul, kid? On you get, we’re casting off.', 'İstanbul’a gidelim!'],
  liman2: ['Limanlı’ya mı? Buyurun, vapur birazdan kalkıyor.', 'To Limanlı? Go ahead, the ferry leaves shortly.', 'Limanlı’ya dönelim.'],
});
Object.assign(linkById('ferry').hint, { liman: 'Take the ferry to Istanbul. Kaptan Necati is at the pier.', kadikoy: 'Take the ferry back. Kenan is at the pier.' });
