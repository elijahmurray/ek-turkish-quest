/* ================= training in the world: one card at a time, at the chapter's trainer (Nazar: Nermin's desk, activities/desk.js) ================= */
// Older quest rewards sometimes added unseen lines. Keep those cards, but
// require a review or an actual encounter before putting one in the round.
function metCard(id) {
  const c = S.cards[id];
  if (id.startsWith('z:')) return caught(id.slice(2));
  if (id.startsWith('p:')) return !!(c?.d?.met || c?.reps);
  if (id.startsWith('v:') || id.startsWith('a:')) {
    const u = unitOf(id);
    return !!(c && u && caught(u.obj) && (u.verb ? verbOwned(u.verb) : adjOwned(u.adj)));
  }
  return !!c && /^(w|f):/.test(id);
}
const metPhrases = () => game().phr.filter(tr => metCard('p:' + hash(tr)));
function trainOptions(id, u) {
  const choices = new Set();
  for (const k of shuffle(Object.keys(S.cards))) {
    if (k === id || k.slice(0, 2) !== id.slice(0, 2) || !metCard(k)) continue;
    const other = unitOf(k);
    if (other?.en && other.en !== u.en && other.tr !== u.tr) choices.add(other.en);
    if (choices.size === 3) break;
  }
  return shuffle([u.en, ...choices]);
}
function trainIds(max = 8) {
  const out = [], add = id => { if (out.length < max && !out.includes(id) && metCard(id) && unitOf(id)) out.push(id); };
  (game().trCarry || []).forEach(add); /* last round's misses come first */
  shuffle(wildWords()).forEach(tr => add('z:' + tr));
  dueCards(null).forEach(c => add(c.id));
  shuffle(Object.keys(S.cards).filter(id => /^(z|p|f|w|n|v|a):/.test(id))).forEach(add);
  return shuffle(out);
}
/* what kind of thing it is, so “longing…” reads as a noun, not a sentence */
const posOf = (id, u) => id.startsWith('p:') ? 'phrase' : id.startsWith('v:') ? 'verb · sentence' : id.startsWith('a:') ? 'adjective + noun' : id.startsWith('z:') ? (E.loose(u.tr) === E.loose(id.slice(2)) ? 'noun' : 'noun + ending') : id.startsWith('n:') ? 'noun' : u.tr.trim().split(/\s+/).length > 1 ? 'phrase' : 'word';
const posTag = (id, u) => `<span class="pos">${posOf(id, u)}</span>`;
function trainMode(u, id) {
  if (id && id.startsWith('f:')) return 'fix';
  if (goodReviews(id) < 1) return 'pick'; /* the first look at anything is pick/listen; typed recall once you've got it right before */
  const nw = u.tr.trim().split(/\s+/).length;
  if (nw <= 2 && u.en.split(/\s+/).length <= 5) return 'type';
  if (DICT && Math.random() < .2) return 'say';
  if (TTS && nw <= 5 && Math.random() < .35) return 'hear';
  return 'pick';
}
function focusIds(list) { return shuffle(list.map(tr => 'p:' + hash(tr.replace(/___/g, '…'))).filter(id => metCard(id) && unitOf(id))); }
function trainStart(opt = {}) {
  let ids = opt && opt.focus ? focusIds(opt.focus).slice(0, 8) : trainIds();
  if (opt && opt.focus && ids.length < 8) ids = [...ids, ...trainIds().filter(id => !ids.includes(id))].slice(0, 8);
  if (opt && opt.ids) { const x = opt.ids.filter(id => unitOf(id)); ids = [...x, ...trainIds().filter(id => !x.includes(id))].slice(0, 8); } /* a round that starts with these cards (a verb's or adjective's Çalış) */
  if (opt && opt.words) { const w = opt.words.map(tr => 'z:' + tr).filter(id => unitOf(id)); ids = opt.only ? shuffle(w).slice(0, 8) : [...w, ...trainIds().filter(id => !w.includes(id))].slice(0, 8); } /* a round that starts with these words (the word card's Çalış) */
  ids = ids.filter(metCard);
  if (opt.first) ids = shuffle(Object.keys(game().words || {}).filter(tr => WDX[tr]).map(tr => 'z:' + tr)).slice(0, 3);
  if (DLG) closeDlg();
  if (!ids.length) { toast('Nothing to practice yet — catch some words first.'); return; }
  DLG = { kind: 'train', first: opt.first, focused: opt.only, ids, i: 0, right: 0, streak: 0, best: 0, xp: 0, calmed: 0, again: [] }; trainLoad(); dlgRender(); sfx('menu');
}
function trainLoad() {
  const D = DLG, id = D.ids[D.i], u = unitOf(id);
  Object.assign(D, { id, u, mode: trainMode(u, id), phase: 'ask', res: null, showTr: 0, heard: '' });
  if (D.first) D.mode = 'pick';
  if (D.mode === 'pick') {
    D.opts = trainOptions(id, u);
    if (D.opts.length === 1) D.mode = 'type'; // never invent filler, or give away the answer
  }
  if (D.mode === 'pick' || D.mode === 'hear') setTimeout(() => { if (DLG === D && D.phase === 'ask') say(u.tr); }, 300);
}
function trainAnswer(v, idk) {
  const D = DLG; if (!D || D.kind !== 'train' || D.phase !== 'ask') return;
  const u = D.u; let ok = false, close = false;
  if (!idk) {
    if (D.mode === 'pick') ok = v === u.en;
    else { v = (v || '').trim(); if (!v) return; const a = E.loose(v), b = E.loose(u.tr), d = lev(a, b); ok = a === b || (b.length >= 5 && d <= (D.mode === 'hear' ? 2 : 1)); close = !ok && d <= 2; }
  }
  D.phase = 'res'; D.res = { ok, v: idk ? '' : v, close, idk, typo: ok && D.mode !== 'pick' && E.loose(v) !== E.loose(u.tr) };
  trainGrade(ok);
}
function trainGrade(ok) {
  const D = DLG, id = D.id, z = id.startsWith('z:') ? id.slice(2) : null, before = z ? mood(z).s : null, wasR = z && mood(z).restless;
  record(id, D.u, ok ? 'good' : 'again');
  if (z && (mood(z).s > before || (ok && wasR && !mood(z).restless))) { D.calmed++; D.res.calm = 1; }
  if (ok && wasR) { D.xp += 4; addXP(4); D.res.missed = 1; } /* a word that missed you: calming it is a bonus */
  trainCarry(id, ok);
  if (ok) { D.right++; D.streak++; D.best = Math.max(D.best, D.streak); D.xp += 4; addXP(4); sfx(D.streak >= 3 && D.streak % 3 === 0 ? 'catch' : 'ok'); }
  else { D.streak = 0; sfx('no'); if (!D.again.includes(id)) D.again.push(id); } /* a round stays at 8: misses wait for the next one */
  say(D.u.tr); dlgRender(); hud();
}
function trainNext() {
  const D = DLG; D.i++;
  if (D.i >= D.ids.length) { D.phase = 'done'; const a = actState('train'); if (D.first) a.desk = 'done'; a.rounds = (a.rounds || 0) + 1; persistGame(); if (!D.again.length) { addXP(10); D.xp += 10; } sfx('quest'); dlgRender(); hud(); return; }
  trainLoad(); dlgRender();
}
function trainSaid(text) {
  const D = DLG; if (!D || D.kind !== 'train' || D.mode !== 'say' || D.phase !== 'ask') return;
  const a = E.loose(text), b = E.loose(D.u.tr), sim = 1 - lev(a, b) / Math.max(a.length, b.length, 1);
  if (sim < .45 && a.length < 2) { toast('Didn’t catch that — try again.'); return; }
  D.phase = 'res'; D.res = { ok: sim >= .7, v: text, close: sim >= .55 }; trainGrade(sim >= .7);
}
dialog('train', dlgTrain); dialog('door', dlgDoor); dialog('who', dlgWho); dialog('name', dlgWho); dialog('nhint', dlgHint);
function dlgTrain(D) {
  if (D.kind !== 'train') return '';
  const u = D.u, n = D.ids.length, pct = Math.round(100 * Math.min(D.i + (D.phase === 'ask' ? 0 : 1), n) / n);
  const top = `<div class="trtop"><div class="plate solo">Çalışma</div><span class="trprog"><i style="width:${pct}%"></i></span><span class="trc">${Math.min(D.i + 1, n)}/${n}</span>${D.streak >= 2 ? `<span class="trs">${flameIcon()} ${D.streak}</span>` : ''}<button class="x" data-act="g-close" aria-label="Stop">×</button></div>`;
  if (D.phase === 'done') return `${top}<div class="qdone"><p class="qd-t">${D.first ? 'Çantanda Çalış açıldı · Practise from your bag anytime' : D.focused ? 'Kelime avı · Word hunt' : 'Bugünlük bu kadar · Done for today'}</p><b class="qd-n">${D.focused ? 'Tur tamam!' : 'Bugünlük tamam!'}</b><p class="note" style="margin:4px 0 0">${trainCount(D)}</p>${D.again.length ? `<p class="note" style="margin:4px 0 0">${D.again.length} tanesi bir sonraki tura kaldı · ${D.again.length} saved for next round</p>` : ''}<div class="qd-r"><span>+${D.xp} XP</span>${D.calmed ? `<span>${D.calmed} word${D.calmed > 1 ? 's' : ''} calmer</span>` : ''}${D.best >= 3 ? `<span>${flameIcon()} best streak ${D.best}</span>` : ''}</div></div><div class="row end"><button class="btn alt" data-act="g-trstart">Bir tur daha</button><button class="btn co" data-act="g-close">Bitir ▶</button></div>`;
  if (D.phase === 'res') {
    const r = D.res, d = r.v && !r.ok && D.mode !== 'pick' ? wdiff(r.v, u.tr) : null;
    const head = r.ok ? (r.typo ? 'Close enough!' : ['Doğru!', 'Harika!', 'Aferin!', 'Süper!'][D.i % 4]) : r.idk ? 'Şimdi biliyorsun' : r.close ? 'Çok yakın!' : 'Olmadı';
    return `${top}<div class="trres ${r.ok ? 'ok' : 'no'}"><b class="trh">${head}</b>${d ? `<div class="me1"><span>Sen</span><em>${d.a}</em></div>` : r.v && !r.ok && D.mode === 'pick' ? `<div class="me1"><span>Sen</span><em><mark class="wx">${esc(r.v)}</mark></em></div>` : ''}<div class="wcard"><div><div class="cw">${esc(u.tr)}</div><small class="cwe">${D.mode === 'fix' ? 'the better way to say it' : esc(u.en)} ${D.mode === 'fix' ? '' : posTag(D.id, u)}</small></div>${spk(u.tr)}</div>${r.ok ? `<p class="note" style="text-align:center;margin:4px 0 0">${nextCheck(D.id, r.calm)}</p>` : ''}</div><div class="row end"><button class="btn co" data-act="g-trnext">Devam ▶</button></div>`;
  }
  const idk = '<button class="btn alt" data-act="g-tridk">Bilmiyorum</button>';
  if (D.mode === 'type') return `${top}<div class="wcard hide"><div class="blk">${[...u.tr].map(c => c === ' ' ? '<i class="sp"></i>' : '<i></i>').join('')}</div></div><p class="wq">How do you say <b>“${esc(u.en)}”</b>? ${posTag(D.id, u)}</p><div class="inrow"><input type="text" id="gTr" placeholder="Type it in Turkish" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="send" data-act="g-trgo" aria-label="Check">${SEND}</button></div><div class="row wrow">${idk}</div>`;
  if (D.mode === 'hear') return `${top}<p class="wq">Listen, then type what you hear</p><div class="trq">${spk(u.tr)}<button class="btn sm line" data-act="g-trslow">Slower</button></div><div class="inrow"><input type="text" id="gTr" placeholder="Type what you hear" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="send" data-act="g-trgo" aria-label="Check">${SEND}</button></div><div class="row wrow">${idk}</div>`;
  if (D.mode === 'fix') return `${top}<p class="wq">Earlier you said:</p><div class="me1" style="max-width:520px;margin:0 auto 6px"><span>Sen</span><em>${esc(u.en)}</em></div>${u.why ? `<p class="note" style="text-align:center;margin:0 0 6px">${esc(u.why)}</p>` : ''}<p class="wq" style="margin-top:4px">How should it go?</p><div class="inrow"><input type="text" id="gTr" placeholder="Type the better version" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="send" data-act="g-trgo" aria-label="Check">${SEND}</button></div><div class="row wrow">${idk}</div>`;
  if (D.mode === 'say') return `${top}<p class="wq">Say it out loud</p><div class="trq"><b class="trl">${esc(u.tr)}</b>${spk(u.tr)}</div><p class="note" style="text-align:center;margin:0">${esc(u.en)}</p><div class="trsay"><button class="mic big ${DSTATE === 'listening' ? 'on' : ''}" data-act="g-trsay" aria-label="Speak">${MIC}</button><span id="trHeard">${esc(D.heard || 'Tap the mic and say it')}</span></div><div class="row wrow"><button class="btn alt" data-act="g-trskip">Skip</button></div>`;
  const hidden = TTS && !D.showTr;
  return `${top}<p class="wq">${TTS ? 'Listen — what does it mean?' : 'What does it mean?'}</p><div class="trq">${TTS ? spk(u.tr) : ''}${hidden ? '<button class="btn sm line" data-act="g-trshow">Show text</button>' : `<b class="trl">${esc(u.tr)}</b>`}</div><div class="opts tropts">${D.opts.map((o, i) => `<button data-act="g-trpick" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div><div class="row wrow">${idk}</div>`;
}
function trainAct(a, t) {
  switch (a) {
    case 'g-trstart': trainStart({ first: DLG?.kind === 'desk' && actPeek('train').desk === 'offered' }); return true;
    case 'g-trgo': trainAnswer($('#gTr')?.value); return true;
    case 'g-trpick': trainAnswer(t.dataset.v); return true;
    case 'g-tridk': trainAnswer(null, true); return true;
    case 'g-trnext': trainNext(); return true;
    case 'g-trshow': DLG.showTr = 1; dlgRender(); return true;
    case 'g-trslow': say(DLG.u.tr, { slow: 1 }); return true;
    case 'g-trskip': trainNext(); return true;
    case 'g-trsay': micStart('train'); return true;
  }
  return false;
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'gTr') { e.preventDefault(); trainAnswer(e.target.value); } }, true);

/* buildings: every door does something — even if it’s just “locked” */
/* what each door says is the area's `doors` (world/areas/*.js); a door that leads somewhere is a link (world/links.js) */
const LOCKED = [['Kapı kilitli.', 'The door is locked.'], ['Kimse yok mu?', 'Nobody home?'], ['İçeride biri horluyor…', 'Someone’s snoring inside…']];
function openDoor(b) {
  const go = doorLinkFor(CURMAP, b); if (go) { useLink(go, CURMAP, 'door'); return; }
  const d = (MAPS[CURMAP].doors || {})[`${b.x},${b.y}`], l = LOCKED[(b.x + b.y) % LOCKED.length];
  DLG = { kind: 'door', d: d || [l[0], l[1]], nap: d && d[2] === 'nap' }; dlgRender(); sfx('door');
}
function dlgDoor(D) {
  if (D.kind !== 'door') return '';
  const napped = game().nap === dkey();
  return `<div class="plate solo">${esc(D.d[0])}</div><p class="story">${esc(D.d[1])}</p>${D.nap ? (napped ? '<p class="note">You already napped today.</p>' : energy() >= EMAX ? '<p class="note">You’re full of energy — no need to nap.</p>' : '<div class="opts"><button data-act="g-nap"><b>Biraz uyu</b><small>Take a nap · +2 energy, once a day</small></button></div>') : ''}<div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
}
const buildingAt = (x, y) => BLD.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);

