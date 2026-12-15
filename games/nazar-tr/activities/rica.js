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
  doAsk: ['Mutfak senin! Ne pişiriyorsun?', 'The kitchen’s yours! What are you cooking?'],
  doDone: ['Mmm, kokusu çok güzel!', 'Mmm, it smells wonderful!'],
  done: ['Ellerine sağlık! Misafirler bayılacak.', 'Bless your hands! The guests will love it.'],
});
