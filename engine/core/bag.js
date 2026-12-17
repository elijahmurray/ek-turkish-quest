/* ================= the bag (Çanta · Bag): one framed panel with pockets — docs/BAG_DESIGN.md, stage B1 ================= */
/* What lives here:
   - the pocket registry (definePocket) and the frame that draws every pocket: flap, pocket strip, chips, body, pager, one primary
   - bagOpen(pocket, chip): the one way in (Esc / M / I, the HUD satchel, the HUD chips, old action names)
   - Kelimelerim · My words: words and phrases in one paged collection, word levels from the SRS cards (wordLv, wordXp)
   - the HUD chips (hudChips): restless words, new-word slots, today's requests — only when they apply
   - keys for the bag (1–6, Tab, arrows past the edge turn the page, Esc goes back one level, T shows English, R from the world)
   Journal, book, stones and map are temporary lists of the old entries until stages B2–B4 (nothing is lost mid-migration).
   Saves: nothing new. Levels read S.cards['z:' + tr]; the last-used pocket is a module variable. */

/* ---- the pocket registry ---- */
/* definePocket({ id, name: [tr, en], icon: () => svg, order, badge?: () => n, chips?: D => [{ id, tr, en, n, badge }],
   render: D => ({ html, pages }), primary?: D => ({ label, act, v }) | null, title?: D => [tr, en] }) */
const POCKETS = [];
function definePocket(p) { const i = POCKETS.findIndex(x => x.id === p.id); if (i >= 0) POCKETS.splice(i, 1); POCKETS.push(p); POCKETS.sort((a, b) => a.order - b.order); }
/* a game pack can add or reorder pockets through the bagTiles hook once the hook registry exists (S1) */
// Optional story gates on the starting chapter. A pack without gates retains all pockets.
const bagReady = (id, D) => !!(D?.demo || W?.sbk || (CHAPTERS[0]?.bag?.[id]?.() ?? true));
const bagPockets = () => hooks.filter('bagTiles', POCKETS.slice()).filter(p => bagReady(p.id));
const pocketOf = id => bagPockets().find(p => p.id === id) || bagPockets()[0];
let BAG_LAST = 'words', BAGF = null; /* the pocket you used last (not saved); what the keyboard highlights after the next render */