/* who are you? — changes your sprite and how people address you */
function dlgWho(D) {
  if (D.kind === 'name') return dlgName(D);
  if (D.kind !== 'who') return '';
  return `<div class="plate solo">Sen kimsin?</div><p class="story">People in Turkey talk to you a little differently — <i>kızım</i> or <i>oğlum</i>, <i>abla</i> or <i>abi</i>.</p><div class="careers who"><button data-act="g-gender" data-v="f"><canvas class="pt" width="16" height="20" data-npc="me-ent:f"></canvas><b>Kadın</b><small>Woman</small></button><button data-act="g-gender" data-v="m"><canvas class="pt" width="16" height="20" data-npc="me-ent:m"></canvas><b>Erkek</b><small>Man</small></button></div>`;
}

/* the player's name and (optional) home. Not part of the setup flow: a later onboarding pass calls
   setPlayerName(name, from) directly, or askName(then) to open a small dialog that asks for both. */
const cleanWho = v => String(v || '').replace(/[<>"`{}\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
function setPlayerName(name, from) {
  const g = game(), nm = cleanWho(name), fr = cleanWho(from);
  if (nm) { g.name = nm; if (fr) g.from = fr; else delete g.from; persistGame(); applyIdentity(); }
  hooks.emit('identity'); /* who-you-are changed: story tokens refill (story_engine.js) */
  return !!nm;
}
function askName(then) {
  if (DLG && DLG.timer) clearTimeout(DLG.timer);
  DLG = { kind: 'name', then: typeof then === 'function' ? then : null }; dlgRender(); sfx('pop');
}
function dlgName(D) {
  const g = game(), nm = D.name != null ? D.name : g.name || '', fr = D.from != null ? D.from : g.from || '';
  if (KB && !nm) setTimeout(() => { const el = $('#gName'); if (el && !el.value && document.activeElement !== el) focusEl(el); }, 80);
  return `<div class="plate solo">Sen kimsin?</div>
    <div class="whof"><label for="gName"><b>Adın ne?</b> <small>Your first name</small></label>
    <div class="inrow"><input type="text" id="gName" value="${esc(nm)}" maxlength="24" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Adın"></div>
    <label for="gFrom"><b>Nerelisin?</b> <small>City or country · optional</small></label>
    <div class="inrow"><input type="text" id="gFrom" value="${esc(fr)}" maxlength="24" autocomplete="address-level2" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Örn. Berlin"></div></div>
    <div class="row end"><button class="btn co" data-act="g-name">Tamam ▶</button></div>`;
}
function nameDraft() { const D = DLG; if (!D || D.kind !== 'name') return; const a = $('#gName'), b = $('#gFrom'); if (a) D.name = a.value; if (b) D.from = b.value; }
function nameSubmit() {
  const D = DLG; if (!D || D.kind !== 'name') return;
  nameDraft();
  if (!setPlayerName(D.name, D.from)) { sfx('no'); toast('Adını yaz · Type your name'); const el = $('#gName'); if (el) focusEl(el); return; }
  sfx('ok'); const then = D.then; closeDlg(); if (then) then();
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && (e.target.id === 'gName' || e.target.id === 'gFrom') && DLG && DLG.kind === 'name') { e.preventDefault(); e.stopPropagation(); nameSubmit(); } }, true);
document.addEventListener('input', e => { if (e.target && (e.target.id === 'gName' || e.target.id === 'gFrom')) nameDraft(); });

