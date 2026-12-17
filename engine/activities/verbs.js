/* ================= verbs and adjectives: their own collection, always practised in sentences (docs/VERBS_ADJECTIVES_DESIGN.md,
   Option B "Rica", with Option C's "Cümle kur" as the review path) =================
   A pack calls defineVerbs({ verbs, adjs, topics }) from its pack.freq slot (Nazar: games/nazar-tr/words/verbs.js), after its
   everyday words, so every noun is in WDX. The rules (the design's "rules every option follows"):
   - a verb is never met as an infinitive: every line is a sentence built by the language engine (E.frame / E.vform, lang/core.js);
   - its object is a noun the player owns (vObjects), so a verb's review is also a review of that noun;
   - which forms you can say comes from your Ek stones (E.VFORMS[f].rule: iyor, past, future, abil; a dat / abl / loc verb needs the
     cases stone, a specific object "Ekmeği" the accusative one);
   - an adjective always comes with a noun (soğuk ayran), in pairs of opposites.
   Collections: verbs and adjectives are their own (g.verbs, g.adjs), with their own goals; they never count toward an area's words.
   Cards: v:<root> and a:<adjective> (unitOf in app.js asks vUnit), so training and the due list pick them up like z: cards.
   Save: g.verbs[root] = { t, src, n: the noun it was first used with }, g.adjs[adj] = { t, src, n }, actState('verbs').used[form] = n. */
const VERB = {}, VLIST = [], ADJ = {}, APAIRS = [];
function defineVerbs(d) {
  for (const [w, en, c, objs, topics, o = {}] of d.verbs || []) {
    if (VERB[w]) throw new Error(`verb "${w}" is already defined`);
    const [base, ing, past] = String(en).split('|'), known = E.findRoot(w, 'verb') || {};
    const root = { w, en: base, kind: 'verb', soft: !!(o.soft || known.soft), yi: o.yi || known.yi };
    const v = { id: w, root, base, ing, past, c, objs: String(objs || '').split(/\s+/).filter(Boolean), topics: topics ? topics.split(',') : [], stat: !!o.stat, prep: o.prep || '' };
    v.specific = new Set(o.specific === true ? v.objs : o.specific || []);
    VLIST.push(v); VERB[w] = v;
  }
  for (const [a, en, b, enb, topics, nouns] of d.adjs || []) {
    const t = topics ? topics.split(',') : [], ns = String(nouns || '').split(/\s+/).filter(Boolean);
    ADJ[a] = { id: a, en, opp: b, topics: t, nouns: ns }; ADJ[b] = { id: b, en: enb, opp: a, topics: t, nouns: ns }; APAIRS.push([a, b]);
  }
  for (const [tr, en] of Object.entries(d.frameEnglish || {})) if (WDX[tr]) WDX[tr].frameEnglish = en;
  for (const [tr, t] of Object.entries(d.topics || {})) { const w = WDX[tr]; if (w && !w.topics) w.topics = t.split(','); }
}
const verbOwned = id => !!(game().verbs || {})[id];
const adjOwned = id => !!(game().adjs || {})[id];
const verbsOwned = () => Object.keys(game().verbs || {}).filter(id => VERB[id]);
const adjsOwned = () => Object.keys(game().adjs || {}).filter(id => ADJ[id]);

/* ---- what fits: verbs use only reviewed objects. Only adjectives expand by topic ---- */
const fitsTopic = (w, topics) => topics.length && (w.topics || []).some(t => topics.includes(t));
function fitNouns(x, owned) {
  const set = new Set(x.objs || x.nouns);
  if (!x.objs && x.topics.length) for (const w of WORDS) if (fitsTopic(w, x.topics)) set.add(w.tr);
  return [...set].filter(tr => WDX[tr] && (!owned || caught(tr)));
}
const vObjects = (v, owned = true) => fitNouns(v, owned);
const aNouns = (a, owned = true) => fitNouns(a, owned);
/* a verb you can use now: an object you own, and (for to / from / at) the cases stone */
const practiceObjects = v => vObjects(v).filter(t => !v.specific.has(t) || hasRune('accusative'));
const verbReady = v => (v.c === 'acc' || hasRune('cases')) && practiceObjects(v).length > 0;
/* a stable pick for today (training shows the same sentence for a card all day) */
function pickDay(list, salt) { if (!list.length) return null; let h = 0; for (const c of dkey() + salt) h = (h * 31 + c.charCodeAt(0)) >>> 0; return list[h % list.length]; }

/* ---- the forms: open when you own their stone; `say` ones are what you produce ---- */
const vFormOpen = f => !!(E.VFORMS && E.VFORMS[f]) && hasRune(E.VFORMS[f].rule); /* a language engine without frames: nothing opens */
const vSayForms = () => Object.keys(E.VFORMS || {}).filter(f => E.VFORMS[f].say && vFormOpen(f));
/* the forms row (the word card, the verb card): every form the player can produce, lit when its stone is owned */
const VFORM_LABEL = { aor1: ['söz', 'a promise'], iyor1: ['şimdi', 'now'], di1: ['geçmiş', 'past'], acak1: ['gelecek', 'future'], abilq: ['rica', 'asking'] };

