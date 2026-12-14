/* ================= the return loop: morning greeting, pouch and review pacing, credits copy (see docs/AUDIT and journey audits) ================= */
/* What lives here:
   - the morning card (kind 'morning'): the first world load of a new local day, for someone who has played before
   - the objective pill for the first 20 seconds of each session
   - pouch rules: words handed to you (quests, reactions, the cat, a story) or already known from an import go in calm
   - training pacing helpers (carry-over of misses, the friendly count at the end)
   - AI out of credits / daily limit: when it comes back in the player's own clock, and the offline buttons
   - the muhtar's friendship gate (q7)
   - where the cat will be tomorrow
   - Duolingo meanings cleanup for the import
   - the walk tip never comes back once you've walked */

/* ---- pouch ---- */
const WILD_SRC = ['spot', 'grass', 'glow', 'orb']; // only words you find and catch yourself arrive wild
const KNOWN_XP = 5;
function knownImported(tr) { return !!tr && !!(S.cards['d:' + hash(tr)] || S.cards['d:' + hash(E.lc(tr))]); }
/* a gift (or a word you already know) skips the pouch: one good review makes it calm */
function giftCalm(tr, known) {
  const g = game(), c = S.cards['z:' + tr]; if (g.words && g.words[tr]) { g.words[tr].gift = 1; if (known) g.words[tr].known = 1; }
  if (c && !c.reps) { grade(c, 'good'); persistCard(c); }
}
/* words you calmed yourself: a gift only counts once you've shown you know it again */
const calmCount = () => Object.entries(game().words || {}).filter(([tr, w]) => { const c = S.cards['z:' + tr]; return strength(c) >= 1 && (!(w && w.gift) || (c.reps || 0) >= 2); }).length;

/* ---- training pacing ---- */
const goodReviews = id => { const c = S.cards[id]; return c ? (c.reps || 0) - (c.lapses || 0) : 0; };
function trainCarry(id, ok) {
  const g = game(); let a = (g.trCarry || []).filter(x => x !== id);
  if (!ok) a.push(id); g.trCarry = a.slice(-8); persistGame();
}
function trainCount(D) {
  const r = D.right, n = D.ids.length;
  if (r >= n) return `Hepsi doğru! · All ${n} right`;
  if (!r) return 'Bugün ısınma turuydu · A warm-up round — they’ll stick next time';
  return r * 2 >= n ? `${r} kelime doğru · Nice — you got ${r} right` : `${r} doğru, her tur daha iyi · ${r} right — every round helps`;
}

