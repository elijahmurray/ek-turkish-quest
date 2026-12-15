/* ================= Çamlıköy's quests: the words each one gives, the boss and the stone, the word each encounter gives (ENCW). Loaded before engine/core/words.js ================= */
const QW = { q1: ['ev', 'ayran'], q2: ['ekmek', 'yufka'], q3: ['çay', 'çaydanlık'], q4: ['iş'], q5: ['telefon', 'kolonya'], q6: ['otobüs', 'saat'], q7: ['mektup', 'nazar'], q8: ['çanta'] }; /* culture words: words/culture.js */
QUESTS.forEach(q => { if (QW[q.id]) q.words = QW[q.id]; });
const Q8 = QUESTS.find(q => q.id === 'q8');
const Q7 = QUESTS.find(q => q.id === 'q7'); Q7.boss = 1;
const Q5 = QUESTS.find(q => q.id === 'q5'); Q5.rune = 'lazim';
const ENCW = { mehmet: 'fırın', ayse: 'börek', hasan: 'sağlık', ali: 'top', huseyin: 'hafta', kemal: 'balık', muhtar: 'misafir', erol: 'kutu' };
