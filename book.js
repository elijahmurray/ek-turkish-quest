/* ================= Nermin's book engine: readable pages, page rewards, say-it-yourself moments, the ending, vouching gates, shared canon in prompts =================
   Reads the data in story_pages.js (PAGES, MOMENTS, QUEST_WHY, GATE_VOUCH, LETTER2, EPILOGUE, CANON). Every entry is optional:
   a missing or half-written entry is skipped, never an error.
   Save fields: g.pages [qid…] (pages you hold), g.moments {id: day}, g.endSeen (the ending was played once).
   Dialog kinds: 'book' (page list / reader), 'moment', 'letter2', 'epi'.
   Hooks: questWin, openNpc, nextSetup, objective, hud, fgateHtml, gameAct, dlg2, bookHtml, gossip are wrapped here;
   game.js calls questWhyHtml / questWhyHead / bookReward / bookPrompt; game4.js calls bookTileSub. */

/* ---- data access: valid entries only ---- */
const bkPair = p => Array.isArray(p) && typeof p[0] === 'string' && p[0].trim() ? [storyTok(p[0]), storyTok(String(p[1] || ''))] : null;
function pageData(id) {
  const p = PAGES[id]; if (!p || typeof p !== 'object') return null;
  const title = bkPair(p.title), lines = (Array.isArray(p.lines) ? p.lines : []).map(bkPair).filter(Boolean);
  return title && lines.length ? { id, by: p.by, title, lines } : null;
}
const giftIds = () => new Set(Object.values(MOMENTS).map(m => m && m.gift).filter(Boolean));
const bkMap = id => { const q = QMAP[id]; return (q && q.map) || 'village'; };
const BK_CH = ['village', 'liman', 'kadikoy'];
/* every readable page, in story order: quests first (in QUESTS order), then any extra page (moment gifts …) after its chapter */
function pageIds() {
  const ids = QUESTS.map(q => q.id).filter(id => pageData(id));
  for (const id of Object.keys(PAGES)) if (!ids.includes(id) && pageData(id)) ids.push(id);
  const chi = id => { const i = BK_CH.indexOf(bkMap(id)); return i < 0 ? 9 : i; };
  return ids.map((id, i) => [id, i]).sort((a, b) => chi(a[0]) - chi(b[0]) || a[1] - b[1]).map(x => x[0]);
}
const myPages = () => { const g = game(); return Array.isArray(g.pages) ? g.pages : (g.pages = []); };
const hasPage = id => myPages().includes(id);
function addPage(id) { if (!pageData(id) || hasPage(id)) return false; myPages().push(id); persistGame(); return true; }
/* old saves (and quests won before this existed): hand over the pages for quests already done, quietly */
function syncPages() {
  let g; try { g = game(); } catch (e) { return; } if (!g || !g.q) return;
  const gifts = giftIds(); let n = 0;
  for (const id of Object.keys(PAGES)) if (!gifts.has(id) && QMAP[id] && qDone(id) && !hasPage(id) && pageData(id)) { myPages().push(id); n++; }
  for (const [mid, m] of Object.entries(MOMENTS)) if (m && m.gift && (g.moments || {})[mid] && !hasPage(m.gift) && pageData(m.gift)) { myPages().push(m.gift); n++; }
  if (n) persistGame();
}
const keeperOf = id => { const p = PAGES[id] || {}; return NPC[p.by] || (QMAP[id] && NPC[QMAP[id].npc]) || null; };

