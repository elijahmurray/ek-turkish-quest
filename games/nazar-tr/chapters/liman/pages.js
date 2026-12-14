/* ================= PAGES · Chapter 2 · Limanlı (A2: future, past, -DAn beri, -sA, promises) =================
   Nobody here knew Nermin except Necati. They found a page after the storm and kept it without knowing whose it was. */
const CEM_PAGE = {
  by: 'cem', found: ['Fırtınadan sonra kapımda buldum. Kasada sakladım: içinde bir söz var. Al, senin.', 'After the storm I found it at my door. I kept it in the till: there’s a promise in it. Here, it’s yours.'],
  title: ['Ne yapacaksın?', 'What will you do?'],
  lines: [
    ['Vapurda bir adam soruyor: “İstanbul’da ne yapacaksın, kızım?”', 'On the ferry a man asks: “What will you do in Istanbul, dear?”'],
    ['“Çocuklara okumayı öğreteceğim. Onlar için kitaplar yazacağım.”', '“I’m going to teach children to read. I’m going to write books for them.”'],
    ['Adam gülüyor. Ben gülmüyorum. Defterime yazıyorum: “Söz.”', 'The man laughs. I don’t. I write one word in my notebook: “Promise.”'],
  ],
};
Object.assign(PAGES, {
  l1: {
    by: 'zeynep', found: ['Fırtınadan sonra terasta, çamaşır ipinde buldum. Kimindi, bilmiyordum.', 'After the storm I found it on the terrace, on the washing line. I never knew whose it was.'],
    title: ['Limanlı’da bir gece', 'One night in Limanlı'],
    lines: [
      ['Limanlı’da küçük bir pansiyondayım. Kadın soruyor: “Kaç gece kalacaksın?”', 'I’m in a little pansiyon in Limanlı. The woman asks: “How many nights will you stay?”'],
      ['“Bir gece kalacağım. Yarın vapura bineceğim.” Sesim cesur, dizlerim titriyor.', '“One night. Tomorrow I’m taking the ferry.” My voice is brave. My knees are shaking.'],
      ['İstanbul’da okuyacağım, öğretmen olacağım. Bu gece hiç uyumayacağım.', 'In Istanbul I’ll study. I’ll be a teacher. Tonight I won’t sleep a wink.'],
    ],
  },
  l2: {
    by: 'fatma', found: ['Tezgâhın altındaydı, canım. Biraz balık kokuyor, kusura bakma!', 'It was under my stall, dear. It smells a bit fishy, sorry!'],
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
      ['Sonra çok ağladım. Sonra bir simit yedim. Geçti.', 'Then I cried and cried. Then I ate a simit. That helped.'],
      ['Bugün vapurdayım. Deniz büyük, ben küçüğüm. Defterim yanımda.', 'Today I’m on the ferry. The sea is big and I am small. I have my notebook.'],
    ],
  },
  l4: {
    by: 'selin', found: ['Fırtınadan sonra eczanenin kapısındaydı. Okudum, gülümsedim.', 'After the storm it was at the pharmacy door. I read it, and I smiled.'],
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
    by: 'necati', found: ['Fırtınada güverteme düştü. Oku… O küçük çocuk bendim, evlat.', 'It landed on my deck in the storm. Read it… That little boy was me, kid.'],
    title: ['Kaptanın oğlu', 'The captain’s son'],
    lines: [
      ['Kaptanın küçük oğlu yanıma geliyor: “Abla, ne yazıyorsun?”', 'The captain’s little boy comes over: “What are you writing, miss?”'],
      ['“Kelimeler. Sana da bir kelime yazayım mı?” Başını sallıyor. Yazıyorum: “cesaret.”', '“Words. Shall I write one for you?” He nods. I write: “courage.”'],
      ['“İstanbul’u sevmezsen ne yapacaksın?” diye soruyor. “Seveceğim. Söz veriyorum.”', '“What will you do if you don’t like Istanbul?” he asks. “I’ll like it. I promise.”'],
    ],
  },
});

