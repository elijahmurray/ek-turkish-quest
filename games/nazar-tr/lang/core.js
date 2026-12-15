/* Ek core: Turkish morphology engine, curriculum and drill bank */
const EK = (() => {
const VOW = 'aeıioöuü', FRONT = 'eiöü', ROUND = 'oöuü', HARD = 'fstkçşhp';
const lc = s => s.toLocaleLowerCase('tr');
const isV = c => !!c && VOW.includes(c);
const SOFT = { p: 'b', ç: 'c', t: 'd', k: 'ğ' };
const AOR_IR = ['al', 'bil', 'bul', 'dur', 'gel', 'gör', 'kal', 'ol', 'öl', 'san', 'ver', 'var', 'vur'];
const ET_VERBS = ['et', 'hallet', 'kaybet', 'seyret', 'affet', 'reddet', 'hisset', 'terket'];

const lastLetter = w => { for (let i = w.length - 1; i >= 0; i--) if (w[i] !== "'") return lc(w[i]); return ''; };
const vowelCount = w => [...lc(w)].filter(isV).length;
function lastVowel(st, w) {
  for (let i = w.length - 1; i >= 0; i--) {
    const c = lc(w[i]);
    if (isV(c)) return (st.root.harm && i < st.rootLen) ? [st.root.harm, true] : [c, false];
  }
  return ['e', false];
}

/* ---------- suffix catalogue ---------- */
const SUF = {
  pl: { t: 'lAr', l: '-lAr', g: 'plural', c: 'num' },
  p1s: { t: '(I)m', l: '-(I)m', g: 'my', c: 'poss' },
  p2s: { t: '(I)n', l: '-(I)n', g: 'your', c: 'poss' },
  p3s: { t: '(s)I', l: '-(s)I', g: 'his/her', c: 'poss', pron: 1 },
  p1p: { t: '(I)mIz', l: '-(I)mIz', g: 'our', c: 'poss' },
  p2p: { t: '(I)nIz', l: '-(I)nIz', g: 'your (pl.)', c: 'poss' },
  p3p: { t: 'lArI', l: '-lArI', g: 'their', c: 'poss', pron: 1 },
  acc: { t: '(y)I', pt: 'nI', l: '-(y)I', g: 'the (object)', c: 'case' },
  dat: { t: '(y)A', pt: 'nA', l: '-(y)A', g: 'to', c: 'case' },
  loc: { t: 'DA', pt: 'ndA', l: '-DA', g: 'in / at', c: 'case' },
  abl: { t: 'DAn', pt: 'ndAn', l: '-DAn', g: 'from', c: 'case' },
  gen: { t: '(n)In', l: '-(n)In', g: "of / 's", c: 'case' },
  ins: { t: '(y)lA', l: '-(y)lA', g: 'with', c: 'case' },
  ki: { t: 'ki', l: '-ki', g: 'the one…', c: 'der' },
  neg: { t: 'mA', l: '-mA', g: 'not', c: 'verb' },
  abil: { t: '(y)Abil', l: '-(y)Abil', g: 'can', c: 'verb' },
  cant: { t: '(y)AmA', l: '-(y)AmA', g: "can't", c: 'verb' },
  iyor: { t: 'Iyor', l: '-(I)yor', g: 'now / -ing', c: 'verb' },
  aor: { l: '-Ar / -Ir', g: 'in general', c: 'verb' },
  di: { t: 'DI', l: '-DI', g: 'past', c: 'verb', p2: 1 },
  mis: { t: 'mIş', l: '-mIş', g: 'apparently', c: 'verb' },
  acak: { t: '(y)AcAK', l: '-(y)AcAK', g: 'will', c: 'verb' },
  sa: { t: 'sA', l: '-sA', g: 'if / wish', c: 'verb', p2: 1 },
  mali: { t: 'mAlI', l: '-mAlI', g: 'must', c: 'verb' },
  copDI: { t: '(y)DI', l: '-(y)DI', g: 'was', c: 'verb', p2: 1 },
  copMis: { t: '(y)mIş', l: '-(y)mIş', g: 'apparently', c: 'verb' },
  copSa: { t: '(y)sA', l: '-(y)sA', g: 'if', c: 'verb', p2: 1 },
  ken: { t: '(y)ken', l: '-ken', g: 'while', c: 'der' },
  s1: { l: 'I', g: 'I', c: 'pers' }, s2: { l: 'you', g: 'you', c: 'pers' }, s3: { l: 'he/she', g: 'he/she', c: 'pers' },
  p1: { l: 'we', g: 'we', c: 'pers' }, p2: { l: 'you all', g: 'you all', c: 'pers' }, p3: { l: 'they', g: 'they', c: 'pers' },
  mak: { t: 'mAk', l: '-mAk', g: 'to … (infinitive)', c: 'der' },
  vn: { t: 'mA', l: '-mA', g: '…ing (verb as noun)', c: 'der' },
  dik: { t: 'DIK', l: '-DIK', g: 'that … did', c: 'der' },
  acakP: { t: '(y)AcAK', l: '-(y)AcAK', g: 'that … will', c: 'der' },
  an: { t: '(y)An', l: '-(y)An', g: 'who / that does', c: 'der' },
  ip: { t: '(y)Ip', l: '-(y)Ip', g: '… and then', c: 'der' },
  inca: { t: '(y)IncA', l: '-(y)IncA', g: 'when / once', c: 'der' },
  arak: { t: '(y)ArAk', l: '-(y)ArAk', g: 'by …ing', c: 'der' },
  madan: { t: 'mAdAn', l: '-mAdAn', g: 'without / before', c: 'der' },
  diktan: { t: 'DIktAn', l: '-DIktAn', g: 'after (… sonra)', c: 'der' },
};
const PT1 = { s1: '(y)Im', s2: 'sIn', s3: '', p1: '(y)Iz', p2: 'sInIz', p3: 'lAr' };
const PT2 = { s1: 'm', s2: 'n', s3: '', p1: 'k', p2: 'nIz', p3: 'lAr' };
const PERS = ['s1', 's2', 's3', 'p1', 'p2', 'p3'];
const POSS = ['p1s', 'p2s', 'p3s', 'p1p', 'p2p', 'p3p'];
const CASES = ['acc', 'dat', 'loc', 'abl', 'gen', 'ins'];
const PP = { s1: 'p1s', s2: 'p2s', s3: 'p3s', p1: 'p1p', p2: 'p2p', p3: 'p3p' };
const TENSE_RULE = { iyor: 'iyor', aor: 'aorist', di: 'past', mis: 'past', acak: 'future', sa: 'conditional', mali: 'lazim' };

/* ---------- engine ---------- */
function newState(root) {
  return { root, w: root.w, rootLen: root.w.length, soft: !!root.soft, kind: root.kind === 'verb' ? 'verb' : 'noun',
    f: root.proper ? { noPl: 1, noPoss: 1 } : {}, steps: [], parts: [{ m: root.w, c: 'root', g: root.en || '' }] };
}
function setW(st, nw) {
  const j = st.parts.map(p => p.m).join('');
  let L = 0; while (L < j.length && L < nw.length && j[L] === nw[L]) L++;
  let acc = 0;
  for (let i = 0; i < st.parts.length; i++) {
    const p = st.parts[i];
    if (acc + p.m.length > L) { p.m = p.m.slice(0, L - acc); st.parts.length = i + 1; break; }
    acc += p.m.length;
  }
  while (st.parts.length > 1 && !st.parts[st.parts.length - 1].m) st.parts.pop();
  st.parts[st.parts.length - 1].m += nw.slice(L);
  st.w = nw;
}
function realize(st, tpl, notes) {
  let w = st.w, add = '', m;
  while ((m = /^\((\w)\)/.exec(tpl))) {
    const b = m[1]; tpl = tpl.slice(3);
    const endV = isV(lastLetter(w + add));
    if (b === 'I') { if (!endV) { add += 'I'; notes.push(['buffer', 'Consonant meets consonant, so a helper vowel slips in.']); } }
    else if (endV) {
      if (b === 'y' && w === st.root.w && st.root.yi) { w = st.root.yi; notes.push(['buffer', `${st.root.w} becomes ${st.root.yi}- before a y-ending (irregular).`]); }
      add += b;
      notes.push(['buffer', b === 'n' ? 'Vowel meets vowel: this ending uses n as its buffer.' : b === 's' ? 'Vowel meets vowel: his/her uses s as its buffer.' : 'Vowel meets vowel, so a buffer y slips in.']);
    }
  }
  const full = add + tpl, f0 = full[0];
  const vInit = f0 === 'A' || f0 === 'I' || isV(f0);
  if (vInit) {
    if (w === st.root.w && st.root.drop) { w = st.root.drop; st.rootLen = w.length; notes.push(['soften', `${st.root.w} drops its last vowel before a vowel ending: ${w}-.`]); }
    if (st.soft) {
      const L = w[w.length - 1];
      if (SOFT[L]) { const to = (L === 'k' && /nk$/.test(w)) ? 'g' : SOFT[L]; notes.push(['soften', `“${L}” now sits between vowels, so it softens: ${L} → ${to}.`]); w = w.slice(0, -1) + to; }
    }
  }
  if (st.root.proper && w === st.root.w) { w += "'"; notes.push(['cases', 'Names take an apostrophe before their endings.']); }
  if (w !== st.w) setW(st, w);
  let out = w, n2 = 0, n4 = 0;
  for (const ch of full) {
    if (ch === 'A' || ch === 'I') {
      const [v, ov] = lastVowel(st, out);
      const fr = FRONT.includes(v), ro = ROUND.includes(v);
      const r = ch === 'A' ? (fr ? 'e' : 'a') : fr ? (ro ? 'ü' : 'i') : (ro ? 'u' : 'ı');
      if (ch === 'A' ? !n2++ : !n4++) notes.push([ch === 'A' ? 'harmony2' : 'harmony4',
        ov ? `${st.root.w} is a loanword whose last vowel counts as front → ${r}.` :
        `Last vowel “${v}” is ${fr ? 'front' : 'back'}${ch === 'I' ? (ro ? ' and rounded' : ' and unrounded') : ''} → ${r}.`]);
      out += r;
    } else if (ch === 'D') {
      const L = lastLetter(out), r = HARD.includes(L) ? 't' : 'd';
      if (r === 't') notes.push(['dt', `After the hard “${L}”, D hardens to t.`]);
      out += r;
    } else if (ch === 'K') out += 'k';
    else out += ch;
  }
  st.w = out; st.soft = /K$/.test(full);
  return out.slice(w.length);
}
function aorTpl(st, notes) {
  const w = st.w, last = w.split(' ').pop();
  if (isV(lastLetter(w))) { notes.push(['aorist', 'Stem ends in a vowel → just -r.']); return 'r'; }
  if (last === lc(st.root.w.split(' ').pop()) && w === st.root.w) {
    if (ET_VERBS.includes(last)) { notes.push(['aorist', 'Verbs built on “et” follow et → eder.']); return 'Ar'; }
    if (vowelCount(last) === 1) {
      if (AOR_IR.includes(last)) { notes.push(['aorist', `${last} is one of the 13 one-syllable verbs that take -Ir.`]); return 'Ir'; }
      notes.push(['aorist', 'One-syllable stem → -Ar.']); return 'Ar';
    }
  }
  notes.push(['aorist', 'Stem of two or more syllables → -Ir.']); return 'Ir';
}
function apply(st, key) {
  const s = SUF[key], notes = [], f = st.f;
  let piece = '';
  if (key === 'pl') { piece = realize(st, s.t, notes); f.pl = 1; f.pron = 0; }
  else if (POSS.includes(key)) { piece = realize(st, s.t, notes); f.poss = 1; f.noPl = 1; f.needPoss = 0; f.pron = s.pron ? 1 : 0; }
  else if (CASES.includes(key)) {
    let t = s.t;
    if (f.pron && s.pt) { t = s.pt; notes.push(['buffer', 'After his/her/its (or -ki), case endings pick up an extra n.']); }
    if (f.mak && t.startsWith('(y)')) { setW(st, st.w.slice(0, -1)); notes.push(['mak_ma', '-mAk drops its k before a vowel ending: -mAyI, -mAyA.']); }
    piece = realize(st, t, notes); f.case = key; f.pron = 0;
  }
  else if (key === 'ki') { piece = realize(st, s.t, notes); notes.push(['ki', '-ki never changes — it ignores vowel harmony.']); st.f = { pron: 1, noPoss: 1, kiDone: 1 }; }
  else if (key === 'neg') { piece = realize(st, s.t, notes); f.neg = 1; }
  else if (key === 'abil') { piece = realize(st, s.t, notes); f.abil = 1; notes.push(['abil', '-(y)Abil sits between the stem and the tense.']); }
  else if (key === 'cant') { piece = realize(st, s.t, notes); f.abil = 1; f.neg = 1; notes.push(['abil', "Can't is its own ending: -(y)AmA."]); }
  else if (key === 'iyor') {
    if (isV(lastLetter(st.w))) { notes.push(['iyor', `-iyor swallows the stem's last vowel (${lastLetter(st.w)}).`]); setW(st, st.w.slice(0, -1)); }
    piece = realize(st, 'Iyor', notes); notes.push(['iyor', '“yor” itself never changes.']);
    f.tense = 'iyor'; f.pt = 1; st.kind = 'tensed';
  }
  else if (key === 'aor') {
    if (f.neg) { piece = realize(st, 'z', notes); f.negAor = 1; notes.push(['aorist', 'Negative aorist: -mAz.']); }
    else piece = realize(st, aorTpl(st, notes), notes);
    f.tense = 'aor'; f.pt = 1; st.kind = 'tensed';
  }
  else if (['di', 'mis', 'acak', 'sa', 'mali'].includes(key)) {
    piece = realize(st, s.t, notes); f.tense = key; f.pt = s.p2 ? 2 : 1; st.kind = 'tensed';
    if (key === 'acak') notes.push(['future', 'Its final k will soften to ğ if a vowel ending follows.']);
  }
  else if (['copDI', 'copMis', 'copSa'].includes(key)) { piece = realize(st, s.t, notes); f.cop = key; f.pt = s.p2 ? 2 : 1; f.negAor = 0; }
  else if (key === 'ken') { piece = realize(st, s.t, notes); notes.push(['ken_inca', '-ken never changes.']); st.kind = 'done'; }
  else if (PERS.includes(key)) {
    let t = (f.pt === 2 ? PT2 : PT1)[key];
    if (f.negAor && (key === 's1' || key === 'p1')) {
      const z = st.parts[st.parts.length - 1]; setW(st, st.w.slice(0, -1));
      notes.push(['aorist', key === 's1' ? 'Negative aorist with “I” is -mAm, not -mAzIm.' : 'Negative aorist with “we” is -mAyIz.']);
      t = key === 's1' ? 'm' : '(y)Iz';
    }
    if (t) piece = realize(st, t, notes);
    else notes.push([TENSE_RULE[f.tense] || 'iyor', 'He/she takes no ending.']);
    f.person = key; st.kind = 'done';
  }
  else if (key === 'mak') { piece = realize(st, s.t, notes); st.kind = 'noun'; st.f = { mak: 1, noPl: 1, noPoss: 1 }; }
  else if (key === 'vn') { piece = realize(st, s.t, notes); st.kind = 'noun'; st.f = { noPl: 1, vn: 1 }; }
  else if (key === 'dik' || key === 'acakP') { piece = realize(st, s.t, notes); st.kind = 'noun'; st.f = { needPoss: 1, noPl: 1, vn: 1 }; notes.push(['dik', 'Its k softens to ğ when a vowel ending follows.']); }
  else if (key === 'an') { piece = realize(st, s.t, notes); st.kind = 'noun'; st.f = {}; }
  else { piece = realize(st, s.t, notes); st.kind = 'done'; if (key === 'diktan') notes.push(['ken_inca', 'Follow it with “sonra”: geldikten sonra.']); }
  if (piece) st.parts.push({ m: piece, c: s.c, g: s.g, k: key });
  st.steps.push({ k: key, piece, w: st.w, notes });
  return st;
}
function options(st) {
  const f = st.f, o = [];
  if (st.kind === 'noun') {
    if (!f.case) {
      if (!f.pl && !f.noPl && !f.poss) o.push('pl');
      if (!f.poss && !f.noPoss) o.push(...POSS);
      if (!f.needPoss || f.poss) o.push(...(f.mak ? ['acc', 'dat', 'loc', 'abl', 'ins'] : CASES));
    }
    if ((f.case === 'loc' || f.case === 'gen') && !f.vn) o.push('ki');
  } else if (st.kind === 'verb') {
    if (!f.neg && !f.abil) o.push('neg', 'abil', 'cant');
    o.push('iyor', 'aor', 'di', 'mis', 'acak', 'sa', 'mali', 'mak', 'vn', 'dik', 'acakP', 'an', 'ip', 'inca', 'arak', 'diktan');
    if (!f.neg && !f.abil) o.push('madan');
  } else if (st.kind === 'tensed') {
    if (!f.cop) {
      if (['iyor', 'aor', 'mis', 'acak', 'mali'].includes(f.tense)) o.push('copDI');
      if (['iyor', 'aor', 'acak', 'mali'].includes(f.tense)) o.push('copMis');
      if (['iyor', 'aor', 'di', 'mis', 'acak'].includes(f.tense)) o.push('copSa');
      if (['aor', 'iyor', 'acak', 'mis'].includes(f.tense)) o.push('ken');
    }
    o.push(...PERS);
  }
  return o;
}
function build(root, keys) { const st = newState(root); for (const k of keys) apply(st, k); return st; }

/* ---------- roots ---------- */
const N = (w, en, pl, o = {}) => ({ w, en, pl, kind: 'noun', ...o });
const NOUNS = [
  N('ev', 'house', 'houses'), N('kitap', 'book', 'books', { soft: 1 }), N('araba', 'car', 'cars'), N('okul', 'school', 'schools'),
  N('göz', 'eye', 'eyes'), N('kız', 'girl', 'girls'), N('çocuk', 'child', 'children', { soft: 1 }), N('ağaç', 'tree', 'trees', { soft: 1 }),
  N('renk', 'color', 'colors', { soft: 1 }), N('dolap', 'cupboard', 'cupboards', { soft: 1 }), N('sokak', 'street', 'streets', { soft: 1 }),
  N('kalp', 'heart', 'hearts', { soft: 1, harm: 'e' }), N('top', 'ball', 'balls'), N('at', 'horse', 'horses'), N('şirket', 'company', 'companies'),
  N('saat', 'clock', 'clocks', { harm: 'e' }), N('masa', 'table', 'tables'), N('kahve', 'coffee', 'coffees'), N('anne', 'mother', 'mothers'),
  N('toplantı', 'meeting', 'meetings'), N('yatırımcı', 'investor', 'investors'), N('telefon', 'phone', 'phones'), N('arkadaş', 'friend', 'friends'),
  N('gün', 'day', 'days'), N('iş', 'job', 'jobs'), N('şehir', 'city', 'cities', { drop: 'şehr' }), N('park', 'park', 'parks'),
  N('ofis', 'office', 'offices'), N('ekip', 'team', 'teams', { soft: 1 }), N('müşteri', 'customer', 'customers'), N('köpek', 'dog', 'dogs', { soft: 1 }),
  N('Miami', 'Miami', '', { proper: 1 }), N('İstanbul', 'Istanbul', '', { proper: 1 }),
];
const Vb = (w, base, s3, ing, past, o = {}) => ({ w, en: base, base, s3, ing, past, kind: 'verb', ...o });
const VERBS = [
  Vb('gel', 'come', 'comes', 'coming', 'came'), Vb('git', 'go', 'goes', 'going', 'went', { soft: 1 }),
  Vb('yap', 'do', 'does', 'doing', 'did', { tr: 1 }), Vb('oku', 'read', 'reads', 'reading', 'read', { tr: 1 }),
  Vb('bekle', 'wait', 'waits', 'waiting', 'waited'), Vb('ara', 'call', 'calls', 'calling', 'called', { tr: 1 }),
  Vb('söyle', 'say', 'says', 'saying', 'said', { tr: 1 }), Vb('iç', 'drink', 'drinks', 'drinking', 'drank', { tr: 1 }),
  Vb('al', 'buy', 'buys', 'buying', 'bought', { tr: 1 }), Vb('ver', 'give', 'gives', 'giving', 'gave', { tr: 1 }),
  Vb('bil', 'know', 'knows', 'knowing', 'knew', { tr: 1 }), Vb('gör', 'see', 'sees', 'seeing', 'saw', { tr: 1 }),
  Vb('otur', 'sit', 'sits', 'sitting', 'sat'), Vb('çalış', 'work', 'works', 'working', 'worked'),
  Vb('konuş', 'talk', 'talks', 'talking', 'talked'), Vb('anla', 'understand', 'understands', 'understanding', 'understood', { tr: 1 }),
  Vb('sev', 'love', 'loves', 'loving', 'loved', { tr: 1 }), Vb('iste', 'want', 'wants', 'wanting', 'wanted', { tr: 1 }),
  Vb('başla', 'start', 'starts', 'starting', 'started'), Vb('bul', 'find', 'finds', 'finding', 'found', { tr: 1 }),
  Vb('kal', 'stay', 'stays', 'staying', 'stayed'), Vb('öğren', 'learn', 'learns', 'learning', 'learned', { tr: 1 }),
  Vb('yüz', 'swim', 'swims', 'swimming', 'swam'), Vb('koş', 'run', 'runs', 'running', 'ran'),
  Vb('uyu', 'sleep', 'sleeps', 'sleeping', 'slept'), Vb('düşün', 'think', 'thinks', 'thinking', 'thought', { tr: 1 }),
  Vb('unut', 'forget', 'forgets', 'forgetting', 'forgot', { tr: 1 }), Vb('izle', 'watch', 'watches', 'watching', 'watched', { tr: 1 }),
  Vb('yaz', 'write', 'writes', 'writing', 'wrote', { tr: 1 }), Vb('kalk', 'get up', 'gets up', 'getting up', 'got up'),
  Vb('ye', 'eat', 'eats', 'eating', 'ate', { tr: 1, yi: 'yi' }), Vb('hallet', 'handle', 'handles', 'handling', 'handled', { tr: 1, soft: 1 }),
];
const ROOTS = [...NOUNS, ...VERBS];
const findRoot = (w, kind) => ROOTS.find(r => r.w === w && (!kind || r.kind === kind));
function typedRoot(w, kind) {
  w = lc(w.trim()).replace(/(mak|mek)$/, m => kind === 'verb' ? '' : m);
  const known = findRoot(w, kind); if (known) return known;
  const last = w.split(' ').pop();
  const soft = kind === 'verb' ? (['git', 'et'].includes(last) || ET_VERBS.includes(last)) : (vowelCount(w) > 1 && /[pçtk]$/.test(w));
  return { w, en: '', kind, soft, typed: 1 };
}

/* ---------- curriculum ---------- */
const GROUPS = [['talk', 'Speaking'], ['sounds', 'Sound rules'], ['nouns', 'Nouns'], ['verbs', 'Verbs'], ['sentences', 'Building sentences']];
const RULES = [
{ id: 'glue', g: 'talk', t: 'Conversation glue',
  a: 'Fast learners memorize a few dozen “glue” phrases before anything else: ways to stall, react, ask for help and be polite. They keep a conversation alive while your grammar catches up — and Turkish has a fixed social phrase for almost every moment, so using them makes you sound instantly more natural.',
  r: 'Learn these as whole chunks, not grammar. Say each one out loud until it comes out without thinking.',
  fx: [['stall', 'Şey… · Yani… · Bir dakika, düşüneyim.'], ['react', 'Aynen! · Ciddi misin? · Haklısın.'], ['get help', 'Tekrar eder misin? · Bu ne demek?'], ['be warm', 'Kolay gelsin · Eline sağlık · Geçmiş olsun']],
  ex: [['Tekrar eder misin?', 'Could you say that again?'], ['Bir dakika, düşüneyim.', 'One second, let me think.'], ['Aynen!', 'Exactly!'], ['Eline sağlık!', 'Said to whoever cooked or made something.']],
  p: '“Kolay gelsin” is for someone working; “Eline sağlık” is for someone who cooked or made something. Mixing them up is a classic learner tell.' },
{ id: 'script', g: 'talk', t: 'Your script',
  a: 'Polyglots prepare the conversation they’ll have a hundred times — who you are, what you do, why Turkish — and drill it until it’s automatic. Then your brain is free for the parts you can’t predict.',
  r: 'Keep 10–15 lines about your own life. Practice them in speaking drills until you can say each one without pausing. Rewrite them with Claude on the Me tab.',
  fx: [['who you are', 'Ben …'], ['what you do', '… olarak çalışıyorum'], ['why Turkish', 'Türkçe öğreniyorum çünkü …']],
  ex: [['Miami’de yaşıyorum.', 'I live in Miami.'], ['İki yıldan fazladır Türkçe öğreniyorum.', 'I’ve been learning Turkish for more than two years.']],
  p: 'Keep lines short. Two short sentences beat one long one when you’re speaking.' },
{ id: 'harmony2', g: 'sounds', t: 'Two-way vowel harmony', sf: 1,
  a: 'English does a tiny version of this: “a pear” but “an apple”. The little word adapts so your mouth doesn’t work harder. Turkish endings adapt to the vowel right before them.',
  r: 'Look at the last vowel of the word. Back vowels (a ı o u) take an a-ending; front vowels (e i ö ü) take an e-ending. Every ending written with a capital A does this: -lAr, -DA, -DAn, -(y)A.',
  fx: [['a ı o u', '→ a'], ['e i ö ü', '→ e']],
  ex: [['kitap*lar*', 'books'], ['ev*ler*', 'houses'], ['okul*da*', 'at school'], ['göz*den*', 'from the eye']],
  p: 'Only the last vowel counts: telefon-lar, arkadaş-lar. A few loanwords break it — saat-ler, kalp-ler — because their last vowel is secretly front.' },
{ id: 'harmony4', g: 'sounds', t: 'Four-way vowel harmony', sf: 1,
  a: 'Same idea, finer tuning. The ending copies two things from the last vowel: front or back, and lips rounded or not. Try saying “okulı” — your lips are still round from the u, so it comes out okulu.',
  r: 'Endings written with a capital I (-(y)I, -(I)m, -DI, -mIş, -(I)yor…) pick one of four vowels.',
  fx: [['a ı', '→ ı'], ['e i', '→ i'], ['o u', '→ u'], ['ö ü', '→ ü']],
  ex: [['kız*ı*', 'the girl'], ['ev*i*', 'the house'], ['okul*u*', 'the school'], ['göz*ü*', 'the eye'], ['gel*di* · yap*tı* · oku*du* · gör*dü*', 'came · did · read · saw']],
  p: 'Two pieces never change: the “yor” of -iyor and -ki. Only the vowel before -yor harmonizes: geliyor, yapıyor, okuyor, görüyor.' },
{ id: 'soften', g: 'sounds', t: 'Consonant softening', sf: 1,
  a: 'Americans say “water” like “wadder” — a t between two vowels gets lazy. Turkish writes the laziness down: when a vowel ending lands on p, ç, t or k, they soften.',
  r: 'p → b, ç → c, t → d, k → ğ (nk → ng) before a vowel. Mostly in words of two or more syllables; most one-syllable words stay hard. The -DIK and -(y)AcAK endings soften too: geleceğim, okuduğum.',
  fx: [['p', '→ b'], ['ç', '→ c'], ['t', '→ d'], ['k', '→ ğ']],
  ex: [['kita*b*ı', 'the book (kitap)'], ['çocu*ğ*um', 'my child (çocuk)'], ['ağa*c*a', 'to the tree (ağaç)'], ['ren*g*i', 'its color (renk)'], ['to*p*u', 'the ball (top — no change)']],
  p: 'Learn exceptions as you meet them: a few one-syllable words do soften (renk → rengi, git → gidiyor, et → ediyor), and some loanwords never do (şirket → şirketi, saat → saati).' },
{ id: 'dt', g: 'sounds', t: 'D becomes T', sf: 1,
  a: 'You already do this in English: “played” ends in a d-sound, “walked” in a t-sound. After a hard, breathy consonant the D hardens.',
  r: 'Endings that start with D (-DA, -DAn, -DI, -DIK, -DIr) turn into T after the hard consonants f s t k ç ş h p. All eight hide in the phrase “fıstıkçı şahap” (Şahap the pistachio seller).',
  fx: [['f s t k ç ş h p', '→ t'], ['anything else', '→ d']],
  ex: [['kitap*ta*', 'in the book'], ['ev*de*', 'at home'], ['iş*ten*', 'from work'], ['yap*tı* · git*ti* · gel*di*', 'did · went · came'], ['Türk*çe* · kahve*ci*', 'Turkish · coffee seller (C → ç too)']],
  p: 'C-endings follow the same rule: -CI and -CA become ç after hard consonants: kahveci but işçi, Türkçe.' },
{ id: 'buffer', g: 'sounds', t: 'Buffer letters (y, s, n)', sf: 1,
  a: 'English says “an apple” because “a apple” makes two vowels collide. Turkish never lets vowels touch across an ending — it slips in y, s or n.',
  r: 'y is the default glue (araba-y-a, oku-y-acak). s is only for his/her (araba-s-ı). n is for the genitive (araba-n-ın) — and after his/her or -ki, case endings grab an extra n: evi-n-de, arabası-n-ı.',
  fx: [['(y)', 'most endings'], ['(s)', 'his / her / its'], ['(n)', 'genitive, and after his/her']],
  ex: [['araba*y*a', 'to the car'], ['araba*s*ı', 'his car'], ['araba*n*ın', 'of the car'], ['evi*n*de', 'in his house'], ['masadaki*n*i', 'the one on the table (as object)']],
  p: 'After a consonant the buffer vanishes and a helper vowel may appear instead: ev-i (not ev-yi), ev-im, kitab-ım.' },
{ id: 'cases', g: 'nouns', t: 'The six cases', sf: 1,
  a: 'English puts little words before the noun: in the house, from the house. Turkish glues them after it: ev-de, ev-den. Think of them as prepositions that moved to the back.',
  r: 'Six endings do almost all the work of English prepositions.',
  fx: [['-(y)I', 'the (specific object)'], ['-(y)A', 'to'], ['-DA', 'in / at'], ['-DAn', 'from / than'], ['-(n)In', "of / 's"], ['-(y)lA', 'with / by']],
  ex: [['Ofis*e* gidiyorum.', 'I’m going to the office.'], ['Miami*’de* yaşıyorum.', 'I live in Miami.'], ['İş*ten* geldim.', 'I came from work.'], ['Telefon*la* konuşuyor.', 'She’s talking on the phone.']],
  p: 'Names take an apostrophe before endings (Miami’de, Ali’yi), but harmony still follows the sound.' },
{ id: 'accusative', g: 'nouns', t: 'Accusative = “the” for objects',
  a: 'Turkish has no word for “the”. On direct objects, the -(y)I ending does that job: it says “this specific one”.',
  r: 'Put -(y)I on a direct object when it’s specific: names, pronouns, this/that, things already mentioned, anything with a possessive. Leave it off for general or “any” objects.',
  fx: [['Kitap okuyorum.', 'I’m reading (a book / books).'], ['Kitabı okuyorum.', 'I’m reading the book.']],
  ex: [['Kahve içtim.', 'I had coffee.'], ['Kahve*yi* içtim.', 'I drank the coffee (that one).'], ['Ali*’yi* gördüm.', 'I saw Ali.'], ['Bana verdiğin kitab*ı* okuyorum.', 'I’m reading the book you gave me.']],
  p: 'Only for direct objects. Lots of verbs want another case instead: -e başlamak (start), -den korkmak (be afraid of), -e bakmak (look at), -e binmek (get on).' },
{ id: 'possessive', g: 'nouns', t: 'Possessives and “of” chains', sf: 1,
  a: 'English marks “John’s car” once. Turkish marks it twice: Ali’nin arabası = “Ali-of car-his”. Both the owner and the thing owned wear a tag.',
  r: 'The owned thing takes -(I)m, -(I)n, -(s)I, -(I)mIz, -(I)nIz or -lArI. The owner takes the genitive -(n)In. When it’s a type rather than an owner (Turkish coffee, city center), drop the genitive: Türk kahvesi, şehir merkezi.',
  fx: [['ev-im', 'my house'], ['ev-in', 'your house'], ['ev-i', 'his/her house'], ['ev-imiz', 'our house'], ['ev-iniz', 'your (pl.) house'], ['ev-leri', 'their house']],
  ex: [['Şirket*in* ofis*i*', 'the company’s office'], ['Arkadaşım*ın* ev*i*', 'my friend’s house'], ['Türk kahve*si*', 'Turkish coffee (a type)'], ['bilgisayar şifre*si*', 'computer password (a type)']],
  p: 'The pronouns benim, senin… are optional — the ending already says it. Use them for emphasis.' },
{ id: 'ki', g: 'nouns', t: '-ki: “the one that’s…”',
  a: '-ki works like English “the one”: evdeki = “the one at home”, benimki = “mine (my one)”. It turns a place or an owner into an adjective or a pronoun.',
  r: 'After the locative it makes an adjective of place or time: masadaki kahve = the coffee on the table. After the genitive it makes a possessive pronoun: benimki = mine, Ali’ninki = Ali’s. It can take more endings: evdekiler (the ones at home), seninkini (yours, as object).',
  fx: [['-DA + ki', 'the … in / at'], ['-(n)In + ki', 'mine, yours, Ali’s'], ['time word + ki', 'today’s, yesterday’s']],
  ex: [['masa*daki* kahve', 'the coffee on the table'], ['Miami*’deki* ofis', 'the office in Miami'], ['benim*ki*', 'mine'], ['bugün*kü* toplantı', 'today’s meeting'], ['ev*dekiler*', 'the ones at home']],
  p: '-ki ignores vowel harmony: odadaki, never odadakı. Only bugünkü, dünkü and öbürkü bend.' },
{ id: 'iyor', g: 'verbs', t: '-iyor: right now and these days',
  a: 'Mostly English -ing: geliyorum = I’m coming. Turkish stretches it further — for what’s going on these days, and for near-future plans (Yarın gidiyorum = I’m going tomorrow).',
  r: 'Stem + I (four-way) + yor + person. A vowel at the end of the stem drops first: bekle → bekliyor, ara → arıyor, oku → okuyor. The “yor” never changes.',
  fx: [['gel-iyor-um', 'I’m coming'], ['gel-iyor-sun', 'you’re coming'], ['gel-iyor', 'he/she’s coming'], ['gel-iyor-uz', 'we’re coming'], ['gel-iyor-lar', 'they’re coming']],
  ex: [['Çalış*ıyorum*.', 'I’m working.'], ['Ne düşün*üyorsun*?', 'What are you thinking?'], ['Bu hafta evden çalış*ıyoruz*.', 'We’re working from home this week.'], ['Gel*miyor*.', 'He’s not coming.']],
  p: 'Watch these: de → diyor, ye → yiyor, git → gidiyor, et → ediyor.' },
{ id: 'aorist', g: 'verbs', t: 'Aorist (geniş zaman)',
  a: 'The “wide tense”, not tied to now. It covers English “I smoke” (habit), “water boils at 100°” (fact) and “I’ll get it!” (willingness). Offers and polite requests use it too: Çay içer misin? Kapıyı açar mısın?',
  r: 'One-syllable stems take -Ar (yap-ar, iç-er), except 13 that take -Ir: al, bil, bul, dur, gel, gör, kal, ol, öl, san, ver, var, vur. Longer stems take -Ir (çalış-ır, otur-ur). Vowel-final stems take just -r (oku-r, bekle-r).',
  fx: [['one syllable', '-Ar'], ['the 13 + longer stems', '-Ir'], ['ends in a vowel', '-r'], ['negative', '-mAz (I: -mAm, we: -mAyIz)']],
  ex: [['Sigara iç*er* misin?', 'Do you smoke?'], ['Merak etme, ben hallede*rim*.', 'Don’t worry, I’ll handle it.'], ['Et ye*mem*.', 'I don’t eat meat.'], ['Pencereyi aç*ar* mısın?', 'Could you open the window?']],
  p: 'Not a clean match for English simple present. “I’m working from home this week” is -iyor (temporary). “I work from home” as a lifestyle can be either; the aorist sounds more general.' },
{ id: 'past', g: 'verbs', t: 'Two pasts: -DI and -mIş',
  a: '-DI is the eyewitness past: I saw it happen. -mIş is the “apparently / turns out” past: you heard it, inferred it, or just noticed the result. Like adding “apparently” to the sentence.',
  r: '-DI takes the short endings (geldim, geldin, geldi, geldik, geldiniz, geldiler). -mIş takes the normal ones (gelmişim, gelmişsin, gelmiş…). Put -DI after -iyor for “was …ing”: geliyordum.',
  fx: [['-DI', 'I saw it happen'], ['-mIş', 'heard, inferred, surprised'], ['-iyordu', 'was …ing']],
  ex: [['Dün onu gör*düm*.', 'I saw him yesterday.'], ['Bak, yağmur yağ*mış*!', 'Look, it rained! (the street is wet)'], ['Ahmet’in şirketi satıl*mış*.', 'Apparently Ahmet’s company was sold.'], ['Seni arı*yordum*.', 'I was looking for you.']],
  p: '-mIş is everywhere in gossip, news and stories — and in sudden discoveries: Kapı açıkmış! = The door was open (I just noticed).' },
{ id: 'future', g: 'verbs', t: 'Future -(y)AcAK',
  a: 'Plain English “will / going to”. The one twist: its k softens to ğ when a vowel ending follows.',
  r: 'Stem + (y)AcAK + person: gel-eceğ-im, gid-ecek-sin, oku-y-acak, yap-acağ-ız.',
  fx: [['gel-eceğ-im', 'I will come'], ['gel-ecek-sin', 'you will come'], ['gel-ecek', 'he/she will come'], ['gel-eceğ-iz', 'we will come']],
  ex: [['Toplantıdan sonra ara*yacağım*.', 'I’ll call after the meeting.'], ['Yarın Miami’ye gel*ecekler*.', 'They’ll come to Miami tomorrow.'], ['Bunu unutma*yacağım*.', 'I won’t forget this.']],
  p: 'In speech you’ll hear gelcem, yapcaz — casual -AcAK. Write it in full.' },
{ id: 'abil', g: 'verbs', t: 'Can and can’t',
  a: '-(y)Abil literally contains bil (to know), like “know how to”. It sits between the stem and the tense, the way “can” sits before the verb. Can’t is its own ending: -(y)AmA.',
  r: 'Can: stem + (y)Abil + tense (gelebilirim, gelebildim). Can’t: stem + (y)AmA + tense (gelemem, gelemedim).',
  fx: [['-(y)Abil-', 'can'], ['-(y)AmA-', 'can’t']],
  ex: [['Türkçe konuş*abiliyorum*.', 'I can speak Turkish.'], ['Bugün gel*emem*.', 'I can’t come today.'], ['Uyu*yamadım*.', 'I couldn’t sleep.'], ['Yardım ed*ebilir* misin?', 'Can you help?']],
  p: 'Gelebilir also means “he might come” — possibility, not only ability.' },
{ id: 'causative', g: 'verbs', t: 'Causatives: make it happen',
  a: 'English has a few pairs like rise / raise. Turkish makes them on demand: add an ending and “stop” becomes “stop something”, “do” becomes “have it done”.',
  r: 'Most verbs take -DIr (dur → durdur, yap → yaptır, öl → öldür). Vowel-final stems and many longer -l/-r stems take -t (bekle → beklet, oku → okut, anla → anlat, otur → oturt). A short list takes -Ir/-Ar (bit → bitir, düş → düşür, piş → pişir, kaç → kaçır, çık → çıkar). They stack: yap-tır-t.',
  fx: [['-DIr', 'most verbs'], ['-t', 'after a vowel, many -l / -r'], ['-Ir / -Ar', 'a short list']],
  ex: [['Araba dur*du*. → Arabayı dur*dur*dum.', 'The car stopped. → I stopped the car.'], ['Saçımı kes*tir*dim.', 'I had my hair cut.'], ['Beni çok bekle*t*tin.', 'You kept me waiting a long time.'], ['Ne olduğunu anla*t*.', 'Tell me what happened. (understand → make understand)']],
  p: 'The person you make do it usually goes in the dative: Çocuğa süt içirdim (I got the kid to drink milk).' },
{ id: 'lazim', g: 'sentences', t: 'Need to and must',
  a: 'Turkish says “my going is necessary” where English says “I need to go”. The verb becomes a noun (-mA) and wears the owner tag: gitmem = my going.',
  r: 'Verb + mA + possessive + lazım (or gerek). For a thing, put the person in the dative: Bana su lazım (water is necessary to me). For “must / should”, use -mAlI: gitmeliyim.',
  fx: [['gitmem lazım', 'I need to go'], ['gitmen lazım', 'you need to'], ['gitmesi lazım', 'he/she needs to'], ['gitmemiz lazım', 'we need to'], ['Bana … lazım', 'I need (a thing)'], ['-mAlI', 'must / should']],
  ex: [['Yarın erken kalk*mam* lazım.', 'I need to get up early tomorrow.'], ['Bu raporu bitir*memiz* lazım.', 'We need to finish this report.'], ['Bana bir şarj aleti lazım.', 'I need a charger.'], ['Daha çok uyu*malısın*.', 'You should sleep more.']],
  p: 'The possessive has to match the person: “I need to go” is gitmem lazım, never gitmesi.' },
{ id: 'mak_ma', g: 'sentences', t: '-mAk or -mA: same or different subject',
  a: '“I want to come” vs “I want Mom to come.” English switches structure with “to”. Turkish says “I want my mother’s coming”: the second subject becomes an owner, and the verb-noun wears its possessive.',
  r: 'Same subject → -mAk: Gelmek istiyorum. Different subject → -mA + possessive (+ case): Annemin gelmesini istiyorum. The case comes from the main verb: istemek and sevmek take -(y)I, başlamak and karar vermek take -(y)A, korkmak takes -DAn.',
  fx: [['same subject', '-mAk'], ['different subject', '-mA + possessive'], ['-mAk + (y)I / (y)A', 'k drops: -mAyI, -mAyA'], ['-mAk + DAn', 'k stays: -mAktAn']],
  ex: [['Gel*mek* istiyorum.', 'I want to come.'], ['Annemin gel*mesini* istiyorum.', 'I want my mom to come.'], ['Yüz*meyi* seviyorum.', 'I love swimming.'], ['Türkçe öğren*meye* başladım.', 'I started learning Turkish.'], ['Uç*maktan* korkuyor.', 'She’s afraid of flying.']],
  p: 'With a case, -mAk loses its k before a vowel (yüzmek → yüzmeyi) but keeps it before a consonant (yüzmekten).' },
{ id: 'dik', g: 'sentences', t: '-DIK and -(y)AcAK: “that I did / will do”',
  a: 'English: “the book that I read”. Turkish flips it into “my-reading book”: okuduğum kitap. The “I” becomes a possessive on the verb. This one pattern replaces most English that / which / what clauses.',
  r: 'Verb + DIK (past or present) or (y)AcAK (future) + a possessive for the subject. As an adjective it goes before the noun (okuduğum kitap). As a noun it takes a case: Geldiğini biliyorum (I know that you came).',
  fx: [['-DIğIm', 'that I …'], ['-DIğIn', 'that you …'], ['-DIğI', 'that he/she …'], ['-(y)AcAğIm', 'that I will …']],
  ex: [['Oku*duğum* kitap', 'the book I read / am reading'], ['Git*tiğimiz* restoran', 'the restaurant we went to'], ['Ne yap*acağımı* bilmiyorum.', 'I don’t know what I’ll do.'], ['Türkçe öğren*diğini* biliyorum.', 'I know you’re learning Turkish.']],
  p: 'If the noun is the one doing the action, use -(y)An instead: arayan adam (the man who called) vs aradığım adam (the man I called).' },
{ id: 'an', g: 'sentences', t: '-(y)An: “who / that does”',
  a: 'Like English -ing used as an adjective: “the waiting man” = bekleyen adam. Whenever the noun you’re describing is the one doing the verb, it’s -(y)An.',
  r: 'Verb + (y)An, no person ending — the noun itself is the subject. It works as a noun too: gelenler (the ones who came).',
  fx: [['-(y)An', 'who / that does (or did)'], ['-mAyAn', 'who doesn’t / didn’t']],
  ex: [['Kapıda bekle*yen* adam kim?', 'Who’s the man waiting at the door?'], ['Türkçe bil*en* birini arıyoruz.', 'We’re looking for someone who speaks Turkish.'], ['Toplantıya katıl*an*lar', 'the people who joined the meeting']],
  p: 'Subject → -(y)An. Anything else (object, place, time) → -DIK + possessive.' },
{ id: 'ken_inca', g: 'sentences', t: 'Linking actions: when, while, after, before',
  a: 'Instead of separate words like “when” or “while”, Turkish glues the connector onto the first verb. Tense and person live only on the last verb.',
  r: 'Pick the ending for the link you want.',
  fx: [['-(y)IncA', 'when / once'], ['aorist + -ken', 'while'], ['-DIktAn sonra', 'after'], ['-mAdAn (önce)', 'before / without'], ['-(y)ArAk', 'by …ing'], ['-(y)Ip', '… and (then)']],
  ex: [['Eve gel*ince* seni ararım.', 'I’ll call you when I get home.'], ['Yemek yer*ken* telefona bakma.', 'Don’t look at your phone while eating.'], ['Kahvaltı yap*tıktan* sonra çalışırım.', 'After breakfast I work.'], ['Evden çık*madan* önce ışıkları kapat.', 'Turn off the lights before you leave.'], ['Sabah kalk*ıp* kahve yaptım.', 'I got up and made coffee.']],
  p: '-(y)Ip borrows the tense and person of the final verb: kalkıp yaptım = I got up and I made.' },
{ id: 'conditional', g: 'sentences', t: 'If and wish: -sA',
  a: '-sA means “if”. On the aorist it’s a real, likely condition (gelirse = if he comes). On the bare verb it’s hypothetical or a wish (gelse = if only he came).',
  r: 'Real: aorist + sA + person (olursa, gelirsem). Wish or what-if: stem + sA + short endings (olsan, gelsem), often with keşke (I wish).',
  fx: [['aorist + -sA', 'if (real)'], ['stem + -sA', 'if only / what if'], ['keşke + -sA', 'I wish'], ['-sAk mı?', 'shall we?']],
  ex: [['Vaktim ol*ursa* gelirim.', 'If I have time, I’ll come.'], ['Yağmur yağ*arsa* maç iptal olur.', 'If it rains, the match gets cancelled.'], ['Keşke burada ol*san*.', 'I wish you were here.'], ['Bu akşam sinemaya git*sek* mi?', 'Shall we go to the cinema tonight?']],
  p: '-sAk mı? is the everyday way to suggest something: Gitsek mi? (Shall we go?)' },
];
const RULE = Object.fromEntries(RULES.map(r => [r.id, r]));

/* ---------- curated sentences (gap fill / choice) ---------- */
const DIST = {"gelmesini": ["gelmek", "gelmeyi", "gelmemizi"], "yatmak": ["yatmamı", "yatmasını", "yatıyorum"], "etmeni": ["etmek", "etmesini", "etmemi"], "oynamayı": ["oynamak", "oynamaya", "oynamasını"], "öğrenmeye": ["öğrenmeyi", "öğrenmek", "öğrenmekten"], "yapmaktan": ["yapmayı", "yapmaya", "yapmak"], "aramamı": ["aramak", "aramasını", "aramanı"], "izlemeye": ["izlemeyi", "izlemekten", "izlemek"], "kalkmam": ["kalkmak", "kalkması", "kalkıyorum"], "bitirmemiz": ["bitirmek", "bitirmesi", "bitirdik"], "içmen": ["içmek", "içmem", "içmesi"], "bilmesi": ["bilmek", "bilmem", "bilmen"], "masadaki": ["masada", "masanın", "masadan"], "benimki": ["benim", "bende", "benimkini"], "bugünkü": ["bugün", "bugünde", "bugünden"], "Miami’deki": ["Miami’de", "Miami’nin", "Miami’den"], "hallederim": ["hallettim", "halletmem", "hallediyordum"], "kestirdim": ["kestim", "kesildim", "kesiyorum"], "durdur": ["dur", "durdu", "durmak"], "beklettin": ["bekledin", "bekletti", "bekliyorsun"], "anlatır": ["anlar", "anlattın", "anlamaz"], "indirdim": ["indim", "iniyorum", "indirmek"], "okuduğum": ["okuyan", "okudum", "okuyacağım"], "Gittiğimiz": ["Giden", "Gittik", "Gideceğimiz"], "yapacağımı": ["yaptığımı", "yapmak", "yapacağım"], "öğrendiğini": ["öğrenmeni", "öğrenen", "öğreniyorsun"], "söylediği": ["söyleyen", "söyledi", "söylemesi"], "bekleyen": ["beklediği", "bekliyor", "bekleyecek"], "bilen": ["bildiği", "bilir", "bilmek"], "gelince": ["gelirken", "geldikten", "gelmeden"], "yerken": ["yiyince", "yedikten", "yemeden"], "yaptıktan": ["yapınca", "yaparken", "yapmadan"], "çıkmadan": ["çıkınca", "çıktıktan", "çıkarken"], "yürüyerek": ["yürüyünce", "yürürken", "yürüyüp"], "kalkıp": ["kalkarak", "kalkmadan", "kalkıyorum"], "olursa": ["olsa", "oldu", "olmadan"], "olsan": ["olursan", "oldun", "olacaksın"], "yağarsa": ["yağdı", "yağıyor", "yağmadan"], "Ali’yi": ["Ali", "Ali’ye", "Ali’den"], "Şirketin": ["Şirket", "Şirketi", "Şirketten"], "evi": ["ev", "evim", "evde"]};
const G = (rule, tr, hint, ans, en, why) => ({ type: 'gap', rule, tr, hint, ans: [].concat(ans), en, why, d: DIST[[].concat(ans)[0]] || [] });
const C = (rule, q, opts, a, why, tr) => ({ type: 'choice', rule, q, opts, a, why, tr });
const CURATED = [
  G('mak_ma', 'Yatırımcıların toplantıya ___ istiyoruz.', 'gel-', ['gelmesini', 'gelmelerini'], 'We want the investors to come to the meeting.', 'Different subject (the investors) → -mA + their possessive + accusative, because istemek takes an object. With a plural subject, gelmesini and gelmelerini are both fine.'),
  G('mak_ma', 'Bu akşam erken ___ istiyorum.', 'yat-', 'yatmak', 'I want to go to bed early tonight.', 'Same subject (I want, I go to bed) → plain -mAk.'),
  G('mak_ma', 'Senin bana yardım ___ istiyorum.', 'et-', 'etmeni', 'I want you to help me.', 'Different subject (you) → -mA + your (-n) + accusative (-i): etmeni.'),
  G('mak_ma', 'Akşamları satranç ___ seviyorum.', 'oyna-', 'oynamayı', 'I love playing chess in the evenings.', 'sevmek takes an object → accusative. -mAk + (y)I loses its k: oynamak → oynamayı.'),
  G('mak_ma', 'Türkçe ___ başladım.', 'öğren-', 'öğrenmeye', 'I started learning Turkish.', 'başlamak wants the dative. -mAk + (y)A loses its k: öğrenmeye.'),
  G('mak_ma', 'Hata ___ korkma!', 'yap-', 'yapmaktan', 'Don’t be afraid of making mistakes!', 'korkmak takes the ablative -DAn. Before a consonant ending, -mAk keeps its k: yapmaktan.'),
  G('mak_ma', 'Annem benim ___ istiyor.', 'ara-', 'aramamı', 'My mom wants me to call.', 'Different subject (me) → -mA + my (-m) + accusative (-ı): aramamı.'),
  G('mak_ma', 'Bilim kurgu filmleri ___ bayılırım.', 'izle-', 'izlemeye', 'I’m crazy about watching sci-fi movies.', 'bayılmak (to love, lit. faint for) takes the dative → izlemeye.'),
  C('mak_ma', 'How do you say “I want you to come”?', ['Gelmek istiyorum.', 'Gelmeni istiyorum.', 'Gelmeyi istiyorum.', 'Gelmesini istiyorum.'], 1, 'The one coming (you) is not the one wanting (I) → -mA + your (-n) + accusative.'),
  C('mak_ma', '“My mom wants to come.” Annem ___ istiyor.', ['gelmek', 'gelmesini', 'gelmemi'], 0, 'Same subject — Mom wants, Mom comes → -mAk.'),
  C('mak_ma', '“I decided to move to Istanbul.” İstanbul’a taşınmaya karar verdim. Why taşınmaya?', ['karar vermek takes the dative, and -mAk drops its k', 'It’s the future tense', 'Accusative because it’s specific'], 0, 'karar vermek wants -(y)A. -mAk + (y)A → -mAyA.'),
  G('lazim', 'Yarın erken ___ lazım.', 'kalk-, I', 'kalkmam', 'I need to get up early tomorrow.', 'lazım works like “my getting up is necessary”: -mA + my (-m).'),
  G('lazim', 'Bu raporu bugün ___ lazım.', 'bitir-, we', 'bitirmemiz', 'We need to finish this report today.', '-mA + our (-mIz): bitirmemiz.'),
  G('lazim', 'Daha çok su ___ lazım.', 'iç-, you', 'içmen', 'You need to drink more water.', '-mA + your (-n): içmen.'),
  G('lazim', 'Onun bunu ___ lazım.', 'bil-, he/she', 'bilmesi', 'He needs to know this.', '-mA + his (-sI, with the s buffer after a vowel): bilmesi.'),
  C('lazim', 'How do you say “I need a charger”?', ['Bana bir şarj aleti lazım.', 'Benim bir şarj aleti lazım.', 'Ben bir şarj aleti lazımım.'], 0, 'For things, the person who needs it goes in the dative: bana lazım = “necessary to me”.'),
  C('lazim', '“You should rest.”', ['Dinlenmelisin.', 'Dinlenmen lazımsın.', 'Dinlenmeksin.'], 0, '-mAlI + person = must / should: dinlen-meli-sin.'),
  G('ki', '___ kahve soğudu.', 'masa, on + -ki', 'masadaki', 'The coffee on the table got cold.', 'Locative + ki turns “on the table” into an adjective: the coffee that’s on the table.'),
  G('ki', 'Bu telefon senin mi? — Hayır, ___ siyah.', 'ben, mine', 'benimki', 'Is this phone yours? — No, mine is black.', 'Genitive + ki = possessive pronoun: benim + ki = mine.'),
  G('ki', '___ toplantı iptal oldu.', 'bugün + -ki', 'bugünkü', 'Today’s meeting was cancelled.', 'Time words take -ki directly. Bugün is one of the three words where -ki harmonizes: bugünkü.'),
  G('ki', '___ arkadaşlarım soğuğu sevmez.', 'Miami, in + -ki', 'Miami’deki', 'My friends in Miami don’t like the cold.', 'Miami’de (in Miami) + ki → Miami’deki: the ones in Miami.'),
  C('ki', 'What does “evdekiler” mean?', ['the houses', 'the ones at home', 'in the houses', 'our homes'], 1, 'ev-de (at home) + ki (the one) + ler (plural) = the ones at home.'),
  C('ki', 'Which spelling is right?', ['odadakı', 'odadaki', 'odadakü'], 1, '-ki never follows vowel harmony.'),
  C('ki', '“Your car is newer than mine.” Senin araban ___ daha yeni.', ['benimkinden', 'benimden', 'benimkiye'], 0, 'benimki (mine) + n + den (than): after -ki, cases take an extra n.'),
  C('aorist', '“Do you smoke?” (as a habit)', ['Sigara içiyor musun?', 'Sigara içer misin?'], 1, 'The aorist asks about habits and character. İçiyor musun? sounds more like “are you smoking (these days / now)?”.'),
  C('aorist', 'Offering: “Would you like some tea?”', ['Çay içer misin?', 'Çay içiyor musun?'], 0, 'Offers use the aorist question.'),
  C('aorist', 'Polite request: “Could you open the window?”', ['Pencereyi açar mısın?', 'Pencereyi açıyor musun?'], 0, 'Requests use the aorist question too.'),
  C('aorist', '“I’m working from home this week.”', ['Bu hafta evden çalışıyorum.', 'Bu hafta evden çalışırım.'], 0, 'Temporary, ongoing → -iyor.'),
  C('aorist', '“Water boils at 100 degrees.”', ['Su 100 derecede kaynar.', 'Su 100 derecede kaynıyor.'], 0, 'General truths → aorist.'),
  G('aorist', 'Merak etme, ben ___.', 'hallet-, I', 'hallederim', 'Don’t worry, I’ll handle it.', 'Aorist = willingness or a promise (“I’ll do it”). hallet- follows et → eder, and t softens before the vowel.'),
  C('aorist', '“I don’t eat meat.” (I’m vegetarian)', ['Et yemem.', 'Et yemiyorum.'], 0, 'Character and habit → aorist. Negative aorist with “I” is -mAm. (Yemiyorum is heard too, but sounds more like “these days”.)'),
  C('aorist', '“I’ll call you tomorrow.” (casual promise)', ['Yarın seni ararım.', 'Yarın seni arıyorum.'], 0, 'A promise or willingness → aorist. Arıyorum would mean “I’m calling you (now)”.'),
  C('past', 'You look outside and the street is wet. “Oh, it rained!”', ['Yağmur yağdı!', 'Yağmur yağmış!'], 1, 'You didn’t see it — you’re inferring from the result → -mIş.'),
  C('past', 'Passing on news you heard: “Apparently Ahmet’s company was sold.”', ['Ahmet’in şirketi satıldı.', 'Ahmet’in şirketi satılmış.'], 1, 'Hearsay → -mIş.'),
  C('past', '“I saw him yesterday.”', ['Dün onu gördüm.', 'Dün onu görmüşüm.'], 0, 'You witnessed it yourself → -DI.'),
  C('past', '“I was looking for you.”', ['Seni arıyordum.', 'Seni aradım.', 'Seni arardım.'], 0, '-iyor + -DI = was …ing.'),
  G('causative', 'Saçımı ___.', 'kes-, have it done, I, past', 'kestirdim', 'I got my hair cut.', 'Causative -DIr = have someone else do it: kes-tir-di-m.'),
  G('causative', 'Lütfen arabayı ___.', 'dur-, stop it (command)', 'durdur', 'Please stop the car.', 'dur- means stop (itself). To stop something, use the causative durdur-.'),
  G('causative', 'Beni çok ___.', 'bekle-, make wait, you, past', 'beklettin', 'You kept me waiting a long time.', 'Vowel-final stems take -t: bekle → beklet.'),
  G('causative', 'Bana ne olduğunu ___ mısın?', 'anla-, make understand, you', 'anlatır', 'Can you tell me what happened?', 'anla- (understand) + t = anlat- (explain, tell). Aorist question for a request.'),
  G('causative', 'Dosyayı ___.', 'in-, download, I, past', 'indirdim', 'I downloaded the file.', 'in- (go down) + causative -DIr = indir- (bring down, download).'),
  G('dik', 'Geçen hafta ___ kitap çok iyiydi.', 'oku-, I', 'okuduğum', 'The book I read last week was really good.', 'The book is not the reader → -DIK + my: oku-duğ-um.'),
  G('dik', '___ restoranı hatırlıyor musun?', 'git-, we', 'Gittiğimiz', 'Do you remember the restaurant we went to?', '-DIK + our: git-tiğ-imiz. D hardens after t.'),
  G('dik', 'Ne ___ bilmiyorum.', 'yap-, I, future', 'yapacağımı', 'I don’t know what I’m going to do.', 'Future → -(y)AcAK, + my + accusative because it’s the object of bilmek.'),
  G('dik', 'Türkçe ___ biliyorum.', 'öğren-, you', 'öğrendiğini', 'I know that you’re learning Turkish.', 'A “that…” clause → -DIK + your + accusative.'),
  G('dik', 'Toplantıda ___ şeyi unuttum.', 'söyle-, he/she', 'söylediği', 'I forgot what he said in the meeting.', '-DIK + his (-I): söyle-diğ-i şey = the thing he said.'),
  C('dik', '“the man who called”', ['arayan adam', 'aradığı adam', 'aradığım adam'], 0, 'The man did the calling → -(y)An. Aradığım adam = the man I called.'),
  C('dik', '“the company I work at”', ['çalıştığım şirket', 'çalışan şirket'], 0, 'I am the one working, not the company → -DIK + my.'),
  G('an', 'Kapıda ___ adam kim?', 'bekle-', 'bekleyen', 'Who’s the man waiting at the door?', 'The man is doing the waiting → -(y)An.'),
  G('an', 'Türkçe ___ birini arıyoruz.', 'bil-', 'bilen', 'We’re looking for someone who knows Turkish.', 'The someone does the knowing → -(y)An.'),
  C('an', '“the investors who joined the meeting”', ['toplantıya katılan yatırımcılar', 'toplantıya katıldığı yatırımcılar'], 0, 'The investors did the joining → -(y)An.'),
  C('an', '“the people who didn’t come”', ['gelmeyen insanlar', 'gelmediği insanlar', 'gelmemiş insanlar'], 0, 'Negative -(y)An: gel-me-y-en.'),
  G('ken_inca', 'Eve ___ seni ararım.', 'gel-, when', 'gelince', 'I’ll call you when I get home.', '-(y)IncA = when / as soon as.'),
  G('ken_inca', 'Yemek ___ telefona bakma.', 'ye-, while', 'yerken', 'Don’t look at your phone while eating.', 'Aorist + -ken = while: ye-r-ken.'),
  G('ken_inca', 'Kahvaltı ___ sonra çalışmaya başlarım.', 'yap-, after', 'yaptıktan', 'After breakfast I start working.', '-DIktAn sonra = after doing. D hardens after p.'),
  G('ken_inca', 'Evden ___ önce ışıkları kapat.', 'çık-, before', 'çıkmadan', 'Turn off the lights before leaving the house.', '-mAdAn önce = before doing.'),
  G('ken_inca', 'İşe ___ gidiyorum.', 'yürü-, by', 'yürüyerek', 'I go to work on foot.', '-(y)ArAk = by doing: yürü-y-erek.'),
  G('ken_inca', 'Sabah ___ kahve yaptım.', 'kalk-, and then', 'kalkıp', 'In the morning I got up and made coffee.', '-(y)Ip links two actions; the tense lives only on the last verb.'),
  G('conditional', 'Vaktim ___ gelirim.', 'ol-, if', 'olursa', 'If I have time, I’ll come.', 'Real condition → aorist + -sA: ol-ur-sa.'),
  G('conditional', 'Keşke burada ___.', 'ol-, you', 'olsan', 'I wish you were here.', 'keşke + stem + -sA + short ending: ol-sa-n.'),
  G('conditional', 'Yağmur ___ maç iptal olur.', 'yağ-, if', 'yağarsa', 'If it rains, the match gets cancelled.', 'Real condition → aorist + -sA: yağ-ar-sa.'),
  C('conditional', '“Shall we grab a coffee?”', ['Bir kahve içsek mi?', 'Bir kahve içersek mi?', 'Bir kahve içeceğiz mi?'], 0, 'stem + -sAk mı? is the go-to suggestion.'),
  C('accusative', '“I’m reading the book you gave me.”', ['Bana verdiğin kitabı okuyorum.', 'Bana verdiğin kitap okuyorum.'], 0, 'A specific book → accusative.'),
  G('accusative', 'Dün ___ gördüm.', 'Ali', 'Ali’yi', 'I saw Ali yesterday.', 'Names are always specific → accusative. Buffer y after a vowel, apostrophe on names.'),
  C('accusative', '“I drink coffee every day.”', ['Her gün kahve içerim.', 'Her gün kahveyi içerim.'], 0, 'Coffee in general, not a specific cup → no accusative.'),
  C('accusative', '“Where did you put my keys?”', ['Anahtarlarımı nereye koydun?', 'Anahtarlarım nereye koydun?'], 0, 'Possessed objects are specific → accusative.'),
  G('possessive', '___ ofisi Miami’de.', 'şirket, of', 'Şirketin', 'The company’s office is in Miami.', 'Owner gets -(n)In, owned gets -(s)I: şirketin ofisi.'),
  C('possessive', '“Turkish coffee”', ['Türk kahvesi', 'Türk’ün kahvesi', 'Türk kahve'], 0, 'A type, not an owner → no genitive, but the head still takes -(s)I.'),
  G('possessive', 'Arkadaşımın ___ çok güzel.', 'ev', 'evi', 'My friend’s house is really nice.', 'Owner in the genitive (arkadaşımın) → house takes his/her: evi.'),
  C('cases', '“I’m afraid of dogs.”', ['Köpeklerden korkuyorum.', 'Köpekleri korkuyorum.', 'Köpeklere korkuyorum.'], 0, 'korkmak takes the ablative -DAn.'),
  C('cases', '“Look at me!”', ['Bana bak!', 'Beni bak!', 'Bende bak!'], 0, 'bakmak takes the dative: bana bak.'),
];

/* ---------- causative pairs ---------- */
const CAUS = [
  ['dur', 'durdur', 'stop (itself)', 'stop something'], ['öl', 'öldür', 'die', 'kill'], ['yap', 'yaptır', 'do', 'have something done'],
  ['bekle', 'beklet', 'wait', 'keep someone waiting'], ['oku', 'okut', 'read', 'have someone read'], ['anla', 'anlat', 'understand', 'explain, tell'],
  ['bit', 'bitir', 'end', 'finish something'], ['düş', 'düşür', 'fall', 'drop'], ['piş', 'pişir', 'get cooked', 'cook something'],
  ['kaç', 'kaçır', 'escape', 'miss (a bus), kidnap'], ['gül', 'güldür', 'laugh', 'make someone laugh'], ['otur', 'oturt', 'sit', 'seat someone'],
  ['iç', 'içir', 'drink', 'make someone drink'], ['geç', 'geçir', 'pass', 'spend (time)'], ['çık', 'çıkar', 'go out', 'take out'],
  ['başla', 'başlat', 'begin', 'launch, start something'], ['kork', 'korkut', 'be afraid', 'scare'], ['uyu', 'uyut', 'sleep', 'put to sleep'],
  ['kes', 'kestir', 'cut', 'have something cut'], ['yaz', 'yazdır', 'write', 'have written, print'], ['bil', 'bildir', 'know', 'notify'],
  ['in', 'indir', 'go down', 'bring down, download'], ['dön', 'döndür', 'turn', 'turn something'], ['kalk', 'kaldır', 'get up', 'lift, remove'],
  ['art', 'artır', 'increase', 'increase something'], ['azal', 'azalt', 'decrease', 'reduce'], ['gör', 'göster', 'see', 'show'],
];
function causWhy(a, b) {
  if (a === 'gör') return 'Irregular: gör → göster. Just learn it.';
  if (a === 'kalk') return 'kalk + dır, with the k dropping: kaldır. Irregular.';
  const add = b.slice(a.length);
  if (add === 't') return `-t after a vowel or after l / r in a longer stem: ${a} → ${b}.`;
  if (/^[dt][ıiuü]r$/.test(add)) return `The default -DIr${add[0] === 't' ? ' (D hardens after a hard consonant)' : ''}: ${a} → ${b}.`;
  return `One of the short-list verbs that take -${add}: ${a} → ${b}.`;
}

/* ---------- generated drills ---------- */
const PER = { s1: ['I', 'am', 'was', 'don’t'], s2: ['you', 'are', 'were', 'don’t'], s3: ['he/she', 'is', 'was', 'doesn’t'], p1: ['we', 'are', 'were', 'don’t'], p2: ['you all', 'are', 'were', 'don’t'], p3: ['they', 'are', 'were', 'don’t'] };
const OBJ = { s1: 'me', s2: 'you', s3: 'him/her', p1: 'us', p2: 'you all', p3: 'them' };
const the = n => n.proper ? n.en : 'the ' + n.en;
const NREC = [
  ['harmony2', ['pl'], n => n.pl], ['harmony2', ['loc'], n => 'in / at ' + the(n)], ['harmony2', ['dat'], n => 'to ' + the(n)], ['harmony2', ['abl'], n => 'from ' + the(n)],
  ['harmony4', ['acc'], n => the(n) + ' (as the object)'], ['harmony4', ['p1s'], n => 'my ' + n.en], ['harmony4', ['gen'], n => 'of ' + the(n)],
  ['soften', ['acc'], n => the(n) + ' (as the object)', n => n.soft || ['top', 'at', 'şirket', 'saat', 'park'].includes(n.w)],
  ['soften', ['p1s'], n => 'my ' + n.en, n => n.soft || ['top', 'şirket'].includes(n.w)], ['soften', ['p3s'], n => 'his/her ' + n.en, n => n.soft || n.drop],
  ['dt', ['loc'], n => 'in / at ' + the(n)], ['dt', ['abl'], n => 'from ' + the(n)],
  ['buffer', ['acc'], n => the(n) + ' (as the object)', n => isV(lastLetter(n.w))], ['buffer', ['dat'], n => 'to ' + the(n), n => isV(lastLetter(n.w))],
  ['buffer', ['p3s'], n => 'his/her ' + n.en, n => isV(lastLetter(n.w))], ['buffer', ['gen'], n => 'of ' + the(n), n => isV(lastLetter(n.w))],
  ['buffer', ['p3s', 'loc'], n => `in his/her ${n.en}`], ['buffer', ['p3s', 'acc'], n => `his/her ${n.en} (as the object)`],
  ['cases', ['loc'], n => 'in / at ' + the(n)], ['cases', ['dat'], n => 'to ' + the(n)], ['cases', ['abl'], n => 'from ' + the(n)],
  ['cases', ['ins'], n => 'with ' + the(n)], ['cases', ['gen'], n => 'of ' + the(n)], ['cases', ['acc'], n => the(n) + ' (as the object)'],
  ['possessive', ['p1s'], n => 'my ' + n.en], ['possessive', ['p2s'], n => 'your ' + n.en], ['possessive', ['p3s'], n => 'his/her ' + n.en],
  ['possessive', ['p1p'], n => 'our ' + n.en], ['possessive', ['p3p'], n => 'their ' + n.en], ['possessive', ['pl', 'p1s'], n => 'my ' + n.pl],
  ['possessive', ['pl', 'p1p', 'loc'], n => 'in our ' + n.pl],
  ['ki', ['loc', 'ki'], n => `the one in / at ${the(n)}`], ['ki', ['p1s', 'loc', 'ki'], n => `the one in / at my ${n.en}`],
  ['ki', ['loc', 'ki', 'pl'], n => `the ones in / at ${the(n)}`], ['ki', ['p1s', 'gen', 'ki'], n => `my ${n.en}’s (one)`],
  ['accusative', ['acc'], n => the(n) + ' (specific object)'],
];
const VREC = [
  ['iyor', ['iyor', 'P'], (v, p) => `${p[0]} ${p[1]} ${v.ing}`], ['iyor', ['neg', 'iyor', 'P'], (v, p) => `${p[0]} ${p[1]} not ${v.ing}`],
  ['aorist', ['aor', 'P'], (v, p, k) => `${p[0]} ${k === 's3' ? v.s3 : v.base} (in general)`],
  ['aorist', ['neg', 'aor', 'P'], (v, p) => `${p[0]} ${p[3]} ${v.base} (in general)`],
  ['past', ['di', 'P'], (v, p) => `${p[0]} ${v.past}`], ['past', ['neg', 'di', 'P'], (v, p) => `${p[0]} didn’t ${v.base}`],
  ['past', ['mis', 'P'], (v, p) => `${p[0]} apparently ${v.past}`], ['past', ['iyor', 'copDI', 'P'], (v, p) => `${p[0]} ${p[2]} ${v.ing}`],
  ['future', ['acak', 'P'], (v, p) => `${p[0]} will ${v.base}`], ['future', ['neg', 'acak', 'P'], (v, p) => `${p[0]} won’t ${v.base}`],
  ['abil', ['abil', 'aor', 'P'], (v, p) => `${p[0]} can ${v.base}`], ['abil', ['cant', 'aor', 'P'], (v, p) => `${p[0]} can’t ${v.base}`],
  ['abil', ['cant', 'di', 'P'], (v, p) => `${p[0]} couldn’t ${v.base}`], ['abil', ['abil', 'iyor', 'P'], (v, p) => `${p[0]} can ${v.base} (these days)`],
  ['lazim', ['mali', 'P'], (v, p) => `${p[0]} should ${v.base}`],
  ['lazim', ['vn', 'PP'], (v, p, k) => `${p[0]} need${k === 's3' ? 's' : ''} to ${v.base}`, { after: 'lazım' }],
  ['conditional', ['aor', 'copSa', 'P'], (v, p, k) => `if ${p[0]} ${k === 's3' ? v.s3 : v.base}`],
  ['conditional', ['sa', 'P'], (v, p) => `if only ${p[0]} ${v.past}`],
  ['mak_ma', ['mak'], v => `I want to ${v.base}`, { after: 'istiyorum' }],
  ['mak_ma', ['vn', 'PP', 'acc'], (v, p, k) => `Mom wants ${OBJ[k]} to ${v.base}`, { before: 'Annem', after: 'istiyor' }],
  ['dik', ['dik', 'PP'], (v, p) => `the thing ${p[0]} ${v.past}`, { after: 'şey', tr: 1 }],
  ['dik', ['acakP', 'PP'], (v, p) => `the thing ${p[0]} will ${v.base}`, { after: 'şey', tr: 1 }],
  ['dik', ['dik', 'PP', 'acc'], (v, p) => `I know that ${p[0]} ${v.past}`, { after: 'biliyorum', no: ['s1'] }],
  ['an', ['an'], v => `the person who ${v.s3} / ${v.past}`, { after: 'kişi' }],
  ['an', ['neg', 'an'], v => `the person who doesn’t / didn’t ${v.base}`, { after: 'kişi' }],
  ['an', ['an', 'pl'], v => `the ones who ${v.past}`],
  ['ken_inca', ['inca'], v => `when / once (someone) ${v.s3}`], ['ken_inca', ['aor', 'ken'], v => `while ${v.ing}`],
  ['ken_inca', ['ip'], v => `${v.past} and then …`], ['ken_inca', ['arak'], v => `by ${v.ing}`],
  ['ken_inca', ['madan'], v => `before / without ${v.ing}`, { after: 'önce' }], ['ken_inca', ['diktan'], v => `after ${v.ing}`, { after: 'sonra' }],
  ['harmony4', ['di', 's3'], v => `he/she ${v.past}`], ['dt', ['di', 's1'], v => `I ${v.past}`],
  ['soften', ['acak', 's1'], v => `I will ${v.base}`], ['soften', ['dik', 'p1s'], v => `the thing I ${v.past}`, { after: 'şey', tr: 1 }],
];
const PERSONS_FOR = { P: PERS, PP: PERS };
const ITEMS = new Map(), POOL = {};
RULES.forEach(r => POOL[r.id] = []);
const add = it => { if (ITEMS.has(it.id)) return; ITEMS.set(it.id, it); POOL[it.rule].push(it.id); };
for (const [rule, keys, en, filt] of NREC)
  for (const n of NOUNS) {
    if (filt && !filt(n)) continue;
    if (n.proper && keys.some(k => k === 'pl' || POSS.includes(k) || k === 'gen' || k === 'acc' || k === 'ins')) continue;
    add({ id: `b:${rule}:${n.w}:${keys.join('.')}`, type: 'build', rule, root: n, keys, en: en(n) });
  }
for (const [rule, tmpl, en, o = {}] of VREC)
  for (const v of VERBS) {
    if (o.tr && !v.tr) continue;
    const pk = tmpl.find(k => k === 'P' || k === 'PP');
    for (const p of pk ? PERS : [null]) {
      if (o.no && o.no.includes(p)) continue;
      if (rule === 'aorist' && tmpl[0] === 'neg' && !['s1', 'p1', 's3'].includes(p)) continue;
      const keys = tmpl.map(k => k === 'P' ? p : k === 'PP' ? PP[p] : k);
      add({ id: `b:${rule}:${v.w}:${keys.join('.')}`, type: 'build', rule, root: v, keys, en: en(v, p ? PER[p] : null, p), before: o.before, after: o.after });
    }
  }
CURATED.forEach((it, i) => add({ ...it, id: `q:${it.rule}:${i}` }));
CAUS.forEach(([a, b, e1, e2]) => add({ id: `c:${a}`, type: 'caus', rule: 'causative', a, ans: [b], e1, e2, why: causWhy(a, b) }));
// why-items: name the rule behind a change
const WHY = [
  ['soften', 'acc', n => n.soft && !n.harm, (n, w) => `${n.w} → ${w}. Why did the last consonant change?`],
  ['dt', 'loc', n => HARD.includes(lastLetter(n.w)) && !n.proper, (n, w) => `${n.w} → ${w}. Why -t-, not -d-?`],
  ['buffer', 'acc', n => isV(lastLetter(n.w)) && !n.proper, (n, w) => `${n.w} → ${w}. Where does the y come from?`],
  ['harmony4', 'acc', n => /[oöuü][^aeıioöuü]*$/.test(n.w) && !n.soft && !n.proper, (n, w) => `${n.w} → ${w}. Why does the ending use that vowel?`],
  ['harmony2', 'pl', n => !!n.harm, (n, w) => `${n.w} → ${w}. Why -ler after an a?`],
];
const SOUND = ['harmony2', 'harmony4', 'soften', 'dt', 'buffer'];
for (const [rule, key, filt, q] of WHY)
  for (const n of NOUNS) {
    if (!filt(n)) continue;
    const w = build(n, [key]).w, others = SOUND.filter(s => s !== rule);
    add({ id: `w:${rule}:${n.w}`, type: 'why', rule, q: q(n, w), root: n, keys: [key], opts: [rule, ...others.slice(0, 3)], a: 0 });
  }


/* ---------- conversation glue ---------- */
const GLUE = [
  ['Tekrar eder misin?', 'Could you say that again?', 'When you missed something.'], ['Biraz daha yavaş konuşur musun?', 'Could you speak a bit slower?', 'A request, so it uses the aorist.'],
  ['Anlamadım.', 'I didn’t get it.', 'Short and honest — people will rephrase.'], ['Bu ne demek?', 'What does this mean?', 'Point at anything and ask.'],
  ['Bunu Türkçede nasıl söylerim?', 'How do I say this in Turkish?', 'Your most useful question.'], ['Bir dakika, düşüneyim.', 'One second, let me think.', 'Buys you time without switching to English.'],
  ['Yani…', 'I mean… / So…', 'The everyday filler while you think.'], ['Şey…', 'Um… / the thing…', 'The classic hesitation word.'],
  ['Aynen!', 'Exactly!', 'Agreeing, very common.'], ['Ciddi misin?', 'Are you serious?', 'Reacting to news.'], ['Haklısın.', 'You’re right.', 'hak (right) + -lI + you.'],
  ['Bence öyle değil.', 'I don’t think so.', 'Bence = in my view.'], ['Emin değilim.', 'I’m not sure.', 'Safe answer to almost anything.'],
  ['Ne dersin?', 'What do you say? / What do you think?', 'Aorist question, inviting an opinion.'], ['Bu arada…', 'By the way…', 'Changing topic.'], ['Neyse…', 'Anyway…', 'Closing a topic.'],
  ['Olur, neden olmasın?', 'Sure, why not?', 'Accepting a plan.'], ['Kolay gelsin!', 'Hope it goes easy! (to someone working)', 'Say it to anyone at work — a shopkeeper, a colleague.'],
  ['Afiyet olsun!', 'Enjoy your meal!', 'Before or during eating.'], ['Eline sağlık!', 'Thanks, that was great! (to whoever cooked)', 'Literally “health to your hand”.'],
  ['Geçmiş olsun.', 'Get well soon / sorry that happened.', 'For illness or any bad luck.'], ['Kusura bakma.', 'Sorry (don’t hold it against me).', 'Apologizing for a small thing.'],
  ['Rica ederim.', 'You’re welcome.', 'Reply to teşekkürler.'], ['Sağ ol!', 'Thanks! (casual)', 'Between friends.'], ['Görüşürüz!', 'See you!', 'Goodbye between friends.'],
  ['İyi ki varsın.', 'So glad to have you.', 'Warm — literally “good that you exist”.'], ['İnşallah.', 'Hopefully.', 'Used by everyone, religious or not.'],
  ['Maşallah!', 'Wow, how lovely!', 'Admiring something — a baby, a new home — without jinxing it.'], ['Boş ver.', 'Never mind.', 'Literally “give it empty”.'],
  ['Hadi gidelim!', 'Come on, let’s go!', 'Hadi = come on.'], ['Hoş geldin! — Hoş bulduk!', 'Welcome! — Glad to be here!', 'The fixed reply when someone welcomes you.'],
  ['Çok yaşa! — Sen de gör!', 'Bless you! — You too!', 'After a sneeze, and the fixed answer.'],
];

/* ---------- drill units (sentences and forms for tap / voice modes) ---------- */
const UNITS = new Map(), UPOOL = {};
RULES.forEach(r => UPOOL[r.id] = []);
const SOUNDS = ['harmony2', 'harmony4', 'soften', 'dt', 'buffer'];
const addU = u => { if (UNITS.has(u.id)) return; UNITS.set(u.id, u); UPOOL[u.rule].push(u.id); };
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const phraseOf = (u, keys) => [u.before, build(u.root, keys).w, u.after].filter(Boolean).join(' ');
function attachV(w, tpls) { const st = newState({ w, kind: 'verb', en: '' }), n = []; for (const t of tpls) realize(st, t, n); return st.w; }
const infin = stem => attachV(stem, ['mAk']);
function causAlts(a, b) {
  const c = new Set([attachV(a, ['DIr']), isV(lastLetter(a)) ? a + 't' : attachV(a, ['It']), attachV(a, ['Ir']), attachV(a, ['Ar'])].map(infin));
  c.delete(infin(b)); return shuf([...c].filter(x => !/[aeıioöuü]{2}/.test(x))).slice(0, 3);
}
const SWAP = [PERS, POSS, CASES, ['iyor', 'aor', 'di', 'mis', 'acak']];
function formAlts(u) {
  const out = new Set(), keys = u.keys, alts = [];
  const ki = keys.indexOf('ki');
  keys.forEach((k, i) => { let g = SWAP.find(s => s.includes(k)); if (ki > -1 && i === ki - 1) g = ['loc', 'gen']; if (g) for (const x of g) if (x !== k) alts.push(keys.map((y, j) => j === i ? x : y)); });
  if (ki > -1) { alts.push(keys.slice(0, ki)); alts.push([...keys.slice(0, ki - 1), 'abl']); }
  const st = [];
  if (u.root.kind === 'verb') { if (keys.includes('neg')) st.push(keys.filter(k => k !== 'neg')); else if (!['abil', 'cant', 'mak', 'vn', 'dik', 'acakP', 'an'].includes(keys[0])) st.push(['neg', ...keys]); }
  if (keys[0] === 'mak') st.push(['vn', 'p1s', 'acc'], ['vn', 'p3s', 'acc']);
  if (keys[0] === 'vn') st.push(['mak'], ['vn', 'p1s']);
  if (keys[0] === 'dik' || keys[0] === 'acakP') st.push(['an'], [keys[0] === 'dik' ? 'acakP' : 'dik', ...keys.slice(1)]);
  if (keys[0] === 'an') st.push(['dik', 'p3s'], ['acakP', 'p1s'], ['neg', ...keys]);
  if (keys[0] === 'neg' && keys[1] === 'an') st.push(['neg', 'dik', 'p3s'], ['neg', 'acakP', 'p1s']);
  if (['inca', 'ip', 'arak', 'madan', 'diktan'].includes(keys[0])) st.push(...['inca', 'ip', 'arak', 'madan', 'diktan'].filter(k => k !== keys[0]).map(k => [k]));
  for (const k of [...shuf(st), ...shuf(alts)]) { try { const p = phraseOf(u, k); if (p !== u.tr) out.add(p); } catch (e) {} if (out.size >= 6) break; }
  return [...out];
}
for (const it of ITEMS.values()) {
  if (SOUNDS.includes(it.rule)) continue;
  if (it.type === 'gap') addU({ id: it.id, rule: it.rule, kind: 'sent', tr: it.tr.replace('___', it.ans[0]), en: it.en, why: it.why, gap: { tr: it.tr, ans: it.ans[0], d: it.d } });
  else if (it.type === 'choice') addU({ ...it, kind: 'choice' });
  else if (it.type === 'build') { const u = { id: it.id, rule: it.rule, kind: 'form', en: it.en, root: it.root, keys: it.keys, before: it.before, after: it.after }; u.tr = phraseOf(u, u.keys); addU(u); }
  else if (it.type === 'caus') addU({ id: it.id, rule: 'causative', kind: 'caus', tr: infin(it.ans[0]), en: `to ${it.e2}`, hint: `${it.a}- = ${it.e1}`, a: it.a, b: it.ans[0], why: it.why });
}
RULES.forEach(r => r.ex.forEach(([tr, en], i) => { const t = tr.replace(/\*/g, ''); if (/[.?!]$/.test(t) && !/[·→]/.test(t) && t.includes(' ') && r.id !== 'script') addU({ id: `x:${r.id}:${i}`, rule: r.id, kind: 'sent', tr: t, en, why: r.t }); }));
GLUE.forEach(([tr, en, why], i) => addU({ id: `g:${i}`, rule: 'glue', kind: 'sent', tr, en, why }));

/* ---------- answer checking ---------- */
const norm = s => lc(String(s)).trim().replace(/[’‘`´]/g, "'").replace(/[.!?,;:]+$/g, '').replace(/\s+/g, ' ');
const loose = s => norm(s).replace(/'/g, '').replace(/[çğıöşüâî]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' })[c]);
function check(answer, accepted) {
  const a = norm(answer); if (!a) return 'empty';
  const acc = accepted.map(norm);
  if (acc.includes(a)) return 'right';
  if (acc.map(loose).includes(loose(a))) return 'close';
  return 'wrong';
}
function answersFor(it) {
  if (it.type === 'build') return [build(it.root, it.keys).w];
  if (it.type === 'caus') return it.ans.flatMap(a => [a, a + (FRONT.includes(lastVowel({ root: {} }, a)[0]) ? 'mek' : 'mak')]);
  return it.ans || [];
}
const FEATURED = [
  ['ev', ['pl', 'p1p', 'loc', 'ki', 'pl'], 'the ones in our houses'], ['gör', ['cant', 'dik', 'p1p', 'acc'], 'that we couldn’t see (as object)'],
  ['yap', ['abil', 'acakP', 'p1p', 'acc'], 'that we’ll be able to do (as object)'], ['gel', ['vn', 'p3s', 'acc'], 'her coming — as in “I want her to come”'],
  ['oku', ['dik', 'p1s'], 'that I read — okuduğum kitap'], ['çalış', ['neg', 'iyor', 'copDI', 'p1'], 'we weren’t working'],
  ['otur', ['an', 'pl', 'dat'], 'to the ones who are sitting'], ['git', ['madan'], 'without going / before going'],
];

/* each grammar rule in plain words, for players (the import result: "Sıradaki: geçmişi anlatmak · Next up: talking about the past") */
const PLAIN = {
  glue: ['sohbeti sürdürmek', 'keeping a chat going'], script: ['Türkçe harfler', 'Turkish letters and sounds'],
  cases: ['nerede, nereye, nereden', 'saying where: in, to, from'], accusative: ['“the” ile nesneler', 'pointing at the thing you mean'],
  possessive: ['benim, senin, onun', 'saying whose it is'], ki: ['“-ki” ile işaret etmek', 'saying “the one that’s…”'],
  iyor: ['şu an ne yapıyorsun', 'saying what you’re doing now'], aorist: ['her zaman ne yaparsın', 'habits, offers and polite asks'],
  past: ['geçmişi anlatmak', 'talking about the past'], future: ['yarın ne yapacaksın', 'talking about plans'],
  abil: ['yapabilmek', 'saying what you can and can’t do'], causative: ['birine yaptırmak', 'getting something done'],
  lazim: ['lazım ve gerek', 'saying what you need to do'], mak_ma: ['“gitmek”, “gitmesi”', 'saying “to go” and “his going”'],
  dik: ['“yaptığım şey”', 'saying “the thing I did”'], an: ['“konuşan adam”', 'saying “the man who talks”'],
  ken_inca: ['olayları bağlamak', 'linking events: when, while, after'], conditional: ['“eğer” ve dilekler', 'saying “if” and wishes'],
};
/* the question particle after a word, from its last vowel (four-way harmony): Londra’dan → mı, su → mu, köy → mü, ev → mi */
function mI(word) {
  const w = lc(String(word || '')); let v = 'e';
  for (let i = w.length - 1; i >= 0; i--) if (isV(w[i])) { v = w[i]; break; }
  return 'm' + ({ a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' })[v];
}
/* ---------- sentence frames: a verb is always met in a sentence, never as a bare infinitive (docs/VERBS_ADJECTIVES_DESIGN.md) ----------
   VFORMS: the forms a verb is practised in. `rule` is the Ek stone that unlocks saying it (null: always open: the command you hear,
   and "alırım", the promise "I'll get it" every request is answered with); `q` makes it a question with the particle after it,
   agreeing by vowel harmony (mI), plus a person ending: alır mısın?, alabilir miyim?, aldın mı?. `say`: the player produces it
   (the others are only heard, from the people who ask). Every form is built here by build(), nothing is hand-written. */
const VFORMS = {
  imp: { keys: [], rule: null },
  aor1: { keys: ['aor', 's1'], rule: null, say: 1 },
  aor2q: { keys: ['aor'], q: 's2', rule: null },
  iyor1: { keys: ['iyor', 's1'], rule: 'iyor', say: 1 },
  iyor2q: { keys: ['iyor'], q: 's2', rule: 'iyor' },
  di1: { keys: ['di', 's1'], rule: 'past', say: 1 },
  di2q: { keys: ['di', 's2'], q: 's3', rule: 'past' },
  acak1: { keys: ['acak', 's1'], rule: 'future', say: 1 },
  abilq: { keys: ['abil', 'aor'], q: 's1', rule: 'abil', say: 1 },
};
/* the question particle after a word, with a person ending: mı → mıyım (I) / mısın (you) / mı (he, she) */
function qpart(w, p) { const m = mI(w), v = m[1]; return p === 's1' ? m + 'y' + v + 'm' : p === 's2' ? m + 's' + v + 'n' : m; }
function vform(root, f) { const F = VFORMS[f]; if (!F) return ''; const w = build(root, F.keys).w; return F.q ? w + ' ' + qpart(w, F.q) : w; }
/* a noun in the case its verb takes: acc only when it's a specific one (def), dat / loc / abl always; null: the bare noun */
function ncase(root, c, def) { return build(root, c && (c !== 'acc' || def) ? [c] : []).w; }
/* object + verb, Turkish word order: "Ekmek alırım", "Ekmeği aldım", "Pazara gidiyorum", "Su alabilir miyim?" */
function frame(vroot, nroot, c, f, def) {
  const o = nroot ? ncase(nroot, c, def) : '', v = vform(vroot, f), s = (o ? o + ' ' : '') + v;
  return s[0].toLocaleUpperCase('tr') + s.slice(1) + (VFORMS[f].q ? '?' : f === 'imp' ? '!' : '.');
}

return { SUF, PERS, POSS, CASES, NOUNS, VERBS, ROOTS, RULES, RULE, GROUPS, ITEMS, POOL, CAUS, FEATURED, mI, PLAIN, VFORMS, qpart, vform, ncase, frame,
  build, options, apply, newState, typedRoot, findRoot, check, answersFor, norm, lc, loose, UNITS, UPOOL, formAlts, causAlts, GLUE, SOUNDS };
})();
if (typeof module !== 'undefined') module.exports = EK;