/* ---- English for a frame (Turkish is E.frame) ---- */
const enNoun = w => w.culture ? w.tr : String(w.en).split(/[,(;]/)[0].trim();
function enObj(w, def) { const n = w.frameEnglish?.[0] || enNoun(w); if (!def && w.frameEnglish?.[1]) return w.frameEnglish[1]; if (def || w.culture) return (w.culture ? '' : 'the ') + n; return w.pl && w.ch !== 'M' ? (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n : n; } /* a mass noun (chain M) takes no article: I want tea */
function vEn(v, w, f, def) {
  const place = v.c !== 'acc', o = w ? ' ' + (place && v.prep ? v.prep + ' ' : '') + enObj(w, def || place) : '', b = v.base;
  return ({
    imp: `${b[0].toUpperCase()}${b.slice(1)}${o}!`, aor1: `I’ll ${b}${o}.`, aor2q: `Will you ${b}${o}?`,
    iyor1: v.stat ? `I ${b}${o}.` : `I’m ${v.ing}${o}.`, iyor2q: v.stat ? `Do you ${b}${o}?` : `Are you ${v.ing}${o}?`,
    di1: `I ${v.past}${o}.`, di2q: `Did you ${b}${o}?`, acak1: `I’m going to ${b}${o}.`, abilq: `Can I ${b}${o}?`,
  })[f] || '';
}
/* one sentence: { tr, en } — the verb v with the noun tr in form f; def: a specific object (accusative), only with its stone */
function vSent(v, tr, f, def, heard) {
  if (typeof v === 'string') v = VERB[v];
  const w = tr ? WDX[tr] : null, d = v.c === 'acc' && (v.specific.has(tr) || (!!def && (heard || hasRune('accusative')))); /* heard: a line someone says to you can use any grammar */
  return { tr: E.frame(v.root, w ? wroot(w) : null, v.c, f, d), en: vEn(v, w, f, d) };
}
/* an adjective on a noun: "soğuk ayran" (more endings come from the noun's own chain later) */
function aSent(a, tr) { if (typeof a === 'string') a = ADJ[a]; const w = WDX[tr]; return { tr: `${a.id} ${w.tr}`, en: `${a.en} ${enNoun(w)}` }; }

/* ---- the cards: v:<root>, a:<adjective>. The sentence changes with your nouns and stones; it stays put for a day. ---- */
function vUnit(id) {
  if (id.startsWith('v:')) {
    const v = VERB[id.slice(2)]; if (!v || (v.c !== 'acc' && !hasRune('cases'))) return null; /* to / from / at: not before the cases stone */
    const tr = pickDay(practiceObjects(v), id); if (!tr) return null;
    const fs = vSayForms().filter(f => !v.stat || !['acak1', 'abilq'].includes(f)), f = pickDay(fs.length > 1 ? fs.filter(x => x !== 'aor1') : fs, id + 'f') || 'aor1', s = vSent(v, tr, f, f === 'di1');
    return { id, rule: 'verb', kind: 'sent', tr: s.tr, en: s.en, why: `${v.root.w}- · to ${v.base}`, verb: v.id, obj: tr, form: f };
  }
  if (id.startsWith('a:')) {
    const a = ADJ[id.slice(2)]; if (!a) return null;
    const rec = (game().adjs || {})[a.id] || {}, ns = aNouns(a), tr = (WDX[rec.n] && caught(rec.n)) ? rec.n : pickDay(ns, id) || (WDX[rec.n] ? rec.n : a.nouns.find(t => WDX[t]));
    if (!tr) return null;
    const s = aSent(a, tr); return { id, rule: 'adj', kind: 'sent', tr: s.tr, en: s.en, why: `${a.id} ↔ ${a.opp} · ${a.en} ↔ ${ADJ[a.opp].en}`, adj: a.id, obj: tr };
  }
  return null;
}
/* catching: the first time a person's request (or a shop's question) uses it */
function catchVerb(id, src, noun, quiet) {
  const v = VERB[id], g = game(); if (!v || verbOwned(id)) return null;
  if (!v.objs.includes(noun)) noun = '';
  g.verbs = g.verbs || {}; g.verbs[id] = { t: Date.now(), src: src || '', n: noun || '' };
  const s = vSent(v, noun || vObjects(v)[0] || v.objs[0], 'aor1');
  addCustom('v:' + id, 'verb', { kind: 'sent', tr: s.tr, en: s.en });
  if (!quiet) { addXP(15); sfx('catch'); } persistGame();
  return v;
}
function catchAdj(id, src, noun) {
  const a = ADJ[id], g = game(); if (!a || adjOwned(id)) return null;
  g.adjs = g.adjs || {}; g.adjs[id] = { t: Date.now(), src: src || '', n: noun || '' };
  const s = aSent(a, noun || aNouns(a)[0] || a.nouns[0]);
  addCustom('a:' + id, 'adj', { kind: 'sent', tr: s.tr, en: s.en });
  addXP(15); persistGame(); sfx('catch');
  return a;
}
/* a form was said (a request, a Cümle kur round): counts toward "a verb in every tense you own" */
function verbUsed(f) { const a = actState('verbs'); a.used = a.used || {}; a.used[f] = (a.used[f] || 0) + 1; persistGame(); }
const TENSE_FORMS = ['iyor1', 'di1', 'acak1', 'abilq'];
function tenseProgress() { const own = TENSE_FORMS.filter(vFormOpen), used = (actPeek('verbs').used) || {}; return [own.filter(f => used[f]).length, Math.max(1, own.length)]; }

/* the checker (engine/tests/registry_check.py via activityCheck's resources, and verbCheck()) */
function verbCheck() {
  const out = [];
  for (const v of VLIST) {
    if (!['acc', 'dat', 'abl', 'loc'].includes(v.c)) out.push(`verb ${v.id}: case must be acc | dat | abl | loc`);
    if (!v.base || !v.ing || !v.past) out.push(`verb ${v.id}: English needs base|ing|past`);
    for (const t of v.objs) if (!WDX[t]) out.push(`verb ${v.id}: unknown noun ${t}`);
    if (fitNouns(v, false).length < 3) out.push(`verb ${v.id}: fewer than 3 nouns fit`);
    for (const f of Object.keys(E.VFORMS)) { const s = vSent(v, fitNouns(v, false)[0], f); if (!s.tr || !s.en || /undefined|NaN/.test(s.tr + s.en)) out.push(`verb ${v.id}: form ${f} is empty`); }
  }
  for (const [a, b] of APAIRS) {
    if (ADJ[a].opp !== b || ADJ[b].opp !== a) out.push(`adjective ${a}: its pair is broken`);
    for (const t of ADJ[a].nouns) if (!WDX[t]) out.push(`adjective ${a}/${b}: unknown noun ${t}`);
    if (fitNouns(ADJ[a], false).length < 3) out.push(`adjective ${a}/${b}: fewer than 3 nouns fit`);
  }
  return out;
}

/* ================= Rica: a favour. People ask you to do something with a verb; you answer with it (design Option B) =================
   defineRica({ id, npc, v, at?, place?, objs, once? | daily?, open?: () => bool, lead?, after?, thanks?, doAsk?, doForm?, doDone?, done? })
     npc asks:   lead? + "Bakkaldan ayran alır mısın?" (the place in -DAn, the object a noun you own from objs, the verb's aor2q)
     you answer: tiles "Tabii · ayran · alırım"  (the first time, the verb is caught: g.verbs, a v: card)
     at does:    doAsk ("Ne lazım?") → you build "Ayran alabilir miyim?" with the abil stone (doForm 'abilq'), else "Ayran, lütfen.";
                 doForm 'iyor1': "Hamsi pişiriyorum." with the iyor stone, else "Hamsi pişiririm." (tiles, or type it)
     npc again:  the report, the first time for each verb and then now and then: "Aldın mı?" → "Evet, ayranı aldım." (past + accusative
                 stones), "Ayran alıyor musun?" → "Evet, alıyorum." (iyor), else you hear "Aldın mı?" and say "Evet!"
   Without `at`, the request ends at your answer. once: offered until done; daily: one per person per day (it counts as a daily request).
   One errand at a time: g.rica = { id, v, o, step: 'do' | 'report', rep } (a save field). Every line is built by E.frame / E.vform. ================= */
const RICAS = [];
function defineRica(r) {
  if (!r || !r.id || !r.npc || !(r.v || r.adjs)) throw new Error('defineRica: needs id, npc and v (a verb) or adjs (an opposite pair)');
  if (RICAS.some(x => x.id === r.id)) throw new Error(`rica "${r.id}" is already defined`);
  RICAS.push(Object.assign({ objs: [] }, r));
}
const ricaById = id => RICAS.find(r => r.id === id) || null;
const lowFirst = s => s ? s[0].toLocaleLowerCase('tr') + s.slice(1) : s;
const capFirst = s => s ? s[0].toLocaleUpperCase('tr') + s.slice(1) : s;
/* the nouns this request could be about: its own list, owned, and fitting the verb */
function ricaObjs(r) {
  if (r.adjs) { const ok = r.adjs.every(a => ADJ[a]) ? new Set(aNouns(ADJ[r.adjs[0]], true)) : new Set(); return (r.objs.length ? r.objs : [...ok]).filter(t => WDX[t] && caught(t) && ok.has(t)); }
  const v = VERB[r.v]; if (!v) return []; const fit = new Set(vObjects(v, true)); return (r.objs.length ? r.objs : [...fit]).filter(t => WDX[t] && caught(t) && fit.has(t)); }
const ricaDone = r => { const a = actPeek('verbs'); return r.once ? !!(a.once || {})[r.id] : (a.day || {})[r.id] === dkey(); };
function ricaFor(id) {
  if (game().rica) return null;
  const cs = RICAS.filter(r => r.npc === id && NPC[id] && (!r.at || NPC[r.at]) && (r.adjs ? r.adjs.every(a => ADJ[a]) : VERB[r.v] && (VERB[r.v].c === 'acc' || hasRune('cases'))) && !ricaDone(r) && ricaObjs(r).length && (!r.open || r.open()));
  if (!cs.length) return null;
  const once = cs.find(r => r.once); if (once) return once;
  if (RICAS.some(r => r.npc === id && r.daily && (actPeek('verbs').day || {})[r.id] === dkey())) return null; /* one daily request per person per day */
  return pickDay(cs, id);
}
/* a person with no story business right now (the story always comes first) */
const ricaFree = n => !QUESTS.some(q => (q.giver === n.id && questState(q) === 'give') || (q.npc === n.id && ['open', 'gated'].includes(questState(q)))) && objective().npc !== n.id;
/* ---- the lines ---- */
function ricaAskLine(r, o) {
  if (r.adjs) { const [a, b] = r.adjs, w = WDX[o], q = `${w.tr} ${E.mI(w.tr)}`; return [`${capFirst(a)} ${q}, ${b} ${q}?`, `${capFirst(ADJ[a].en)} ${enNoun(w)} or ${ADJ[b].en} ${enNoun(w)}?`]; }
  const v = VERB[r.v], s = vSent(v, o, 'aor2q', r.def, true), pw = r.place && WDX[r.place];
  if (!pw) return [s.tr, s.en.replace(/^Will you/, 'Could you')];
  return [capFirst(E.ncase(wroot(pw), 'abl') + ' ' + lowFirst(s.tr)), s.en.replace(/^Will you/, 'Could you').replace(/\?$/, ` from the ${enNoun(pw)}?`)];
}
/* tiles: [words], the sentence they make, its English */
function ricaTiles(r, o, step) {
  if (r.adjs) { const w = WDX[o], [a, b] = r.adjs; return { adj: 1, words: [capFirst(a), capFirst(b), w.tr, 'lütfen'], need: 3, tr: `${capFirst(a)} ${w.tr}, lütfen.`, en: `${capFirst(ADJ[a].en)} or ${ADJ[b].en} ${enNoun(w)}, please: you choose.` }; }
  const v = VERB[r.v], w = WDX[o], obj = w.tr;
  if (step === 'ask') {
    const f = E.vform(v.root, 'aor1');
    if (r.def && !hasRune('accusative')) return { f: 'aor1', noObj: 1, words: ['Tabii', f], tr: `Tabii, ${f}.`, en: `Sure, I’ll ${v.base} it.` }; /* "Pencereyi açar mısın?" → "Tabii, açarım." until the accusative stone */
    const on = r.def ? E.ncase(wroot(w), 'acc', 1) : obj;
    return { f: 'aor1', words: ['Tabii', on, f], tr: `Tabii, ${on} ${f}.`, en: `Sure, ${vEn(v, w, 'aor1', r.def)}` };
  }
  if (step === 'do') {
    const want = r.doForm || 'abilq';
    if (want === 'abilq' && vFormOpen('abilq')) { const s = vSent(v, o, 'abilq'); return { f: 'abilq', words: lowFirst(s.tr).replace(/\?$/, '').split(' ').map((x, i) => i ? x : capFirst(x)), tr: s.tr, en: s.en }; }
    if (want === 'abilq') return { f: '', words: [capFirst(obj), 'lütfen'], tr: `${capFirst(obj)}, lütfen.`, en: `${capFirst(enObj(w))}, please.` };
    const f = vFormOpen(want) ? want : 'aor1', s = vSent(v, o, f); return { f, words: s.tr.replace(/[.?!]$/, '').split(' '), tr: s.tr, en: s.en };
  }
  /* the report */
  if (vFormOpen('di1')) { const def = hasRune('accusative'), f = E.vform(v.root, 'di1'), on = def ? E.ncase(wroot(w), v.c, 1) : ''; return { f: 'di1', words: ['Evet', ...(on ? [on] : []), f], tr: `Evet, ${on ? on + ' ' : ''}${f}.`, en: `Yes, I ${v.past}${on ? ' ' + (v.c !== 'acc' && v.prep ? v.prep + ' ' : '') + enObj(w, 1) : ' it'}.` }; }
  if (vFormOpen('iyor1')) { const f = E.vform(v.root, 'iyor1'); return { f: 'iyor1', words: ['Evet', f], tr: `Evet, ${f}.`, en: v.stat ? `Yes, I ${v.base} it.` : `Yes, I’m ${v.ing} it.` }; }
  return { f: '', words: ['Evet'], tr: 'Evet!', en: 'Yes!' };
}
function ricaReportAsk(r, o) {
  const v = VERB[r.v];
  if (!vFormOpen('di1') && vFormOpen('iyor1')) { const s = vSent(v, o, 'iyor2q'); return [s.tr, s.en]; }
  const s = vSent(v, null, 'di2q'); return [s.tr, s.en.replace(/\?$/, ' it?')];
}
/* the report: the first time for each verb, then about one time in three */
function ricaWantsReport(r, day = dkey()) { const rec = (game().verbs || {})[r.v] || {}; if (!rec.rep) return true; let h = 0; for (const c of day + r.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 3 === 0; }
/* ---- opening: your errand's next step with this person, else a request they have for you ---- */
function ricaOpen(n) {
  const g = game(), e = g.rica, r = e && ricaById(e.id);
  if (e && !r) { delete g.rica; persistGame(); }
  if (r && e.step === 'do' && r.at === n.id) return ricaShow(n, r, e.o, 'do');
  if (r && e.step === 'report' && r.npc === n.id) return ricaShow(n, r, e.o, 'report');
  const nr = !e && ricaFree(n) ? ricaFor(n.id) : null; if (!nr) return false;
  const objs = ricaObjs(nr), o = nr.once ? objs[0] : pickDay(objs, nr.id + 'o'); /* a one-off asks for its first noun you own (ayran, else another food) */
  return ricaShow(n, nr, o, 'ask');
}
function ricaShow(n, r, o, step) {
  const t = ricaTiles(r, o, step), line = step === 'ask' ? ricaAskLine(r, o) : step === 'do' ? (r.doAskEarly && !vFormOpen(r.doForm) ? r.doAskEarly : r.doAsk || ['Buyurun, ne lazım?', 'Here you are. What do you need?']) : ricaReportAsk(r, o);
  W.pl.path = []; W.pl.pend = null;
  DLG = { kind: 'rica', n, r, o, step, line, lead: step === 'ask' ? r.lead : null, t, order: shuffle(t.words.map((_, i) => i)), built: [], miss: 0, phase: 'build', draft: '' };
  if (step === 'ask' && r.v && !verbOwned(r.v)) DLG.newVerb = 1;
  sfx('talk'); dlgRender(); say(line[0], { who: n.id });
  return true;
}
function ricaTile(i) {
  const D = DLG; if (!D || D.kind !== 'rica' || D.phase !== 'build' || i == null || D.built.includes(i) || !D.t.words[i]) return;
  if (D.t.adj && D.built.length === 0 && i > 1) { D.miss++; sfx('no'); dlgRender(); return; } /* an adjective first: big or small? */
  if (D.t.adj && D.built.length === 1 && i < 2) { D.built[0] = i; sfx('select'); dlgRender(); return; } /* changed your mind */
  D.built.push(i); sfx('select');
  if (D.t.adj && D.built.length === 3) { const ok = D.built[1] === 2 && D.built[2] === 3; if (ok) D.choice = D.r.adjs[D.built[0]]; return ricaCheck(ok); }
  if (D.built.length === D.t.words.length) return ricaCheck(D.built.every((k, j) => k === j));
  dlgRender();
}
function ricaUndo() { const D = DLG; if (!D || D.kind !== 'rica' || D.phase !== 'build' || !D.built.length) return; D.built.pop(); sfx('nav'); dlgRender(); }
/* typed: the line passes when it holds the object (and, for a verb answer, the verb's stem) — kind, like the quest steps */
function ricaTyped(text) {
  const D = DLG; if (!D || D.kind !== 'rica' || D.phase !== 'build') return;
  const t = ' ' + E.loose(String(text || '')).replace(/[^a-z0-9 ]+/g, ' ') + ' '; if (!t.trim()) return;
  const has = w => t.includes(' ' + E.loose(w).slice(0, Math.max(2, Math.min(4, E.loose(w).length))));
  if (D.t.adj) { const a = D.r.adjs.find(x => t.includes(' ' + E.loose(x) + ' ')); if (a) D.choice = a; return ricaCheck(!!a && has(D.o), text); }
  const needObj = !D.t.noObj && (D.step !== 'report' || D.t.words.length > 2), needVerb = !!D.t.f;
  const vr = VERB[D.r.v].root;
  ricaCheck((!needObj || has(D.o)) && (!needVerb || has(vr.w) || (!!vr.yi && has(vr.yi))) && (D.t.words.length > 1 || /evet|tabii|aynen/.test(t)), text);
}
function ricaCheck(ok, typed) {
  const D = DLG, g = game(), r = D.r, v = VERB[r.v];
  if (!ok) { D.miss++; D.built = []; D.order = shuffle(D.order); sfx('no'); dlgRender(); return; }
  if (D.t.adj) D.t = Object.assign({}, D.t, { tr: `${capFirst(D.choice)} ${D.o}, lütfen.`, en: `${capFirst(ADJ[D.choice].en)} ${enNoun(WDX[D.o])}, please.` });
  D.phase = 'done'; D.said = typed && !D.miss ? String(typed).trim() : D.t.tr; D.xp = D.miss ? 4 : 8; addXP(D.xp);
  if (D.t.adj) {
    if (!adjOwned(D.choice)) { catchAdj(D.choice, 'rica:' + r.id, D.o); D.caught = 1; } else if (S.cards['a:' + D.choice]) record('a:' + D.choice, vUnit('a:' + D.choice), D.miss ? 'again' : 'good');
    if (S.cards['z:' + D.o]) record('z:' + D.o, zUnit('z:' + D.o), 'good');
    D.reply = (r.replies || {})[D.choice] || r.thanks || ['Buyurun!', 'Here you are!']; ricaFinish(D);
    persistGame(); sfx('ok'); dlgRender(); hud(); setTimeout(() => { if (DLG === D) say(D.reply[0], { who: r.npc }); }, 450); return;
  }
  if (D.newVerb) { catchVerb(r.v, 'rica:' + r.id, D.o); D.caught = 1; }
  if (D.t.f) verbUsed(D.t.f);
  if (metCard('v:' + r.v)) record('v:' + r.v, vUnit('v:' + r.v), D.miss ? 'again' : 'good');
  if (D.step === 'ask') {
    D.reply = r.thanks || ['Sağ ol!', 'Thank you!'];
    if (r.at) g.rica = { id: r.id, v: r.v, o: D.o, step: 'do', d: dkey() }; else ricaFinish(D);
  } else if (D.step === 'do') {
    D.reply = r.doDone || ['Buyurun!', 'Here you are!'];
    if (S.cards['z:' + D.o]) record('z:' + D.o, zUnit('z:' + D.o), D.miss ? 'again' : 'good'); /* a review of your own noun */
    if (ricaWantsReport(r)) g.rica.step = 'report'; else { D.skipRep = 1; ricaFinish(D); }
  } else { D.reply = r.done || ['Eline sağlık!', 'Thank you so much!']; ricaFinish(D); }
  persistGame(); sfx('ok'); dlgRender(); hud();
  setTimeout(() => { if (DLG === D) say(D.reply[0], { who: (D.step === 'do' ? NPC[r.at] : NPC[r.npc] || {}).id }); }, 450);
}
function ricaFinish(D) {
  const g = game(), r = D.r, a = actState('verbs');
  delete g.rica; addXP(20); D.xp += 20; bumpRel(r.npc, 2);
  const rec = r.v && (g.verbs || {})[r.v]; if (rec && !D.skipRep && D.step !== 'ask') rec.rep = (rec.rep || 0) + 1;
  if (r.once) { a.once = a.once || {}; a.once[r.id] = Date.now(); } else { a.day = a.day || {}; a.day[r.id] = dkey(); }
  if (r.daily) markDaily({ id: 'rica:' + r.id });
  a.n = (a.n || 0) + 1; D.finished = 1;
}
function dlgRica(D) {
  const n = D.n, r = D.r, v = VERB[r.v], showEn = !!S.settings.showEn || tier() === 0;
  const vtag = r.adjs ? `<div class="ri-verb"><span>${r.adjs.some(a => !adjOwned(a)) ? 'YENİ SIFAT · NEW ADJECTIVE' : 'SIFAT · ADJECTIVE'}</span><b>${esc(r.adjs[0])} ↔ ${esc(r.adjs[1])}</b><small>${esc(ADJ[r.adjs[0]].en)} ↔ ${esc(ADJ[r.adjs[1]].en)}</small></div>` : D.step === 'ask' ? `<div class="ri-verb"><span>${D.newVerb ? 'YENİ FİİL · NEW VERB' : 'FİİL · VERB'}</span><b>${esc(E.build(v.root, ['mak']).w)}</b><small>to ${esc(v.base)}</small></div>` : '';
  const head = `${dhead(n)}${D.lead ? line(D.lead[0], D.lead[1], showEn) : ''}${line(D.line[0], D.line[1], showEn)}`;
  if (D.phase === 'done') {
    const go = D.step === 'ask' && r.at && NPC[r.at] ? `<p class="ri-next">${esc(E.ncase({ w: NPC[r.at].name, kind: 'noun', proper: 1 }, 'dat').replace("'", '’'))} git<small>Go to ${esc(NPC[r.at].name)}${NPC[r.at].sub ? ' · ' + esc(NPC[r.at].sub) : ''}</small></p>` : '';
    return `${head}<div class="mo-said"><span>SEN</span><b>${esc(D.said)}</b>${spk(D.t.tr)}</div>${line(D.reply[0], D.reply[1], showEn)}${go}
      <div class="ri-rw"><span>+${D.xp} XP</span>${D.caught ? `<span>${r.adjs ? `Yeni sıfat: ${esc(D.choice)} ${esc(D.o)}` : `Yeni fiil: ${esc(E.build(v.root, ['mak']).w)}`}</span>` : ''}${D.finished ? '<span>Rica tamam · Favour done</span>' : ''}</div>
      <div class="row end"><button class="btn co" data-act="g-rica-ok">Devam ▶</button></div>`;
  }
  const built = D.built.map(k => D.t.words[k]);
  const fix = D.miss ? `<div class="mo-fix"><b>Şöyle de denir:</b><small>You can say it like this:</small><div class="mo-right"><b>${esc(D.t.tr)}</b>${spk(D.t.tr)}</div></div>` : '';
  return `${head}${vtag}<div class="mo-ask"><b>Sen ne dersin?</b><small>${esc(D.t.en)}</small></div>${fix}
    <div class="mo-built" aria-live="polite">${built.length ? built.map(w => `<span>${esc(w)}</span>`).join('') : '<i>…</i>'}</div>
    <div class="mo-tiles">${D.order.map((wi, k) => `<button data-act="g-rica-tile" data-i="${wi}" ${D.built.includes(wi) ? 'disabled' : ''}><i>${k + 1}</i>${esc(D.t.words[wi])}</button>`).join('')}</div>
    <div class="row mo-ctl"><button class="btn alt" data-act="g-rica-undo" ${D.built.length ? '' : 'disabled'} title="Backspace">Sil · Undo</button>${D.t.words.length > 1 ? `<div class="inrow ri-in"><input type="text" id="riIn" value="${esc(D.draft || '')}" placeholder="ya da yaz · or type it" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="send"><button class="send" data-act="g-rica-send" aria-label="Gönder · Send">${SEND}</button></div>` : ''}</div>`;
}
document.addEventListener('keydown', e => {
  const D = DLG; if (!D || D.kind !== 'rica') return;
  const inText = e.target && e.target.id === 'riIn';
  if (inText) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ricaTyped(e.target.value); } return; }
  if (D.phase === 'done') { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); closeDlg(); } return; }
  if (/^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#dlg .mo-tiles button')[+e.key - 1]; e.preventDefault(); e.stopPropagation(); if (b && !b.disabled) ricaTile(+b.dataset.i); return; }
  if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); ricaUndo(); }
}, true);
document.addEventListener('input', e => { if (e.target && e.target.id === 'riIn' && DLG && DLG.kind === 'rica') DLG.draft = e.target.value; });
hooks.on('openNpc', n => ricaOpen(n) || undefined, { order: 0, id: 'verbs:rica' });
/* the storybook's demo states */
function ricaDemo(step, opt = {}) {
  const r = ricaById(opt.id || 'bakkal') || RICAS[0]; if (!r || !(VERB[r.v] || r.adjs) || !E.VFORMS) return null; /* a pack with no requests */
  const o = opt.o || r.objs.find(t => WDX[t]) || 'ekmek', n = NPC[step === 'do' ? r.at : r.npc] || NPC[r.npc];
  const t = ricaTiles(r, o, step), line = step === 'ask' ? ricaAskLine(r, o) : step === 'do' ? (r.doAskEarly && !vFormOpen(r.doForm) ? r.doAskEarly : r.doAsk || ['Buyurun, ne lazım?', 'Here you are. What do you need?']) : ricaReportAsk(r, o);
  return Object.assign({ kind: 'rica', n, r, o, step, line, lead: step === 'ask' ? r.lead : null, t, order: t.words.map((_, i) => i).reverse(), built: [], miss: 0, phase: 'build', draft: '', newVerb: step === 'ask' && !!r.v }, opt.D || {});
}
const RICA_CSS = `
.dbox .ri-verb{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;margin:6px 0 2px}
.dbox .ri-verb>*{white-space:nowrap}
.dbox .ri-verb span{font-size:11px;font-weight:800;letter-spacing:.06em;color:#8a6e55}
.dbox .ri-verb b{font-size:16px;font-weight:800;color:#c8442c}
.dbox .ri-verb small{font-size:14px;font-weight:500;color:#735a44}
.dbox .ri-next{margin:6px 0 0;font-size:16px;font-weight:800;color:#3b2a20}
.dbox .ri-next small{display:block;font-size:14px;font-weight:500;color:#735a44}
.dbox .ri-rw{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}
.dbox .ri-rw span{padding:2px 8px;border-radius:6px;background:#f3e2bd;font-size:14px;font-weight:800;color:#3b2a20}
.dbox .ri-in{flex:1;min-width:180px;margin:0}
.dbox.rica .mo-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center}`;
if (typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = RICA_CSS; document.head.append(st); }

