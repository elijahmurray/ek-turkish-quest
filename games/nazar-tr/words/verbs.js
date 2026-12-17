/* ================= Nazar's verbs and adjectives (docs/VERBS_ADJECTIVES_DESIGN.md, Option B "Rica") =================
   Read by engine/activities/verbs.js (defineVerbs). Loaded in pack.freq after words/freq.js, so every noun (hand-made,
   culture and everyday) is already in WDX when the objects are checked.

   verbs: [root, 'base|-ing|past', case, objects, topics, { soft?, yi?, stat?, prep? }]
     case     what the object takes: acc (an object: Ekmek alırım / Ekmeği aldım), dat (to: Pazara gidiyorum),
              abl (from: Limandan geliyorum), loc (at / in: Bahçede oturuyorum)
     objects  nouns that obviously fit (a space-separated list; any noun the pack has)
     topics   legacy column, ignored for verbs
     soft     the stem softens (git → gidiyorum); yi: its y-stem (ye → yiyecek); stat: a state verb (want, like, see), so
              the -iyor form reads "I want", not "I'm wanting"; prep: the English word after the verb with a dat/abl/loc place
   The launch set: 30 of the most common verbs with obvious objects (owner's decision, 2026-12-15).

   adjs: [adjective, English, opposite, English, topics, nouns]   one row per pair; each side fits the same nouns.
   topics: topics for the hand-made nouns that the everyday list doesn't have (so a verb or adjective can find them). ================= */
