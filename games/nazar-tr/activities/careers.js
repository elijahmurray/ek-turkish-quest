/* ================= careers: who you are in Nazar (entrepreneur, musician, chef): the look, the career quests, Ali's q4 reply.
   Loaded right before chapters/village/quests.js (QUESTS exists; the career quests go in before q6) ================= */
const CAREERS = {
  ent: { t: 'Girişimci', en: 'Entrepreneur', blurb: 'Start a company and pitch investors in Istanbul.', goal: 'Pitch investors in Istanbul', look: { shirt: '#3b78d8', pack: '#e8833f' } },
  mus: { t: 'Müzisyen', en: 'Musician', blurb: 'Play your way from village weddings to a stage in Kadıköy.', goal: 'Play a concert in Kadıköy', look: { shirt: '#8e44ad', pack: '#9a6b42', hair: '#3a2418' } },
  chef: { t: 'Aşçı', en: 'Chef', blurb: 'Learn the recipes and open your own meyhane in Istanbul.', goal: 'Open a meyhane in Karaköy', look: { shirt: '#f4f1ea', apron: '#e05a47', pants: '#2f3546' } },
};
const careerLook = c => { const [k, gd] = String(c).split(':'), f = (gd || game().gender) === 'f'; return { ...PLAYER, ...(CAREERS[k] || CAREERS.ent).look, ...(k === 'chef' ? { pack: null } : {}), ...(f ? { long: 1, stache: null } : {}) }; };
// The bag on your back is Nermin's pouch, so only wear it once Ayşe has given it to you.
const myLook = () => { const l = careerLook(game().career || 'ent'); return game().pouch ? l : { ...l, pack: null }; };
const myId = () => 'me-' + (game().career || 'ent') + (game().gender === 'f' ? ':f' : '');
const CAREER_Q4 = { ent: ['Bir teknoloji şirketim var. Yazılım yapıyoruz.', 'I have a tech company. We make software.', 'Vay be! Ben de büyüyünce yazılımcı olmak istiyorum!', 'Wow! I want to be a programmer when I grow up!'],
  mus: ['Müzisyenim! Bağlama ve gitar çalıyorum.', 'I’m a musician! I play bağlama and guitar.', 'Vay be! Bana bir şarkı çalar mısın?', 'Wow! Will you play me a song?'],
  chef: ['Aşçıyım. Türk mutfağını öğreniyorum.', 'I’m a chef. I’m learning Turkish cooking.', 'Vay be! Bana bir şey pişirir misin?', 'Wow! Will you cook me something?'] };
QUESTS.splice(QUESTS.findIndex(q => q.id === 'q6'), 0,
  { id: 'qc_ent', career: 'ent', npc: 'huseyin', after: ['q5'], lv: 2, xp: 100, title: 'İşler nasıl?', goal: 'Ask Hüseyin how business is going, and suggest an idea.', success: 'the learner asked about his business (e.g. İşler nasıl?) and suggested something',
    open: ['Ah, işler bu ara biraz yavaş…', 'Ah, business is a bit slow these days…'], opts: [['İşler nasıl? İnternetten de satabilirsiniz!', 'How’s business? You could sell online too!', 1], ['Geçmiş olsun.', 'Sorry to hear that.', 0], ['Ekmek var mı?', 'Is there bread?', 0]],
    win: ['Vay, iyi fikir! Bana yardım eder misin?', 'Wow, good idea! Will you help me?'], nudge: ['Bilmem… Peki sen ne düşünüyorsun?', 'I don’t know… So what do you think?'],
    learn: [['İşler nasıl?', 'How’s business?'], ['İnternetten satabilirsiniz.', 'You could sell online.']], words: ['şirket'] },
  { id: 'qc_mus', career: 'mus', npc: 'ali', after: ['q4'], lv: 2, xp: 100, title: 'Doğum günü', goal: 'It’s Ali’s birthday. Wish him a happy birthday and offer to play a song.', success: 'the learner wished him a happy birthday (İyi ki doğdun) and offered a song',
    open: ['{abi}, bugün benim doğum günüm!', 'Hey, today’s my birthday!'], opts: [['İyi ki doğdun Ali! Sana bir şarkı çalayım mı?', 'Happy birthday, Ali! Shall I play you a song?', 1], ['Geçmiş olsun!', 'Get well soon!', 0], ['Kaç yaşındasın?', 'How old are you?', 0]],
    win: ['Evet evet! Çal {abi}!', 'Yes, yes! Play!'], nudge: ['Hadi {abi}, bir şey söyle!', 'Come on, say something!'],
    learn: [['İyi ki doğdun!', 'Happy birthday! (glad you were born)'], ['Şarkı çalayım mı?', 'Shall I play a song?']], words: ['şarkı'] },
  { id: 'qc_chef', career: 'chef', npc: 'mehmet', after: ['q2'], lv: 2, xp: 100, title: 'Gizli tarif', goal: 'Ask Mehmet Usta for his secret recipe.', success: 'the learner politely asked for his recipe (tarif)',
    open: ['Bu börek köyün en iyisi, biliyor musun?', 'This börek is the best in the village, you know?'], opts: [['Tarifinizi öğrenebilir miyim?', 'May I learn your recipe?', 1], ['Afiyet olsun!', 'Enjoy your meal!', 0], ['Ne kadar?', 'How much?', 0]],
    win: ['Peki, sana söyleyeyim ama kimseye söyleme!', 'All right, I’ll tell you, but don’t tell anyone!'], nudge: ['Bir şey mi istiyorsun, evladım?', 'Do you want something, son?'],
    learn: [['Tarifinizi öğrenebilir miyim?', 'May I learn your recipe?'], ['Kimseye söyleme!', 'Don’t tell anyone!']], words: ['tarif'] });
/* q4 (Ali asks what you do): your career's line and his answer, set when you open the quest (the `questPrep` hook, game.js openNpc) */
hooks.on('questPrep', (q, g) => { if (q.id === 'q4') { const c = CAREER_Q4[g.career || 'ent']; q.opts[0] = [c[0], c[1], 1]; q.win = [c[2], c[3]]; } }, { id: 'careers:q4' });