/* ================= the bag: Kelimelerim › Fiiller (verbs and adjectives you own) and their cards (bag.js asks for these) =================
   A verb's card: the sentence it's in today (your noun, your best form), its infinitive as a small label, and the forms row:
   every form you can say, lit when you own its stone (a locked one shows the stone and opens the stones pocket). ================= */
function cardLv(id) { const c = S.cards[id]; if (!c || !c.reps) return 1; const i = c.ivl || 0; let lv = 2; for (let n = 3; n <= 10; n++) if (i >= LV_IVL[n]) lv = n; return lv; }
const verbDemoIds = () => ['al', 'ye', 'iç', 'git'].filter(id => VERB[id]);
function verbShelf(D) {
  const vs = D.demo ? verbDemoIds() : verbsOwned(), as = D.demo ? ['soğuk', 'taze'].filter(a => ADJ[a]) : adjsOwned();
  return [...vs.map(id => ({ t: 'verb', id })), ...as.map(id => ({ t: 'adj', id }))];
}
const verbChipN = D => D.demo ? 6 : verbsOwned().length + adjsOwned().length;
function verbsBody(D) {
  const all = verbShelf(D);
  if (!all.length) return { html: `<div class="bg-empty">${pxIcon(SPARK_PX, '#d99a1e', 30)}<b>Henüz fiil yok. İnsanların ricalarını dinle.</b><small>No verbs yet. Listen to what people ask of you.</small></div>`, pages: 1 };
  const per = wordsPer(D), pages = Math.max(1, Math.ceil(all.length / per)), p = Math.min(D.page, pages - 1), list = all.slice(p * per, p * per + per);
  const top = vSayForms().slice(-1)[0] || 'aor1';
  const tiles = list.map((x, i) => {
    if (x.t === 'verb') { const v = VERB[x.id], f = E.vform(v.root, top === 'abilq' ? 'iyor1' : top), lv = cardLv('v:' + x.id);
      return `<button class="bg-t vb" data-act="g-vb-card" data-v="${esc(x.id)}" data-i="${i}" aria-label="${esc(f)} · ${esc(v.base)}"><b>${esc(f)}</b><span class="bg-lv">${esc(E.build(v.root, ['mak']).w)} · Lv ${lv}</span></button>`; }
    const a = ADJ[x.id], u = vUnit('a:' + x.id); return `<button class="bg-t ad" data-act="g-vb-card" data-v="a:${esc(x.id)}" data-i="${i}" aria-label="${esc(u ? u.tr : a.id)}"><b>${esc(u ? u.tr : a.id)}</b><span class="bg-lv">${esc(a.id)} ↔ ${esc(a.opp)}</span></button>`;
  }).join('');
  const head = `<div class="bg-area"><b>Fiiller ${D.demo ? 4 : verbsOwned().length} / ${VLIST.length} · Sıfatlar ${D.demo ? 2 : adjsOwned().length} / ${Object.keys(ADJ).length}</b></div>`;
  return { html: `${head}<div class="bg-grid" data-cols="${bagCols()}" style="--c:${bagCols()}">${tiles}</div>`, pages };
}
function verbCard(D) {
  const id = D.card.id;
  if (id.startsWith('a:')) {
    const a = ADJ[id.slice(2)]; if (!a) { D.card = null; return verbsBody(D); }
    const u = vUnit(id) || { tr: a.id, en: a.en }, rec = (game().adjs || {})[a.id] || {}, on = (D.demo ? a.nouns.filter(t => WDX[t]) : aNouns(a)).slice(0, 3), first = on[0] || rec.n || '';
    return { html: `<div class="bg-wc"><div class="bg-wtop"><b class="bg-w">${esc(u.tr)}</b>${spk(u.tr)}</div>
      <div class="bg-meta"><span>${esc(u.en)} <i class="bg-tag">SIFAT</i></span><span>${esc(a.id)} ↔ ${esc(a.opp)} · ${esc(a.en)} ↔ ${esc(ADJ[a.opp].en)}</span></div></div>
      <p class="bg-micro">KELİMELERİNLE · WITH YOUR WORDS</p><div class="bg-forms">${on.map(tr => { const s = aSent(a, tr); return `<div class="bg-fr"><b>${esc(s.tr)}</b><small>${esc(s.en)}</small>${spk(s.tr)}</div>`; }).join('')}
      ${adjOwned(a.opp) ? '' : `<div class="bg-fr lock">${lockIcon(12)}<b>? ? ? ${esc(first)}</b><small>Karşıtı · its opposite: choose it next time</small></div>`}</div>`,
      pages: 1, foot: u && bagReady('practice', D) ? `<button class="btn co" data-act="g-vb-train" data-v="${esc(id)}">Çalış ▶</button>` : '' };
  }
  const v = VERB[id]; if (!v) { D.card = null; return verbsBody(D); }
  const u = vUnit('v:' + id), obj = (u && u.obj) || (D.demo ? v.objs[0] : null), lv = cardLv('v:' + id);
  const rows = ['imp', 'aor1', 'iyor1', 'di1', 'acak1', 'abilq'].filter(f => !v.stat || !['imp', 'acak1', 'abilq'].includes(f)).map(f => {
    const F = E.VFORMS[f], s = vSent(v, obj, f, f === 'di1'), lab = f === 'imp' ? ['rica', 'asking someone'] : VFORM_LABEL[f];
    if (vFormOpen(f) || (D.demo && f !== 'acak1' && f !== 'abilq')) return `<div class="bg-fr"><b>${esc(s.tr)}</b><small>${esc(s.en)} · ${esc(lab[0])}</small>${spk(s.tr)}</div>`;
    if (!D.demo) return `<div class="bg-fr lock">${lockIcon(12)}<b>? ? ?</b><small>${esc(lab[1])}</small></div>`;
    return `<button class="bg-fr lock" data-act="g-bag-stone" data-v="${F.rule}">${gem(F.rule, 18, false)}<b>? ? ?</b><small>${esc(RUNES[F.rule] || F.rule)} gerek · ${esc(lab[1])}</small></button>`;
  }).join('');
  return { html: `<div class="bg-wc"><div class="bg-wtop"><b class="bg-w">${esc(u ? u.tr : v.root.w)}</b>${u ? spk(u.tr) : ''}</div>
    <div class="bg-meta"><span>${esc(u ? u.en : v.base)} <i class="bg-tag">FİİL</i></span><span>${esc(E.build(v.root, ['mak']).w)} · to ${esc(v.base)} · Lv ${lv}</span></div></div>
    <p class="bg-micro">ŞEKİLLER · FORMS</p><div class="bg-forms">${rows}</div>`, pages: 1,
    foot: u && bagReady('practice', D) ? `<button class="btn co" data-act="g-vb-train" data-v="v:${esc(id)}">Çalış ▶</button>` : '' };
}
/* the adjectives you caught that fit a noun: its card's extra forms (soğuk ayran) */
function nounAdjRows(tr) {
  const as = adjsOwned().filter(a => aNouns(ADJ[a], false).includes(tr)); if (!as.length) return '';
  return as.slice(0, 2).map(a => { const s = aSent(a, tr); return `<div class="bg-fr"><b>${esc(s.tr)}</b><small>${esc(s.en)} · sıfat</small>${spk(s.tr)}</div>`; }).join('');
}
function verbBagDemo(card) { return { kind: 'bag', pocket: 'words', chip: 'fiil', page: 0, demo: 1, card: card || null }; }
action('g-vb-card', (a, t, v) => { const D = DLG; if (!D || D.kind !== 'bag') return; D.card = { t: 'verb', id: v }; sfx('select'); dlgRender(); const u = vUnit(v.includes(':') ? v : 'v:' + v); if (u) say(u.tr); });
action('g-vb-train', (a, t, v) => { sfx('select'); trainStart({ ids: v === 'all' ? shuffle([...verbsOwned().map(x => 'v:' + x), ...adjsOwned().map(x => 'a:' + x)]) : [v] }); });
const VERB_BAG_CSS = `#dlg .bag .bg-t.vb{box-shadow:inset 0 -3px 0 #c8442c}#dlg .bag .bg-t.ad{box-shadow:inset 0 -3px 0 #3d7be0}`;
if (typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = VERB_BAG_CSS; document.head.append(st); }