function bagState(pocket, chip) {
  const p = pocketOf(pocket || BAG_LAST), chips = p.chips ? p.chips({ pocket: p.id }) : [];
  return { kind: 'bag', pocket: p.id, chip: chip || (chips[0] && chips[0].id) || '', page: 0, card: null, area: null, en: 0 };
}
function bagOpen(pocket, chip, opt) {
  const sh = $('#sheet'); if (sh) sh.hidden = true;
  try { hideLook(); } catch (e) {}
  if (DLG && DLG.timer) clearTimeout(DLG.timer);
  const was = DLG && DLG.kind === 'bag';
  DLG = Object.assign(bagState(pocket, chip), opt || {}); BAG_LAST = DLG.pocket;
  const g = game(); if (g.newPhr && DLG.pocket === 'words' && DLG.chip === 'phr') { g.newPhr = 0; persistGame(); setTimeout(hud, 0); }
  BAGF = opt && opt.focus ? { sel: opt.focus } : { def: 1 };
  dlgRender(); sfx(was ? 'flip' : 'menu');
}
function bagClose() { sfx('close'); closeDlg(); }
/* Esc: card → list → close, never two levels at once */
function bagBack() {
  const D = DLG; if (!D || D.kind !== 'bag') return;
  if (D.card) {
    const c = D.card; D.card = null;
    if (c.t === 'word') { const L = wordsShown(D), i = L.findIndex(x => x.tr === c.tr), per = wordsPer(D); if (i >= 0) D.page = Math.floor(i / per); BAGF = { sel: `[data-act="g-bag-word"][data-v="${cssq(c.tr)}"]` }; }
    sfx('close'); dlgRender(); return;
  }
  bagClose();
}
const cssq = s => String(s).replace(/["\\]/g, '\\$&');

/* ---- word levels: display only, read from the card that already exists (no new save data) ---- */
/* Lv 1 caught · 2 practised · 3 one day · 4 three days · 5 a week · 6 ten days · 7 two weeks · 8 three weeks · 9 five weeks · 10 two months */
const LV_IVL = [0, 0, 0, 1, 3, 7, 10, 14, 21, 35, 60];
function wordLv(tr) {
  const c = S.cards['z:' + tr]; if (!c || !c.reps) return 1;
  const i = c.ivl || 0; let lv = 2; for (let n = 3; n <= 10; n++) if (i >= LV_IVL[n]) lv = n; return lv;
}
/* how far the interval is between this level's threshold and the next (0–1) */
function wordXp(tr) {
  const lv = wordLv(tr); if (lv >= 10) return 1; if (lv <= 1) return 0;
  const i = (S.cards['z:' + tr] || {}).ivl || 0, a = lv === 2 ? 0 : LV_IVL[lv], b = LV_IVL[lv + 1];
  return Math.max(0, Math.min(1, (i - a) / (b - a)));
}
/* a right answer about a word anywhere (training, the wild, review encounters): a small float, "+XP", and on a new level
   "Lv up!" with a jingle. record() (app.js) calls this. The `wordLevel` hook (tr, lv) is where evolution will plug in:
   TODO(G1): once a word reaches a level and you own the grammar, its longer forms (ev → evim → evimize, via E.build) become
   collectibles of their own (docs/GAME_DESIGN.md "Word XP and levels"). */
function wordGain(tr, before, after) {
  const up = after > before && after >= 2;
  wordFloat(up ? `<b>${esc(tr)}</b> Lv ${after} · Lv up!` : `+XP · <b>${esc(tr)}</b>`, up);
  if (up) { sfx('wlvup'); hooks.emit('wordLevel', tr, after); }
}
function wordFloat(html, up) {
  if (typeof document === 'undefined') return;
  const el = document.createElement('div'); el.className = 'wxpf' + (up ? ' up' : ''); el.setAttribute('aria-live', 'polite'); el.innerHTML = html;
  document.querySelectorAll('.wxpf').forEach(x => x.remove()); document.body.append(el);
  setTimeout(() => el.remove(), up ? 2200 : 1400);
}
Object.assign(JINGLES, { wlvup: [[72, .05, 'square'], [79, .05, 'square'], [84, .05, 'square'], [88, .16, 'square']] });

/* ---- which area a word belongs to: where it grows (spots, glows, grass), else whose word it is ---- */
let WAREA = null;
function wordArea(tr) {
  if (!WAREA) {
    WAREA = new Map(); const top = m => (MAPS[m] && MAPS[m].parent) || m || PACK.start.area, put = (w, m) => { if (w && !WAREA.has(w)) WAREA.set(w, top(m)); };
    const npcAt = {}; Object.entries(MAPS).forEach(([m, M]) => (M.NPCS || []).forEach(n => { if (!npcAt[n.id]) npcAt[n.id] = top(m); }));
    SPOTS.forEach(s => put(s.w, s.m)); ORBS.forEach(o => put(o.w, o.m || PACK.start.area));
    Object.entries(GPOOL).forEach(([m, ws]) => ws.forEach(w => put(w, m)));
    Object.entries(ENCW).forEach(([id, w]) => put(w, npcAt[id] || PACK.start.area));
    QUESTS.forEach(q => (q.words || []).forEach(w => put(w, q.map || npcAt[q.npc] || PACK.start.area)));
  }
  return WAREA.get(tr) || (WDX[tr] && WDX[tr].gen && freqArea(tr)) || PACK.start.area;
}
const hereArea = () => (MAPS[CURMAP] && MAPS[CURMAP].parent) || CURMAP || PACK.start.area;
/* areas you've been to (or own words from), in world order; unvisited areas don't appear */
function bagAreas() {
  const have = new Set(Object.keys(game().words || {}).filter(tr => WDX[tr]).map(wordArea)); have.add(hereArea());
  return Object.keys(MAPS).filter(m => !MAPS[m].parent && have.has(m));
}
/* an area's collection: its hand-made words. Bonus words (w.bonus: Nazar's culture words) still spawn and can be caught, but the
   collection goals don't need them; the bag shows how many you have as "+n bonus" (bonusCount). */
function areaCount(m) { const ws = myWords().filter(w => !w.gen && !w.bonus && (m === 'all' || wordArea(w.tr) === m)); return { found: ws.filter(w => caught(w.tr)).length, total: ws.length }; }
function bonusCount(m) { const ws = myWords().filter(w => !w.gen && w.bonus && (m === 'all' || wordArea(w.tr) === m)); return { found: ws.filter(w => caught(w.tr)).length, total: ws.length }; }
const SRC_TR = { grass: 'uzun ot', spot: 'saklı köşe', glow: 'parıltı', orb: 'parıltı', cat: 'Tarçın', story: 'hikâye', x: 'hediye' };
function wordWhere(tr) {
  const src = ((game().words || {})[tr] || {}).src, q = typeof QMAP !== 'undefined' && QMAP[src];
  const enc = src === 'enc' && Object.keys(ENCW).find(id => ENCW[id] === tr);
  const who = q && NPC[q.npc] ? NPC[q.npc].name : enc && NPC[enc] ? NPC[enc].name : SRC_TR[src] || '';
  return [areaName(wordArea(tr)), who].filter(Boolean).join(' · ');
}

/* ---- the words you own, in the order that wants you: restless, then new, then by level ---- */
function wordInfo(tr) { const m = mood(tr); return { tr, w: WDX[tr], lv: wordLv(tr), xp: wordXp(tr), isNew: m.s < 1, restless: m.restless, area: wordArea(tr) }; }
/* the storybook shows a full bag without touching the save */
function bagDemo() {
  const pick = ['ev', 'ekmek', 'çiçek', 'su', 'deniz', 'çay', 'kapı', 'bayrak', 'zeytin', 'çam', 'kum', 'domates', 'keyif', 'iş', 'telefon', 'otobüs', 'saat', 'balık', 'top', 'kedi'].filter(tr => WDX[tr]);
  return pick.map((tr, i) => ({ tr, w: WDX[tr], lv: i < 2 ? 4 - i * 2 : i < 4 ? 1 : Math.max(1, 9 - (i % 8)), xp: (i * 37 % 100) / 100, isNew: i === 2 || i === 3, restless: i < 2, area: wordArea(tr) }));
}
function wordsAll(D) { if (D.forceEmpty) return []; return D.demo ? bagDemo() : Object.keys(game().words || {}).filter(tr => WDX[tr]).map(wordInfo); }
const wordSort = (a, b) => (b.restless - a.restless) || (b.isNew - a.isNew) || (b.lv - a.lv) || (b.xp - a.xp) || a.tr.localeCompare(b.tr, 'tr');
function wordsShown(D) { const a = D.area || 'all'; return wordsAll(D).filter(x => a === 'all' || x.area === a).sort(wordSort); }

/* ---- how much fits: the box has a fixed height, so lists page instead of scrolling ---- */
const bagCols = () => innerWidth < 340 ? 2 : innerWidth >= 600 ? 4 : 3;
function bagGuessRows(rowH, fixed) { const box = Math.min(innerHeight * .74, 620) - 16; return Math.max(2, Math.floor((box - fixed + 8) / rowH)); }
const BAGFIT = {}; /* measured rows per screen size and list kind */
const fitKey = k => `${k}:${innerWidth}x${innerHeight}`;
function wordsPer(D) { const k = fitKey('w'); const rows = BAGFIT[k] || bagGuessRows(64, 268); return Math.max(2, rows * bagCols() - 0); }
function rowsPer(kind, h, fixed) { return BAGFIT[fitKey(kind)] || bagGuessRows(h, fixed); }

/* ---- the frame ---- */
/* buttons a pack adds to the bag's top level (outLinks hook: { act, tr, en, key, icon }), under the pocket strip; never inside a card */
const bagOuts = D => D.card ? [] : hooks.filter('outLinks', [], { where: 'bag', D });
function dlgBagFrame(D) {
  const ps = bagPockets(), p = pocketOf(D.pocket), en = D.en || S.settings.showEn;
  const chips = !D.card && p.chips ? p.chips(D) : [];
  if (chips.length && !chips.some(c => c.id === D.chip)) D.chip = chips[0].id;
  const r = p.render(D) || { html: '' }, pages = Math.max(1, r.pages || 1);
  if (!D.card) { if (D.page >= pages) D.page = pages - 1; if (D.page < 0) D.page = 0; } /* a card keeps the list's page for the way back */
  const prim = p.primary ? p.primary(D) : null;
  const top = D.card
    ? `<div class="bg-top card"><button class="bg-back" data-act="g-bag-back" aria-label="Geri · Back">‹ Geri</button><b class="bg-ttl">${esc((p.title ? p.title(D) : p.name)[0])}</b><button class="x" data-act="g-bag-x" aria-label="Kapat · Close">×</button></div>`
    : `<div class="bg-top" role="tablist">${ps.map((q, i) => { const on = q.id === p.id, b = q.badge ? q.badge() : 0;
        return `<button class="bg-pk ${on ? 'on' : ''} ${q.id === 'settings' ? 'gear' : ''}" data-act="g-bag-pk" data-v="${q.id}" role="tab" aria-selected="${on}" aria-label="${esc(q.name[0])} · ${esc(q.name[1])}" title="${esc(q.name[0])} · ${esc(q.name[1])} (${i + 1})">${q.icon()}${on ? `<span class="bg-pn">${esc(q.name[0])}<small>${esc(q.name[1])}</small></span>` : ''}${b && !on ? `<i class="newb">${Math.min(99, b)}</i>` : ''}${KB ? `<u class="bg-kh">${i + 1}</u>` : ''}</button>`; }).join('')}<button class="x" data-act="g-bag-x" aria-label="Kapat · Close">×</button></div>`;
  const outs = bagOuts(D), outRow = outs.length ? `<div class="bg-out">${outs.map(o => `<button class="btn alt bg-ob" data-act="${esc(o.act)}" aria-label="${esc(o.tr)} · ${esc(o.en)}"${o.key ? ` aria-keyshortcuts="${esc(o.key.toUpperCase())}"` : ''}>${o.icon || ''}<span>${esc(o.tr)}<small>${esc(o.en)}</small></span>${o.key && KB ? `<u class="bg-kh">${esc(o.key.toUpperCase())}</u>` : ''}</button>`).join('')}</div>` : '';
  const chipRow = chips.length ? `<div class="bg-chips">${chips.map(c => `<button class="bg-chip ${c.id === D.chip ? 'on' : ''}" data-act="g-bag-chip" data-v="${c.id}">${esc(c.tr)}${c.n != null ? ` <span>${c.n}</span>` : ''}${c.badge ? ` <i class="newb">+${Math.min(99, c.badge)}</i>` : ''}<small>${esc(c.en)}</small></button>`).join('')}</div>` : '';
  const pager = pages > 1 ? `<div class="bg-pg"><button class="btn alt" data-act="g-bag-pg" data-v="-1" aria-label="Önceki sayfa · Previous page" ${D.page > 0 ? '' : 'disabled'}>‹</button><span>${Math.min(D.page, pages - 1) + 1} / ${pages}</span><button class="btn alt" data-act="g-bag-pg" data-v="1" aria-label="Sonraki sayfa · Next page" ${D.page < pages - 1 ? '' : 'disabled'}>›</button></div>` : '<span class="bg-pg"></span>';
  const foot = r.foot != null ? r.foot : `${pager}${prim ? `<button class="btn co" data-act="${prim.act}" ${prim.v != null ? `data-v="${esc(prim.v)}"` : ''}>${prim.label}</button>` : ''}`;
  return `<div class="bg-flap"><i></i></div>${top}${outRow}${chipRow}<div class="bg-body ${en ? 'en-on' : ''}">${r.html}</div><div class="bg-foot">${foot}</div>`;
}

/* ---- pocket 1: Kelimelerim · My words ---- */
function wordTile(x, i) {
  const r = x.w.r || 1, mark = x.restless ? `<span class="bg-mk">${bangIcon(12)}</span>` : x.isNew ? `<span class="bg-mk">${pxIcon(SPARK_PX, '#d99a1e', 12)}</span>` : '';
  return `<button class="bg-t r${r} ${x.restless ? 'rs' : ''}${x.w.bonus ? ' bo' : ''}" data-act="g-bag-word" data-v="${esc(x.tr)}" data-i="${i}" aria-label="${esc(x.tr)}${x.restless ? ' · huzursuz' : x.isNew ? ' · yeni' : ` · Lv ${x.lv}`}">${mark}${r === 3 ? `<span class="bg-star">${starIcon(11)}</span>` : ''}<b>${esc(x.tr)}</b>${x.isNew ? '<span class="bg-lv">Yeni</span>' : `<span class="bg-lv">Lv ${x.lv}<span class="bg-xp"><i style="width:${Math.round(100 * x.xp)}%"></i></span></span>`}</button>`;
}
function wordsBody(D) {
  const all = wordsAll(D);
  if (!all.length) return { html: `<div class="bg-empty">${sproutIcon(36)}<b>Çantan boş. Kelimeler uzun otlarda saklanıyor.</b><small>Your bag is empty. Words hide in the tall grass.</small></div>`, pages: 1 };
  /* it opens where your words want you: "Hepsi" when any word is restless (they may live elsewhere) or you have none here yet;
     else the area you're in. The restless count is restlessWords(), the same as the HUD chip and the morning card. */
  const rs = D.demo ? 2 : restlessWords().length, here = hereArea();
  const areas = ['all', ...bagAreas()]; if (D.area == null) D.area = !rs && areas.includes(here) && areas.length > 2 && all.some(x => x.area === here) ? here : 'all';
  if (!areas.includes(D.area)) D.area = 'all';
  const ai = areas.indexOf(D.area), bon = D.demo ? { found: 0 } : bonusCount(D.area);
  const L = wordsShown(D), per = wordsPer(D), items = L, pages = Math.max(1, Math.ceil(items.length / per));
  const p = Math.min(D.page, pages - 1), list = items.slice(p * per, p * per + per);
  const cap = pouchCap(), nw = D.demo ? 2 : pouchWords().length;
  const step = `<div class="bg-area"><button class="btn alt" data-act="g-bag-area" data-v="-1" aria-label="Önceki bölge · Previous area" ${ai > 0 ? '' : 'disabled'}>‹</button><b>${D.area === 'all' ? 'Hepsi' : esc(areaName(D.area))} · ${L.length}${bon.found ? ` <span class="bg-bon" title="${bon.found} bonus · kültür kelimesi">${bon.found} bonus</span>` : ''}${rs && D.area === 'all' ? ` <span class="bg-rs" title="${rs} huzursuz · restless">${bangIcon(11)}${rs}</span>` : ''}${D.area !== 'all' && !D.demo && goalRec(`area:${D.area}:all`) ? ` <span class="bg-stamp" title="Tamam · Every word here">${stampIcon(14)}</span>` : ''}</b><button class="btn alt" data-act="g-bag-area" data-v="1" aria-label="Sonraki bölge · Next area" ${ai < areas.length - 1 ? '' : 'disabled'}>›</button>${cap || D.demo ? `<span class="bg-new ${nw >= (cap || 5) ? 'full' : ''}" title="New words you haven’t practised yet take a slot">Yeni ${nw}/${cap || 5}</span>` : ''}</div>`;
  const tiles = list.map(wordTile).join('');
  return { html: `${step}<div class="bg-grid" data-cols="${bagCols()}" style="--c:${bagCols()}">${tiles}</div>`, pages };
}
function wantCount(D) { return D.demo ? 4 : restlessWords().length + pouchWords().length; }
function wordCard(D) {
  const tr = D.card.tr, w = WDX[tr]; if (!w) { D.card = null; return wordsBody(D); }
  const x = D.demo ? (bagDemo().find(y => y.tr === tr) || wordInfo(tr)) : wordInfo(tr), c = S.cards['z:' + tr];
  const s = D.card.all ? 3 : wstage(w), forms = wforms(w), ens = CHAINS[w.ch].en(w), rr = CHAINS[w.ch].rune, str = strength(c);
  const days = c && c.due ? Math.ceil((c.due - Date.now()) / 864e5) : 0;
  const due = x.restless ? ['Huzursuz · seni özledi', 'Restless — it missed you'] : x.isNew ? ['Henüz çalışmadın', 'You haven’t practised it yet'] : days <= 0 ? ['Bugün seni arar', 'It wants you today'] : [`${days} gün sonra seni arar`, `It’ll want you in ${days} day${days > 1 ? 's' : ''}`];
  const g = game(), mn = (g.mn || {})[tr];
  const body = D.card.mn
    ? `<p class="bg-micro">İPUCU · MEMORY TRICK</p><div id="mnOut" class="bg-mn">${mn ? esc(mn) : SAMPLE ? 'Düşünüyorum… · Thinking…' : 'Yapay zekâ şu an yok. · The AI isn’t available right now.'}</div>`
    : `<p class="bg-micro">ŞEKİLLER · FORMS</p><div class="bg-forms">${forms.map((f, k) => {
        if (k <= s) return `<div class="bg-fr"><b>${esc(f)}</b><small>${esc(ens[k])}</small>${spk(f)}</div>`;
        const needR = rr[k] && !hasRune(rr[k]);
        if (needR && !D.demo) return `<div class="bg-fr lock">${lockIcon(12)}<b>? ? ?</b></div>`;
        return needR ? `<button class="bg-fr lock" data-act="g-bag-stone" data-v="${rr[k]}">${gem(rr[k], 18, false)}<b>? ? ?</b><small title="Needs the ${esc(RUNES[rr[k]])}">${esc(RUNES[rr[k]])} gerek</small></button>`
          : `<div class="bg-fr lock">${lockIcon(12)}<b>? ? ?</b><small>${str < k ? 'Biraz daha çalış · practise it more' : ''}</small></div>`;
      }).join('')}${D.demo ? '' : nounAdjRows(tr)}</div>`;
  const L = wordsShown(D), i = L.findIndex(y => y.tr === tr);
  const html = `<div class="bg-wc r${w.r || 1}"><div class="bg-wtop"><b class="bg-w">${esc(tr)}</b>${spk(tr)}</div>
    <div class="bg-meta"><span>${esc(w.en)} <i class="bg-tag">${w.r === 3 ? 'EFSANEVİ' : w.r === 2 ? 'NADİR' : 'İSİM'}</i>${w.bonus ? '<i class="bg-tag bon">BONUS</i>' : ''}</span><span>${esc(D.demo ? areaName(x.area) : wordWhere(tr))}</span></div>
    <div class="bg-lvrow">${x.isNew ? '<b>Yeni</b>' : `<b>Lv ${x.lv}</b>`}<span class="bg-xp bg-xpl"><i style="width:${Math.round(100 * (x.isNew ? 0 : x.xp))}%"></i></span><span class="bg-due ${x.restless ? 'rs' : ''}" title="${esc(due[1])}">${esc(due[0])}<small class="bg-en">${esc(due[1])}</small></span></div></div>${body}`;
  const foot = `<div class="bg-pg"><button class="btn alt" data-act="g-bag-step" data-v="-1" aria-label="Önceki kelime · Previous word" ${i > 0 ? '' : 'disabled'}>‹</button><button class="btn alt" data-act="g-bag-step" data-v="1" aria-label="Sonraki kelime · Next word" ${i >= 0 && i < L.length - 1 ? '' : 'disabled'}>›</button></div>
    <button class="btn alt" data-act="g-bag-mn" ${SAMPLE || mn || D.card.mn ? '' : 'disabled'}>${D.card.mn ? 'Şekiller<span class="bg-dk"> · Forms</span>' : 'İpucu<span class="bg-dk"> · Memory trick</span>'}</button>${bagReady('practice', D) ? `<button class="btn co" data-act="g-bag-train1" data-v="${esc(tr)}">Çalış ▶</button>` : ''}`;
  return { html, pages: 1, foot };
}
function moreCard(D) {
  const g = game(), a = D.area || 'all', cnt = D.demo ? { found: 11, total: 20 } : areaCount(a), n = Math.max(0, cnt.total - cnt.found);
  const seen = D.demo ? ['kapı', 'bayrak', 'ışık'].filter(tr => WDX[tr]) : Object.keys(g.seenW || {}).filter(tr => WDX[tr] && !caught(tr) && (a === 'all' || wordArea(tr) === a)).slice(0, 6);
  const where = a === 'all' ? 'Dünyada' : 'Bu bölgede';
  return { html: `<div class="bg-moreh"><b>${where} ${n} kelime daha var. Uzun otlara, parıltılara ve insanlara bak.</b><small>${a === 'all' ? 'Out in the world' : 'Around here'} there are ${n} more words. Look in tall grass, in glows, and listen to people.</small></div>
    ${seen.length ? `<p class="bg-micro">GÖRDÜN · YOU’VE SEEN THESE — TYPE THEM NEXT TIME</p><div class="bg-grid seen" style="--c:${bagCols()}">${seen.map((tr, i) => `<div class="bg-t seen" data-i="${i}"><b>${esc(tr)}</b><span class="bg-lv">${esc(WDX[tr].en)}</span></div>`).join('')}</div>` : ''}`, pages: 1, foot: '' };
}
/* Sözler · Phrases: newest first, English hidden until T or a tap */
function phrBody(D) {
  const all = D.forceEmpty ? [] : D.demo ? ['Hoş geldiniz!', 'Afiyet olsun!', 'Kolay gelsin.', 'Ne kadar?', 'Bir çay, lütfen.', 'Geçmiş olsun.', 'Görüşürüz!', 'Teşekkür ederim.'] : metPhrases().reverse();
  if (!all.length) return { html: `<div class="bg-empty">${pxIcon(SPARK_PX, '#d99a1e', 30)}<b>Henüz söz yok. İnsanlarla konuş, sözleri buraya düşer.</b><small>No phrases yet. Talk to people and their lines land here.</small></div>`, pages: 1 };
  const per = Math.min(6, rowsPer('p', 54, 248)), pages = Math.ceil(all.length / per), p = Math.min(D.page, pages - 1), list = all.slice(p * per, p * per + per);
  const enOf = tr => (D.demo ? ({ 'Hoş geldiniz!': 'Welcome!', 'Afiyet olsun!': 'Enjoy your meal!', 'Kolay gelsin.': 'May it come easy.', 'Ne kadar?': 'How much?', 'Bir çay, lütfen.': 'A tea, please.', 'Geçmiş olsun.': 'Get well soon.', 'Görüşürüz!': 'See you!', 'Teşekkür ederim.': 'Thank you.' })[tr] : phrEn(tr)) || '';
  return { html: `<div class="bg-rows" data-cols="1">${list.map((tr, i) => `<div class="bg-ph ${D.open === tr ? 'open' : ''}"><button data-act="g-bag-say" data-v="${esc(tr)}" data-i="${i}"><b>${esc(tr)}</b><small class="bg-en">${esc(enOf(tr))}</small></button>${spk(tr.replace(/…/g, ''))}</div>`).join('')}</div>`, pages };
}
function phrPage(D) { const all = metPhrases().reverse(), per = Math.min(6, rowsPer('p', 54, 248)); return all.slice(D.page * per, D.page * per + per); }
definePocket({
  id: 'words', name: ['Kelimelerim', 'My words'], icon: () => cardIcon(18), order: 10,
  badge: () => restlessWords().length,
  title: () => ['Kelimelerim', 'My words'],
  chips: D => [{ id: 'words', tr: 'Kelimeler', en: 'Words', n: D.demo ? bagDemo().length : Object.keys(game().words || {}).filter(tr => WDX[tr]).length },
    ...(bagReady('phr', D) ? [{ id: 'phr', tr: 'Sözler', en: 'Phrases', n: D.demo ? 8 : metPhrases().length, badge: Math.min(game().newPhr || 0, metPhrases().length) }] : []),
    ...(bagReady('phr', D) && verbChipN(D) ? [{ id: 'fiil', tr: 'Fiiller', en: 'Verbs', n: verbChipN(D) }] : [])], /* verbs and adjectives: engine/activities/verbs.js */
  render: D => D.card && D.card.t === 'word' ? wordCard(D) : D.card && D.card.t === 'verb' ? verbCard(D) : D.card && D.card.t === 'more' ? moreCard(D) : D.chip === 'phr' ? phrBody(D) : D.chip === 'fiil' ? verbsBody(D) : wordsBody(D),
  primary: D => {
    if (D.forceEmpty || !bagReady('practice', D)) return null;
    if (D.chip === 'phr') return (D.demo || metPhrases().length) ? { label: 'Çalış ▶', act: 'g-bag-trainp' } : null;
    if (D.chip === 'fiil') return verbChipN(D) ? { label: 'Çalış ▶', act: 'g-vb-train', v: 'all' } : null;
    if (!D.demo && !Object.keys(game().words || {}).length) return null;
    const n = wantCount(D); return { label: `Çalış ▶${n ? ` · ${n}` : ''}`, act: 'g-bag-train' };
  },
});

/* ---- pockets 2–6: for now, the old entries in the same frame (their own stages replace these lists) ---- */
function bagListPage(D, rows) {
  const per = rowsPer('journal', 64, 264), pages = Math.max(1, Math.ceil(rows.length / per)), start = Math.min(D.page, pages - 1) * per;
  return { html: bagRows(rows.slice(start, start + per)), pages };
}
function bagRows(rows) {
  return `<div class="bg-rows list" data-cols="1">${rows.map(([act, ic, tr, en, v], i) => act
    ? `<button class="bg-row" data-act="${act}" ${v != null ? `data-v="${esc(v)}"` : ''} data-i="${i}"><span class="bg-ic">${ic}</span><span><b>${esc(tr)}</b><small>${esc(en)}</small></span><em>▶</em></button>`
    : `<div class="bg-row off" data-i="${i}"><span class="bg-ic">${ic}</span><span><b>${esc(tr)}</b><small>${esc(en)}</small></span></div>`).join('')}</div>`;
}
const ptIcon = id => `<canvas class="pt" width="16" height="20" data-npc="${esc(id)}"></canvas>`;
/* today's requests: requestsToday() (engine/activities/daily.js) */
/* Hedefler · Goals (goals.js): ready to collect first, then the closest ones, then the collected ones with their stamp */
const GOALS_DEMO = [
  { id: 'd1', title: ['Çamlıköy: kelimelerin yarısı', 'Half of Çamlıköy’s words'], p: [12, 12], ready: 1, reward: { xp: 40 } },
  { id: 'd2', title: ['Hasan Amca ile yakın arkadaş ol', 'Become good friends with Hasan Amca (3 hearts)'], p: [2, 3], npc: 'hasan', reward: { xp: 40 } },
  { id: 'd3', title: ['5 tur çalış', 'Finish 5 practice rounds'], p: [3, 5], reward: { xp: 60, title: ['Çalışkan', 'Hard worker'] } },
  { id: 'd4', title: ['10 kelimeyi sakinleştir', 'Calm 10 words'], p: [4, 10], reward: { xp: 60 } },
  { id: 'd5', title: ['25 kelime yakala', 'Catch 25 words'], p: [25, 25], got: 1, reward: { xp: 60, title: ['Kelime avcısı', 'Word hunter'] } },
];
function goalRows(D) {
  if (D.demo) return GOALS_DEMO;
  const ready = goalsReady().map(gl => ({ id: gl.id, title: gl.title, p: goalProg(gl), ready: 1, reward: gl.reward, npc: gl.npc }));
  const open = goalsOpenList().map(x => ({ id: x.gl.id, title: x.gl.title, p: x.p, reward: x.gl.reward, npc: x.gl.npc }));
  const got = goalsAll().filter(gl => { const r = goalRec(gl.id); return r && r.c; }).map(gl => ({ id: gl.id, title: gl.title, p: goalProg(gl), got: 1, reward: gl.reward }));
  return [...ready, ...open, ...got];
}
function goalRowHtml(x, i) {
  const pct = Math.round(100 * Math.min(1, x.p[0] / x.p[1])), rw = x.reward || {};
  const gain = `+${rw.xp || 0} XP${rw.title ? ` · ${rw.title[0]}` : ''}${rw.stamp ? ' · mühür' : ''}`;
  const body = `<span><b>${esc(x.title[0])}</b><small>${x.got ? 'Tamam · Done' : x.ready ? `Hazır! Dokun, al · Done! Tap to collect · ${esc(gain)}` : `${x.p[0]}/${x.p[1]} · ${esc(x.title[1])}`}</small>${x.got || x.ready ? '' : `<i class="gl-bar"><i style="width:${pct}%"></i></i>`}</span>`;
  const ic = x.got ? stampIcon(18) : x.ready ? starIcon(16, '#d99a1e') : x.npc ? ptIcon(x.npc) : stampIcon(18, false);
  if (x.ready) return `<button class="bg-row gl ready" data-act="g-goal" data-v="${esc(x.id)}" data-i="${i}"><span class="bg-ic">${ic}</span>${body}<em>▶</em></button>`;
  if (!x.got && x.npc && NPC[x.npc]) return `<button class="bg-row gl" data-act="g-bag-go" data-v="${esc(x.npc)}" data-i="${i}"><span class="bg-ic">${ic}</span>${body}<em>▶</em></button>`;
  return `<div class="bg-row gl off ${x.got ? 'got' : ''}" data-i="${i}"><span class="bg-ic">${ic}</span>${body}</div>`;
}
function goalsBody(D) {
  const all = D.forceEmpty ? [] : goalRows(D), t = D.demo ? ['Kelime avcısı', 'Word hunter'] : myTitle();
  if (!all.length) return { html: `<div class="bg-empty">${stampIcon(30, false)}<b>Henüz hedef yok. Kelime topla, insanlarla tanış.</b><small>No goals yet. Catch words and get to know people.</small></div>`, pages: 1 };
  const per = Math.max(2, rowsPer('gl', 60, t ? 276 : 248)), pages = Math.ceil(all.length / per), p = Math.min(D.page || 0, pages - 1);
  return { html: `${t ? `<p class="gl-title">${stampIcon(14)} Unvanın · <b>${esc(t[0])}</b> <small>${esc(t[1])}</small></p>` : ''}<div class="bg-rows list" data-cols="1">${all.slice(p * per, p * per + per).map(goalRowHtml).join('')}</div>`, pages };
}
definePocket({
  id: 'journal', name: ['Günlük', 'Journal'], icon: () => journalIcon(14), order: 20,
  badge: () => bagReady('goals') ? goalsReady().length : 0,
  chips: D => [{ id: 'today', tr: 'Bugün', en: 'Today' }, { id: 'quests', tr: 'İşler', en: 'Quests' },
    ...(bagReady('goals', D) ? [{ id: 'goals', tr: 'Hedefler', en: 'Goals', badge: D.demo ? 1 : goalsReady().length }] : [])],
  primary: D => D.chip === 'goals' && !D.demo && goalsReady().length > 1 ? { label: `Hepsini al ▶ · ${goalsReady().length}`, act: 'g-goal-all' } : null,
  render: D => {
    if (D.chip === 'goals') return goalsBody(D);
    if (D.chip === 'quests') {
      const rows = QUESTS.filter(q => game().given[q.id] || qDone(q.id))
        .sort((a, b) => Number(qDone(a.id)) - Number(qDone(b.id)))
        .map(q => ['', qDone(q.id) ? stampIcon(16) : ptIcon(q.npc), q.title, `${NPC[q.npc]?.name || ''} · ${qDone(q.id) ? 'Tamam · Done' : 'Devam ediyor · In progress'}`]);
      const desk = actPeek('train').desk;
      if (desk) rows.unshift(['', bookIcon(16), CHAPTERS[0]?.bagDesk || BRAND.book[0], desk === 'done' ? 'Çalış · Done' : 'Çalış · Practise at the desk']);
      return bagListPage(D, rows);
    }
    const rq = requestsToday(), o = objective(), rows = [];
    if (o && !o.done && o.npc && NPC[o.npc]) rows.push(['g-bag-go', ptIcon(o.npc), `${NPC[o.npc].name} seni bekliyor`, `${NPC[o.npc].name} is waiting for you · show the way`, o.npc]);
    if (rq) rq.list.filter(d => !(game().daily && game().daily.k === dkey() && game().daily.done.includes(d.id))).forEach(d => NPC[d.npc] && rows.push(['g-bag-go', starIcon(14, '#d99a1e'), `${NPC[d.npc].name}: ${d.title || 'istek'}`, `Today’s request · ${rq.done}/${rq.list.length} done`, d.npc]));
    if (o && o.done && o.goal) { const x = goalNext(); if (x) rows.push(['g-bag-chip', x.ready ? starIcon(14, '#d99a1e') : stampIcon(16, false), goalLine(x)[0], goalLine(x)[1], 'goals']); }
    if (!rows.length) rows.push(['g-bag-chip', journalIcon(16), 'İşler', 'Your quests', 'quests']);
    return { html: bagRows(rows.slice(0, 5)), pages: 1 };
  },
});
definePocket({
  id: 'book', name: BRAND.book, icon: () => bookIcon(18), order: 30,
  render: () => ({ html: bagRows([['g-book', bookIcon(18), 'Kitabı aç', bookTileSub()]]), pages: 1 }),
});
definePocket({
  id: 'stones', name: ['Ek Taşları', 'Grammar stones'], icon: () => gem('possessive', 18, true), order: 40,
  render: D => bagListPage(D, Object.keys(RUNES).filter(hasRune).map(id =>
    ['', gem(id, 18), RUNES[id], E.RULE[id]?.t || 'Kazanıldı · Earned'])),
});
definePocket({
  id: 'map', name: ['Harita', 'Map'], icon: () => mapIcon(18), order: 50,
  render: () => {
    const here = hereArea(), A = mapRows().map(r => [r.area, r.tr, r.en, !!r.open(), r.act]); /* chapters.js */
    const rows = A.map(([m, tr, en, open, act]) => [open && act ? act : '', open ? (here === m ? pxIcon(SPARK_PX, '#c8352a', 14) : mapIcon(14)) : lockIcon(14), `${tr}${here === m ? ' · Buradasın' : ''}`, `${en}${open ? ` · ${wordsAll({}).filter(x => x.area === m).length} kelime` : ' · kilitli · locked'}`]);
    const ft = fastTargets(); /* fast travel (world.js): places you've been, over open links */
    if (ft.length) rows.push(['g-fast', mapIcon(14), 'Yolculuk · Travel', ft.map(t => MAPS[t.a].name).join(' · ')]);
    return { html: bagRows(rows), pages: 1 };
  },
});
/* pocket 6, Ayarlar · Settings, lives in settings.js (stage B2) */

/* ---- actions ---- */
function bagTurn(d) {
  const D = DLG; if (!D || D.kind !== 'bag' || D.card) return false;
  const r = pocketOf(D.pocket).render(D), pages = Math.max(1, r.pages || 1), np = D.page + d;
  if (np < 0 || np >= pages) return false;
  D.page = np; sfx('flip'); dlgRender(); return true;
}
function bagStepWord(d) {
  const D = DLG; if (!D || !D.card || D.card.t !== 'word') return;
  const L = wordsShown(D), i = L.findIndex(x => x.tr === D.card.tr) + d; if (i < 0 || i >= L.length) return;
  D.card = { t: 'word', tr: L[i].tr, all: D.card.all }; sfx('flip'); dlgRender(); say(L[i].tr);
}
function bagAct(a, v, t) {
  const D = DLG && DLG.kind === 'bag' ? DLG : null;
  switch (a) {
    case 'g-bag-x': bagClose(); return;
    case 'g-bag-back': bagBack(); return;
    case 'g-bag-pk': if (!D) return bagOpen(v); if (D.pocket === v && !D.card) return; BAG_LAST = v; Object.assign(D, bagState(v), { demo: D.demo }); BAGF = t && t.detail === 0 ? { def: 1 } : { sel: `[data-act="g-bag-pk"][data-v="${v}"]` }; sfx('flip'); dlgRender(); return;
    case 'g-bag-chip': {
      if (!D) { /* a HUD chip */ if (v === 'req') return bagOpen('journal'); return bagOpen('words', 'words', v === 'restless' ? { focus: '.bg-foot .btn.co' } : null); }
      if (D.chip === v) return; D.chip = v; D.page = 0; D.card = null;
      if (v === 'phr' && game().newPhr) { game().newPhr = 0; persistGame(); setTimeout(hud, 0); }
      sfx('nav'); dlgRender(); return;
    }
    case 'g-bag-pg': if (!bagTurn(+v)) sfx('nav'); return;
    case 'g-bag-area': { if (!D) return; const as = ['all', ...bagAreas()], i = as.indexOf(D.area || 'all') + +v; if (i < 0 || i >= as.length) return; D.area = as[i]; D.page = 0; sfx('flip'); dlgRender(); return; }
    case 'g-bag-word': if (!D) return; D.card = { t: 'word', tr: v, all: D.demoAll }; sfx('select'); dlgRender(); say(v); return;
    case 'g-bag-more': if (!D) return; D.card = { t: 'more' }; sfx('select'); dlgRender(); return;
    case 'g-bag-step': bagStepWord(+v); return;
    case 'g-bag-mn': {
      if (!D || !D.card) return; const tr = D.card.tr; D.card.mn = D.card.mn ? 0 : 1; sfx('select'); dlgRender();
      if (D.card.mn && !(game().mn || {})[tr] && SAMPLE) wordMnemonic(tr); return;
    }
    case 'g-bag-stone': if (bagReady('stones')) bagOpen('stones'); return;
    case 'g-bag-train': sfx('select'); trainStart(); return;
    case 'g-bag-train1': sfx('select'); trainStart({ words: [v] }); return;
    case 'g-bag-trainp': { if (!D) return; const list = phrPage(D); sfx('select'); trainStart(list.length ? { focus: list } : {}); return; }
    case 'g-bag-say': if (!D) return; D.open = D.open === v ? '' : v; say(v.replace(/…/g, '')); BAGF = { sel: `[data-act="g-bag-say"][data-v="${cssq(v)}"]` }; dlgRender(); return;
    case 'g-bag-go': { const n = NPC[v]; closeDlg(); if (n) { toast(`${n.name}: ${n.where}`); walkToNpc(n); } return; }
  }
}

/* ---- HUD chips: only when they mean something; at most two (full bag, restless words, today's requests) ---- */
let HUDFULL = false;
function hudChips() {
  const g = game(); if (!g.intro) return '';
  const demo = W && W.sbk && SBK[SBI] && SBK[SBI][0] === 'HUD · chips';
  const cap = demo ? 5 : pouchCap(), n = demo ? 5 : pouchWords().length, r = demo ? 3 : restlessWords().length, rq = demo ? { list: [1, 2, 3], done: 1 } : requestsToday();
  const full = !!cap && n >= cap, near = !!cap && n >= cap - 1, out = [];
  const newChip = `<button class="hchip new ${full ? 'full' : ''} ${full && !HUDFULL ? 'pulse' : ''}" data-act="g-bag-chip" data-v="new" aria-label="Yeni kelimeler ${n}/${cap} · new words">${pxIcon(SPARK_PX, full ? '#c8352a' : '#d99a1e', 12)}<b>Yeni ${n}/${cap}</b></button>`;
  if (full) out.push(newChip);
  if (r && bagReady('practice')) out.push(`<button class="hchip" data-act="g-bag-chip" data-v="restless" aria-label="${r} huzursuz kelime · restless words (R)" title="${r} kelimen huzursuz · ${r} word${r > 1 ? 's' : ''} want practice (R)">${bangIcon(12)}<b>${r}</b></button>`);
  if (near && !full) out.push(newChip);
  if (rq && rq.done < rq.list.length) out.push(`<button class="hchip" data-act="g-bag-chip" data-v="req" aria-label="Bugünün istekleri ${rq.done}/${rq.list.length} · today’s requests">${starIcon(12, '#d99a1e')}<b>${rq.done}/${rq.list.length}</b></button>`);
  HUDFULL = full;
  return out.length ? `<div class="hchips">${out.slice(0, 2).join('')}</div>` : '';
}

/* ---- hooks (hooks.js) ---- */
dialog('bag', dlgBagFrame);
dialog('pmenu', D => { Object.assign(D, bagState(BAG_LAST)); return dlgBagFrame(D); }, { replace: true }); /* old callers (the book's Esc) land in the bag */
actionPrefix('g-bag-', (a, t, v) => { bagAct(a, v, t); });
action('g-pmenu', () => { if (DLG && DLG.kind === 'bag') bagClose(); else bagOpen(); });
action('g-sozdex', () => { bagOpen('words', 'words'); });
action('g-phr', () => { bagOpen('words', 'phr'); });
action('g-nazar', () => { trainStart(); });
action('g-book', () => { if (DLG && DLG.kind === 'bag') { openBook({ from: 'bag' }); return; } return false; });
action('g-music', () => { if (DLG && DLG.kind === 'bag') { musicToggle(); BAGF = { sel: '[data-act="g-music"]' }; dlgRender(); return; } return false; });
/* around every render of the bag: remember the keyboard highlight, fit the list to the box (measured once per screen size), then put the highlight back */
hooks.on('dlg:before', () => {
  const d = $('#dlg'), a = document.activeElement;
  if (DLG && DLG.kind === 'bag' && !BAGF && d && a && d.contains(a) && a.dataset && a.dataset.act) BAGF = { sel: `[data-act="${a.dataset.act}"]${a.dataset.v != null ? `[data-v="${cssq(a.dataset.v)}"]` : ''}` };
}, { order: -10, id: 'bag:focus' });
hooks.on('dlg:after', () => {
  if (!DLG || DLG.kind !== 'bag') { BAGF = null; return; }
  if (bagFit()) dlgDraw();
  bagFocusAfter();
}, { id: 'bag:fit' });
function bagFit() {
  const D = DLG, grid = $('#dlg .bg-body .bg-grid:not(.seen)'), rows = $('#dlg .bg-body .bg-rows:not(.list)');
  const el = grid || rows; if (!el || D.card) return false;
  const avail = el.clientHeight; /* both lists take the rest of the body's fixed height */
  const kind = grid ? 'w' : 'p', h = grid ? 64 : 54, n = Math.max(2, Math.floor((avail + 8) / h)), k = fitKey(kind);
  if (BAGFIT[k] === n) return false;
  const was = kind === 'w' ? wordsPer(D) : rowsPer('p', 54, 248); BAGFIT[k] = n;
  return (kind === 'w' ? wordsPer(D) : rowsPer('p', 54, 248)) !== was;
}
function bagFocusAfter() {
  const f = BAGF; BAGF = null; if (!KB) return;
  const d = $('#dlg'); if (!d || d.hidden) return;
  let el = f && f.sel ? d.querySelector(f.sel) : null;
  if (!el && f && f.i != null) { const ts = d.querySelectorAll('.bg-body [data-i]'); el = ts[Math.max(0, Math.min(f.i, ts.length - 1))]; }
  if (!el) el = d.querySelector('.bg-body button[data-i]') || d.querySelector('.bg-foot .btn.co') || d.querySelector('.bg-pk.on, .bg-back');
  if (el) focusEl(el);
}

/* ---- keys: 1–6 pockets, Tab chips, ← → past the edge turns the page, Esc back one level, T English; R opens your words from the world ---- */
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return; /* the book's Esc (or the storybook) already handled it */
  const inText = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (!DLG) {
    if ((e.key === 'r' || e.key === 'R') && !inText && VIEW === 'world' && W && !W.sbk && !$('#title') && !sheetOpen() && game().intro) { stop(); bagOpen('words', 'words', restlessWords().length ? { focus: '.bg-foot .btn.co' } : null); }
    return;
  }
  const D = DLG; if (D.kind !== 'bag' || inText) return;
  if (W && W.sbk && /^Arrow|^Escape$/.test(e.key)) return; /* the storybook flips with these */
  const k = e.key;
  if (k === 'Escape') { stop(); bagBack(); return; }
  if (/^[1-9]$/.test(k)) { stop(); const p = bagPockets()[+k - 1]; if (p) { if (p.id === D.pocket && !D.card) return; BAG_LAST = p.id; Object.assign(D, bagState(p.id), { demo: D.demo }); BAGF = { def: 1 }; sfx('flip'); dlgRender(); } return; }
  if (k === 'Tab') {
    stop(); if (D.card) return; const p = pocketOf(D.pocket), cs = p.chips ? p.chips(D) : []; if (cs.length < 2) return;
    const i = (cs.findIndex(c => c.id === D.chip) + (e.shiftKey ? -1 : 1) + cs.length) % cs.length;
    D.chip = cs[i].id; D.page = 0; if (D.chip === 'phr' && game().newPhr) { game().newPhr = 0; persistGame(); setTimeout(hud, 0); }
    BAGF = { def: 1 }; sfx('nav'); dlgRender(); return;
  }
  if (k === 't' || k === 'T') { stop(); D.en = D.en ? 0 : 1; dlgRender(); return; }
  { const o = bagOuts(D).find(x => x.key && x.key === k.toLowerCase()); if (o) { stop(); actRun(o.act, $(`#dlg [data-act="${cssq(o.act)}"]`)); return; } }
  if (k === 'ArrowLeft' || k === 'ArrowRight') {
    const dir = k === 'ArrowRight' ? 1 : -1;
    if (D.card && D.card.t === 'word') { stop(); bagStepWord(dir); return; }
    const a = document.activeElement, t = a && a.closest && a.closest('#dlg .bg-body [data-i]'), box = t && t.closest('[data-cols]');
    if (!t || !box) return;
    const i = +t.dataset.i, cols = +box.dataset.cols || 1, n = box.querySelectorAll('[data-i]').length, col = i % cols, row = Math.floor(i / cols);
    if ((dir > 0 && (col === cols - 1 || i === n - 1)) || (dir < 0 && col === 0)) {
      stop(); BAGF = { i: dir > 0 ? row * cols : row * cols + cols - 1 }; if (!bagTurn(dir)) BAGF = null; return;
    }
  }
}, true);
/* a horizontal swipe on the list turns the page */
{
  let sw = null, eat = false;
  document.addEventListener('pointerdown', e => { sw = DLG && DLG.kind === 'bag' && !DLG.card && e.target.closest && e.target.closest('#dlg .bg-body') ? { x: e.clientX, y: e.clientY } : null; }, true);
  document.addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) > 50 && Math.abs(dy) < 40) { eat = bagTurn(dx < 0 ? 1 : -1); setTimeout(() => { eat = false; }, 60); } }, true);
  document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
}

