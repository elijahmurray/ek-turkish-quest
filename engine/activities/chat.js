/* ================= daily chats: one topic a day per person (core/beats.js: CHATS, MYCHATS, chatTopic, chatDone).
   Here: the "Sohbet et" button and starting the chat. Save fields (legacy): g.daily (shared with the daily requests). ================= */
defineActivity({
  id: 'chat', name: ['Sohbet', 'Chat'], areas: '*', legacy: ['daily'],
  npcMenu: n => SAMPLE && !chatDone(n.id) ? [`<button data-act="g-chat"><b>Sohbet et · Chat</b><small>Optional — ${esc(chatTopic(n.id).goal.replace(/^./, c => c.toLowerCase()))} · +${chatTopic(n.id).xp} XP</small></button>`] : [],
  actions: { 'g-chat': () => { const n = DLG.n, a = AMB[n.id], q = chatTopic(n.id); DLG = { kind: 'quest', n, q, msgs: [{ who: 'npc', tr: a[0], en: a[1] }], opts: [], draft: '' }; dlgRender(); } },
});