/* ---- AI out of credits / resting ---- */
const aiOut = e => !!(e && e.code === 'rate_limited' && (e.credits || e.daily));
let AIREST = 0; /* after "Fikirlerle devam": reply ideas instead of the AI until it comes back */
const aiOff = D => !!(D && D.offline) || Date.now() < AIREST;
const aiHome = () => { try { return ((MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP) === 'village'; } catch (e) { return true; } };
function aiResetAt() { const at = new Date(); at.setUTCHours(24, 0, 0, 0); return at; }
/* Turkish locative after a clock time follows the last number you'd say: 19:00 → on dokuzda, 03:00 → üçte */
function trTimeSuf(h, m) {
  const n = m || h, u = n % 10, t = Math.floor(n / 10);
  if (u) return { 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da' }[u];
  return { 0: 'da', 1: 'da', 2: 'de', 3: 'da', 4: 'ta', 5: 'de' }[t] || 'da';
}
function aiBackAt() {
  const at = aiResetAt(), h = at.getHours(), m = at.getMinutes(), p = x => String(x).padStart(2, '0');
  const tt = `${p(h)}:${p(m)}’${trTimeSuf(h, m)}`, en = at.toLocaleTimeString('en-US', m ? { hour: 'numeric', minute: '2-digit' } : { hour: 'numeric' });
  if (dkey(at) === dkey()) return h >= 17 ? { tr: `Bu akşam ${tt} yenilenir.`, en: `this evening at ${en}` } : { tr: `Bugün ${tt} yenilenir.`, en: `today at ${en}` };
  return { tr: `Yarın ${tt} yenilenir.`, en: `tomorrow at ${en}` };
}
const canIdeas = D => D.kind === 'quest' && D.q && !D.q.chat && !D.q.daily && (D.q.opts || []).length;
function errBox(D) {
  if (!D.errOut) return `<p class="err">${esc(D.err)}</p>`;
  const [tr, en] = D.err.split(' · ');
  return `<div class="err aiout"><b>${esc(tr)}</b>${en ? `<small>${esc(en)}</small>` : ''}</div>
    <div class="opts aiopts"><button data-act="g-offtrain"><b>Çalış</b><small>Train — practice works offline</small></button>${canIdeas(D) ? '<button data-act="g-offideas"><b>Fikirlerle devam</b><small>Continue with reply ideas</small></button>' : ''}</div>`;
}

/* ---- the muhtar wants to know you first (q7): 2 friends in the village, or 6 words you calmed ---- */
const FGATE = { q7: { friends: 2, words: 6, map: 'village' } };
const friendsIn = (map, not) => ((MAPS[map] || {}).NPCS || []).filter(n => n.id !== not && hearts(n.id) >= 1);
function fgateOk(q) { const f = FGATE[q.id]; return !f || friendsIn(f.map, q.npc).length >= f.friends || calmCount() >= f.words; }
function fgateNpc(q) {
  const f = FGATE[q.id], ns = ((MAPS[f.map] || {}).NPCS || []).filter(n => n.id !== q.npc && NPC[n.id] && hearts(n.id) < 1 && (ENC[n.id] || MYCHATS[n.id]));
  const open = ns.filter(n => (ENC[n.id] && game().enc[n.id] !== dkey()) || (SAMPLE && !chatDone(n.id)));
  const best = (open.length ? open : ns).sort((a, b) => rel(b.id).p - rel(a.id).p)[0];
  return best ? best.id : trainerId();
}
function fgateObj(q) {
  const f = FGATE[q.id]; if (!f) return { q, text: `Reach Lv ${qlv(q)} to continue`, npc: trainerId(), gated: 1 };
  const fr = friendsIn(f.map, q.npc).length, cw = calmCount();
  return { q, text: `${NPC[q.npc].name} doesn’t know you yet — make friends in the village (${fr}/${f.friends}) or calm words (${cw}/${f.words})`, npc: fgateNpc(q), gated: 1, fg: 1 };
}
function fgateHtml(D) {
  const q = D.q, f = q && FGATE[q.id]; if (!f || D.stones || level() < qlv(q) || fgateOk(q)) return '';
  const fr = friendsIn(f.map, q.npc), cw = calmCount();
  return `${dhead(D.n)}${line('Sizi henüz tanımıyorum. Önce köyde biraz arkadaş edinin.', 'I don’t know you yet — make a few friends in the village first.', !!S.settings.showEn)}
    <div class="qd-r fgate"><span>${heartIcon(fr.length > 0, 12)} ${fr.length}/${f.friends} arkadaş</span><span>${cw}/${f.words} sakin kelime</span></div>
    <p class="note">Biri yeter · Either one is enough. Chat with villagers or answer their greetings to earn a heart, or calm your words at ${esc(trainerPlace())}.</p>
    <div class="row"><button class="btn co" data-act="g-offtrain">Çalış · Train</button><button class="btn alt" data-act="g-close">Sonra · Later</button></div>`;
}

/* ---- the cat: where she'll be tomorrow (her spot is picked from the day, so we know it) ---- */
function catSpot(dk) {
  const V = MAPS.village, ok = CATSPOTS.filter(([x, y]) => x < (V.w || 22) && !V.SOLID[y][x] && 'gfp'.includes(V.TER[y][x]) && !V.NPCS.some(n => n.x === x && n.y === y));
  return ok[hash(dk) % ok.length] || [6, 14];
}
/* genitive for a name: Mehmet Usta’nın, Ali’nin, Kemal’in, Yusuf’un */
function trGen(name) {
  const w = name.split(' ').pop(), v = ((w.match(/[aeıioöuü]/gi) || ['e']).pop()).toLowerCase(), end = /[aeıioöuü]$/i.test(w);
  const s = { a: 'ın', ı: 'ın', e: 'in', i: 'in', o: 'un', u: 'un', ö: 'ün', ü: 'ün' }[v];
  return `${name}’${end ? 'n' : ''}${s}`;
}
function catTomorrow() {
  if (game().cat) return '';
  const d = new Date(); d.setDate(d.getDate() + 1);
  const [x, y] = catSpot(dkey(d)), near = (MAPS.village.NPCS || []).filter(n => NPC[n.id]).sort((a, b) => (Math.abs(a.x - x) + Math.abs(a.y - y)) - (Math.abs(b.x - x) + Math.abs(b.y - y)))[0];
  return near ? `<p class="note">Yarın ${esc(trGen(near.name))} yanında olur · Tomorrow she’ll be near ${esc(near.name)}.</p>` : '';
}

/* ---- the import: Duolingo meanings come in junky ("doll's, folks', houses", "(the/a) candidate") ---- */
function cleanEn(en) {
  if (!en) return '';
  const parts = String(en).replace(/\([^)]*\)/g, ' ').split(/\s*[,;/]\s*/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!parts.length) return '';
  const poss = p => /['’]s?$|['’]s\b/i.test(p), clean = parts.filter(p => !poss(p));
  const pool = clean.length ? clean : parts.map(p => p.replace(/['’]s?$/i, ''));
  const lc = new Set(pool.map(p => p.toLowerCase()));
  const noPl = pool.filter(p => !((/es$/i.test(p) && lc.has(p.slice(0, -2).toLowerCase())) || (/s$/i.test(p) && lc.has(p.slice(0, -1).toLowerCase()))));
  return noPl.find(p => !/[^s]s$/i.test(p)) || noPl[0] || pool[0];
}

/* ---- the objective pill: shown for the first 20 seconds you're out in the world each session ---- */
let SESSW = 0;
const loopPill = o => SESSW > 0 && SESSW < 20 && !DLG && !!o && !o.done && !$('#title') && VIEW === 'world';
setInterval(() => {
  if (typeof W === 'undefined' || !W || !$('#gwrap')) return;
  const g = game();
  /* the walk tip: once you've walked, never again */
  if (W.pl && W.pl.moving) { g.tips = g.tips || {}; if (!g.tips.move) { g.tips.move = 1; persistGame(); } const t = $('#tip'); if (t && !t.hidden && t.dataset.id === 'move') tipOk(); }
  if (VIEW !== 'world' || DLG || $('#title') || !g.intro || document.hidden) return;
  const was = SESSW; SESSW += .25;
  if ((was === 0) || (was < 20 && SESSW >= 20)) hud();
}, 250);

/* ---- the morning card: a short "welcome back" on the first load of a new day ---- */
const MORNWHO = { village: 'ayse', liman: 'zeynep', kadikoy: 'selim' };
const MORNLINE = {
  ayse: ['Günaydın{n}! Kahvaltı hazır, otur biraz.', 'Good morning{n}! Breakfast is ready — sit a moment.'],
  zeynep: ['Günaydın{n}! İyi uyudun mu?', 'Good morning{n}! Did you sleep well?'],
  selim: ['Günaydın{n}! Hadi, bugün ne yapıyoruz?', 'Good morning{n}! So, what are we doing today?'],
};
let MORN_CHECKED = false;
function morningWho() { const m = (MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP; return NPC[MORNWHO[m]] ? MORNWHO[m] : 'ayse'; }
function morningRows() {
  const rows = [], r = restlessWords().length, o = objective();
  if (r) rows.push(['words', `${r} kelimen huzursuz`, `${r} of your word${r > 1 ? 's' : ''} got restless — calm them for +XP`]);
  if (o && !o.done && o.npc && NPC[o.npc]) { const n = NPC[o.npc]; rows.push(['npc', `${n.name} seni bekliyor`, `${n.name} is waiting for you`, n.id]); }
  rows.push(['tea', 'Çayların doldu', `Your energy is full again (${EMAX}/${EMAX})`]);
  return hooks.filter('morningRows', rows).slice(0, 3);
}
function morningMaybe() {
  if (MORN_CHECKED || DLG || !$('#gwrap') || (W && W.sbk)) return false;
  const g = game(); if (!g.intro) return false;
  MORN_CHECKED = true;
  const today = dkey(), back = g.lastDay ? g.lastDay !== today : Object.keys(S.log || {}).some(k => k < today && S.log[k] && (S.log[k].xp || S.log[k].r));
  g.lastDay = today; persistGame();
  if (!back || !g.start || !g.gender || g.mornDay === today) return false; /* never on the very first session, nor before you've met someone */
  g.mornDay = today; persistGame();
  DLG = { kind: 'morning', who: morningWho(), rows: morningRows() }; dlgRender(); sfx('calm');
  const l = MORNLINE[DLG.who] || MORNLINE.ayse; if (S.settings.auto) say(l[0].replace('{n}', g.name ? ', ' + g.name : ''));
  return true;
}
function dlgMorning(D) {
  const n = NPC[D.who], g = game(), l = MORNLINE[D.who] || MORNLINE.ayse, nm = g.name ? ', ' + g.name : '';
  const ic = r => r[0] === 'npc' ? `<canvas class="pt" width="16" height="20" data-npc="${esc(r[3])}"></canvas>` : r[0] === 'tea' ? teaGlass(true) : bookIcon(18);
  return `${dhead(n)}${line(l[0].replace('{n}', nm), l[1].replace('{n}', nm), !!S.settings.showEn)}
    <div class="morn">${D.rows.map(r => `<div class="mrow"><span class="mic2">${ic(r)}</span><div><b>${esc(r[1])}</b><small>${esc(r[2])}</small></div></div>`).join('')}</div>
    <div class="row end"><button class="btn co" data-act="g-morn">Devam ▶</button></div>`;
}

/* ---- hooks (hooks.js) ---- */
hooks.on('nextSetup', () => morningMaybe(), { order: -10, id: 'loop:morning' }); /* after the book's ending (book.js, -20) */
hooks.on('gateCard', D => fgateHtml(D), { order: 0, id: 'loop:fgate' });
dialog('morning', dlgMorning, { sbk: [['Morning · welcome back', () => ({ kind: 'morning', who: 'ayse', rows: [['words', '2 kelimen huzursuz', '2 of your words got restless — calm them for +XP'], ['npc', 'Hasan seni bekliyor', 'Hasan is waiting for you', 'hasan'], ['tea', 'Çayların doldu', `Your energy is full again (${EMAX}/${EMAX})`]] })]] });
action('g-morn', () => { sfx('close'); closeDlg(); });
action('g-offtrain', () => { sfx('select'); trainStart(); });
action('g-offideas', () => { const D = DLG; if (!D) return; AIREST = aiResetAt().getTime(); D.offline = 1; D.err = ''; D.errOut = 0; D.ideas = 1; if (D.hello) D.opts = [fillChip(D.hello.stage === 'from' ? 'from' : 'who')]; else if (D.beg) D.opts = begChips(D); else if (D.q && D.q.opts) D.opts = D.q.opts.map(o => ({ tr: o[0], en: o[1] })); sfx('select'); dlgRender(); });

/* ---- styles for the cards above ---- */
(() => {
  const st = document.createElement('style');
  st.textContent = `
.dbox .morn{display:flex;flex-direction:column;gap:6px;margin:10px 0 4px}
.dbox .mrow{display:flex;align-items:center;gap:10px;background:#f3e2bd;border:2px solid #e0c896;border-radius:8px;padding:6px 10px}
.dbox .mrow b{display:block;font-size:16px;font-weight:800;color:#3b2a20;line-height:1.2}
.dbox .mrow small{display:block;font-size:13px;font-weight:500;color:#735a44;line-height:1.25}
.dbox .mrow .mic2{flex:none;width:22px;display:flex;justify-content:center}
.dbox .mrow canvas.pt{width:16px;height:20px;image-rendering:pixelated}
.dbox .err.aiout{color:#735a44;background:#f3e2bd;border-left:3px solid #5b3a24;border-radius:6px;padding:6px 10px;margin:6px 0 4px}
.dbox .err.aiout b{display:block;font-size:16px;font-weight:800;color:#3b2a20}
.dbox .err.aiout small{display:block;font-size:14px;font-weight:500;color:#735a44}
.dbox .opts.aiopts{margin-top:4px}
.dbox .fgate{justify-content:flex-start;gap:12px;margin:8px 0 2px}
.dbox .fgate span{display:inline-flex;align-items:center;gap:4px}
`;
  document.head.append(st);
})();