defineVerbs({
  // A second entry supplies the English bare form for mass nouns and plurals.
  frameEnglish: { ekmek: ['bread', 'bread'], üzüm: ['grapes', 'grapes'], fırın: ['bakery'], deniz: ['sea'], dalga: ['waves', 'waves'] },
  verbs: [
    ['al', 'buy|buying|bought', 'acc', 'ekmek süt peynir yumurta ayran su çay kahve simit elma domates zeytin bal karpuz börek yufka pekmez bilet çanta poşet limon nane maydanoz incir nar kestane balık hamsi çipura levrek lokum baklava pide ilaç kolonya', 'food,clothes'],
    ['ye', 'eat|eating|ate', 'acc', 'ekmek peynir yumurta simit elma domates zeytin bal karpuz börek gözleme sarma mantı helva pide lahmacun dürüm döner kumpir balık hamsi midye sucuk pastırma menemen baklava lokum incir nar dut kestane meze pilav sütlaç künefe', 'food', { yi: 'yi' }],
    ['iç', 'drink|drinking|drank', 'acc', 'su çay kahve süt ayran şalgam boza salep çorba', ''],
    ['pişir', 'cook|cooking|cooked', 'acc', 'ekmek yumurta balık hamsi çorba menemen mantı pilav gözleme börek tavuk midye bulgur tarhana çipura levrek lüfer', ''],
    ['getir', 'bring|bringing|brought', 'acc', 'ekmek su çay kahve süt ayran simit peynir bal çiçek kutu çanta mektup bilet harita tabak çatal kaşık fincan çaydanlık kolonya poşet top midye', 'food,thing'],
    ['ver', 'give|giving|gave', 'acc', 'ekmek su çay elma çiçek mektup bilet harita kutu çanta telefon simit lokum kolonya defter', 'thing'],
    ['iste', 'want|wanting|wanted', 'acc', 'ekmek su çay kahve süt ayran simit peynir börek bilet çanta pide lahmacun dondurma', 'food', { stat: 1 }],
    ['sev', 'like|liking|liked', 'acc', 'çay kahve deniz kedi köpek kuş çiçek balık bal simit börek şarkı yakamoz manzara martı ördek baklava kitap müzik', 'food,animal,nature,art', { stat: 1, specific: ['deniz', 'manzara'] }],
    ['bul', 'find|finding|found', 'acc', 'kedi köpek top kutu telefon bilet mektup harita çanta anahtar kaşık olta kelebek', 'thing'],
    ['ara', 'look for|looking for|looked for', 'acc', 'kedi köpek top kutu telefon bilet mektup harita çanta anahtar eczane fırın pansiyon iskele otobüs', 'thing'],
    ['gör', 'see|seeing|saw', 'acc', 'deniz kedi köpek kuş martı ördek gemi vapur tekne kayık ağaç çınar dalga yakamoz manzara fener tepe göl kelebek inek keçi arı', 'animal,nature,sea', { stat: 1, specific: ['deniz', 'manzara', 'yakamoz'] }],
    ['oku', 'read|reading|read', 'acc', 'mektup kitap harita menü gazete defter fiş', '', { specific: ['mektup', 'harita', 'menü', 'defter', 'fiş'] }],
    ['yaz', 'write|writing|wrote', 'acc', 'mektup tarif şarkı defter not', ''],
    ['aç', 'open|opening|opened', 'acc', 'kapı pencere kutu çanta kavanoz poşet mektup defter dolap', '', { specific: true }],
    ['kapat', 'close|closing|closed', 'acc', 'kapı pencere kutu çanta kavanoz defter dolap', '', { specific: true }],
    ['kes', 'cut|cutting|cut', 'acc', 'ekmek peynir karpuz domates elma limon salatalık börek simit pide çiçek', ''],
    ['yıka', 'wash|washing|washed', 'acc', 'tabak fincan çatal kaşık bıçak elma domates salatalık üzüm', ''],
    ['sat', 'sell|selling|sold', 'acc', 'ekmek simit balık hamsi çiçek karpuz domates elma zeytin bal peynir kilim bilet çay', 'food'],
    ['taşı', 'carry|carrying|carried', 'acc', 'kutu çanta poşet karpuz kilim minder yorgan masa sandalye', ''],
    ['temizle', 'clean|cleaning|cleaned', 'acc', 'ev oda masa mutfak tabak fincan bahçe sofra balık', 'home'],
    ['dinle', 'listen to|listening to|listened to', 'acc', 'şarkı müzik dalga radyo', ''],
    ['izle', 'watch|watching|watched', 'acc', 'deniz film maç dalga manzara martı vapur gemi yakamoz', '', { specific: ['deniz', 'manzara', 'dalga', 'yakamoz'] }],
    ['tut', 'catch|catching|caught', 'acc', 'balık top kelebek hamsi levrek lüfer çipura', ''],
    ['git', 'go|going|went', 'dat', 'ev pazar eczane liman iskele çarşı bahçe fırın hamam kahvehane meyhane pansiyon deniz göl tepe yayla okul park plaj köy otel', '', { soft: 1, prep: 'to' }],
    ['bak', 'look at|looking at|looked at', 'dat', 'deniz harita menü kedi köpek kuş martı gemi vapur manzara çiçek ağaç fiş saat', 'nature,animal'],
    ['bin', 'get on|getting on|got on', 'dat', 'otobüs vapur dolmuş tekne kayık gemi tramvay', ''],
    ['gel', 'come|coming|came', 'abl', 'ev pazar eczane liman iskele çarşı bahçe fırın hamam kahvehane pansiyon deniz okul köy', '', { prep: 'from' }],
    ['otur', 'sit|sitting|sat', 'loc', 'bahçe kahvehane sofra iskele kayık tekne masa plaj minder', '', { prep: 'in' }],
    ['bekle', 'wait|waiting|waited', 'loc', 'iskele liman eczane fırın kahvehane pansiyon durak çarşı köprü', '', { prep: 'at' }],
    ['çalış', 'work|working|worked', 'loc', 'fırın pazar eczane liman mutfak bahçe bostan şirket pansiyon ofis okul tarla', '', { prep: 'at' }],
  ],
  adjs: [
    ['sıcak', 'hot', 'soğuk', 'cold', '', 'çay kahve su süt ayran çorba ekmek simit börek deniz rüzgâr oda salep boza'],
    ['büyük', 'big', 'küçük', 'small', 'animal,home,thing,town,sea', 'karpuz ev balık kedi köpek kutu çanta göl gemi tekne ağaç masa bardak fincan ekmek kayık'],
    ['taze', 'fresh', 'bayat', 'stale', '', 'ekmek simit peynir börek yufka pide balık hamsi süt yumurta domates'],
    ['tatlı', 'sweet', 'tuzlu', 'salty', '', 'börek peynir zeytin çorba ayran kahve simit kurabiye fıstık'],
    ['ucuz', 'cheap', 'pahalı', 'expensive', 'clothes,shop', 'bilet çanta telefon karpuz balık kilim ev otel pansiyon simit'],
    ['yeni', 'new', 'eski', 'old', 'thing,clothes', 'telefon ev kitap araba gemi defter harita kilim çanta otobüs vapur saat'],
    ['uzun', 'long', 'kısa', 'short', '', 'yol şarkı mektup film masa tatil'],
    ['güzel', 'beautiful', 'çirkin', 'ugly', 'nature,animal', 'ev deniz manzara çiçek kedi bahçe şarkı köy kilim'],
    ['temiz', 'clean', 'kirli', 'dirty', '', 'tabak bardak fincan oda masa ev su deniz çatal kaşık'],
    ['dolu', 'full', 'boş', 'empty', '', 'bardak fincan kutu çanta kavanoz poşet tabak otobüs vapur dolmuş'],
    ['ağır', 'heavy', 'hafif', 'light', '', 'çanta kutu poşet karpuz kitap yorgan masa'],
    ['hızlı', 'fast', 'yavaş', 'slow', '', 'otobüs vapur dolmuş tekne gemi araba köpek tramvay internet'],
    ['genç', 'young', 'yaşlı', 'old', '', 'kedi köpek inek keçi ağaç çınar kaptan çoban balıkçı'],
    ['açık', 'open', 'kapalı', 'closed', '', 'kapı pencere eczane fırın pazar kutu çarşı dükkân kavanoz'],
    ['kalın', 'thick', 'ince', 'thin', '', 'kitap defter yufka ekmek yorgan kilim'],
    ['sert', 'hard', 'yumuşak', 'soft', '', 'ekmek peynir yatak minder yorgan kaya simit'],
    ['olgun', 'ripe', 'ham', 'unripe', '', 'elma domates karpuz incir nar dut kiraz armut muz üzüm'],
    ['kuru', 'dry', 'ıslak', 'wet', '', 'kum havlu ekmek yol kaya'],
    ['geniş', 'wide', 'dar', 'narrow', '', 'yol sokak oda koy cadde köprü'],
    ['aydınlık', 'bright', 'karanlık', 'dark', '', 'oda ev gece sokak mutfak orman'],
  ],
  topics: {
    ayran: 'food', aşure: 'food', baklava: 'food', boza: 'food', bulgur: 'food', döner: 'food', dürüm: 'food', helva: 'food',
    hamsi: 'food,sea', kekik: 'food,nature', kestane: 'food,nature', kokoreç: 'food', kumpir: 'food', künefe: 'food', lahmacun: 'food',
    leblebi: 'food', levrek: 'food,sea', lokum: 'food', lüfer: 'food,sea', mantı: 'food', menemen: 'food', pastırma: 'food',
    pekmez: 'food', pide: 'food', salep: 'food', sarma: 'food', sucuk: 'food', sütlaç: 'food', tarhana: 'food', yufka: 'food',
    çipura: 'food,sea', şalgam: 'food',
    bostan: 'nature', yayla: 'nature', koy: 'sea,nature', çınar: 'nature', lodos: 'weather', poyraz: 'weather', imbat: 'weather', yakamoz: 'sea',
    hamam: 'town', kahvehane: 'town', meyhane: 'town', sahaf: 'town,shop', simitçi: 'people,shop', vapur: 'travel,sea', tramvay: 'travel',
    cezve: 'home', çaydanlık: 'home', semaver: 'home', kilim: 'home', minder: 'home', yorgan: 'home', tandır: 'home', kolonya: 'home,thing',
    demet: 'thing', tavla: 'thing,sport', bahşiş: 'shop', tarif: 'food', girişimci: 'work,people', yatırım: 'work',
  },
});
