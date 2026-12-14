/* ================= the chapter registry (stage S3): chapters, their cards, greeters, trainers, the book's sections =================
   A chapter is a stretch of the story: some areas (world.js), the quests that happen there, who greets you in the morning,
   who trains you, a card when you first arrive and a card when it ends. One defineChapter() per chapter, in chapters/<id>.js
   (they load after the story files, so they can point at the writers' card data: LIM_CARDS, K3CARD).

   defineChapter({ id, n, name, sub, lockedLabel, areas: [ids], hub, unlock(),
     quests: { prefix: 'q' | [...], finale: id | [ids], finaleBy?: 'reward' | 'story' },
     greeter, morning: [tr, en] ({n} = ', Name'), trainer: { npc, place }, restLine?: [tr, en], stonegate?: [tr, en],
     friendGate?: { qid: { friends, words } }, doneText: string | () => string,
     cards: { arrive?: { plate?, p: [html…], btn? }, end?: { lead, h2, p, note?, btn?, btnEn?, act?, v?, wide?, journey? } },
     map: { tr?, en, act? }, book: { name },
     local: { area: { greeter?, morning?, restLine? (null = the default), book?: { name }, map?: { tr, en, open(), act? } } } })

   What reads it:
   - objective(): a quest's area is areaOf(q); when nothing is left, chapterOf(here).doneText.
   - The reward / idiom / boss "Devam" of a finale quest (isFinale) → g-chapter → the 'chapterEnd' card of that quest's chapter;
     a chapter whose finale ends in a story beat (finaleBy: 'story') opens it from the beat (chapterEndLater).
   - travel:arrive → the 'arrive' card, once per chapter (g.arrived[id]; old saves' g.arrived2 is migrated: legacyArrived).
   - journey() (the chapter strip), trainerId()/trainerPlace(), morningWho()/morningLine() (loop.js), restLine() (app.js),
     stoneGateLine(q), FGATE (loop.js, from friendGate; its map is the hub), bookParts() (book.js), mapRows() (the bag's Harita),
     storyProgress() (the title screen). Music is the area's song (world.js / game12.js).
   - chapterCheck() (tests/registry_check.py). */
const CHAPTERS = [], CHMAP = {};
const CH_SBK_ARRIVE = [], CH_SBK_END = [];
const REST_DEFAULT = ['Herkes dinleniyor.', 'Everyone’s resting'];
function defineChapter(c) {
  if (!c || !c.id) throw new Error('defineChapter: needs an id');
  if (CHMAP[c.id]) throw new Error(`chapter "${c.id}" is already defined`);
  const ch = Object.assign({ areas: [], local: {}, cards: {}, quests: {}, book: {}, map: {}, unlock: () => true, lockedLabel: 'later' }, c);
  ch.hub = ch.hub || ch.areas[0];
  CHMAP[ch.id] = ch; CHAPTERS.push(ch); CHAPTERS.sort((a, b) => a.n - b.n);
  for (const [qid, f] of Object.entries(ch.friendGate || {})) FGATE[qid] = Object.assign({ map: ch.hub }, f);
  if (ch.cards.arrive) CH_SBK_ARRIVE.push([`Chapter ${ch.n} · arriving in ${ch.name}`, () => ({ kind: 'arrive', ch: ch.id })]);
  if (ch.cards.end) CH_SBK_END.push([`Chapter ${ch.n} · ${ch.name} complete`, () => ({ kind: 'chapterEnd', ch: ch.id })]);
  return ch;
}
const chapterById = id => CHMAP[id] || null;
const chText = v => typeof v === 'function' ? v() : v;
/* the area a quest happens in (quests without a map are in the start area) */
const areaOf = q => (q && q.map) || WORLD_START;
/* the chapter an area belongs to (interiors count as their parent); unknown areas fall back to the start's chapter */
function chapterOf(area = CURMAP) {
  const a = areaTop(area);
  return CHAPTERS.find(c => c.areas.includes(a)) || CHAPTERS.find(c => c.areas.includes(WORLD_START)) || CHAPTERS[0] || null;
}
const chapterOfQuest = q => chapterOf(areaOf(q));
const chFinales = c => [].concat((c && c.quests && c.quests.finale) || []);
/* a quest whose reward card leads to its chapter's end card */
function isFinale(q) { const c = q && chapterOfQuest(q); return !!(c && c.cards.end && c.quests.finaleBy !== 'story' && chFinales(c).includes(q.id)); }

/* ---- arriving: g.arrived[chapter] ---- */
function migrateArrived(g) {
  g = g || game(); const a = g.arrived && typeof g.arrived === 'object' ? g.arrived : (g.arrived = {});
  for (const c of CHAPTERS) if (c.legacyArrived && g[c.legacyArrived]) { a[c.id] = 1; delete g[c.legacyArrived]; }
  return a;
}
const chArrived = (id, g) => !!migrateArrived(g)[id];
hooks.on('travel:arrive', (to, how) => {
  if (how === 'door') return;
  const c = chapterOf(to); if (!c || !c.cards.arrive || chArrived(c.id)) return;
  migrateArrived()[c.id] = 1; persistGame(); DLG = { kind: 'arrive', ch: c.id }; setTimeout(() => dlgRender(), 300);
}, { id: 'chapter:arrive' });

