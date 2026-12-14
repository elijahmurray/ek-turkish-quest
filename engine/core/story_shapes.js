/* ================= story layer: the data shapes the chapter files (story_village.js, story_limanli.js,
   story_istanbul.js) fill in, and the checker they run. Canon: docs/STORY_BIBLE.md. Engine reads these in game18/story code.

   Chapter files may ALSO patch existing data in place when the shape is unchanged, e.g.
     Object.assign(QMAP.q2, { give: [...], accept: [...], opts: [...], win: [...], learn: [...] });
     Object.assign(NPC.mehmet, { role: '…', sub: '…' });   AMB.mehmet = [...];   MYCHATS.mehmet = [...];
   Never redeclare a top-level name (everything lives in one block scope). Only touch your own chapter's ids.

   New shapes (all keyed by quest id or NPC id):

   PIECES[qid] = [ { tr, en, by: ['hasan', 'ayse'], hook: { hasan: [tr, en], ayse: [tr, en] } }, … ]
     The lines the PLAYER will say in quest qid, taught one per visit. Only NPCs in `by` may teach a piece, each with a
     ≤8-word hook in their own voice that says why they're telling you ("Ben balıkçıyım. Sen? Şöyle de:").
     Never the NPC's own lines. Use tokens instead of ___ (see TOKENS).
   TRADE[npcId] = [ { tr, en, hook: [tr, en] }, … ]
     Words of the day from that NPC's own life/trade (Mehmet: taze, Tanesi on lira). Given when no piece fits them.
   VLINES[npcId] = { help?: [tr, en], bye: [tr, en], gate: [tr, en], meet: [tr, en], point: [tr, en], busy?: [tr, en] }
     Per-character versions of the shared lines: goodbye (also the kind wrap-up when a talk hits its turn cap), level gate,
     the first-talk greeting, and "point": what they say to send you to whoever can help (may use {kim} = that person's
     name, {nerede} = where). "help": the warm lead-in when you answer in English or get stuck, followed by the line to
     say, e.g. ['Türkçe söyle bakalım… şöyle de:', 'Say it in Turkish… try this:'] → … «Bir çay, lütfen.» (game.js
     helpLine; falls back to VLINES._default.help). "busy" is legacy (the old out-of-patience line) and no longer shown.
   ENCPOOL[npcId] = [ { sit: 'English situation', line: [tr, en], opts: [right, wrong1, wrong2], gloss: 'English of right',
                         tip: 'one-line tip', once: 1?, after: 'q3'? }, … ]   ≥4 moments; picked one per day, no repeats.
     Distractors must be real formulas that are WRONG here (bible §7 formula canon).
   NPCX[npcId] = { reg: 'sen' | 'siz' | 'siz→sen', knows: 'what they know about Nermin, one line' }   (goes into the AI prompt)

   QUEST STEPS (on a quest, for beginners: tier 0–1, not imported; engine in story_engine.js, docs/GAME_DESIGN.md stages)
     q.stage = 1 | 2 | 3 | 4     what the player produces: 1 a word · 2 word + suffix or number · 3 a fixed phrase · 4 a short sentence
     q.steps = [ { ask?: [tr, en],              step 0 only, and only on a react quest (q2b); otherwise q.open is the first ask
                   ok: ['çay', 'su$', '#num'],  a line passes when it holds one of these (at a word start, so suffixes and
                                                longer answers count; $ = whole word; #num = any number)
                   chips: [[tr, en], …],        reply ideas at the quest's stage (shown at once on tier 0, behind Hint on tier 1)
                   no?: { kahve: [tr, en] },    a wrong-but-reasonable word and the NPC's kind re-ask
                   miss?: [tr, en],             the re-ask when nothing matched (offline; falls back to q.nudge)
                   then: [tr, en] }, … ]        the NPC's full-sentence answer + the next step's ask (not on the last step: q.win)
     Keep q.success in step with it: say what the bare word / chunk is, so the AI accepts it too.

   TOKENS (filled at render and before speech): {ad} {ad-bh} {nereden} {memleket} {abi} {oğlum} {mesleğim}; in VLINES.point
   also {kim} {nerede}. Unknown gender: {abi}→canım, {oğlum}→evladım. No name: {ad} and the space/comma before it vanish. */
const PIECES = {}, TRADE = {}, VLINES = {}, ENCPOOL = {}, NPCX = {};
const STORY_TOKENS = ['ad', 'ad-bh', 'nereden', 'memleket', 'abi', 'oğlum', 'mesleğim', 'kim', 'nerede', 'bro', 'job'];

/* checkers: one validator per item (each returns a list of problems, empty = fine), and storyCheck() over all the authored data.
   Generated content (stages G2/G3) runs through the same validators. Writers: run storyCheck() in the browser via the test hook. */