/* ---- the page flies into the bag (after any phrase cards in flight) ---- */
Object.assign(JINGLES, {
  page: [[72, .05, 'triangle'], [79, .05, 'triangle'], [84, .07, 'triangle'], [88, .22, 'triangle']],
  warm: [[67, .1, 'triangle'], [72, .1, 'triangle'], [76, .12, 'triangle'], [79, .32, 'triangle']],
  flip: [[86, .025, 'triangle'], [81, .04, 'triangle']],
});
const PAGE_PX = ['.######..', '.#ooooo#.', '.#o###o##', '.#ooooo#o', '.#o####o#', '.#ooooo#o', '.#o###oo#', '.#ooooo#o', '.#o####o#', '.#ooooo#.', '.########'];
const pageIcon = (s = 18) => pxIcon2(PAGE_PX, { '#': '#5b3a24', o: '#fffaf0' }, s);
function pageFx(id) {
  const p = pageData(id); if (!p) return;
  const go = () => {
    if (LFX_ON) return setTimeout(go, 300);
    const el = document.createElement('div'); el.className = 'learnfx bkfx'; el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<p>SAYFA · PAGE</p>${pageIcon(26)}<b>${esc(p.title[0])}</b><small>${esc(p.title[1])}</small>`;
    document.body.append(el); try { sfx('page'); } catch (e) {}
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => {
      const b = $('#hud [data-act="g-pmenu"]'), r = b && b.getBoundingClientRect();
      if (r && r.width) { el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.top + r.height / 2) + 'px'; }
      el.classList.add('fly');
      setTimeout(() => { el.remove(); const b2 = $('#hud [data-act="g-pmenu"]'); if (b2) { b2.classList.add('bump'); setTimeout(() => b2.classList.remove('bump'), 400); } }, 560);
    }, 1500);
  };
  setTimeout(go, 500);
}

/* ---- the book: a page list by chapter, and a reader ---- */
function bkChapters() {
  const ids = pageIds(), chs = [];
  for (const id of ids) { const m = bkMap(id); let c = chs.find(x => x.m === m); if (!c) chs.push(c = { m, ids: [] }); c.ids.push(id); }
  return chs;
}
const chName = m => (MAPS[m] && MAPS[m].name) || ({ village: 'Çamlıköy', liman: 'Limanlı', kadikoy: 'Kadıköy' })[m] || m;
function openBook(opt) {
  const sh = $('#sheet'); if (sh) sh.hidden = true;
  syncPages();
  const chs = bkChapters(), here = (MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP;
  let ch = chs.findIndex(c => c.m === here); if (ch < 0) ch = 0;
  DLG = Object.assign({ kind: 'book', ch, qid: null }, opt || {});
  if (DLG.qid) { const i = chs.findIndex(c => c.ids.includes(DLG.qid)); if (i >= 0) DLG.ch = i; }
  dlgRender(); sfx('menu');
}
const bookTileSub = () => { const all = pageIds().length; return all ? `${myPages().filter(id => pageData(id)).length}/${all} sayfa · Nermin’s pages` : 'Nermin’s pages'; };
function dlgBook(D) {
  const own = id => !!D.all || hasPage(id), chs = bkChapters(), have = pageIds().filter(own), total = pageIds().length;
  const top = (sub, act) => `<div class="dh"><span class="bk-pt">${bookIcon(32)}</span><div class="plate">Nermin’in Kitabı<small>${sub}</small></div><button class="x" data-act="${act}" aria-label="Back">×</button></div>`;
  if (D.qid && pageData(D.qid)) {
    const p = pageData(D.qid), k = have.indexOf(D.qid), keep = keeperOf(D.qid), last = D.back ? 'Devam ▶' : 'Sayfalar';
    return `${top(`Sayfa ${k + 1} / ${have.length} · Page`, 'g-bkback')}
      <div class="bk-paper"><div class="bk-title"><b>${esc(p.title[0])}</b><small>${esc(p.title[1])}</small></div>
      ${p.lines.map(([tr, en]) => `<div class="bk-ln"><div><b>${esc(tr)}</b><small>${esc(en)}</small></div>${spk(tr)}</div>`).join('')}
      ${keep ? `<p class="bk-keep">${esc(keep.name)} saklamıştı · kept by ${esc(keep.name)}</p>` : ''}</div>
      <div class="row bk-nav"><button class="btn alt" data-act="g-bkflip" data-v="-1" aria-label="Previous page" ${k > 0 ? '' : 'disabled'}>‹</button><button class="btn alt" data-act="g-bkflip" data-v="1" aria-label="Next page" ${k < have.length - 1 ? '' : 'disabled'}>›</button><span class="sp"></span><button class="btn co" data-act="g-bkback">${last}</button></div>`;
  }
  const c = chs[Math.min(D.ch || 0, chs.length - 1)];
  const foot = `<div class="bk-foot">${game().endSeen && (bkPair((LETTER2 || {}).pages && LETTER2.pages[0]) || epiList().length) ? `<button class="btn alt" data-act="g-bkend">Son mektup · The last letter</button>` : ''}<button class="bk-link" data-act="g-grammar">Dilbilgisi notları · Grammar notes</button></div>`;
  if (!c) return `${top('Sayfalar · Pages', 'g-bkback')}<div class="bk-paper"><p class="bk-empty"><b>Sayfalar hâlâ rüzgârda.</b><small>The pages are still out in the world. People who knew Nermin kept them.</small></p></div>${foot}`;
  return `${top(`${have.length}/${total} sayfa · pages`, 'g-bkback')}
    <div class="bk-ch"><button class="btn alt" data-act="g-bkch" data-v="-1" aria-label="Previous chapter" ${D.ch > 0 ? '' : 'disabled'}>‹</button><b>Bölüm ${chs.indexOf(c) + 1} · ${esc(chName(c.m))}</b><button class="btn alt" data-act="g-bkch" data-v="1" aria-label="Next chapter" ${D.ch < chs.length - 1 ? '' : 'disabled'}>›</button></div>
    <div class="bk-paper bk-list">${c.ids.map((id, i) => { const p = pageData(id); return own(id) ? `<button class="bk-row" data-act="g-bkpage" data-v="${esc(id)}"><span class="bk-n">${i + 1}</span><b>${esc(p.title[0])}</b><small>${esc(p.title[1])}</small></button>` : `<div class="bk-row un" aria-label="A page you haven’t found yet"><span class="bk-n">${i + 1}</span><b>?</b></div>`; }).join('')}</div>${foot}`;
}
function bkBack() {
  const D = DLG; if (!D || D.kind !== 'book') return;
  if (D.qid && D.back) { DLG = D.back; sfx('close'); dlgRender(); return; }
  if (D.qid) { D.qid = null; sfx('close'); dlgRender(); return; }
  if (D.from === 'bag') { DLG = { kind: 'pmenu' }; sfx('close'); dlgRender(); return; }
  closeDlg(); sfx('close');
}
function bkFlip(d) {
  const D = DLG; if (!D || D.kind !== 'book') return;
  if (D.qid) { const have = pageIds().filter(id => D.all || hasPage(id)), k = have.indexOf(D.qid) + d; if (k < 0 || k >= have.length) return; D.qid = have[k]; const i = bkChapters().findIndex(c => c.ids.includes(D.qid)); if (i >= 0) D.ch = i; }
  else { const n = bkChapters().length, ch = (D.ch || 0) + d; if (ch < 0 || ch >= n) return; D.ch = ch; }
  sfx('flip'); dlgRender();
}
/* the quest reward card: who hands you the page, and a button to read it */
function bookReward(D) {
  if (!D || !D.page || !pageData(D.page)) return '';
  const k = keeperOf(D.page), nm = k ? k.name : 'Biri';
  return `<div class="bk-gift">${pageIcon(22)}<div><b>${esc(nm)} sana Nermin’in bir sayfasını veriyor</b><small>${esc(nm)} gives you one of Nermin’s pages</small></div><button class="btn alt" data-act="g-bkread" data-v="${esc(D.page)}">Oku · Read</button></div>`;
}
/* the journal sheet: the book instead of a word counter */
bookHtml = function () {
  const all = pageIds().length, n = pageIds().filter(hasPage).length;
  return `<h3 class="bh">Nermin’in Kitabı</h3><div class="pcard" style="padding:12px 14px"><b>${n} / ${all} sayfa · pages</b><span class="xpb lvlb"><i style="width:${all ? Math.round(100 * n / all) : 0}%"></i></span><button class="btn alt sm" style="margin-top:8px" data-act="g-book">Kitabı aç · Open the book</button></div>`;
};

/* ---- why this quest: need / why you / what changes ---- */
function whyOf(q) {
  const w = q && !q.daily && !q.chat && QUEST_WHY[q.id]; if (!w) return null;
  const rows = [bkPair(w.need), bkPair(w.why), bkPair(w.change)].filter(Boolean);
  return rows.length ? { need: bkPair(w.need), rows } : null;
}
function questWhyHtml(q) {
  const w = whyOf(q); if (!w) return '';
  return `<div class="qwhy">${w.rows.map(([tr, en]) => `<p><b>${esc(tr)}</b><small>${esc(en)}</small></p>`).join('')}</div>`;
}
function questWhyHead(q) {
  const w = whyOf(q); if (!w) return ''; const r = w.need || w.rows[0];
  return `<p class="qwhy1" title="${esc(r[1])}"><b>${esc(r[0])}</b> <small>${esc(r[1])}</small></p>`;
}

/* ---- moments: one line per chapter that YOU say ---- */
function momentData(id) {
  const m = MOMENTS[id]; if (!m || !NPC[m.npc] || !m.after) return null;
  const open = bkPair(m.open), say = bkPair(m.say), reply = bkPair(m.reply); if (!open || !say || !reply) return null;
  return { id, npc: m.npc, after: m.after, open, say, reply, accept: (Array.isArray(m.accept) ? m.accept : []).map(String), gift: m.gift && pageData(m.gift) ? m.gift : null };
}
function momentFor(n) {
  const g = game(), done = g.moments || {};
  for (const id of Object.keys(MOMENTS)) { const m = momentData(id); if (m && m.npc === n.id && qDone(m.after) && !done[id]) return id; }
  return null;
}
const bkClean = s => E.loose(String(s || '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
function bkLev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
const beginner = () => tier() === 0 || game().start === 'new';
function openMoment(n, id, extra) {
  const m = momentData(id); if (!m) return false;
  const words = m.say[0].split(/\s+/).filter(Boolean);
  DLG = Object.assign({ kind: 'moment', n, id, m, phase: 'say', tiles: beginner(), words, order: shuffle(words.map((_, i) => i)), built: [], miss: 0, draft: '' }, extra || {});
  if (DLG.order.length > 1 && DLG.order.every((v, i) => v === i)) DLG.order.reverse(); /* never hand them the answer in order */
  W.pl.path = []; W.pl.pend = null;
  sfx('talk'); dlgRender(); say(m.open[0], { who: n.id });
  return true;
}
function momentCheck(text) {
  const D = DLG; if (!D || D.kind !== 'moment' || D.phase !== 'say') return;
  const v = bkClean(text); if (!v) { sfx('no'); return; }
  const ok = [...D.m.accept, D.m.say[0]].some(a => bkClean(a) === v);
  if (ok) return momentWin();
  const target = bkClean(D.m.say[0]), d = bkLev(v, target);
  D.miss++; D.tried = String(text); D.near = d <= Math.max(2, Math.round(target.length * .3)); D.draft = '';
  sfx('select'); dlgRender(); say(D.m.say[0], { who: 'me' });
}
function momentWin() {
  const D = DLG, g = game(); D.phase = 'done';
  g.moments = g.moments || {}; g.moments[D.id] = dkey();
  learnPhrases([[D.m.say[0], D.m.say[1]]]);
  bumpRel(D.n.id, 3); addXP(20);
  if (D.m.gift && addPage(D.m.gift)) { D.page = D.m.gift; pageFx(D.m.gift); }
  persistGame(); sfx('warm'); dlgRender(); hud();
  setTimeout(() => { if (DLG === D) say(D.m.reply[0], { who: D.n.id }); }, 500);
}
function momentTile(i) {
  const D = DLG; if (!D || D.kind !== 'moment' || D.phase !== 'say' || !D.tiles) return;
  if (i == null || D.built.includes(i) || !D.words[i]) return;
  D.built.push(i); sfx('select');
  if (D.built.length === D.words.length) {
    const text = D.built.map(k => D.words[k]).join(' '); D.built = [];
    return momentCheck(text);
  }
  dlgRender();
}
function momentUndo() { const D = DLG; if (!D || D.kind !== 'moment' || !D.built.length) return; D.built.pop(); sfx('nav'); dlgRender(); }
function dlgMoment(D) {
  const n = D.n, m = D.m, showEn = true;
  if (D.phase === 'done') {
    return `${dhead(n)}<div class="mo-said"><span>SEN</span><b>${esc(m.say[0])}</b></div>${line(m.reply[0], m.reply[1], showEn)}
      ${bookReward(D)}
      <div class="row end"><button class="btn co" data-act="g-mnext">Devam ▶</button></div>`;
  }
  const fix = D.miss ? `<div class="mo-fix"><b>${D.near ? 'Az kaldı!' : 'Şöyle de denir:'}</b><small>${D.near ? 'So close. Here’s how it goes:' : 'You can say it like this:'}</small><div class="mo-right"><b>${esc(m.say[0])}</b>${spk(m.say[0])}</div></div>` : '';
  let ask;
  if (D.tiles) {
    const built = D.built.map(k => D.words[k]);
    ask = `<div class="mo-built" aria-live="polite">${built.length ? built.map(w => `<span>${esc(w)}</span>`).join('') : '<i>…</i>'}</div>
      <div class="mo-tiles">${D.order.map((wi, k) => `<button data-act="g-mtile" data-i="${wi}" ${D.built.includes(wi) ? 'disabled' : ''}><i>${k + 1}</i>${esc(D.words[wi])}</button>`).join('')}</div>
      <div class="row mo-ctl"><button class="btn alt" data-act="g-mundo" ${D.built.length ? '' : 'disabled'} title="Backspace">Sil · Undo</button></div>`;
  } else {
    ask = `<div class="inrow"><input type="text" id="bkIn" value="${esc(D.draft || '')}" placeholder="Türkçe söyle · say it in Turkish" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="send"><button class="send" data-act="g-msend" aria-label="Send">${SEND}</button></div>
      ${D.miss >= 2 ? `<div class="row mo-ctl"><button class="btn alt" data-act="g-mtiles">Kelimelerle kur · Build it from words</button></div>` : ''}`;
  }
  return `${dhead(n)}${line(m.open[0], m.open[1], showEn)}<div class="mo-ask"><b>Sen ne dersin?</b><small>${esc(m.say[1])}</small></div>${fix}${ask}`;
}

/* ---- the ending: Nermin's second letter, then everyone you met says your name ---- */
function letterPages() { return ((LETTER2 && Array.isArray(LETTER2.pages)) ? LETTER2.pages : []).map(bkPair).filter(Boolean); }
function epiMet(id) { const g = game(), r = (g.rel || {})[id]; return !!((r && (r.p > 0 || (r.notes || []).length)) || QUESTS.some(q => q.npc === id && qDone(q.id)) || (g.enc || {})[id]); }
function epiList() {
  const lines = (EPILOGUE && EPILOGUE.lines) || {}, all = Object.keys(lines).filter(id => NPC[id] && bkPair(lines[id]));
  const met = all.filter(epiMet); return met.length ? met : all;
}
const endingReady = () => { const g = game(); return !!((g.seen || {}).k_sofra && !g.endSeen && (letterPages().length || epiList().length)); };
function openEnding(replay) {
  const sh = $('#sheet'); if (sh) sh.hidden = true;
  if (letterPages().length) { const n = NPC[(LETTER2 && LETTER2.by) || 'selim'] || NPC.selim || null; DLG = { kind: 'letter2', n, i: 0, replay }; dlgRender(); sfx('page'); const p = letterPages()[0]; say(p[0], { who: n && n.id }); return; }
  openEpilogue(replay);
}
function openEpilogue(replay) {
  const list = epiList(); DLG = { kind: 'epi', list, i: 0, replay }; if (list[0]) DLG.n = NPC[list[0]]; dlgRender(); sfx('warm'); epiSay();
}
function epiSay() {
  const D = DLG; if (!D || D.kind !== 'epi') return;
  if (D.i < D.list.length) { const l = bkPair(EPILOGUE.lines[D.list[D.i]]); if (l) say(l[0], { who: D.list[D.i] }); }
  else if (D.i === D.list.length && EPILOGUE && bkPair(EPILOGUE.close)) say(bkPair(EPILOGUE.close)[0]);
}
function dlgLetter2(D) {
  const ps = letterPages(), p = ps[D.i] || ps[0], last = D.i >= ps.length - 1, n = D.n;
  return `${n ? dhead(n) : ''}<p class="bk-lead">${D.i ? `${D.i + 1} / ${ps.length}` : `${esc(n ? n.name : 'Selim')} Nermin’in son mektubunu okuyor · reads Nermin’s last letter`}</p>
    <div class="letter bk-letter"><div class="ll ${last ? 'sig' : ''}"><span class="trl">${esc(p[0])}</span><small>${esc(p[1])}</small></div></div>
    <div class="row end">${spk(p[0])}<button class="btn co" data-act="g-l2">${last ? 'Tamam ▶' : 'Devam ▶'}</button></div>`;
}
function dlgEpi(D) {
  const L = D.list, i = D.i;
  if (i < L.length) {
    const n = NPC[L[i]], l = bkPair(EPILOGUE.lines[L[i]]);
    return `${dhead(n)}${i === 0 && bkPair(EPILOGUE.title) ? `<p class="bk-lead">${esc(bkPair(EPILOGUE.title)[0])} · ${esc(bkPair(EPILOGUE.title)[1])}</p>` : ''}${line(l[0], l[1], true)}<p class="bk-count">${i + 1} / ${L.length}</p><div class="row end"><button class="btn co" data-act="g-epi">Devam ▶</button></div>`;
  }
  const cl = EPILOGUE && bkPair(EPILOGUE.close);
  if (i === L.length && cl) return `<div class="plate solo">${sparkIcon()} ${esc(bkPair(EPILOGUE.title) ? bkPair(EPILOGUE.title)[0] : 'Nermin’in Kitabı')}</div><div class="bk-paper bk-close"><b>${esc(cl[0])}</b>${spk(cl[0])}<small>${esc(cl[1])}</small></div><div class="row end"><button class="btn co" data-act="g-epi">Devam ▶</button></div>`;
  return `<div class="plate solo">${sparkIcon()} Nermin’in Kitabı</div><div class="bk-paper bk-blank"><b>Kitabın boş sayfaları senin.</b><small>The blank pages are yours.</small><p>Herkesle konuşmaya devam et. Her sohbet yeni bir satır. <span>Keep talking to everyone. Every conversation is a new line.</span></p></div>
    <div class="row end"><button class="btn co" data-act="g-epiend">Tamam ▶</button></div>`;
}
function epiNext() {
  const D = DLG; if (!D || D.kind !== 'epi') return;
  D.i++; const cl = EPILOGUE && bkPair(EPILOGUE.close); if (D.i === D.list.length && !cl) D.i++;
  D.n = D.i < D.list.length ? NPC[D.list[D.i]] : null; sfx(D.i > D.list.length ? 'quest' : 'nav'); dlgRender(); epiSay();
}
function epiEnd() { const g = game(), first = !g.endSeen; g.endSeen = 1; persistGame(); sfx('close'); closeDlg(); hud(); if (first) toast('Kitap senin. · The book is yours.'); }
const END_OBJ = 'Kitap senin. · The book is yours — keep talking to everyone.';

/* ---- gates: someone vouches for you; the counters become a small line ---- */
function vouchOf(q) { const v = q && GATE_VOUCH[q.id]; if (!v || !NPC[v.by]) return null; const ln = bkPair(v.line); return ln ? { by: v.by, line: ln, hint: bkPair(v.hint) } : null; }
function vouchHtml(D) {
  const q = D.q, v = vouchOf(q); if (!v) return '';
  const f = FGATE[q.id];
  let prog, btn;
  if (D.stones) { prog = `Ek taşı ${runeCount()}/${q.stones} · Ek stones`; btn = `<button class="btn co" data-act="g-trials">Taş denemeleri · Trials</button>`; }
  else if (level() < qlv(q)) { prog = `Lv ${level()}/${qlv(q)}`; btn = `<button class="btn co" data-act="g-train">Çalış · Train</button>`; }
  else if (f) { prog = `${friendsIn(f.map, q.npc).length}/${f.friends} arkadaş · ${calmCount()}/${f.words} sakin kelime <span>friends · calm words, either one</span>`; btn = `<button class="btn co" data-act="g-offtrain">Çalış · Train</button>`; }
  else { prog = ''; btn = `<button class="btn co" data-act="g-train">Çalış · Train</button>`; }
  const go = v.by !== (D.n && D.n.id) ? `<button class="btn alt" data-act="g-tgo" data-v="${esc(v.by)}">Yolu göster · Show me</button>` : '';
  return `${dhead(NPC[v.by])}${line(v.line[0], v.line[1], true)}${v.hint ? `<div class="bk-hint"><b>${esc(v.hint[0])}</b><small>${esc(v.hint[1])}</small></div>` : ''}${prog ? `<p class="bk-prog">${prog}</p>` : ''}
    <div class="row">${btn}${go}</div>`;
}

/* ---- the AI prompt: shared canon, and what the learner told other people ---- */
function bookPrompt(n) {
  const g = game(), out = [];
  const canon = (Array.isArray(CANON) ? CANON : []).filter(s => typeof s === 'string' && s.trim()).map(s => storyTok(s));
  if (canon.length) out.push(`CANON. Facts about Nermin and this world you may use; never invent others:\n- ${canon.join('\n- ')}\nNever invent new relatives, new facts about Nermin, or promise places or rewards.`);
  const facts = [];
  if (String(g.name || '').trim()) facts.push(`their name is ${String(g.name).trim()}`);
  if (String(g.from || '').trim()) facts.push(`they come from ${String(g.from).trim()}`);
  if (g.career && CAREERS[g.career]) facts.push(`they are ${/^[aeiou]/i.test(CAREERS[g.career].en) ? 'an' : 'a'} ${CAREERS[g.career].en.toLowerCase()}`);
  const heard = Object.entries(g.rel || {}).filter(([k, r]) => n && k !== n.id && NPC[k] && r && (r.notes || []).length)
    .sort((a, b) => (b[1].p || 0) - (a[1].p || 0)).map(([k, r]) => `${NPC[k].name} heard: ${r.notes[r.notes.length - 1]}`).slice(0, 5);
  if (facts.length || heard.length) out.push(`WHAT THE LEARNER HAS TOLD PEOPLE HERE (word travels in a small town):${facts.length ? `\n- Everyone knows ${facts.join('; ')}.` : ''}${heard.length ? `\n- ${heard.join('\n- ')}` : ''}\nYou may mention one of these naturally once in a while (e.g. "Ali told me you're a musician!"), but never invent anything they didn't say.`);
  return out.length ? '\n' + out.join('\n') : '';
}
gossip = () => []; /* replaced by the block above, which says who heard what and forbids inventing */

/* ---- hooks ---- */
{
  const qw0 = questWin;
  questWin = function (win) {
    const D = DLG, q = D && D.q, qid = q && !q.daily && !q.chat ? q.id : null, had = qid ? hasPage(qid) : true;
    const r = qw0.apply(this, arguments);
    if (qid && !had && !giftIds().has(qid) && pageData(qid)) { addPage(qid); D.page = qid; pageFx(qid); if (DLG === D && D.kind === 'reward') dlgRender(); }
    return r;
  };
  const on0 = openNpc;
  openNpc = function (n) {
    if (DLG || !n || n.cat || n.desk || needsMeet(n)) return on0(n);
    const ob = objective(); if (ob.travel && ob.npc === n.id) return on0(n);
    const id = momentFor(n); if (id && openMoment(n, id)) return;
    const r = on0(n);
    if (DLG && DLG.kind === 'gate' && vouchOf(DLG.q)) say(vouchOf(DLG.q).line[0], { who: vouchOf(DLG.q).by });
    return r;
  };
  const ns0 = nextSetup;
  nextSetup = function () {
    const g = game();
    if (!DLG && $('#gwrap') && g.intro && !(W && W.sbk) && endingReady() && !storyNext()) { openEnding(false); return; }
    return ns0();
  };
  const ob0 = objective;
  objective = function () {
    const o = ob0();
    try {
      if (o.done && game().endSeen) o.text = END_OBJ;
      else if (o.gated && o.q && !o.travel) { const v = vouchOf(o.q); if (v && v.hint) o.text = `${v.hint[0]} · ${v.hint[1]}`; }
    } catch (e) {}
    return o;
  };
  const h0 = hud;
  hud = function () {
    syncPages();
    const r = h0.apply(this, arguments);
    const q = $('#gq'), g = game();
    if (q && g.endSeen && SESSW > 0 && SESSW < 20 && !DLG && !$('#title') && VIEW === 'world') { const o = objective(); if (o.done) { q.textContent = o.text; q.hidden = false; } }
    return r;
  };
  const fg0 = fgateHtml;
  fgateHtml = D => vouchHtml(D) || fg0(D);
  const d20 = dlg2;
  dlg2 = function (D) {
    if (D.kind === 'book') return dlgBook(D);
    if (D.kind === 'moment') return dlgMoment(D);
    if (D.kind === 'letter2') return dlgLetter2(D);
    if (D.kind === 'epi') return dlgEpi(D);
    return d20(D);
  };
  const ga0 = gameAct;
  gameAct = function (a, t) {
    const v = t && t.dataset ? t.dataset.v : undefined;
    switch (a) {
      case 'g-book': openBook({ from: DLG && DLG.kind === 'pmenu' ? 'bag' : '' }); return;
      case 'g-grammar': sfx('select'); closeDlg(); go('rules'); return;
      case 'g-bkpage': if (DLG && DLG.kind === 'book') { DLG.qid = v; sfx('flip'); dlgRender(); } return;
      case 'g-bkflip': bkFlip(+v); return;
      case 'g-bkch': bkFlip(+v); return;
      case 'g-bkback': bkBack(); return;
      case 'g-bkread': { const back = DLG; DLG = { kind: 'book', qid: v, back, ch: 0 }; const i = bkChapters().findIndex(c => c.ids.includes(v)); if (i >= 0) DLG.ch = i; sfx('flip'); dlgRender(); return; }
      case 'g-bkend': sfx('select'); openEnding(true); return;
      case 'g-l2': { const D = DLG, ps = letterPages(); if (D.i < ps.length - 1) { D.i++; sfx('flip'); dlgRender(); say(ps[D.i][0], { who: D.n && D.n.id }); } else { const g = game(); g.seen = g.seen || {}; g.seen.letter2 = 1; persistGame(); if (epiList().length || (EPILOGUE && bkPair(EPILOGUE.close))) openEpilogue(D.replay); else { DLG = { kind: 'epi', list: [], i: 1, replay: D.replay }; dlgRender(); } } return; }
      case 'g-epi': epiNext(); return;
      case 'g-epiend': epiEnd(); return;
      case 'g-mtile': momentTile(+t.dataset.i); return;
      case 'g-mundo': momentUndo(); return;
      case 'g-msend': momentCheck(($('#bkIn') || {}).value || ''); return;
      case 'g-mtiles': if (DLG && DLG.kind === 'moment') { DLG.tiles = true; DLG.built = []; sfx('select'); dlgRender(); } return;
      case 'g-mnext': sfx('close'); closeDlg(); return;
    }
    return ga0(a, t);
  };
}
/* keys: ← → flip pages, Esc goes back one step; in a moment, 1–9 picks a word tile and Backspace undoes */
document.addEventListener('keydown', e => {
  if (!DLG || e.metaKey || e.ctrlKey || e.altKey || (W && W.sbk && /Arrow/.test(e.key))) return;
  const D = DLG, inText = /INPUT|TEXTAREA/.test(e.target.tagName);
  if (D.kind === 'book' && !inText) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); bkBack(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); bkFlip(e.key === 'ArrowLeft' ? -1 : 1); }
    return;
  }
  if (D.kind === 'moment' && D.phase === 'say') {
    if (inText && e.target.id === 'bkIn') { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); momentCheck(e.target.value); } return; }
    if (inText || !D.tiles) return;
    if (/^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#dlg .mo-tiles button')[+e.key - 1]; e.preventDefault(); e.stopPropagation(); if (b && !b.disabled) momentTile(+b.dataset.i); return; }
    if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); momentUndo(); }
  }
}, true);
document.addEventListener('input', e => { if (e.target && e.target.id === 'bkIn' && DLG && DLG.kind === 'moment') DLG.draft = e.target.value; });
/* typed moments: the box gets the keyboard focus */
new MutationObserver(() => { if (!KB || !DLG || DLG.kind !== 'moment' || DLG.tiles || DLG.phase !== 'say') return; const el = $('#bkIn'); if (el && document.activeElement !== el) focusEl(el); }).observe(document.body, { childList: true, subtree: true });

