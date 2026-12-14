/* ================= story engine: makes the chapter files (story_*.js) live. Loaded after them.
   - tokens ({ad} {abi} {oğlum} {nereden} …) filled into the data itself, refilled when name/gender/home/career change
   - teaching: only the people listed for a piece teach it, with their own hook line; nothing before a quest is offered;
     otherwise they point you to who can help, or give a word from their own trade
   - quick reactions: a pool per NPC, one moment a day, news once; a miss still teaches; beginners see the English
   - per-character busy / bye / gate / meet lines, and register + what they know about Nermin in the AI prompt ================= */
const CAREER_TR = { ent: 'girişimciyim', mus: 'müzisyenim', chef: 'aşçıyım' };
const CAREER_EN = { ent: 'an entrepreneur', mus: 'a musician', chef: 'a cook' }; /* {job}: the English gloss of {mesleğim} */
const trUpper = c => c === 'i' ? 'İ' : c === 'ı' ? 'I' : c.toUpperCase();
function storyTok(s, extra) {
  if (typeof s !== 'string' || s.indexOf('{') < 0) return s;
  const g = game(), f = g.gender, name = String(g.name || '').trim(), from = String(g.from || '').trim(), x = extra || {};
  const atStart = (str, i) => i === 0 || /[.!?…]\s*$/.test(str.slice(0, i));
  let out = s;
  if (!name) out = out.replace(/(^|[\s,]+)\{ad\}(?=[\s,.!?…]|$)/g, '');
  out = out.replace(/\{([^}]+)\}/g, (m, k, i, str) => {
    let v;
    if (k === 'ad') v = name;
    else if (k === 'ad-bh') v = name ? `${name}${f === 'f' ? ' Hanım' : f === 'm' ? ' Bey' : ''}` : (f === 'f' ? 'Hanımefendi' : f === 'm' ? 'Beyefendi' : 'efendim');
    else if (k === 'nereden') v = from ? fromAbl(from) : 'çok uzaktan';
    else if (k === 'memleket') v = from || 'memleketin';
    else if (k === 'abi') v = f === 'f' ? 'abla' : f === 'm' ? 'abi' : 'canım';
    else if (k === 'bro') v = f === 'f' ? 'sis' : f === 'm' ? 'bro' : 'friend'; // English gloss of {abi}
    else if (k === 'oğlum') v = f === 'f' ? 'kızım' : f === 'm' ? 'oğlum' : 'evladım';
    else if (k === 'mesleğim') v = CAREER_TR[g.career] || CAREER_TR.ent;
    else if (k === 'job') v = CAREER_EN[g.career] || CAREER_EN.ent;
    else if (k in x) v = x[k];
    else return m; // {kim} {nerede} outside their line, or not a token at all (JSON in prompts): leave it
    return v && atStart(str, i) ? trUpper(v[0]) + v.slice(1) : v;
  });
  return out.replace(/^\s*,\s*/, '').replace(/\s+([,.!?…])/g, '$1').replace(/,\s*([.!?…])/g, '$1').replace(/ {2,}/g, ' ');
}
const fillDeep = v => typeof v === 'string' ? storyTok(v) : Array.isArray(v) ? v.map(fillDeep) : v && typeof v === 'object' && v.constructor === Object ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, fillDeep(w)])) : v;