/* ================= story quests name verbs (stage 4): QUEST_VERBS[qid] = [root, …], set by the pack (defineQuestVerbs).
   Winning the quest catches them (the quest's own word is the first object when it fits); a save that already finished
   a quest gets its verbs quietly on its next day (the `day` hook, through the activity's onDay). ================= */
const QUEST_VERBS = {};
function defineQuestVerbs(map) { for (const [q, vs] of Object.entries(map)) QUEST_VERBS[q] = (QUEST_VERBS[q] || []).concat(vs); }
function questVerbNoun(q, v) { const fit = new Set(vObjects(v)); return ((q && q.words) || []).find(t => fit.has(t)) || [...fit][0] || ''; }
function questVerbs(q, quiet) {
  const out = []; for (const id of QUEST_VERBS[q.id] || []) { const v = VERB[id]; if (v && catchVerb(id, q.id, questVerbNoun(q, v), quiet)) out.push(v); }
  return out;
}
hooks.on('questWon', D => {
  const q = D && D.q; if (!q || q.daily) return;
  const got = questVerbs(q); if (got.length) setTimeout(() => toast(`Yeni fiil · new verb: ${got.map(v => E.build(v.root, ['mak']).w).join(', ')}`), 900);
}, { id: 'verbs:quest' });
function questVerbsCatchUp() { for (const id of Object.keys(QUEST_VERBS)) if (QMAP[id] && qDone(id)) questVerbs(QMAP[id], true); }