/* ---- storybook states ---- */
{
  const pid = () => pageIds()[0] || 'q1', mid = () => Object.keys(MOMENTS).find(k => momentData(k)) || 'village';
  const momN = () => NPC[(momentData(mid()) || {}).npc] || NPC.hasan;
  const mom = extra => { const m = momentData(mid()); const words = m.say[0].split(/\s+/).filter(Boolean); return Object.assign({ kind: 'moment', n: momN(), id: mid(), m, phase: 'say', tiles: true, words, order: words.map((_, i) => i).reverse(), built: [], miss: 0, draft: '' }, extra); };
  SBK.push(
    ['Book · page list', () => ({ kind: 'book', ch: 0, qid: null, from: 'bag', all: 1 })],
    ['Book · reading a page', () => ({ kind: 'book', ch: 0, qid: pid(), all: 1 })],
    ['Quest done · a page from Nermin', () => ({ kind: 'reward', n: keeperOf(pid()) || NPC.ayse, q: QMAP[pid()] || QMAP.q1, win: ['', ''], rshown: 1, msgs: [], grade: 'good', learned: 2, page: pid() })],
    ['Quest offer · why it matters', () => { const q = QUESTS.find(x => whyOf(x) && x.giver) || QUESTS.find(x => whyOf(x)) || QMAP.q2; return { kind: 'give', n: NPC[q.giver || q.npc], q }; }],
    ['Moment · word tiles', () => mom({ built: [0] })],
    ['Moment · typed, near miss', () => mom({ tiles: false, miss: 1, near: true, tried: 'dostlar sag olsn' })],
    ['Moment · done', () => mom({ phase: 'done', page: pid() })],
    ['Ending · Nermin’s letter', () => ({ kind: 'letter2', n: NPC.selim, i: 0 })],
    ['Ending · a villager says your name', () => { const L = epiList(); return { kind: 'epi', list: L, i: 0, n: NPC[L[0]] }; }],
    ['Ending · the blank pages', () => ({ kind: 'epi', list: epiList(), i: epiList().length + 1 })],
    ['Gate · someone vouches for you', () => { const qid = Object.keys(GATE_VOUCH).find(k => QMAP[k] && vouchOf(QMAP[k])) || 'q7'; const q = QMAP[qid]; return { kind: 'gate', n: NPC[q.npc], q, stones: q.stones ? 1 : 0 }; }],
  );
}