const isPair = p => Array.isArray(p) && p.length >= 2 && typeof p[0] === 'string' && typeof p[1] === 'string' && !!p[0].trim() && !!p[1].trim();
/* a spoken line: tokens only from STORY_TOKENS, no ___ blanks */
function checkTokens(s, where) {
  const out = [];
  for (const m of String(s).matchAll(/\{([^}]+)\}/g)) if (!STORY_TOKENS.includes(m[1])) out.push(`${where}: unknown token {${m[1]}}`);
  if (/___/.test(s)) out.push(`${where}: uses ___ (use a token)`);
  return out;
}
/* PIECES[qid]: the lesson pieces for a quest */
function checkPiece(qid, list) {
  const out = [];
  if (!QMAP[qid]) out.push(`PIECES.${qid}: no such quest`);
  (list || []).forEach((p, i) => {
    const w = `PIECES.${qid}[${i}]`;
    if (!p || typeof p.tr !== 'string' || typeof p.en !== 'string') { out.push(`${w}: needs tr and en`); return; }
    out.push(...checkTokens(p.tr, w));
    if (!Array.isArray(p.by) || !p.by.length) out.push(`${w}: needs by: [npc ids]`);
    for (const id of p.by || []) { if (!NPC[id]) out.push(`${w}: unknown NPC ${id}`); if (!p.hook || !isPair(p.hook[id])) out.push(`${w}: no hook for ${id}`); else out.push(...checkTokens(p.hook[id][0], `${w}.hook.${id}`)); }
    if (QMAP[qid] && QMAP[qid].npc && (p.by || []).includes(QMAP[qid].npc)) out.push(`${w}: ${QMAP[qid].npc} is who you say it TO — they can't teach it`);
  });
  return out;
}
/* VLINES[id]: a person's voice lines */
function checkVline(id, v) {
  const out = [];
  if (!NPC[id]) out.push(`VLINES.${id}: unknown NPC`);
  for (const [k, p] of Object.entries(v || {})) { if (!['busy', 'bye', 'gate', 'meet', 'point', 'help'].includes(k)) out.push(`VLINES.${id}.${k}: unknown key`); else if (!isPair(p)) out.push(`VLINES.${id}.${k}: must be [tr, en]`); else out.push(...checkTokens(p[0], `VLINES.${id}.${k}`)); }
  return out;
}
/* ENCPOOL[id]: a person's quick-reaction moments (≥4) */
function checkEnc(id, list) {
  const out = [];
  if (!NPC[id]) out.push(`ENCPOOL.${id}: unknown NPC`);
  if ((list || []).length < 4) out.push(`ENCPOOL.${id}: needs ≥4 moments (has ${(list || []).length})`);
  (list || []).forEach((m, i) => { const w = `ENCPOOL.${id}[${i}]`; if (!m || !m.sit || !isPair(m.line) || !Array.isArray(m.opts) || m.opts.length !== 3 || !m.gloss) out.push(`${w}: needs sit, line [tr,en], opts [right, wrong, wrong], gloss`); else { out.push(...checkTokens(m.line[0], w)); if (new Set(m.opts).size !== 3) out.push(`${w}: duplicate options`); } if (m && m.after && !QMAP[m.after]) out.push(`${w}: after ${m.after} is not a quest`); if (m && m.until && !QMAP[m.until]) out.push(`${w}: until ${m.until} is not a quest`); });
  return out;
}
/* a quest's (or a daily request's) static lines: tokens only from the list, no stray slashes like "kızım/oğlum" */
function checkQuest(q) {
  const out = [];
  if (!q || !q.id) return ['a quest without an id'];
  for (const k of ['give', 'accept', 'open', 'win']) { const v = q[k]; if (isPair(v)) { out.push(...checkTokens(v[0], `${q.id}.${k}`)); if (/\w\/\w/.test(v[0])) out.push(`${q.id}.${k}: slash in a spoken line`); } }
  return out;
}
function storyCheck() {
  const out = [];
  for (const [qid, list] of Object.entries(PIECES)) out.push(...checkPiece(qid, list));
  for (const [id, list] of Object.entries(TRADE)) { if (!NPC[id]) out.push(`TRADE.${id}: unknown NPC`); (list || []).forEach((t, i) => { if (!t || !t.tr || !t.en) out.push(`TRADE.${id}[${i}]: needs tr, en`); if (t && t.hook && !isPair(t.hook)) out.push(`TRADE.${id}[${i}]: hook must be [tr, en]`); }); }
  for (const [id, v] of Object.entries(VLINES)) out.push(...checkVline(id, v));
  for (const [id, list] of Object.entries(ENCPOOL)) out.push(...checkEnc(id, list));
  for (const [id, x] of Object.entries(NPCX)) { if (!NPC[id]) out.push(`NPCX.${id}: unknown NPC`); if (!x || !['sen', 'siz', 'siz→sen'].includes(x.reg)) out.push(`NPCX.${id}: reg must be sen | siz | siz→sen`); }
  for (const q of QUESTS) out.push(...checkQuest(q));
  return out;
}

/* ================= the book's data (filled by the pack: chapters/<id>/pages.js and story/book.js): the pages, the say-it-yourself
   moments, quest reasons, the second letter, the epilogue. Nazar's canon: games/nazar-tr/docs/STORY_BIBLE.md · craft:
   games/nazar-tr/docs/STORY_DESIGN_RESEARCH.md. Engine that reads this: book.js. Tokens as above.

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

/* Extra field on a page (optional for the engine): found: [tr, en] — the keeper's one hand-off line, ≤ 90 characters,
   saying where they found it after the storm. Where a page is a MOMENTS gift (q3, l6, k9), hand it over after the moment.
   The pages tell Nermin's life in order: village = childhood, summers and the day she left at nineteen; Limanlı = the
   night and the ferry; Kadıköy = arriving, teaching, Selim, fifty years of the market, the sofra. LETTER2 comes after. */