/* ---- the cards ---- */
const chCardOf = (D, k) => { const c = chapterById(D && D.ch) || (D && D.q && chapterOfQuest(D.q)) || CHAPTERS.find(x => x.cards[k]); return c && c.cards[k] ? [c, c.cards[k]] : [c, null]; };
dialog('arrive', D => {
  const [c, a] = chCardOf(D, 'arrive'); if (!a) return '';
  return `<div class="plate solo">${esc(a.plate || `${c.n}. Bölüm · ${c.name}`)}</div>${[].concat(chText(a.p) || []).map(t => `<p class="story">${t}</p>`).join('')}<div class="row end"><button class="btn co" data-act="g-close">${esc(a.btn || 'Hadi bakalım ▶')}</button></div>`;
}, { sbk: CH_SBK_ARRIVE });
dialog('chapterEnd', D => {
  const [c, e] = chCardOf(D, 'end'); if (!e) return '';
  const v = k => chText(e[k]), note = v('note');
  /* the lead is Turkish first, the English smaller: "1. Bölüm bitti · Chapter 1 complete" (the default for chapter n) */
  const ld = String(v('lead') || (c ? `${c.n}. Bölüm bitti · Chapter ${c.n} complete` : '')).split(' · '), lead = `<span lang="tr">${esc(ld[0])}</span>${ld[1] ? ` · <small class="en">${esc(ld.slice(1).join(' · '))}</small>` : ''}`;
  const btn = `<button class="btn co${e.wide ? ' wide' : ''}" data-act="${esc(e.act || 'g-close')}"${e.v ? ` data-v="${esc(e.v)}"` : ''}>${esc(v('btn') || 'Devam ▶')}${e.btnEn ? `<small>${esc(e.btnEn)}</small>` : ''}</button>`;
  return `<div class="chap"><p class="lead">${lead}</p><h2>${esc(v('h2'))}</h2><p>${v('p')}</p>${e.journey === false ? '' : `<div class="journey">${journey()}</div>`}${note ? `<p class="note">${note}</p>` : ''}${e.wide ? btn : `<div class="row end">${btn}</div>`}</div>`;
}, { sbk: CH_SBK_END });
/* g-chapter: the finale's reward (or the boss's victory) turns into its chapter's end card */
action('g-chapter', () => { const D = DLG || {}, c = chapterOfQuest(D.q) || chapterOf(); DLG = Object.assign(D, { kind: 'chapterEnd', ch: c && c.id }); dlgRender(); });
/* a chapter that ends in a story beat (finaleBy: 'story') opens its card from the beat's after() */
function chapterEndLater(id, ms = 450) { setTimeout(() => { if (!DLG) { DLG = { kind: 'chapterEnd', ch: id }; dlgRender(); } }, ms); }
/* the chapter strip on end cards and in the journal */
function journey() {
  return CHAPTERS.map((c, i) => { const open = !!c.unlock(); return `<div class="jn ${open ? 'open' : ''}"><span>${i + 1}</span><b>${c.name}</b><small>${open ? c.sub : `${c.lockedLabel} · locked`}</small></div>`; }).join('<i></i>');
}

/* ---- who is where: trainer, morning greeter, rest line, stone gate ---- */
const chLocal = (a = areaTop()) => (chapterOf(a).local || {})[areaTop(a)] || {};
const trainerId = () => chapterOf().trainer.npc;
const trainerPlace = () => chapterOf().trainer.place;
function morningWho() { const c = chapterOf(), who = chLocal().greeter || c.greeter; return NPC[who] ? who : chapterOf(WORLD_START).greeter; }
function morningLine(who) {
  for (const c of CHAPTERS) {
    if (c.greeter === who && c.morning) return c.morning;
    for (const l of Object.values(c.local)) if (l.greeter === who && l.morning) return l.morning;
  }
  return chapterOf(WORLD_START).morning;
}
/* what the AI-is-resting note says here (app.js claudeErr) */
function restLine() {
  try { const l = chLocal(); return ('restLine' in l ? l.restLine : chapterOf().restLine) || REST_DEFAULT; }
  catch (e) { return chapterOf(WORLD_START).restLine || REST_DEFAULT; }
}
const stoneGateLine = q => (q && q.sgate) || chapterOfQuest(q).stonegate || (CHAPTERS.find(c => c.stonegate) || {}).stonegate || ['', ''];