/* ================= Cümle kur · Build a sentence: the review round at the trainers (Option C) =================
   Six of your verb and adjective cards as sentences: hear it, then build it from its words (keys 1–9, Backspace). A right one
   is a good review of the card (and of its noun: the verb's object); a wrong one shows the sentence and waits for the next round. */
function kurIds() { return shuffle([...verbsOwned().map(x => 'v:' + x), ...adjsOwned().map(x => 'a:' + x)].filter(id => { const u = unitOf(id); return metCard(id) && u && u.tr.split(' ').length >= 2; })).slice(0, 6); }
function kurStart(ids) {
  ids = ids || kurIds(); if (DLG) closeDlg();
  if (!ids.length) { toast('Önce bir fiil yakala · Catch a verb first (people’s requests, ★)'); return; }
  DLG = { kind: 'kur', ids, i: 0, right: 0, xp: 0 }; kurLoad(); dlgRender(); sfx('menu');
}
function kurLoad() {
  const D = DLG, id = D.ids[D.i], u = unitOf(id), words = u.tr.replace(/[.!?]$/, '').replace(/,/g, '').split(' ');
  Object.assign(D, { id, u, words, order: shuffle(words.map((_, i) => i)), built: [], phase: 'build' });
  if (D.order.every((k, j) => k === j) && words.length > 1) D.order.reverse();
  setTimeout(() => { if (DLG === D && D.phase === 'build') say(u.tr); }, 300);
}
function kurTile(i) {
  const D = DLG; if (!D || D.kind !== 'kur' || D.phase !== 'build' || D.built.includes(i)) return;
  D.built.push(i); sfx('select');
  if (D.built.length < D.words.length) { dlgRender(); return; }
  const ok = D.built.map(k => D.words[k]).join(' ') === D.words.join(' '); /* the same word twice may swap */
  D.phase = 'res'; D.ok = ok; record(D.id, D.u, ok ? 'good' : 'again');
  if (ok) { D.right++; D.xp += 5; addXP(5); if (D.u.form) verbUsed(D.u.form); if (D.u.obj && S.cards['z:' + D.u.obj]) record('z:' + D.u.obj, zUnit('z:' + D.u.obj), 'good'); sfx('ok'); } else sfx('no');
  say(D.u.tr); dlgRender(); hud();
}
function kurUndo() { const D = DLG; if (!D || D.kind !== 'kur' || D.phase !== 'build' || !D.built.length) return; D.built.pop(); sfx('nav'); dlgRender(); }
function kurNext() {
  const D = DLG; if (!D || D.kind !== 'kur') return; D.i++;
  if (D.i >= D.ids.length) { D.phase = 'done'; const a = actState('verbs'); a.kur = (a.kur || 0) + 1; if (D.right === D.ids.length) { addXP(10); D.xp += 10; } persistGame(); sfx('quest'); dlgRender(); hud(); return; }
  kurLoad(); dlgRender();
}
function dlgKur(D) {
  const n = D.ids.length, pct = Math.round(100 * Math.min(D.i + (D.phase === 'build' ? 0 : 1), n) / n);
  const top = `<div class="trtop"><div class="plate solo">Cümle kur</div><span class="trprog"><i style="width:${pct}%"></i></span><span class="trc">${Math.min(D.i + 1, n)}/${n}</span><button class="x" data-act="g-close" aria-label="Bitir · Stop">×</button></div>`;
  if (D.phase === 'done') return `${top}<div class="qdone"><p class="qd-t">Cümleler tamam · Sentences done</p><b class="qd-n">${D.right} / ${n}</b><div class="qd-r"><span>+${D.xp} XP</span></div></div><div class="row end"><button class="btn alt" data-act="g-kur">Bir tur daha</button><button class="btn co" data-act="g-close">Bitir ▶</button></div>`;
  const u = D.u, built = D.built.map(k => D.words[k]);
  if (D.phase === 'res') return `${top}<div class="trres ${D.ok ? 'ok' : 'no'}"><b class="trh">${D.ok ? 'Doğru!' : 'Şöyle olacak'}</b>${D.ok ? '' : `<div class="me1"><span>Sen</span><em>${esc(built.join(' '))}</em></div>`}<div class="wcard"><div><div class="cw">${esc(u.tr)}</div><small class="cwe">${esc(u.en)}</small></div>${spk(u.tr)}</div></div><div class="row end"><button class="btn co" data-act="g-kur-next">Devam ▶</button></div>`;
  return `${top}<p class="wq">Dinle, sonra kur · Listen, then build it</p><div class="trq">${spk(u.tr)}<button class="btn sm line" data-act="g-kur-slow">Yavaş · Slower</button></div><p class="note" style="text-align:center;margin:0 0 6px">${esc(u.en)}</p>
    <div class="mo-built" aria-live="polite">${built.length ? built.map(w => `<span>${esc(w)}</span>`).join('') : '<i>…</i>'}</div>
    <div class="mo-tiles">${D.order.map((wi, k) => `<button data-act="g-kur-tile" data-i="${wi}" ${D.built.includes(wi) ? 'disabled' : ''}><i>${k + 1}</i>${esc(D.words[wi])}</button>`).join('')}</div>
    <div class="row mo-ctl"><button class="btn alt" data-act="g-kur-undo" ${D.built.length ? '' : 'disabled'} title="Backspace">Sil · Undo</button></div>`;
}
document.addEventListener('keydown', e => {
  const D = DLG; if (!D || D.kind !== 'kur' || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  if (D.phase !== 'build') { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (D.phase === 'res') kurNext(); else closeDlg(); } return; }
  if (/^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#dlg .mo-tiles button')[+e.key - 1]; e.preventDefault(); e.stopPropagation(); if (b && !b.disabled) kurTile(+b.dataset.i); return; }
  if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); kurUndo(); }
}, true);
function kurDemo(phase) {
  const v = VERB.al, o = 'ekmek'; if (!v || !WDX[o]) return null; const s = vSent(v, o, 'aor1'), words = s.tr.replace(/[.!?]$/, '').split(' ');
  return { kind: 'kur', ids: ['v:al', 'v:ye', 'a:soğuk'], i: 0, right: phase === 'done' ? 3 : 0, xp: 15, id: 'v:al', u: { tr: s.tr, en: s.en }, words, order: [1, 0], built: phase === 'res' ? [1, 0] : [], phase, ok: false };
}