/* every string with a token, recorded once with where it lives, so refilling is cheap and never loses the original */
const TOKSLOTS = [];
function tokScan(obj, seen) {
  if (!obj || typeof obj !== 'object' || seen.has(obj)) return; seen.add(obj);
  for (const k of Object.keys(obj)) {
    const d = Object.getOwnPropertyDescriptor(obj, k); if (!d) continue;
    if (d.get) { if (d.configurable) { const get = d.get; Object.defineProperty(obj, k, { configurable: true, enumerable: d.enumerable, get: () => fillDeep(get()) }); } continue; }
    const v = d.value;
    if (typeof v === 'string') { if (/\{(ad|ad-bh|nereden|memleket|abi|oğlum|mesleğim|bro|job)\}/.test(v)) TOKSLOTS.push([obj, k, v]); }
    else if (v && typeof v === 'object' && typeof v !== 'function') tokScan(v, seen);
  }
}
{
  const seen = new Set(), roots = [QUESTS, NPCS, ENC, ENCPOOL, PIECES, TRADE, VLINES, NPCX, TEACH, NUDGE, AMB, REST, IDIOMS, STORY, MYCHATS];
  for (const name of ['BOSS2', 'DAILY', 'K3CARD', 'K3AMB', 'LIM_CARDS', 'LIM_AMB', 'LIM_NUDGE_OPEN', 'CATSAY', 'CAT_LINES', 'RIDE', 'LNPCS', 'KNPCS', 'VNPCS', 'CAREER_Q4', 'DISTRICTS']) { try { const v = eval(name); if (v) roots.push(v); } catch (e) {} }
  for (const r of roots) tokScan(r, seen);
}
let TOKKEY = null;
function storyFill(force) {
  let g; try { g = game(); } catch (e) { return; }
  const key = [g.name, g.from, g.gender, g.career, g.hiName].join('|'); if (!force && key === TOKKEY) return; TOKKEY = key;
  for (const [o, k, raw] of TOKSLOTS) o[k] = storyTok(raw);
  /* only for saves from the old name card (a name the game didn't hear from Ayşe): she asks again, once, to hear it in Turkish.
     Everyone else meets her in game18.js helloInit, and nothing is ever asked twice. */
  const q1 = QMAP.q1; if (q1) { q1._open = q1._open || q1.open; q1.open = g.name && !g.hiName ? ['Hoş geldin, evladım! Ben Ayşe. Şimdi bir de Türkçe söyle: Adın ne? Nerelisin?', 'Welcome, dear! I’m Ayşe. Now tell me in Turkish: what’s your name? Where are you from?'] : q1._open; }
}
hooks.on('hud:before', () => storyFill(), { order: -10, id: 'story:fill' }); // cheap: refills only when who-you-are changed
hooks.on('identity', () => storyFill(true), { id: 'story:fill' });

