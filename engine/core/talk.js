/* ================= talking: QMAP, relationships and hearts, adaptive difficulty, look tags, the conversation's pieces ================= */
const QMAP = Object.fromEntries(QUESTS.map(q => [q.id, q]));
/* relationships: people remember you */
const IDIOMS = {
  ayse: ['Damlaya damlaya göl olur.', 'Drop by drop, a lake forms.', 'Little by little, it adds up — like learning a language.'],
  muhtar: ['Komşu komşunun külüne muhtaçtır.', 'A neighbor needs even the neighbor’s ashes.', 'Everyone depends on their neighbors.'],
  erol: ['Acele işe şeytan karışır.', 'The devil meddles in hasty work.', 'Haste makes waste.'],
  erol2: ['Acele işe şeytan karışır.', 'The devil meddles in hasty work.', 'Haste makes waste.'],
  mehmet: ['Ekmek aslanın ağzında.', 'Bread is in the lion’s mouth.', 'Earning a living is hard.'],
  hasan: ['Bir fincan kahvenin kırk yıl hatırı vardır.', 'A cup of coffee is remembered for forty years.', 'Small kindnesses are never forgotten.'],
  huseyin: ['Sakla samanı, gelir zamanı.', 'Keep the straw, its time will come.', 'Don’t throw it away — you’ll need it someday.'],
  ali: ['Ağaç yaşken eğilir.', 'A tree bends while it’s young.', 'Learn while you’re young.'],
  kemal: ['Denize düşen yılana sarılır.', 'Whoever falls in the sea clings to a snake.', 'A desperate person grabs any help.'],
  zeynep: ['Misafir umduğunu değil, bulduğunu yer.', 'A guest eats not what he hoped for, but what he finds.', 'Be grateful for what you’re given.'],
  fatma: ['Balık baştan kokar.', 'A fish stinks from the head.', 'Problems start at the top.'],
  burak: ['Gülme komşuna, gelir başına.', 'Don’t laugh at your neighbor — it’ll happen to you.', 'What goes around comes around.'],
  selin: ['Sağlık her şeyin başıdır.', 'Health is the head of everything.', 'Health comes first.'],
  cem: ['Sabreden derviş muradına ermiş.', 'The patient dervish got his wish.', 'Good things come to those who wait.'],
  necati: ['Bin bilsen de bir bilene danış.', 'Even if you know a thousand things, ask someone who knows one.', 'Always ask the experienced.'],
  nuri: ['Bir lisan bir insan, iki lisan iki insan.', 'One language, one person; two languages, two people.', 'Every language you learn makes you someone new.'],
};
function rel(id) { const g = game(); g.rel = g.rel || {}; return g.rel[id] || (g.rel[id] = { p: 0, notes: [] }); }
const hearts = id => Math.min(5, Math.floor(((game().rel || {})[id] || { p: 0 }).p / 4));
function heartsHtml(id) { if (!NPC[id]) return ''; const h = hearts(id); return `<span class="hearts-s" aria-label="${h} of 5 hearts">${[0, 1, 2, 3, 4].map(i => heartIcon(i < h)).join('')}</span>`; }
function relNote(id, note) { const r = rel(id); note = note.slice(0, 140); if (!r.notes.includes(note)) r.notes.push(note); while (r.notes.length > 8) r.notes.shift(); persistGame(); }
function bumpRel(id, pts) {
  if (!NPC[id] || !pts) return null;
  const r = rel(id), before = hearts(id); r.p = Math.max(0, Math.min(20, r.p + pts)); persistGame();
  const after = hearts(id); if (after > before) { toast(`${NPC[id].name} ${'♥'.repeat(after)}`); sfx('heart'); }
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

/* adaptive difficulty: how people talk to you follows how you're doing */
const TIERS = [['A1', 'Very simple: short sentences, everyday words'], ['A2', 'Simple: short sentences, present and past'], ['A2–B1', 'Natural but clear'], ['B1', 'Natural, everyday Turkish'], ['B1+', 'Natural speed, idioms, longer turns']];
const LVTXT = [
  'Speak very simple Turkish: sentences of 2–6 words, only the most common words, mostly present tense.',
  'Speak simple Turkish (A2): one short sentence per turn, common words, present and past tense.',
  'Speak natural but clear Turkish (A2–B1): one or two short sentences per turn; avoid rare words and long clauses.',
  'Speak natural, everyday Turkish at B1, the way a real person here talks: colloquial, mixed tenses, one or two sentences per turn. Do not simplify unless they are clearly lost.',
  'Speak natural Turkish at B1+/B2: normal speed, idioms and colloquial expressions, relative clauses (-DIK, -(y)An) and conditionals, two or three sentences per turn. Only simplify if they are clearly lost.'];
function skill() { const g = game(); if (g.sk == null) g.sk = ({ new: 8, some: 30, lots: 50 })[g.start] ?? 45; return g.sk; }
const tier = () => Math.max(0, Math.min(4, Math.floor(skill() / 20)));
function adapt(d, why) {
  const g = game(), before = tier(); g.sk = Math.max(0, Math.min(100, skill() + d)); persistGame();
  const after = tier();
  if (after > before) toast(`Nice — people will speak a bit more naturally now (${TIERS[after][0]})`);
  else if (after < before) toast(`People will slow down a little for you (${TIERS[after][0]})`);
}
function adaptQuest(D) {
  if (!D.grade && !D.usedHint) return adapt(1);
  adapt((D.grade === 'great' ? 6 : D.grade === 'good' ? 3 : 0) - (D.usedHint ? 4 : 0));
}
function adaptDrill() {
  const n = SES.res.length; if (n < 6) return;
  const acc = SES.res.filter(x => x.g !== 'again').length / n;
  if (acc >= .85) adapt(2); else if (acc < .6) adapt(-2);
}
function levelHtml() {
  const s = skill(), t = tier();
  return `<h3 class="bh">How people talk to you</h3><div class="pcard" style="padding:12px 14px"><div class="row" style="flex-wrap:nowrap;justify-content:space-between"><b>${TIERS[t][0]} · ${esc(TIERS[t][1])}</b></div>
    <span class="xpb lvlb"><i style="width:${s}%"></i></span><p class="note" style="margin:6px 0 8px">Adapts as you play. Great results without hints push it up; hints, corrections and lots of word lookups ease it down.</p>
    <div class="row"><button class="btn line sm" data-act="g-adapt" data-v="-10">Easier</button><button class="btn line sm" data-act="g-adapt" data-v="10">Harder</button></div></div>`;
}

/* tap the world: things say what they are, and blocked ways say why */
const LOOK = {
  fountain: ['çeşme', 'fountain', 'Çeşmenin suyu buz gibi.', 'The fountain’s water is ice-cold.'],
  tea: ['çay masası', 'tea table', 'Masada iki bardak çay var.', 'There are two glasses of tea on the table.'],
  tree: ['ağaç', 'tree', 'Bu ağaç çok yaşlı.', 'This tree is very old.'],
  olive: ['zeytin ağacı', 'olive tree', 'Bu zeytin ağacı yüz yaşında.', 'This olive tree is a hundred years old.'],
  water: ['deniz', 'the sea', 'Deniz bugün çok sakin.', 'The sea is very calm today.'],
  lamp: ['sokak lambası', 'street lamp', 'Akşam olunca lambalar yanıyor.', 'When evening comes, the lamps light up.'],
  bench: ['bank', 'bench', 'Bankta biraz oturalım mı?', 'Shall we sit on the bench for a bit?'],
  cart: ['el arabası', 'handcart', 'Araba patatesle dolu.', 'The cart is full of potatoes.'],
  crates: ['meyve kasaları', 'fruit crates', 'Domatesler çok taze görünüyor.', 'The tomatoes look very fresh.'],
  fishbox: ['balık kasası', 'box of fish', 'Balıklar buzun üstünde duruyor.', 'The fish are lying on the ice.'],
  parasol: ['şemsiye', 'umbrella', 'Şemsiyenin altı serin.', 'It’s cool under the umbrella.'],
  fence: ['çit', 'fence', 'Top çitin üstünden uçtu!', 'The ball flew over the fence!'],
  boat: ['tekne', 'boat', 'Tekne limana dönüyor.', 'The boat is coming back to the harbor.'],
};
function objAt(x, y) {
  const hk = hooks.first('look', x, y); if (hk) return hk; /* a look tag of an area's own (road.js) */
  if (busStopAt(x, y)) return 'bus';
  for (const d of DECOR) {
    if (d.k === 'ferry' && x >= d.x && x <= d.x + 4 && y >= d.y - 1 && y <= d.y + 2) return 'ferry';
    if (d.k === 'boat' && (x === d.x || x === d.x + 1) && (y === d.y || y === d.y - 1)) return 'boat';
    if (d.x === x && d.y === y && LOOK[d.k]) return d.k;
  }
  const t = (TER[y] || [])[x];
  return ({ F: 'fountain', t: 'tea', T: 'tree', o: 'olive', w: 'water' })[t] || null;
}
let LOOKT = null;
function showLook(k, x, y) {
  const L = LOOK[k], el = $('#look'); if (!L || !el || !W) return;
  el.innerHTML = `<button class="lk" data-act="g-look" data-w="${esc(L[0])}"><b>${esc(L[0])}</b><small>${esc(L[1])}</small></button>`;
  el.hidden = false; W.look = { x, y }; clearTimeout(LOOKT); LOOKT = setTimeout(hideLook, 3500);
  if (S.settings.auto) say(L[0]);
}
function placeLook() {
  const el = $('#look'); if (!el || el.hidden || !W.look) return;
  const sx = (W.look.x * 16 + 8 - W.cam.x) * W.U / W.dpr, sy = (W.look.y * 16 - 6 - W.cam.y) * W.U / W.dpr;
  el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
}
const hideLook = () => { const el = $('#look'); if (el) el.hidden = true; if (W) W.look = null; };
/* the bus and the ferry: openThing (world.js) takes the link at that stop, or says why not (BLOCK) */
const BLOCK = {
  bus: ['Biletsiz olmaz kardeşim! Önce bir bilet bul.', 'No ticket, no ride, brother! Find a ticket first.'],
  ferry: ['Vapur dolu evlat. Beni ikna etmeden binemezsin!', 'The ferry’s full, kid. You’re not getting on unless you convince me!'],
};
dialog('blocked', dlgThing);
function dlgThing(D) {
  const o = objective();
  return `${dhead(D.n)}${line(...BLOCK[D.what], !!S.settings.showEn)}${o && !o.done ? `<p class="hintline">▸ ${esc(o.text)}</p>` : ''}<div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
}

/* game-style dialog pieces */
function dhead(n, log, talk) {
  return `<div class="dh">${portrait(n)}<div class="plate">${esc(n.name)}<small>${esc(n.sub)}</small>${hearts(n.id) > 0 ? heartsHtml(n.id) : ''}</div>${log ? `<button class="lg ${talk && DLG && DLG.showLog ? 'on' : ''}" data-act="g-log" aria-label="Whole conversation" title="Whole conversation">${talk && DLG && DLG.showLog ? '↩' : '≡'}</button>` : ''}${talk ? '' : '<button class="x" data-act="g-close" aria-label="Close">×</button>'}</div>`;
}
/* which of your words the correction changed: yours in red, the fixed ones in green */
function wdiff(a, b) {
  const A = String(a).split(/\s+/).filter(Boolean), B = String(b).split(/\s+/).filter(Boolean), la = A.map(w => E.loose(w)), lb = B.map(w => E.loose(w));
  const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = la[i] && la[i] === lb[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ka = new Array(n).fill(0), kb = new Array(m).fill(0); let i = 0, j = 0;
  while (i < n && j < m) { if (la[i] && la[i] === lb[j]) { ka[i] = kb[j] = 1; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return { a: A.map((w, k) => ka[k] ? esc(w) : `<mark class="wx">${esc(w)}</mark>`).join(' '), b: B.map((w, k) => kb[k] ? esc(w) : `<mark class="wn">${esc(w)}</mark>`).join(' ') };
}
const starsHtml = (s, xp) => s ? `<i class="stars s${s}" title="${SCORE_TIP[s]}">${THUMBS(s)}${xp != null ? `<b>${xp ? '+' + xp + ' XP' : 'hint · 0 XP'}</b>` : ''}</i>` : '';
function meLine(me) {
  const d = me.fix ? wdiff(me.tr, me.fix.better) : null;
  return `<div class="me1"><span>Sen</span><em>${d ? d.a : esc(me.tr)}</em>${myBadge(me)}</div>${me.fix ? `<div class="fix1"><span>✎</span><div><b class="trl">${d.b}</b>${me.fix.note ? `<small>${nt(me.fix.note)}</small>` : ''}</div>${spk(me.fix.better)}</div>` : me.ok ? `<div class="ok1">✓ ${esc(me.ok)}</div>` : ''}`;
}
function fullLog(D) {
  return `<div class="flog">${D.msgs.map(m => m.who === 'npc' ? `<div class="fl-n"><b>${esc(D.n.name)}</b><span class="trl">${esc(m.tr)}</span>${m.en ? `<small>${esc(m.en)}</small>` : ''}</div>` : meLine(m)).join('')}</div>`;
}
function exchange(D, showEn) {
  const ms = D.msgs; let iN = -1; for (let i = ms.length - 1; i >= 0; i--) if (ms[i].who === 'npc') { iN = i; break; }
  const npc = ms[iN], last = ms[ms.length - 1];
  const me = D.busy && last.who === 'me' ? last : iN > 0 && ms[iN - 1].who === 'me' ? ms[iN - 1] : null;
  if (D.showLog && !D.busy) return fullLog(D);
  const meH = me ? meLine(me) : '';
  if (D.busy) return `${npc ? line(npc.tr, npc.en, showEn) : ''}${meH}<div class="typing"><i></i><i></i><i></i></div>`;
  return `${meH}${npc ? line(npc.tr, npc.en, showEn) : ''}`;
}
function typeIn(d, D) {
  D._shown = D._shown || new Set();
  d.querySelectorAll('.nl .trl').forEach(el => {
    const txt = el.textContent.trim(); if (!txt || D._shown.has(txt)) return; D._shown.add(txt);
    el.dataset.g = '1'; el.textContent = ''; let k = 0;
    txt.split(/(\s+)/).forEach(tok => {
      if (!tok) return; if (/^\s+$/.test(tok)) { el.append(tok); return; }
      const sp = document.createElement('span'); sp.className = 'tw ty'; sp.textContent = tok; sp.style.animationDelay = (k++ * 70) + 'ms'; el.append(sp);
    });
  });
}
document.addEventListener('click', e => {
  const box = e.target.closest && e.target.closest('#dlg .dbox'); if (!box) return;
  const live = [...box.querySelectorAll('.ty:not(.now)')].filter(s => +getComputedStyle(s).opacity < 0.99);
  if (live.length && !e.target.closest('button, input, a, summary')) { box.querySelectorAll('.ty').forEach(s => s.classList.add('now')); e.stopPropagation(); e.preventDefault(); }
}, true);
function openLog() {
  const D = DLG; if (!D || !D.msgs) return;
  sheet(`<h2 style="font-size:24px">Conversation</h2><div class="logl">${D.msgs.map(m => m.who === 'npc' ? `<div class="lgn"><b>${esc(D.n.name)}</b><div class="row" style="flex-wrap:nowrap"><span class="trl" style="flex:1">${esc(m.tr)}</span>${spk(m.tr)}</div><small class="mute">${esc(m.en || '')}</small></div>` : `<div class="lgm"><b>Sen</b><span>${esc(m.tr)}</span>${m.fix ? `<small>✎ ${esc(m.fix.better)}</small>` : ''}</div>`).join('')}</div>`);
}