/* the nazar glows when you’ve been wandering a while — tap it (or H) for a hint */
function hintBtn() {
  const w = $('#gwrap'); if (!w) return; let b = $('#gnz');
  if (!b) { b = document.createElement('button'); b.id = 'gnz'; b.className = 'nzb'; b.dataset.act = 'g-nhint'; b.title = 'Your nazar glows — want a hint? (H)'; b.innerHTML = NAZAR; w.append(b); }
  const o = objective(); b.hidden = !!DLG || !pillOn() || !!o.done;
}
function openHint() { if (DLG) return; PILL0 = SESSW; PILLK = null; const o = objective(); DLG = { kind: 'nhint', o }; dlgRender(); sfx('calm'); IDLE = 0; hintBtn(); }
/* "Beni götür" walks you to the person, or (a walk objective with an exit tile, road.js) to the end of the lane */
function dlgHint(D) {
  if (D.kind !== 'nhint') return '';
  const o = D.o, hintAction = (o.exit || o.spot || o.review || o.resume) && !o.npc ? 'g-hintexit' : o.npc && !o.done ? 'g-hintgo' : '';
  return `<div class="nzrow">${NAZAR}<div><p class="story" style="margin:0"><b>Nazarın parlıyor…</b> Your nazar glows.</p><p class="story" style="margin:6px 0 0">${esc(o.text)}</p></div></div><div class="row end">${hintAction ? `<button class="btn alt" data-act="${hintAction}">Beni götür</button>` : ''}<button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
}

/* people stroll around their spot now and then */
function npcWander(dt) {
  if (!W || !W.pl) return;
  const p = W.pl, nextP = p.path[0];
  for (const n of NPCS) {
    if (n.hx == null) { n.hx = n.x; n.hy = n.y; n.px = n.x * 16; n.py = n.y * 16; n.wt = 2 + Math.random() * 8; }
    if (n.tx != null) {
      const gx = n.tx * 16, gy = n.ty * 16, dx = gx - n.px, dy = gy - n.py, d = Math.hypot(dx, dy), sp = 26 * dt;
      if (d <= sp) { n.px = gx; n.py = gy; n.tx = null; n.wt = 2.5 + Math.random() * 7; } else { n.px += dx / d * sp; n.py += dy / d * sp; n.anim = (n.anim || 0) + dt; }
      continue;
    }
    if ((DLG && DLG.n === n) || n.stay || W.noWander) continue;
    n.wt -= dt; if (n.wt > 0) continue; n.wt = 2 + Math.random() * 6;
    if (Math.random() < .4) continue;
    const far = Math.abs(n.x - n.hx) + Math.abs(n.y - n.hy);
    const dirs = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).filter(([dx, dy]) => { const nx = n.x + dx, ny = n.y + dy, f2 = Math.abs(nx - n.hx) + Math.abs(ny - n.hy); return f2 <= 2 && (far < 2 || f2 < far) && !blocked(nx, ny) && !spotAt(nx, ny) && !(nx === p.x && ny === p.y) && !(nextP && nx === nextP[0] && ny === nextP[1]) && TER[ny][nx] !== 'h'; });
    const pick = far && Math.random() < .5 ? dirs.find(([dx, dy]) => Math.abs(n.x + dx - n.hx) + Math.abs(n.y + dy - n.hy) < far) || dirs[0] : dirs[0];
    if (pick) { n.x += pick[0]; n.y += pick[1]; n.tx = n.x; n.ty = n.y; n.wface = faceOf(pick); }
  }
}
const npcPx = n => [n.px != null ? n.px : n.x * 16, n.py != null ? n.py : n.y * 16];
const npcWalking = n => n.tx != null;

/* a few more little sounds */
Object.assign(JINGLES, {
  heal: [[67, .06, 'triangle'], [71, .06, 'triangle'], [74, .06, 'triangle'], [79, .16, 'triangle']],
  heart: [[88, .05], [93, .1]],
  travel: [[48, .12, 'triangle'], [55, .12, 'triangle'], [60, .3, 'square', 1.06]],
  door: [[45, .05, 'triangle'], [0, .05], [45, .07, 'triangle']],
  send: [[84, .03], [91, .05]],
  reply: [[79, .03], [84, .04]],
  pop: [[86, .04, 'triangle'], [93, .06, 'triangle']],
});
function noise(d, vol, freq) {
  const ac = audio(); if (!ac || !S.settings.sfx) return;
  const len = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(ac._fx); src.start();
}
function stepSound(x, y) {
  const t = (TER[y] || [])[x];
  if (t === 'h') { if ((stepSound.n = (stepSound.n || 0) + 1) % 2) noise(.07, .045, 1100); } /* tall grass: a soft low rustle every other step, not a hiss on each one */
  else if ('pqrd'.includes(t)) noise(.035, .07, 900);
}

/* plain words for spaced review: when will this come back? */
function nextCheck(id, calmed) {
  const c = S.cards[id], days = c && c.due ? Math.max(1, Math.round((c.due - Date.now()) / 864e5)) : 1;
  return `${calmed ? 'Calmed — it no longer takes a new-word slot in your bag. ' : ''}You’ll see it again in ${days} day${days > 1 ? 's' : ''}.`;
}