/* ---- styles ---- */
(() => {
  const st = document.createElement('style');
  st.textContent = `
.dbox .bk-pt{flex:none;display:grid;place-items:center;width:44px;height:44px;background:#f3e2bd;border:2px solid #e0c896;border-radius:6px}
.dbox .plate.solo .px{vertical-align:-1px;margin-right:4px}
.dbox .bk-paper{background:#fffaf0;border:2px solid #e0c896;border-radius:6px;padding:8px 12px;margin:0 0 8px;box-shadow:inset 0 0 0 3px #fffaf0,inset 0 0 0 4px #f0dfba}
.dbox .bk-title{display:flex;flex-direction:column;padding:2px 0 6px;border-bottom:2px solid #e0c896;margin-bottom:4px}
.dbox .bk-title b{font-size:20px;font-weight:800;color:#3b2a20;line-height:1.2}
.dbox .bk-title small,.dbox .bk-ln small,.dbox .bk-row small,.dbox .bk-hint small,.dbox .qwhy small,.dbox .qwhy1 small,.dbox .mo-ask small,.dbox .mo-fix small,.dbox .bk-gift small,.dbox .bk-close small,.dbox .bk-blank small,.dbox .bk-empty small{display:block;font-size:14px;font-weight:500;color:#735a44;line-height:1.3}
.dbox .bk-ln{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed rgba(91,58,36,.16)}
.dbox .bk-ln:last-of-type{border-bottom:0}
.dbox .bk-ln>div{flex:1}
.dbox .bk-ln b{display:block;font-size:16px;font-weight:700;color:#2b1d14;line-height:1.35}
.dbox .bk-ln .spk,.dbox .bk-close .spk,.dbox .mo-right .spk{width:36px;height:36px}
.dbox .bk-keep{margin:6px 0 0;text-align:right;font-size:13px;color:#735a44;font-style:italic}
.dbox .bk-nav{flex-wrap:nowrap;gap:8px}.dbox .bk-nav .sp{flex:1}.dbox .bk-nav .btn.alt,.dbox .bk-ch .btn{min-width:44px;padding:0 12px;font-size:20px}
.dbox .bk-ch{display:flex;align-items:center;gap:8px;margin:0 0 6px}.dbox .bk-ch b{flex:1;text-align:center;font-family:var(--px);font-size:16px;color:#3b2a20}
.dbox .btn[disabled]{opacity:.4;box-shadow:none}
.dbox .bk-list{padding:2px 10px}
.dbox .bk-row{display:flex;align-items:baseline;gap:8px;width:100%;min-height:40px;padding:8px 2px;background:none;border:0;border-bottom:1px dashed rgba(91,58,36,.16);text-align:left;color:#3b2a20;overflow:hidden}
.dbox .bk-row:last-child{border-bottom:0}
.dbox button.bk-row:hover,.dbox button.bk-row:focus-visible{background:#f3e2bd}
.dbox .bk-row b{font-size:16px;font-weight:700;white-space:nowrap;flex:none}
.dbox .bk-row small{display:inline!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.dbox .bk-row .bk-n{flex:none;width:18px;font-size:13px;font-weight:800;color:#8a6e55;text-align:right}
.dbox .bk-row.un b{color:#c9b28c;font-weight:800}
.dbox .bk-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.dbox .bk-link{background:none;border:0;padding:8px 2px;font-size:13px;font-weight:600;color:#735a44;text-decoration:underline;text-underline-offset:3px;margin-left:auto}
.dbox .bk-empty b{display:block;font-size:16px}
.dbox .bk-gift{display:flex;align-items:center;gap:10px;margin:8px 0 2px;padding:8px 10px;background:#fffaf0;border:2px solid #e0c896;border-radius:8px;text-align:left}
.dbox .bk-gift>div{flex:1}.dbox .bk-gift b{display:block;font-size:16px;font-weight:700;color:#3b2a20;line-height:1.25}
.dbox .bk-gift .btn{flex:none;min-height:40px;padding:0 12px}
.dbox .qwhy{margin:6px 0 8px;padding:2px 10px;border-left:3px solid #e0c896}
.dbox .qwhy p{margin:0;padding:4px 0}.dbox .qwhy b{display:block;font-size:16px;font-weight:700;color:#3b2a20;line-height:1.3}
.dbox .qwhy1{margin:-2px 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.dbox .qwhy1 b{font-weight:700;color:#3b2a20}.dbox .qwhy1 small{display:inline!important}
.dbox .mo-ask{margin:8px 0 4px}.dbox .mo-ask b{display:block;font-size:16px;font-weight:800;color:#3b2a20}
.dbox .mo-built{display:flex;flex-wrap:wrap;gap:6px;min-height:44px;align-items:center;padding:6px 10px;margin:4px 0 8px;background:#f3e2bd;border-left:4px solid #5b3a24;border-radius:6px}
.dbox .mo-built span{font-size:16px;font-weight:700;color:#3b2a20}.dbox .mo-built i{color:#8a6e55}
.dbox .mo-tiles{display:flex;flex-wrap:wrap;gap:8px}
.dbox .mo-tiles button{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;background:#fffaf0;border:2px solid #5b3a24;border-radius:6px;box-shadow:0 2px 0 #5b3a24;font-size:16px;font-weight:700;color:#3b2a20}
.dbox .mo-tiles button i{font-style:normal;font-size:13px;font-weight:800;color:#8a6e55}
.dbox .mo-tiles button[disabled]{opacity:.3;box-shadow:none}
.dbox .mo-ctl{margin-top:8px}
.dbox .mo-fix{margin:6px 0;padding:6px 10px;border-left:3px solid #2a7a4f;background:#f3e2bd;border-radius:6px}
.dbox .mo-fix>b{font-size:16px;font-weight:800;color:#2a7a4f}
.dbox .mo-right{display:flex;align-items:center;gap:8px;margin-top:2px}.dbox .mo-right b{flex:1;font-size:16px;font-weight:700;color:#3b2a20}
.dbox .mo-said{display:flex;align-items:center;gap:8px;margin:0 0 8px;padding:6px 10px;background:#f3e2bd;border-left:4px solid #5b3a24;border-radius:6px}
.dbox .mo-said span{font-size:11px;font-weight:800;letter-spacing:.06em;color:#8a6e55}.dbox .mo-said b{font-size:16px;font-weight:700;color:#3b2a20}
.dbox .bk-lead{margin:0 0 6px;font-size:14px;font-weight:600;color:#735a44}
.dbox .bk-count{margin:2px 0 0;font-size:13px;color:#8a6e55;text-align:right}
.dbox .bk-letter .ll{border-bottom:0!important}
.dbox .bk-letter .ll .trl{font-size:20px!important}
.dbox .bk-close,.dbox .bk-blank{text-align:center;padding:16px 14px}
.dbox .bk-close b,.dbox .bk-blank b{display:block;font-size:20px;font-weight:800;color:#3b2a20;line-height:1.3}
.dbox .bk-close .spk{margin:6px auto}
.dbox .bk-blank p{margin:10px 0 0;font-size:16px;font-weight:600;color:#3b2a20}.dbox .bk-blank p span{display:block;font-size:14px;font-weight:500;color:#735a44}
.dbox .bk-hint{margin:4px 0;padding:6px 10px;background:#f3e2bd;border-radius:6px}.dbox .bk-hint b{display:block;font-size:16px;font-weight:700;color:#3b2a20}
.dbox .bk-prog{margin:4px 0 8px;font-size:13px;color:#8a6e55}.dbox .bk-prog span{margin-left:4px}
.learnfx.bkfx .px{display:block;margin:4px auto}
`;
  document.head.append(st);
})();