/* ---- storybook states ---- */
{
  const at = SBK.findIndex(s => s[0] === 'Panel · journal');
  const st = (o, extra) => () => Object.assign(bagState(o.pocket || 'words', o.chip), o, extra || {});
  SBK.splice(at < 0 ? SBK.length : at, 0,
    ['Bag · words (empty)', () => { const s = bagState('words', 'words'); s.forceEmpty = 1; return s; }],
    ['Bag · words (grid, restless + new)', st({ demo: 1, area: 'all' })],
    ['Bag · words page 2 + more tile', st({ demo: 1, area: 'all', page: 1 })],
    ['Bag · more-here card', st({ demo: 1, area: 'all', card: { t: 'more' } })],
    ['Bag · word card', st({ demo: 1, area: 'all', demoAll: 1, card: { t: 'word', tr: 'çay', all: 1 } })],
    ['Bag · word card, locked forms', st({ demo: 1, area: 'all', card: { t: 'word', tr: 'ev' } })],
    ['Bag · phrases', st({ demo: 1, chip: 'phr' })],
    ['Bag · phrases (empty)', st({ chip: 'phr', forceEmpty: 1 })],
    ['Bag · journal (for now)', st({ pocket: 'journal' })],
    ['Bag · journal: Hedefler · goals', st({ pocket: 'journal', chip: 'goals', demo: 1 })],
    ['Bag · journal: Hedefler (empty)', st({ pocket: 'journal', chip: 'goals', forceEmpty: 1 })],
    ['Word XP · level up', null, () => wordFloat('<b>ekmek</b> Lv 4 · Lv up!', true)],
    ['Bag · book (for now)', st({ pocket: 'book' })],
    ['Bag · stones (for now)', st({ pocket: 'stones' })],
    ['Bag · map (for now)', st({ pocket: 'map' })],
    ['HUD · chips', null, () => hud()],
  );
}

