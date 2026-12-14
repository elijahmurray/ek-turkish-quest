/* ================= less hand-holding: learn from the town, hidden goals, a shy cat, typed reactions ================= */
/* what each villager can teach you for a quest — short pieces you can build your answer from */
const TEACH = {
  q1: [['Merhaba!', 'Hello!'], ['Benim adım ___.', 'My name is ___.'], ['___’dan geliyorum.', 'I’m from ___. (lit. “I come from”)']],
  q2: [['İki ekmek, lütfen.', 'Two loaves of bread, please.'], ['Ne kadar?', 'How much is it?'], ['Teşekkürler!', 'Thanks!']],
  q3: [['Bir çay, lütfen.', 'A tea, please.'], ['Nermin’i tanıyor musunuz?', 'Did you know Nermin?'], ['O benim babaannem.', 'She’s my grandmother.']],
  q4: [['Ben girişimciyim.', 'I’m an entrepreneur.'], ['Bir şirket kuruyorum.', 'I’m starting a company.'], ['Ne iş yapıyorsun?', 'What do you do?']],
  q4mus: [['Ben müzisyenim.', 'I’m a musician.'], ['Bağlama çalıyorum.', 'I play the bağlama.'], ['Ne iş yapıyorsun?', 'What do you do?']],
  q4chef: [['Ben aşçıyım.', 'I’m a chef.'], ['Türk yemekleri yapıyorum.', 'I cook Turkish food.'], ['Ne iş yapıyorsun?', 'What do you do?']],
  q5: [['Bana ___ lazım.', 'I need ___.'], ['şarj aleti', 'phone charger'], ['Var mı?', 'Do you have one?']],
  q6: [['Otobüs saat kaçta?', 'What time is the bus?'], ['Limanlı’ya', 'to Limanlı'], ['kalkıyor', 'it leaves']],
  q7: [['İstanbul’a gitmek istiyorum.', 'I want to go to Istanbul.'], ['Köyünüz çok güzel.', 'Your village is very beautiful.'], ['Çay, lütfen. Şekersiz.', 'Tea, please. No sugar.']],
  q8: [['Bir bilet, lütfen.', 'One ticket, please.'], ['yarın sabah', 'tomorrow morning'], ['Limanlı’ya', 'to Limanlı']],
  qf1: [['Nasıl biriydi?', 'What was she like?'], ['çocukken', 'as a child'], ['Anlatır mısınız?', 'Could you tell me?']],
  qf2: [['Hangisi en iyisi?', 'Which one is the best?'], ['Bir kavanoz kaç lira?', 'How much is a jar?'], ['Bir tane alayım.', 'I’ll take one.']],
};
function dat(w) { if (w === 'Kemal') return 'Kemal’e'; const v = (w.match(/[aeıioöuü]/gi) || ['e']).pop().toLowerCase(), endV = /[aeıioöuü]$/i.test(w); return `${w}’${endV ? 'y' : ''}${'aıou'.includes(v) ? 'a' : 'e'}`; }
/* why someone is waiting, said the way a neighbor would */
const NUDGE = {
  q1: ['Ayşe Teyze seni merak ediyor.', 'Ayşe Teyze is curious about you — she’s by the red-roofed house.'],
  q2: ['Ekmek mi lazım? Fırın şurada.', 'Need bread? The bakery’s right there — Mehmet Usta.'],
  q2b: ['Ayşe Teyze ekmekleri bekliyor.', 'Ayşe Teyze is waiting for her bread.'],
  q3: ['Hasan Amca Nermin’i tanırdı.', 'Hasan Amca knew Nermin — he runs the tea garden.'],
  q4: ['Ali seni soruyordu.', 'Ali was asking about you — he’s by the football field.'],
  q7: ['Muhtar Bey seni bekliyor. Hazır mısın?', 'The muhtar is expecting you. He’ll ask about you — name, home, work, Nermin, why Istanbul.'],
};
const teachFor = q => q && ((q.id === 'q4' && TEACH['q4' + (game().career || 'ent')]) || TEACH[q.id] || (q.learn || []).slice(0, 3));
const isNewbie = () => game().start === 'new' && tier() === 0;
const qStuck = q => !!q && !!(game().stuck || {})[q.id];
function markStuck(q) { if (!q || !q.id || q.chat || q.daily) return; const g = game(); g.stuck = g.stuck || {}; if (!g.stuck[q.id]) { g.stuck[q.id] = 1; persistGame(); } }
const taughtOf = q => ((game().taught || {})[q.id] || []);
/* a villager with nothing for you: point you to whoever is waiting, and teach a piece when you’re new or stuck */
/* one lesson at a time, on its own card: who teaches you, the phrase, and who it's for */
function teachNext(n) {
  const o = objective(), here = (MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP;
  if (!n || !o.q || o.done || o.gated || o.travel || !o.npc || o.npc === n.id || !NPC[o.npc] || (o.q.map || 'village') !== here) return null;
  const who = NPC[o.npc], q = o.q, list = teachFor(q) || [], have = taughtOf(q);
  if (q.side || !['open', 'give'].includes(questState(q)) || !list.length) return null;
  const i = list.findIndex((_, k) => !have.includes(k)); if (i < 0) return null;
  const g = game(); g.taught = g.taught || {}; g.taught[q.id] = [...have, i]; persistGame();
  const [tr, en] = list[i]; learnPhrases([[tr.replace(/___/g, '…'), en]]);
  return { tr, en, who: who.name, k: have.length + 1, total: list.length };
}
function dlgTeach(D) {
  if (D.kind !== 'teach') return '';
  const t = D.t;
  return `${dhead(D.n)}<p class="tl">${esc(D.n.name)} teaches you</p><div class="tcard"><b class="trl">${esc(t.tr)}</b><small>${esc(t.en)}</small>${spk(t.tr.replace(/___/g, ''))}</div><p class="tn">For ${esc(t.who)} · piece ${t.k} of ${t.total}${t.k < t.total ? ' — ask around for the rest' : ' — that’s all of them. Go try!'}</p><div class="row end"><button class="btn co" data-act="g-tnext">Devam ▶</button></div>`;
}
function townHelp(n) {
  const o = objective(); if (!o.q || o.done || o.gated || o.travel || !o.npc || o.npc === n.id || !NPC[o.npc]) return '';
  const who = NPC[o.npc], q = o.q;
  if (false) {
    {
      return `<div class="teach"><p class="tl">${esc(n.name)} leans in</p>${line(`${dat(who.name)} şunu söyle:`, `Say this to ${who.name}:`, false)}<div class="tcard"><b class="trl">${esc(tr)}</b><small>${esc(en)}</small>${spk(tr.replace(/___/g, ''))}</div><p class="tn">${have.length + 1} of ${list.length} pieces · ${have.length + 1 < list.length ? 'ask around for the rest' : 'you have them all — go try!'}</p></div>`;
    }
  }
  if (!(pillOn() || qStuck(q) || isNewbie())) return '';
  const nd = NUDGE[q.id];
  return nd ? `<p class="nudge">${esc(nd[0])} <span>${esc(nd[1])}</span></p>` : `<p class="nudge">${esc(who.name)} seni arıyor. <span>${esc(who.name)} was asking about you — ${esc(who.where)}.</span></p>`;
}
const helpOnce = D => D.helpH != null ? D.helpH : (D.helpH = townHelp(D.n));
function notesFor(q, have = taughtOf(q)) {
  const list = teachFor(q) || []; if (!list.length || q.side || q.chat || q.daily) return '';
  /* only once a villager has taught you something (or you're stuck), and never on the very first chat */
  if (q.id === 'q1' || !(have.length || qStuck(q))) return '';
  const miss = list.length - have.length;
  return `<div class="qnotes"><span>Notların</span>${have.map(i => list[i]).filter(Boolean).map(([tr, en]) => `<b title="${esc(en)}">${esc(tr)}</b>`).join('')}${miss ? `<i>${have.length ? '+' : ''}${miss} to learn — ask around the village</i>` : ''}</div>`;
}
const showGoal = D => D.kind === 'quest' && (qStuck(D.q) || D.hint || (D.msgs || []).filter(m => m.who === 'me').length >= 2 || D.q.chat || D.q.daily);

/* the quest pill only shows up when you’ve been wandering a while */
let OBJK = '', IDLE = 0, PT = 0, CATD = '';
function pillTick(dt) {
  if (!DLG) IDLE += dt;
  PT += dt; if (PT < 1) return; PT = 0;
  const o = objective(), k = (o.q && o.q.id) || o.text;
  if (k !== OBJK) { OBJK = k; IDLE = 0; hud(); }
  if (IDLE >= 75 && IDLE < 76.2) hud();
  if (CATD !== dkey()) catPlace();
}
const pillOn = () => IDLE >= 75;

/* Tarçın: a different spot each day, and she takes three days to trust you */
const CATSPOTS = [[6, 14], [12, 20], [9, 9], [20, 16], [24, 8], [32, 16], [3, 19]];
function catPlace() {
  CATD = dkey(); if (game().cat) return;
  const V = MAPS.village, ok = CATSPOTS.filter(([x, y]) => x < (V.w || 22) && !V.SOLID[y][x] && 'gfp'.includes(V.TER[y][x]) && !V.NPCS.some(n => n.x === x && n.y === y));
  const [x, y] = ok[hash(CATD) % ok.length] || [6, 14]; CATHOME.x = x; CATHOME.y = y; CATNPC.x = x; CATNPC.y = y;
}
const CATSAY = [['Pisi pisi, gel!', 'Here kitty, come!'], ['Merhaba, güzel kedi!', 'Hello, pretty cat!'], ['Korkma, gel buraya.', 'Don’t be scared — come here.']];
const CATBAD = [['Git buradan!', 'Go away!'], ['Bir çay, lütfen.', 'A tea, please.'], ['Ne kadar?', 'How much?']];
function dlgCatTrust(D) {
  if (D.kind !== 'catjoin') return '';
  const g = game(), t = g.catT || 0; if (t >= 3 && !D.res) return '';
  const head = `<div class="dh"><canvas class="pt cat" width="18" height="12" data-cat="1"></canvas><div><b>Kedi</b><small>a ginger street cat · trust ${[0, 1, 2].map(i => heartIcon(i < t)).join('')}</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>`;
  if (D.res) return `${head}${D.res}<div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  if (g.catDay === dkey()) return `${head}${line('Uyuyor. Yarın gel.', 'She’s curled up asleep in the sun. Come back tomorrow.', true)}${catTomorrow()}<div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  const situ = ['A ginger cat watches you from a safe distance. Her tail twitches.', 'The ginger cat is back. She remembers you — and doesn’t run.', 'The cat trots over and sniffs your shoes.'][t];
  const good = CATSAY[t], opts = D.order || (D.order = shuffle([good, CATBAD[t]]));
  const typed = S.settings.typeReact && SAMPLE;
  return `${head}<p class="story">${situ}</p><p class="lead">What do you say?</p>${typed ? typedBox(D, 'g-catsay') : `<div class="opts">${opts.map(o => `<button data-act="g-catsay" data-v="${esc(o[0])}"><b>${esc(o[0])}</b></button>`).join('')}</div>`}`;
}
async function catSay(text) {
  const D = DLG, g = game(), t = g.catT || 0, good = CATSAY[t];
  let ok = E.loose(text) === E.loose(good[0]);
  if (!ok && S.settings.typeReact && SAMPLE) { D.busy = 1; dlgRender(); ok = (await judgeReply(`You meet a shy street cat and want her to come closer.`, '', good[0], text)).ok; D.busy = 0; }
  else if (!ok && !CATBAD.some(b => E.loose(b[0]) === E.loose(text))) ok = E.sim ? E.sim(text, good[0]) > .7 : false;
  g.catDay = dkey(); sfx(ok ? 'ok' : 'no');
  if (ok) { g.catT = t + 1; say(good[0]); }
  persistGame();
  if (ok && g.catT >= 3) { DLG = { kind: 'catjoin' }; dlgRender(); say('Miyav!'); return; }
  D.res = ok ? `${line('Sana yavaşça göz kırpıyor. Yarın gel!', `She blinks at you slowly — cat for “I like you” — then pads away. Trust ${g.catT}/3. Come back tomorrow.`, true)}${catTomorrow()}`
    : `${line('Kaçtı! Yarın tekrar dene.', `She flattens her ears and bolts. “${good[0]}” would have worked better. Try again tomorrow.`, true)}${catTomorrow()}`;
  dlgRender();
}

/* typed quick reactions (setting): say it your way, Claude judges whether it fits */
function typedBox(D, act) {
  return D.busy ? '<div class="typing"><i></i><i></i><i></i></div>' : `<div class="inrow"><input type="text" id="gRe" placeholder="Say it in Turkish" autocomplete="off" enterkeyhint="send" data-go="${act}"><button class="send" data-act="${act}" aria-label="Send">${SEND}</button></div>`;
}
async function judgeReply(situ, npcLine, good, text) {
  try {
    const v = await askJSON(`A learner of Turkish is in this moment: ${situ}${npcLine ? `\nSomeone said to them: "${npcLine}"` : ''}\nA good reply would be something like: "${good}"\nThe learner replied: "${text}"\nIgnore spelling, missing Turkish letters and punctuation. Is their reply appropriate and understandable here? Reply with JSON only: {"ok": true or false, "better": "a natural reply close to what they tried", "note": "one short plain-English line"}`, 'quick');
    return { ok: !!v.ok, better: str(v.better), note: str(v.note) };
  } catch (e) { return { ok: E.loose(text) === E.loose(good), better: good, note: '', err: e || 1 }; }
}
async function typedReact(text) {
  const D = DLG; if (!D || !text || D.busy) return;
  const e = D.kind === 'enc' ? ENC[D.n.id] : null, opts = D.kind === 'enc' ? e[2] : D.q.opts.map(o => o[0]), right = opts[0];
  D.busy = 1; dlgRender();
  const j = E.loose(text) === E.loose(right) ? { ok: true, better: '', note: '' } : await judgeReply(e ? e[0] : D.q.goal || '', e ? e[1] : D.q.open[0], right, text);
  D.busy = 0; D.typed = { text, ...j };
  const b = document.createElement('button'); b.dataset.v = j.ok ? right : '__miss__'; gameAct('g-react', b);
}
const typedResult = D => D.typed ? `<div class="me1"><span>Sen</span><em>${esc(D.typed.text)}</em></div>${D.typed.better && E.loose(D.typed.better) !== E.loose(D.typed.text) ? `<div class="fix1"><span>✎</span><div><b class="trl">${esc(D.typed.better)}</b>${D.typed.note ? `<small>${esc(D.typed.note)}</small>` : ''}</div>${spk(D.typed.better)}</div>` : ''}` : '';

/* quick key: T shows the English for every line in the dialog, reply ideas included.
   Tapping the "English" chip does the same, and it stays on for the rest of this conversation. */
function enShow(open) {
  if (DLG) DLG.enT = open ? 1 : 0;
  document.querySelectorAll('#dlg details.en').forEach(d => { if (d.open !== open) d.open = open; });
  document.querySelectorAll('#dlg .chs.talk').forEach(c => c.classList.toggle('en-on', open || !!S.settings.showEn));
}
document.addEventListener('keydown', e => {
  if (e.key !== 't' || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) || !DLG) return;
  const ds = [...document.querySelectorAll('#dlg details.en')], cs = [...document.querySelectorAll('#dlg .chs.talk')]; if (!ds.length && !cs.length) return;
  enShow(ds.length ? ds.some(d => !d.open) : !DLG.enT);
});
document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('#dlg details.en') && DLG && !!DLG.enT !== d.open) enShow(d.open); }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.id === 'gWi') { e.preventDefault(); wildType(e.target.value); return; }
  if (e.key !== 'Enter' || !e.target || e.target.id !== 'gRe') return;
  e.preventDefault(); const v = e.target.value.trim(); if (!v) return;
  const act = e.target.dataset.go; if (act === 'g-catsay') catSay(v); else typedReact(v);
}, true);