/* ---- the book's sections: each chapter, plus areas with their own (the coast road) ---- */
function bookParts() {
  const out = [];
  for (const c of CHAPTERS) {
    const own = Object.keys(c.local).filter(a => c.local[a].book);
    out.push({ key: c.hub, name: c.book.name || c.name, areas: c.areas.filter(a => !own.includes(a)) });
    own.forEach(a => out.push({ key: a, name: c.local[a].book.name, areas: [a] }));
  }
  return out;
}
const bookPartOf = area => { const a = areaTop(area), p = bookParts().find(p => p.areas.includes(a)); return p ? p.key : a; };
const bookPartName = key => { const p = bookParts().find(p => p.key === key); return p ? p.name : areaName(key); };
/* the bag's Harita rows: each chapter's hub, then its areas with a row of their own */
function mapRows() {
  const out = [];
  for (const c of CHAPTERS) {
    out.push({ area: c.hub, tr: c.map.tr || c.name, en: c.map.en || c.sub, open: () => !!c.unlock(), act: c.map.act });
    for (const [a, l] of Object.entries(c.local)) if (l.map) out.push({ area: a, tr: l.map.tr, en: l.map.en, open: l.map.open || (() => !!c.unlock()), act: l.map.act });
  }
  /* an area you can walk or ride to right now (the real link state, world.js routeTo) is open, whatever the chapter says */
  const reach = a => { try { return !!routeTo(areaTop(), a); } catch (e) { return false; } };
  return out.filter(r => MAPS[r.area]).map(r => { const o = r.open; return Object.assign(r, { open: () => !!o() || reach(r.area) }); });
}
/* how much of the main story is done (the title screen) */
function storyProgress() {
  const main = QUESTS.filter(q => !q.side && !q.daily && !q.career && CHAPTERS.includes(chapterOfQuest(q)));
  return { done: main.filter(q => qDone(q.id)).length, total: main.length };
}

/* ---- chapterCheck(): the registry is consistent (tests/registry_check.py) ---- */
const CH_QPFX_ANY = ['qf', 'qc_', 'dly', 'g:'];
function chapterCheck() {
  const P = [], ok = (c, m) => { if (!c) P.push(m); };
  const pair = v => Array.isArray(v) && typeof v[0] === 'string' && v[0].trim() && typeof v[1] === 'string';
  ok(CHAPTERS.length, 'no chapters defined');
  ok(CHAPTERS.some(c => c.areas.includes(WORLD_START)), `no chapter holds the start area ${WORLD_START}`);
  const owner = {};
  for (const c of CHAPTERS) {
    const t = `chapter ${c.id}`;
    ok(typeof c.n === 'number', `${t}: n is not a number`); ok(c.name && c.sub, `${t}: name/sub missing`);
    ok(typeof c.unlock === 'function', `${t}: unlock is not a function`);
    ok(c.areas.length, `${t}: no areas`); ok(c.areas.includes(c.hub), `${t}: hub ${c.hub} is not one of its areas`);
    for (const a of c.areas) { ok(MAPS[a], `${t}: area ${a} does not exist`); ok(!owner[a], `${t}: area ${a} is also in ${owner[a]}`); owner[a] = c.id; }
    for (const [a, l] of Object.entries(c.local)) {
      ok(c.areas.includes(a), `${t}: local.${a} is not one of its areas`);
      if (l.greeter) { ok(NPC[l.greeter], `${t}: local.${a} greeter ${l.greeter} is not a person`); ok(pair(l.morning), `${t}: local.${a} has a greeter but no morning line`); }
      if (l.book) ok(l.book.name, `${t}: local.${a}.book has no name`);
      if (l.map) ok(l.map.tr && l.map.en, `${t}: local.${a}.map needs tr and en`);
    }
    ok(NPC[c.greeter], `${t}: greeter ${c.greeter} is not a person`); ok(pair(c.morning), `${t}: morning line missing`);
    ok(c.trainer && NPC[c.trainer.npc] && c.trainer.place, `${t}: trainer missing or not a person`);
    ok(c.doneText && typeof chText(c.doneText) === 'string', `${t}: doneText missing`);
    if (c.restLine) ok(pair(c.restLine), `${t}: restLine is not [tr, en]`);
    if (c.stonegate) ok(pair(c.stonegate), `${t}: stonegate is not [tr, en]`);
    for (const id of chFinales(c)) ok(QMAP[id] && chapterOfQuest(QMAP[id]) === c, `${t}: finale ${id} is not one of its quests`);
    for (const id of Object.keys(c.friendGate || {})) ok(QMAP[id] && chapterOfQuest(QMAP[id]) === c, `${t}: friendGate ${id} is not one of its quests`);
    const a = c.cards.arrive, e = c.cards.end;
    if (a) ok([].concat(chText(a.p) || []).filter(s => typeof s === 'string' && s.trim()).length, `${t}: arrive card has no text`);
    if (e) ok(['lead', 'h2', 'p'].every(k => typeof chText(e[k]) === 'string' && chText(e[k]).trim()), `${t}: end card needs lead, h2 and p`);
    if (chFinales(c).length) ok(e, `${t}: has a finale but no end card`);
  }
  for (const id of Object.keys(MAPS)) if (!MAPS[id].stub && !MAPS[id].parent) ok(owner[id], `area ${id} is in no chapter`);
  for (const q of QUESTS) {
    const c = chapterOfQuest(q); if (!c) continue;
    const pf = [].concat(c.quests.prefix || []);
    ok(!pf.length || pf.some(p => q.id.startsWith(p)) || CH_QPFX_ANY.some(p => q.id.startsWith(p)), `quest ${q.id} (${areaOf(q)}) does not match chapter ${c.id}'s prefix ${pf.join('/')}`);
  }
  return P;
}