defineActivity({
  id: 'verbs', name: ['Fiiller ve sıfatlar', 'Verbs and adjectives'], areas: '*', legacy: ['verbs', 'adjs'],
  practice: n => n.trainer && verbsOwned().length ? [`<button data-act="g-kur"><b>Cümle kur · Build sentences</b><small>Your verbs and adjectives in sentences, with your own words</small></button>`] : [],
  onDay: () => questVerbsCatchUp(),
  /* ★ on whoever has a request for you, or the next step of your errand */
  marker: id => { const e = game().rica, r = e && ricaById(e.id); if (r) return (e.step === 'do' && r.at === id) || (e.step === 'report' && r.npc === id) ? '★' : null; const n = NPC[id]; return n && ricaFree(n) && ricaFor(id) ? '★' : null; },
  dialogs: { rica: dlgRica, kur: dlgKur },
  actions: {
    'g-rica-tile': (a, t) => { ricaTile(+t.dataset.i); },
    'g-kur': () => { closeDlg(); kurStart(); },
    'g-kur-tile': (a, t) => { kurTile(+t.dataset.i); },
    'g-kur-undo': () => { kurUndo(); },
    'g-kur-next': () => { kurNext(); },
    'g-kur-slow': () => { if (DLG && DLG.u) say(DLG.u.tr, { slow: 1 }); },
    'g-rica-undo': () => { ricaUndo(); },
    'g-rica-send': () => { ricaTyped(($('#riIn') || {}).value); },
    'g-rica-ok': () => { const D = DLG; closeDlg(); if (D && D.step === 'ask' && game().rica && NPC[D.r.at]) toast(`${NPC[D.r.at].name} · ${NPC[D.r.at].sub || ''}`); },
  },
  sbk: [
    ['Rica · the ask (a new verb)', () => ricaDemo('ask')],
    ['Rica · the ask, built wrong once', () => ricaDemo('ask', { D: { miss: 1 } })],
    ['Rica · the answer, done', () => ricaDemo('ask', { D: { phase: 'done', said: 'Tabii, ayran alırım.', reply: ['Sağ ol, kuzum!', 'Thanks, dear!'], xp: 8, caught: 1 } })],
    ['Rica · at the shop', () => ricaDemo('do')],
    ['Rica · the report', () => ricaDemo('report')],
    ['Rica · Fatma’s daily request', () => ricaDemo('ask', { id: 'fatma-pisir', o: 'hamsi' })],
    ['Rica · Mehmet: taze mi, bayat mı?', () => ricaDemo('ask', { id: 'mehmet-taze', o: 'ekmek' })],
    ['Rica · Gül: an adjective caught', () => ricaDemo('ask', { id: 'gul-buyuk', o: 'karpuz', D: { phase: 'done', choice: 'büyük', said: 'Büyük karpuz, lütfen.', reply: ['Büyük karpuz, tatlı karpuz!', 'A big watermelon, a sweet watermelon!'], xp: 8, caught: 1, finished: 1 } })],
    ['Bag · Fiiller (verbs and adjectives)', () => verbBagDemo()],
    ['Bag · a verb card (forms row)', () => verbBagDemo({ t: 'verb', id: 'al' })],
    ['Cümle kur · build it', () => kurDemo('build')],
    ['Cümle kur · built wrong', () => kurDemo('res')],
    ['Cümle kur · round done', () => kurDemo('done')],
  ],
  resources: () => [...new Set([...VLIST.flatMap(v => v.objs), ...APAIRS.flatMap(([a]) => ADJ[a].nouns)])],
  goals: [
    { id: 'verbs:5', title: ['5 fiil', '5 verbs'], progress: () => [verbsOwned().length, 5], open: () => verbsOwned().length > 0, reward: { xp: 50 } },
    { id: 'verbs:10', title: ['10 fiil', '10 verbs'], progress: () => [verbsOwned().length, 10], open: () => !!goalRec('verbs:5'), reward: { xp: 100, title: ['Fiil avcısı', 'Verb hunter'] } },
    { id: 'verbs:20', title: ['20 fiil', '20 verbs'], progress: () => [verbsOwned().length, 20], open: () => !!goalRec('verbs:10'), reward: { xp: 160 } },
    { id: 'verbs:tenses', title: ['Bildiğin her zamanda bir fiil', 'A verb in every tense you own'], progress: tenseProgress, open: () => verbsOwned().length > 0 && TENSE_FORMS.some(vFormOpen), reward: { xp: 80 } },
    { id: 'adjs:6', title: ['6 sıfat', '6 adjectives'], progress: () => [adjsOwned().length, 6], open: () => adjsOwned().length > 0, reward: { xp: 60 } },
  ],
});
