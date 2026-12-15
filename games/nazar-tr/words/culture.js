/* ================= Culture words: hand-picked everyday words of village and Istanbul life ================= */
/* Food, drinks, places and customs a visitor meets on day one but that are too rare in film subtitles to
   make the everyday-words list (words/freq.js, FrequencyWords). Chosen and glossed by hand for Nazar; no
   outside source (see words/CREDITS.md). Each one lives somewhere in the story, never only as a random
   spawn: a quest gives it (q.words in the chapter files), a person talks about it (their role), or it waits
   in an area's tall grass (world/areas/<id>.js tables.grass). Kadıköy's new words carry no `d`, so the
   district's level-up count (KWORDS in chapters/istanbul/istanbul.js) is unchanged.
   Loaded first in pack.words, so later files and the everyday-words list (which skips any word already
   in WDX) see them. Wd(tr, en, English plural, rarity 1–3, chain C|M|L, {soft, drop}). */
const CULTURE_WORDS = [
  /* Çamlıköy: Ayşe's table, the bakery, the tea garden, the bakkal, the muhtar, Fadime's harvest, Erol's dolmuş (q8) */
  Wd('ayran', 'cold salty yogurt drink', '', 1, 'M'), Wd('yufka', 'paper-thin sheets of dough', '', 1, 'M'),
  Wd('pekmez', 'grape molasses', '', 1, 'M'), Wd('çaydanlık', 'double teapot', 'teapots', 1, 'C', { soft: 1 }),
  Wd('kolonya', 'lemon cologne offered to guests', '', 1, 'M'),
  Wd('nazar', 'the evil eye, and the blue bead that keeps it away', '', 3, 'L'),
  Wd('imece', 'the whole village working together', '', 3, 'L'),
  Wd('gözleme', 'filled flatbread from the griddle', 'gözlemes', 1, 'C'), Wd('tarhana', 'sun-dried soup mix', '', 2, 'M'),
  Wd('bulgur', 'cracked wheat', '', 1, 'M'), Wd('sarma', 'rolled stuffed vine leaves', 'sarmas', 1, 'C'),
  Wd('mantı', 'tiny dumplings with yogurt', '', 1, 'M'), Wd('helva', 'sweet made to share', '', 2, 'M'),
  Wd('aşure', 'pudding cooked to share with neighbours', '', 2, 'M'), Wd('kına', 'henna, and the henna night before a wedding', '', 2, 'M'),
  Wd('kilim', 'flat-woven rug', 'kilims', 1, 'C'), Wd('yorgan', 'quilt', 'quilts', 1, 'C'), Wd('minder', 'floor cushion', 'floor cushions', 1, 'C'),
  Wd('tandır', 'clay oven in the ground', 'clay ovens', 2, 'C'), Wd('bostan', 'vegetable patch', 'vegetable patches', 1, 'C'),
  /* the coast road: Şükriye's tea stand, Davut's goats, Lena's walk, the orchards */
  Wd('semaver', 'samovar', 'samovars', 2, 'C'), Wd('yayla', 'high summer pasture', 'high pastures', 2, 'C'),
  Wd('mola', 'break, rest stop', 'breaks', 1, 'C'), Wd('dolmuş', 'shared minibus', 'dolmuşes', 1, 'C'),
  Wd('kestane', 'chestnut', 'chestnuts', 1, 'C'), Wd('dut', 'mulberry', 'mulberries', 1, 'C'), Wd('nar', 'pomegranate', 'pomegranates', 1, 'C'),
  Wd('karpuz', 'watermelon', 'watermelons', 1, 'C'), Wd('poyraz', 'the cold north-east wind', '', 2, 'M'),
  /* Limanlı: Zeynep's breakfast, Fatma's fish, Burak's pier, the captain's weather, the kahvehane */
  Wd('kahvaltı', 'breakfast', 'breakfasts', 1, 'C'), Wd('çipura', 'gilt-head sea bream', 'sea bream', 1, 'C'),
  Wd('midye', 'mussel', 'mussels', 1, 'C'), Wd('lodos', 'the warm south-west wind that stops the ferries', '', 2, 'M'),
  Wd('hamsi', 'anchovy', 'anchovies', 1, 'C'), Wd('lüfer', 'bluefish', 'bluefish', 2, 'C'), Wd('meze', 'small dish to share', 'mezes', 1, 'C'),
  Wd('meyhane', 'tavern of mezes and long talks', 'meyhanes', 2, 'C'), Wd('kayık', 'rowing boat', 'rowing boats', 1, 'C', { soft: 1 }),
  Wd('kahvehane', 'the neighbourhood coffeehouse', 'coffeehouses', 2, 'C'),
  /* Kadıköy: Emre's büfe, Nur's lokanta, Hatice's shop, Selim's table, the market streets */
  Wd('döner', 'meat roasted on a turning spit', '', 1, 'M'), Wd('pilav', 'buttery rice', '', 1, 'M'),
  Wd('sucuk', 'spicy garlic sausage', '', 1, 'M', { soft: 1 }), Wd('sütlaç', 'rice pudding', '', 1, 'M', { soft: 1 }),
  Wd('baklava', 'baklava', '', 1, 'M'), Wd('künefe', 'hot cheese pastry in syrup', '', 2, 'M'),
  Wd('kumpir', 'loaded baked potato', 'kumpirs', 1, 'C'), Wd('kokoreç', 'grilled spiced lamb intestines', '', 2, 'M', { soft: 1 }),
  Wd('lahmacun', 'thin flatbread with spiced meat', 'lahmacuns', 1, 'C'), Wd('pide', 'boat-shaped flatbread', 'pides', 1, 'C'),
  Wd('salep', 'hot milky winter drink', '', 2, 'M', { soft: 1 }), Wd('boza', 'thick fermented winter drink', '', 2, 'M'),
  Wd('şalgam', 'tangy purple turnip juice', '', 2, 'M'), Wd('simitçi', 'simit seller', 'simit sellers', 1, 'C'),
  Wd('sahaf', 'second-hand bookseller', 'second-hand booksellers', 2, 'C'), Wd('cezve', 'the little pot for Turkish coffee', 'cezves', 1, 'C'),
  Wd('leblebi', 'roasted chickpeas', '', 1, 'M'), Wd('hamam', 'Turkish bath', 'Turkish baths', 1, 'C'),
  Wd('tramvay', 'tram', 'trams', 1, 'C'), Wd('fal', 'fortune, read from the coffee cup', '', 2, 'M'),
  Wd('menemen', 'eggs scrambled with tomato and pepper', '', 1, 'M'), Wd('pastırma', 'spiced cured beef', '', 2, 'M'),
].map(w => ({ ...w, culture: 1, bonus: 1 })); /* bonus: they spawn and can be caught, but an area's "every word" goals don't need them (engine/core/bag.js areaCount) */
WORDS.push(...CULTURE_WORDS);
CULTURE_WORDS.forEach(w => { WDX[w.tr] = w; });
