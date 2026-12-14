/* ================= friendship: people remember you. Points per person (g.rel[id].p, 0–20) make hearts (0–5, one per 4 points);
   memory notes the AI may bring up; a saying (IDIOMS, talk.js) at 3 hearts. An engine system, not an activity: chats, reactions,
   quests and requests all give points (bumpRel). A new heart emits the `heart` hook (id, hearts): friendship goals and events
   (goals.js) listen there. Save fields (legacy): g.rel. ================= */
function rel(id) { const g = game(); g.rel = g.rel || {}; return g.rel[id] || (g.rel[id] = { p: 0, notes: [] }); }
const hearts = id => Math.min(5, Math.floor(((game().rel || {})[id] || { p: 0 }).p / 4));
function heartsHtml(id) { if (!NPC[id]) return ''; const h = hearts(id); return `<span class="hearts-s" aria-label="${h} of 5 hearts">${[0, 1, 2, 3, 4].map(i => heartIcon(i < h)).join('')}</span>`; }
function relNote(id, note) { const r = rel(id); note = note.slice(0, 140); if (!r.notes.includes(note)) r.notes.push(note); while (r.notes.length > 8) r.notes.shift(); persistGame(); }
function bumpRel(id, pts) {
  if (!NPC[id] || !pts) return null;
  const r = rel(id), before = hearts(id); r.p = Math.max(0, Math.min(20, r.p + pts)); persistGame();
  const after = hearts(id); if (after > before) { toast(`${NPC[id].name} ${'♥'.repeat(after)}`); sfx('heart'); hooks.emit('heart', id, after); }
  if (after >= 3 && !r.idiom && IDIOMS[id]) { r.idiom = 1; learnPhrases([IDIOMS[id].slice(0, 2)]); return IDIOMS[id]; }
  return null;
}
function relPrompt(n) {
  const r = rel(n.id), h = hearts(n.id), notes = r.notes.slice(-6); /* who heard what from you: bookPrompt (book.js) */
  return `Your relationship with the learner: ${['a stranger', 'an acquaintance', 'getting friendly', 'a friend', 'a good friend', 'a close friend'][h]}${h >= 3 ? ' — be warm and informal with them, tease them a little' : ''}.
${notes.length ? `What you remember about them from before:\n- ${notes.join('\n- ')}\nYou may bring one of these up naturally if it fits. Don't list them.` : 'You haven’t really talked before.'}`;
}
function idiomCard(n, i) { return `<div class="idiom"><p class="lead">${esc(n ? n.name : '')} teaches you a saying</p><div class="row" style="flex-wrap:nowrap"><b class="trl" style="flex:1">${esc(i[0])}</b>${spk(i[0])}</div><small>“${esc(i[1])}”</small><p class="note" style="margin:4px 0 0">${esc(i[2])} · added to your deck</p></div>`; }
function peopleHtml() {
  const ppl = Object.entries(game().rel || {}).filter(([k, r]) => NPC[k] && (r.p > 0 || r.notes.length)).sort((a, b) => b[1].p - a[1].p);
  if (!ppl.length) return '';
  return `<h3 class="bh">People</h3><ul class="ql ppl">${ppl.map(([k, r]) => `<li><b>${esc(NPC[k].name)} ${heartsHtml(k)}</b><small>${r.notes.length ? esc(r.notes[r.notes.length - 1]) : esc(NPC[k].sub)}</small></li>`).join('')}</ul>`;
}