/* ---- styles ---- */
(() => {
  const st = document.createElement('style');
  st.textContent = `
#dlg .dbox.bag{height:min(74vh,620px);display:flex;flex-direction:column;padding:0 12px 12px;overflow:hidden;font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif}
#dlg .bag .bg-flap{flex:none;position:relative;height:10px;margin:0 -12px 8px;background:#8a5a36;border-bottom:3px solid #5b3a24;border-radius:6px 6px 0 0;box-shadow:inset 0 2px 0 #a06b42}
#dlg .bag .bg-flap i{position:absolute;left:50%;top:4px;width:18px;height:12px;margin-left:-9px;background:#e0b040;border:2px solid #5b3a24;border-radius:2px}
#dlg .bag .bg-top{flex:none;display:flex;align-items:center;gap:2px;min-height:44px;padding-bottom:6px;border-bottom:2px dashed #e0c896}
#dlg .bag .bg-out{flex:none;display:flex;justify-content:flex-start;gap:6px;padding:6px 0 0}
#dlg .bag .bg-ob{position:relative;min-height:44px;padding:4px 12px;gap:8px;font-size:16px;line-height:1.1;text-align:left}
#dlg .bag .bg-ob svg{width:18px;height:18px;flex:none;image-rendering:pixelated}
#dlg .bag .bg-ob small{display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.8}
#dlg .bag .bg-ob .bg-kh{position:static;margin-left:4px}
#dlg .bag .bg-top .x{margin-left:4px;width:34px;height:34px;flex:none}
#dlg .bag .bg-pk{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;width:34px;height:40px;padding:0;border:2px solid transparent;border-radius:6px;background:none;color:#3b2a20}
#dlg .bag .bg-pk:hover{background:#f3e2bd}
#dlg .bag .bg-pk.on{width:auto;padding:0 8px;background:#5b3a24;border-color:#5b3a24;color:#fdf3dc}
#dlg .bag .bg-pk.on .px rect[fill="#5b3a24"]{fill:#fdf3dc}
#dlg .bag .bg-pk.on .px rect[fill="#fffaf0"]{fill:#8a5a36}
#dlg .bag .bg-rs{display:inline-flex;align-items:center;gap:2px;margin-left:6px;color:#c8352a;font-size:14px}
#dlg .bag .bg-pk.gear{margin-left:auto}
#dlg .bag .bg-pn{font-family:var(--px);font-size:14px;font-weight:800;line-height:1.05;text-align:left;max-width:96px}
#dlg .bag .bg-pn small{display:none;font-family:Figtree,system-ui,sans-serif;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#e0c896}
#dlg .bag .bg-pk .newb{position:absolute;top:-5px;right:-5px;background:#c8352a;color:#fff;font-style:normal;font-size:11px;font-weight:800;line-height:1;padding:2px 4px;border-radius:8px;border:2px solid #fdf3dc}
#dlg .bag .bg-pk:not(.on){flex-direction:column;gap:1px}
#dlg .bag .bg-kh{font-size:11px;font-weight:800;text-decoration:none;color:#8a6e55;line-height:1}
#dlg .bag .bg-pk.on .bg-kh{display:none}
#dlg .bag .bg-top.card{gap:8px}
#dlg .bag .bg-back{flex:none;height:36px;padding:0 10px;border:2px solid #5b3a24;border-radius:6px;background:#f3e2bd;color:#3b2a20;font-family:var(--px);font-size:14px;font-weight:800}
#dlg .bag .bg-ttl{flex:1;text-align:center;font-family:var(--px);font-size:16px;font-weight:800;color:#3b2a20}
#dlg .bag .bg-chips{flex:none;display:flex;gap:6px;margin:8px 0 0}
#dlg .bag .bg-chip{position:relative;display:inline-flex;align-items:baseline;gap:4px;height:34px;padding:0 12px;border:2px solid #e0c896;border-radius:17px;background:#fffaf0;color:#3b2a20;font-size:14px;font-weight:800}
#dlg .bag .bg-chip span{color:#8a6e55}
#dlg .bag .bg-chip small{display:none;font-size:14px;font-weight:500;color:#735a44}
#dlg .bag .bg-chip.on{background:#f3e2bd;border-color:#5b3a24}
#dlg .bag .bg-chip .newb{align-self:center;background:#4f9a3a;color:#fff;font-style:normal;font-size:11px;font-weight:800;line-height:1;padding:2px 4px;border-radius:8px;border:2px solid #fdf3dc}
#dlg .bag .bg-body{flex:1;min-height:0;display:flex;flex-direction:column;padding-top:8px;overflow:hidden}
#dlg .bag .bg-foot{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding-top:8px;border-top:2px dashed #e0c896}
#dlg .bag .bg-foot .btn{min-height:40px;padding:0 14px;white-space:nowrap}
#dlg .bag .bg-dk{display:none}
#dlg .bag .bg-foot .btn.co{margin-left:auto}
#dlg .bag .bg-foot .btn.alt+.btn.co{margin-left:0}
#dlg .bag .bg-foot .bg-pg+.btn.alt{margin-left:auto}
#dlg .bag .bg-pg{display:inline-flex;align-items:center;gap:6px}
#dlg .bag .bg-pg span{font-size:14px;font-weight:800;color:#735a44;min-width:42px;text-align:center}
#dlg .bag .bg-pg .btn,#dlg .bag .bg-area .btn{min-width:40px;width:40px;padding:0;font-size:20px!important}
#dlg .bag .btn[disabled]{opacity:.35;box-shadow:none}
#dlg .bag .bg-area{flex:none;display:flex;align-items:center;gap:6px;margin:0 0 8px}
#dlg .bag .bg-area .btn{min-height:34px;height:34px}
#dlg .bag .bg-area b{flex:1;min-width:0;text-align:center;font-size:16px;font-weight:800;color:#3b2a20;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dlg .bag .bg-new{flex:none;font-size:14px;font-weight:800;color:#735a44;padding:0 2px}
#dlg .bag .bg-new.full{color:#c8352a}
#dlg .bag .bg-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--c,3),minmax(0,1fr));grid-auto-rows:56px;gap:8px;align-content:start}
#dlg .bag .bg-grid.seen{flex:none}
#dlg .bag .bg-t{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:4px;min-width:0;padding:6px 10px;background:#fffaf0;border:2px solid #e0c896;border-radius:6px;text-align:left;color:#3b2a20;overflow:hidden}
#dlg .bag .bg-t.r2{border-color:#8a5a36}
#dlg .bag .bg-t.r3{border:4px double #5b3a24;padding:4px 8px}
#dlg .bag .bg-t:hover{background:#f3e2bd}
#dlg .bag .bg-t b{display:block;max-width:100%;font-size:16px;font-weight:800;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dlg .bag .bg-t .bg-mk{position:absolute;top:3px;right:4px;line-height:0}
#dlg .bag .bg-t .bg-star{position:absolute;top:3px;right:4px;line-height:0}
#dlg .bag .bg-t .bg-mk+.bg-star{right:20px}
#dlg .bag .bg-t.rs{animation:bgsway 2.4s ease-in-out infinite}
@keyframes bgsway{0%,100%{transform:translateX(0)}50%{transform:translateX(1px)}}
#dlg .bag .bg-lv{display:flex;align-items:center;gap:6px;width:100%;font-size:11px;font-weight:800;letter-spacing:.04em;color:#8a6e55}
#dlg .bag .bg-xp{flex:1;height:6px;min-width:20px;background:#f3e2bd;border:1px solid #e0c896;border-radius:3px;overflow:hidden}
#dlg .bag .bg-xp i{display:block;height:100%;background:#3a7fd5}
#dlg .bag .bg-xp.bg-xpl{flex:0 1 120px;height:8px}
#dlg .bag .bg-t.more{border:2px dashed #c9b28a;background:none}
#dlg .bag .bg-t.seen{border:2px dashed #c9b28a;background:none;height:56px}
#dlg .bag .bg-t.seen .bg-lv{text-transform:none;letter-spacing:0;font-size:14px;font-weight:500;color:#735a44;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
#dlg .bag .bg-empty{margin:auto;max-width:320px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px}
#dlg .bag .bg-empty b{font-size:16px;font-weight:800;color:#3b2a20;line-height:1.3}
#dlg .bag .bg-empty small,#dlg .bag .bg-moreh small{font-size:14px;font-weight:500;color:#735a44;line-height:1.3}
#dlg .bag .bg-moreh{display:flex;flex-direction:column;gap:4px;margin:2px 0 10px}
#dlg .bag .bg-moreh b{font-size:16px;font-weight:800;color:#3b2a20;line-height:1.3}
#dlg .bag .bg-micro{margin:8px 0 4px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#8a6e55}
#dlg .bag .bg-wc{padding:8px 12px;background:#f3e2bd;border:2px solid #e0c896;border-radius:8px}
#dlg .bag .bg-wc.r2{border-color:#8a5a36}#dlg .bag .bg-wc.r3{border:4px double #5b3a24}
#dlg .bag .bg-wtop{display:flex;align-items:center;gap:8px}
#dlg .bag .bg-w{flex:1;font-size:32px;font-weight:800;color:#3b2a20;line-height:1.1}
#dlg .bag .bg-meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 10px;font-size:14px;font-weight:500;color:#735a44}
#dlg .bag .bg-bon{display:inline-block;padding:0 6px;border-radius:4px;background:#d8efe9;color:#1f6f63;font-size:11px;font-weight:800;letter-spacing:.04em;vertical-align:1px}
#dlg .bag .bg-t.bo{box-shadow:inset 0 -3px 0 #4fb3a3}
#dlg .bag .bg-tag.bon{background:#d8efe9;color:#1f6f63}
#dlg .bag .bg-tag{display:inline-block;margin-left:4px;padding:1px 6px;border-radius:4px;background:#efe2c4;color:#8a6e55;font-style:normal;font-size:11px;font-weight:800;letter-spacing:.06em}
#dlg .bag .bg-lvrow{display:flex;align-items:center;gap:8px;margin-top:6px}
#dlg .bag .bg-lvrow>b{font-size:16px;font-weight:800;color:#3b2a20}
#dlg .bag .bg-due{margin-left:auto;font-size:14px;font-weight:500;color:#735a44;text-align:right}
#dlg .bag .bg-due.rs{color:#c8352a;font-weight:800}
#dlg .bag .bg-en{display:none}
#dlg .bag .en-on .bg-en,#dlg .bag .bg-ph.open .bg-en{display:block}
#dlg .bag .bg-due .bg-en{font-size:14px;font-weight:500;color:#735a44}
#dlg .bag .bg-forms{display:flex;flex-direction:column}
#dlg .bag .bg-fr{display:flex;align-items:center;gap:8px;width:100%;min-height:40px;padding:2px 0;border:0;border-bottom:1px dashed #e0c896;background:none;text-align:left;color:#3b2a20}
#dlg .bag .bg-fr:last-child{border-bottom:0}
#dlg .bag .bg-fr b{flex:none;min-width:84px;font-size:16px;font-weight:800}
#dlg .bag .bg-fr small{flex:1;min-width:0;font-size:14px;font-weight:500;color:#735a44;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dlg .bag .bg-fr .spk{width:34px;height:34px}
#dlg .bag .bg-fr.lock b{color:#b8a07c}
#dlg .bag .bg-mn{padding:10px 12px;background:#fffaf0;border:2px dashed #e0c896;border-radius:8px;font-size:16px;font-weight:600;color:#3b2a20;line-height:1.4}
#dlg .bag .bg-rows{display:flex;flex-direction:column;gap:4px}
#dlg .bag .bg-rows:not(.list){flex:1;min-height:0}
#dlg .bag .bg-ph{display:flex;align-items:center;gap:8px;min-height:50px;border-bottom:1px dashed #e0c896}
#dlg .bag .bg-ph:last-child{border-bottom:0}
#dlg .bag .bg-ph>button{flex:1 1 auto;width:100%;min-width:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-height:46px;padding:2px 4px;border:0;background:none;text-align:left;color:#3b2a20}
#dlg .bag .bg-ph b{font-size:16px;font-weight:800;line-height:1.2}
#dlg .bag .bg-ph small{font-size:14px;font-weight:500;color:#735a44;line-height:1.2}
#dlg .bag .bg-ph .spk{width:34px;height:34px}
#dlg .bag .bg-row{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:6px 10px;background:#f3e2bd;border:2px solid #e0c896;border-radius:8px;text-align:left;color:#3b2a20}
#dlg .bag button.bg-row:hover{border-color:#5b3a24}
#dlg .bag .bg-row>span:nth-child(2){flex:1;min-width:0}
#dlg .bag .bg-row b{display:block;font-size:16px;font-weight:800;line-height:1.2}
#dlg .bag .bg-row small{display:block;font-size:14px;font-weight:500;color:#735a44;line-height:1.25}
#dlg .bag .bg-row em{font-style:normal;font-size:14px;color:#c8442c}
#dlg .bag .bg-row.off{background:none}
#dlg .bag .bg-ic{flex:none;width:24px;display:flex;justify-content:center}
#dlg .bag .bg-ic canvas.pt{width:16px;height:20px;image-rendering:pixelated;border:0;background:none}
@media (min-width:900px){
  #dlg .bag .bg-pn small{display:block}
  #dlg .bag .bg-pn{max-width:none}
  #dlg .bag .bg-pk{width:40px}
  #dlg .bag .bg-chip small{display:inline}
  #dlg .bag .bg-dk{display:inline}
}
@media (max-width:370px){#dlg .bag .bg-pk{width:28px}#dlg .bag .bg-pk.on{padding:0 6px}}
#dlg .dbox.bag small{font-size:14px!important}
#dlg .dbox.bag .bg-pn small{font-size:11px!important}
@media (prefers-reduced-motion:reduce){#dlg .bag .bg-t.rs{animation:none}}
#hud .hcol{display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none}
#hud .hcol>*{pointer-events:auto}
#hud .hchips{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
#hud .hchip{display:inline-flex;white-space:nowrap;align-items:center;gap:6px;min-height:36px;padding:0 10px;background:var(--paper,#fdf3dc);color:#3b2a20;border:3px solid #5b3a24;border-radius:8px;box-shadow:0 3px 0 rgba(40,24,12,.35);font-family:var(--px);font-size:14px;font-weight:800}
#hud .hchip.full{border-color:#c8352a;color:#c8352a}
#hud .hchip.pulse{animation:hpulse .5s ease-out 2}
@keyframes hpulse{50%{transform:scale(1.08)}}
#hud .hb button.satchel{display:inline-grid;place-items:center;min-width:46px;padding:0 8px}
#dlg .bag .bg-row.gl{min-height:56px}
#dlg .bag .bg-row.gl.ready{border-color:#d99a1e;background:#fff3cf}
#dlg .bag .bg-row.gl.got b{color:#735a44}
#dlg .bag .gl-bar{display:block;height:6px;margin-top:4px;background:#fffaf0;border:1px solid #e0c896;border-radius:3px;overflow:hidden}
#dlg .bag .gl-bar i{display:block;height:100%;background:#3a7fd5}
#dlg .bag .gl-title{flex:none;display:flex;align-items:center;gap:6px;margin:0 0 8px;font-size:14px;font-weight:500;color:#735a44}
#dlg .bag .gl-title b{color:#3b2a20;font-weight:800}
#dlg .bag .gl-title small{display:none}
@media (min-width:900px){#dlg .bag .gl-title small{display:inline}}
.wxpf{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:12;pointer-events:none;padding:4px 12px;background:var(--paper,#fdf3dc);color:#3b2a20;border:3px solid #5b3a24;border-radius:8px;box-shadow:0 3px 0 rgba(40,24,12,.35);font-family:var(--px);font-size:14px;font-weight:800;white-space:nowrap;animation:wxpf 1.4s ease-out forwards}
.wxpf b{font-weight:800}
.wxpf.up{border-color:#3a7fd5;color:#1f4f8f;font-size:16px;animation-duration:2.2s}
@keyframes wxpf{0%{opacity:0;transform:translate(-50%,8px)}15%{opacity:1;transform:translate(-50%,0)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px)}}
@media (prefers-reduced-motion:reduce){.wxpf{animation:none}}
`;
  document.head.append(st);
})();