/* ---- per-character lines ---- */
const vline = (n, key, fb) => (n && VLINES[n.id] && VLINES[n.id][key]) || (VLINES._default && VLINES._default[key]) || fb;
hooks.on('npcPrompt', (P, n) => { P.role.push(npcxPrompt(n)); return P; }, { id: 'story:npcx' });
function npcxPrompt(n) {
  const x = n && NPCX[n.id]; if (!x) return '';
  const reg = x.reg === 'siz' ? 'Address the learner formally with "siz" at all times.' : x.reg === 'sen' ? 'Address the learner informally with "sen".' : 'Start with "siz"; switch to "sen" once you are friendly.';
  return ` ${reg}${x.knows ? ` About Nermin (the learner's late grandmother) you know only this: ${x.knows} Don't invent other facts about her.` : ''}`;
}

/* ---- quick reactions: a pool per NPC, one moment per local day, no repeats until used up, news (once) first ---- */
const sHash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const dayNum = () => Math.floor((Date.parse(dkey()) || Date.now()) / 864e5);
function encToday(id) {
  const pool = ENCPOOL[id]; if (!pool || !pool.length) return null;
  const g = game(), today = dkey(), P = g.encPick || (g.encPick = {}), U = g.encUsed || (g.encUsed = {}), Dn = g.encDone || (g.encDone = {});
  let c = P[id];
  if (!c || c.d !== today || !pool[c.i]) {
    const live = pool.map((_, i) => i).filter(i => (!pool[i].after || qDone(pool[i].after)) && (!pool[i].until || !qDone(pool[i].until)) && !(pool[i].once && Dn[id + ':' + i]));
    if (!live.length) return null;
    const order = live.slice().sort((a, b) => sHash(id + a) - sHash(id + b));
    let used = (U[id] || []).filter(i => live.includes(i)), fresh = order.filter(i => !used.includes(i));
    if (!fresh.length) { used = []; fresh = order; }
    const i = fresh.find(k => pool[k].once) ?? fresh[(dayNum() + sHash(id)) % fresh.length];
    U[id] = [...used, i]; c = P[id] = { d: today, i };
  }
  const m = pool[c.i];
  if (m.once && g.enc[id] === today) Dn[id + ':' + c.i] = 1;
  /* [situation, line, options, tip, gloss (the phrase card's English), the line's English (shown to beginners)] */
  return fillDeep([m.sit, m.line[0], m.opts, m.tip || m.gloss, m.gloss, m.line[1]]);
}
for (const id of Object.keys(ENCPOOL)) Object.defineProperty(ENC, id, { configurable: true, enumerable: true, get: () => encToday(id) });
/* rotating ambient lines for Kadıköy (Limanlı has its own getters, wrapped above for tokens) */
if (typeof K3AMB !== 'undefined') for (const id of Object.keys(K3AMB)) Object.defineProperty(AMB, id, { configurable: true, enumerable: true, get: () => {
  const live = K3AMB[id].filter(a => !a.after || qDone(a.after)); const a = live[(dayNum() + sHash(id) + Math.floor(new Date().getHours() / 6)) % live.length] || K3AMB[id][0];
  return [storyTok(a.tr), storyTok(a.en)];
} });

/* village ambient lines carry a .pool of { tr, en, after?, time? }: rotate by day, prefer fresh progress lines and the time of day */
for (const id of Object.keys(AMB)) {
  const d = Object.getOwnPropertyDescriptor(AMB, id); if (!d || d.get || !d.value || !Array.isArray(d.value.pool) || !d.value.pool.length) continue;
  const base = d.value;
  Object.defineProperty(AMB, id, { configurable: true, enumerable: true, get: () => {
    const hr = new Date().getHours(), tod = hr < 12 ? 'morning' : hr >= 18 ? 'evening' : 'day';
    const live = base.pool.filter(a => (!a.after || qDone(a.after)) && (!a.time || a.time === tod));
    if (!live.length) return [storyTok(base[0]), storyTok(base[1])];
    const news = live.filter(a => a.after), pool = news.length && dayNum() % 2 === 0 ? news : live;
    const a = pool[(dayNum() + sHash(id) + Math.floor(hr / 6)) % pool.length]; return [storyTok(a.tr), storyTok(a.en)];
  } });
}

/* ---- teaching ---- */
function tradeNext(n) {
  const list = n && TRADE[n.id]; if (!list || !list.length) return null;
  const g = game(), D = g.tradeDay || (g.tradeDay = {}), I = g.tradeI || (g.tradeI = {});
  if (D[n.id] === dkey()) return null; // one word of the day per person
  const i = I[n.id] || 0; if (i >= list.length) return null;
  const t = list[i]; D[n.id] = dkey(); I[n.id] = i + 1; persistGame();
  const tr = storyTok(t.tr), en = storyTok(t.en); learnPhrases([[tr, en]]);
  return { trade: 1, tr, en, hook: t.hook ? fillDeep(t.hook) : null };
}
/* what a villager with nothing else for you teaches: a lesson piece for the quest you're on (PIECES), the older TEACH lists
   (teachLegacy, game10.js), or their word of the day. The `teach` hook goes first (road.js: the road's own pieces). */
function teachNext(n) {
  const ht = hooks.first('teach', n); if (ht) return ht;
  const o = objective(), q = o.q, g = game();
  if (!n || !q || o.done || o.gated || o.travel || !PIECES[q.id]) return PIECES[q && q.id] ? tradeNext(n) : (teachLegacy(n) || tradeNext(n));
  if (questState(q) !== 'open' || q.npc === n.id || q.side) return tradeNext(n); // never before the quest is offered; never by the person you'll say it to
  if (tier() >= 2 || g.imported) return tradeNext(n); // they know this already: a word from this person's life instead
  const P = PIECES[q.id], fits = p => !p.career || p.career === (g.career || 'ent'), have = [...taughtOf(q), ...P.map((p, k) => fits(p) ? -1 : k).filter(k => k >= 0)];
  const i = P.findIndex((p, k) => !have.includes(k) && (p.by || []).includes(n.id));
  if (i < 0) {
    const j = P.findIndex((p, k) => !have.includes(k)); const pt = g.pointed || (g.pointed = {});
    if (j >= 0 && pt[n.id + q.id] !== dkey()) { // send you to someone who can help — once a day per person
      const who = NPC[(P[j].by || [])[0]]; pt[n.id + q.id] = dkey(); persistGame();
      if (who) { const ln = vline(n, 'point', ['Onu {kim} bilir. Bir sor!', '{kim} would know. Go ask!']); return { point: 1, line: [storyTok(ln[0], { kim: who.name, nerede: '' }), storyTok(ln[1], { kim: who.name, nerede: who.where })], to: who.id }; }
    }
    return tradeNext(n);
  }
  g.taught = g.taught || {}; g.taught[q.id] = [...taughtOf(q), i]; persistGame();
  const p = P[i], tr = storyTok(p.tr), en = storyTok(p.en); learnPhrases([[tr, en]]);
  const total = P.filter(fits).length, k = taughtOf(q).filter(x => fits(P[x] || {})).length;
  return { tr, en, who: NPC[q.npc] ? NPC[q.npc].name : '', k, total, hook: p.hook && p.hook[n.id] ? fillDeep(p.hook[n.id]) : null };
}
dialog('teach', dlgTeach);
function dlgTeach(D) {
  if (D.kind !== 'teach') return '';
  const t = D.t, n = D.n, showEn = !!S.settings.showEn || tier() === 0;
  const speak = t.point ? t.line : t.hook; if (speak && !D.said) { D.said = 1; setTimeout(() => say(speak[0]), 60); }
  if (t.point) return `${dhead(n)}${line(t.line[0], t.line[1], showEn)}<div class="row end">${NPC[t.to] ? `<button class="btn alt" data-act="g-tgo" data-v="${t.to}">Yolu göster <small>Show me</small></button>` : ''}<button class="btn co" data-act="g-tnext">Devam ▶</button></div>`;
  const label = t.trade ? `<p class="tl">Günün kelimesi · ${esc(n.name)}’s word of the day</p>` : `<p class="tl">${esc(n.name)} teaches you</p>`;
  const foot = t.trade ? '' : `<p class="tn">For ${esc(t.who)} · piece ${t.k} of ${t.total}${t.k < t.total ? ` — others ${(MAPS[CURMAP] && MAPS[CURMAP].others) || 'in town'} know the rest` : ' — that’s all of them. Go try!'}</p>`;
  return `${dhead(n)}${t.hook ? line(t.hook[0], t.hook[1], showEn) : ''}${label}<div class="tcard"><b class="trl">${esc(t.tr)}</b><small>${esc(t.en)}</small>${spk(t.tr.replace(/___|…/g, ''))}</div>${foot}<div class="row end"><button class="btn co" data-act="g-tnext">Devam ▶</button></div>`;
}

/* ================= what the player produces grows (docs/GAME_DESIGN.md): word-level quest steps =================
   The q2 bakery (game18.js breadInit/breadLocal) made general. A quest with `steps` (story.js) runs, for a beginner
   (tier 0–1, not imported), as a few short beats: the NPC asks so the target is obvious, you answer with a word or a
   chunk (chips at the quest's stage), and they answer in a full sentence that models the next stage.
   Checked right here, with or without the AI: a step passes when your line holds one of its `ok` words, so a longer
   correct line counts too (and one line may cover several steps). A line that matches nothing still goes to the AI
   when there is one (it judges q.success); offline, the NPC re-asks. Tier ≥ 2 and imported players keep the open talk. */
const begOn = () => tier() < 2 && !game().imported;
const begNorm = s => ' ' + E.loose(lowTr(s)).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const BEG_NUM = / (bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yirmi|[0-9]+) /;
/* an `ok` entry is a word or a few words, matched at a word start (so suffixes count: çay → çayı, Nermin → Nermin’i);
   a trailing $ wants the whole word (su$ is not sucuk), and #num is any number */
const begHit = (list, t) => (list || []).some(w => {
  if (w === '#num') return BEG_NUM.test(t);
  const whole = /\$$/.test(w), k = begNorm(w.replace(/\$$/, '')).trim();
  return !!k && t.includes(' ' + k + (whole ? ' ' : ''));
});
const begNo = (st, t) => Object.keys((st && st.no) || {}).find(k => begHit([k], t));
function begChips(D) {
  const st = D.q.steps[D.beg.i], used = D.beg.used || [];
  return shuffle((st.chips || []).filter(c => !used.some(k => begHit([k], begNorm(c[0])))).map(([tr, en]) => ({ tr: storyTok(tr), en: storyTok(en) })));
}
function begInit(D) {
  if (!D || !D.q || !D.q.steps || D.q.daily || !begOn()) return false;
  D.beg = { i: 0, used: [] }; D.opts = begChips(D);
  if (tier() === 0 || game().start === 'new') { D.ideas = 1; D.enT = 1; } // day-one players see the word chips and the English; tier 1 has them behind Hint
  return true;
}
function begLocal(D, text) {
  if (!D || D.kind !== 'quest' || !D.beg || D.busy || !text || !D.q.steps || qDone(D.q.id)) return false;
  const st = D.q.steps[D.beg.i], t = begNorm(text);
  return begHit(st.ok, t) || !!begNo(st, t) || D.opts.some(o => E.loose(o.tr) === E.loose(text)) || !SAMPLE || aiOff(D);
}
async function begTurn(text) {
  const D = DLG, q = D.q, steps = q.steps, t = begNorm(text), copied = tappedLine(D, text);
  D.showLog = 0; D.msgs.push({ who: 'me', tr: text, copied }); D.draft = ''; D.opts = []; D.busy = true; D.err = ''; D.errOut = 0; dlgRender(); sfx('send');
  const tok = D.tok = (D.tok || 0) + 1, hinted = !!D.hintNow; D.hintNow = 0; game().stats.talk++;
  await wait(450); if (D.tok !== tok || DLG !== D) return;
  const last = D.msgs[D.msgs.length - 1], st = steps[D.beg.i], n = t.trim().split(' ').length;
  const npc = ln => { const tr = storyTok(ln[0]), en = storyTok(ln[1]); D.msgs.push({ who: 'npc', tr, en }); D.busy = false; dlgRender(); sfx('reply'); if (S.settings.auto) say(tr); };
  if (begHit(st.ok, t)) {
    let j = D.beg.i + 1; while (j < steps.length && begHit(steps[j].ok, t)) j++; // one line may answer the next steps too
    last.score = copied ? 1 : n >= 3 ? 3 : 2; last.hinted = hinted; last.xp = (hinted ? { 3: 3, 2: 2, 1: 1 } : { 3: 8, 2: 5, 1: 2 })[last.score]; addXP(last.xp);
    if (!copied) last.ok = n === 1 ? 'Kendi kelimenle söyledin! · You said it in your own words!' : 'Understood, and in more than one word. Nice!';
    if (j >= steps.length) { D.grade = last.score >= 3 ? 'great' : 'good'; return questWin(q.win); }
    D.beg.i = j; D.beg.used = []; D.opts = begChips(D); return npc(steps[j - 1].then || q.nudge);
  }
  /* a chip that's wrong here, or (offline) anything else: they react kindly and ask again, a little more plainly */
  const k = begNo(st, t); if (k) D.beg.used.push(k);
  D.hint = 0; D.opts = begChips(D); npc(k ? st.no[k] : st.miss || q.nudge);
}
/* a beginner's line in a quest with steps is checked here (before Ayşe's first talk and the bakery, game18.js) */
const BEGT = new WeakSet(); /* the turns begTurn took, so npcTurn:after leaves their chips alone */
hooks.on('npcTurn', (D, text) => { if (!begLocal(D, text)) return; const r = begTurn(text); BEGT.add(r); return r; }, { order: -20, id: 'story:beg' });
hooks.on('npcTurn:after', (D, r) => {
  /* the AI answered a beginner's line: keep their word chips for this step rather than the AI's sentence ideas */
  if (D && D.beg && r && r.then && !BEGT.has(r)) r.then(() => { if (DLG === D && D.kind === 'quest' && !D.ended && !D.busy) { D.opts = begChips(D); dlgRender(); } });
}, { id: 'story:beg' });
hooks.on('openNpc', n => {
  /* a react quest (q2b) with steps: a beginner answers in a word instead of picking a formula */
  const q = !DLG && n && !n.cat && !n.desk && !needsMeet(n) ? QUESTS.find(x => x.npc === n.id && x.react && x.steps && questState(x) === 'open') : null;
  if (q && begOn() && !QUESTS.find(x => x.giver === n.id && questState(x) === 'give') && !(objective().travel && objective().npc === n.id)) {
    W.pl.path = []; W.pl.pend = null; const a = q.steps[0].ask || q.open;
    DLG = { kind: 'quest', n, q, msgs: [{ who: 'npc', tr: storyTok(a[0]), en: storyTok(a[1]) }], opts: [], draft: '' }; begInit(DLG);
    sfx('talk'); dlgRender(); if (S.settings.auto) say(DLG.msgs[0].tr); return true;
  }
}, { order: -10, id: 'story:beg' });
hooks.on('npcOpened', () => { const D = DLG; if (D && D.kind === 'quest' && D.q && D.q.steps && !D.beg && begInit(D)) dlgRender(); }, { order: -10, id: 'story:beg' });

