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

/* sample entries so the engine can be built and tested before the writer finishes (the writer replaces them) */
PAGES.q1 = { by: 'ayse', title: ['İlk sayfa', 'The first page'], lines: [['Bu köye geldiğim gün kimseyi tanımıyordum.', 'The day I came to this village I knew no one.'], ['Birisi bana “Hoş geldin” dedi. O gün evim oldu.', 'Someone said “Welcome” to me. That day it became my home.']] };
MOMENTS.village = { npc: 'hasan', after: 'q3', open: ['Nermin’i çok severdim. Başın sağ olsun, evlat.', 'I loved Nermin very much. My condolences, kid.'], say: ['Dostlar sağ olsun.', 'Thank you — may her friends be well.'], accept: ['dostlar sag olsun', 'dostlar sağ olsun'], reply: ['Aferin. Nermin seni duysa gurur duyardı.', 'Well said. Nermin would be proud to hear you.'] };
