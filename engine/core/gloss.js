/* ================= tap any Turkish word for English ================= */
const FW = { ve: 'and', ama: 'but', fakat: 'but', veya: 'or', ya: 'or / well', bir: 'a, one', çok: 'very, a lot', bu: 'this', şu: 'that', o: 'he, she, it, that', ben: 'I', sen: 'you', biz: 'we', siz: 'you (plural/polite)', onlar: 'they',
  de: 'too, also', da: 'too, also', mi: '(question)', mı: '(question)', mu: '(question)', mü: '(question)', ne: 'what', nasıl: 'how', neden: 'why', niye: 'why', nerede: 'where', nereye: 'where to', kim: 'who', kaç: 'how many', hangi: 'which',
  için: 'for', gibi: 'like', kadar: 'as much as, until', ile: 'with', daha: 'more, yet', en: 'most', var: 'there is, have', yok: 'there isn’t, don’t have', evet: 'yes', hayır: 'no', tamam: 'okay', lütfen: 'please', teşekkürler: 'thanks',
  sonra: 'after, later', önce: 'before, first', şimdi: 'now', bugün: 'today', yarın: 'tomorrow', dün: 'yesterday', burada: 'here', orada: 'there', hep: 'always', her: 'every', hiç: 'never, at all', sadece: 'only', değil: 'not', bence: 'in my opinion', sence: 'in your opinion',
  çünkü: 'because', belki: 'maybe', biraz: 'a little', hemen: 'right away', tabii: 'of course', aynen: 'exactly', peki: 'okay, so', hadi: 'come on', abi: 'bro (older brother)', canım: 'my dear', evladım: 'my child (warm)', kardeşim: 'brother, mate', merhaba: 'hello', selam: 'hi',
  günaydın: 'good morning', iyi: 'good', güzel: 'nice, beautiful', büyük: 'big', küçük: 'small', yeni: 'new', eski: 'old', sabah: 'morning', akşam: 'evening', gece: 'night', saat: 'hour, o’clock, clock', gün: 'day', yıl: 'year', şey: 'thing', zaman: 'time', çay: 'tea', buyurun: 'here you go, go ahead', vay: 'wow' };
let GL = {}; try { GL = JSON.parse(localStorage.getItem(PACK.storage + '.gloss') || '{}') || {}; } catch (e) { GL = {}; }
const glSave = () => { try { const k = Object.keys(GL); if (k.length > 3000) k.slice(0, k.length - 3000).forEach(x => delete GL[x]); localStorage.setItem(PACK.storage + '.gloss', JSON.stringify(GL)); } catch (e) {} };
let DICT0 = null;
function dict0() {
  if (DICT0) return DICT0; DICT0 = {};
  for (const r of E.ROOTS) DICT0[E.lc(r.w)] = { en: r.kind === 'verb' ? 'to ' + r.en : r.en, root: r.w, soft: r.soft };
  if (typeof WORDS !== 'undefined') for (const w of WORDS) DICT0[E.lc(w.tr)] = DICT0[E.lc(w.tr)] || { en: w.en, root: w.tr, soft: w.soft };
  for (const [k, v] of Object.entries(FW)) DICT0[k] = { en: v, root: k };
  return DICT0;
}
const SOFTB = { b: 'p', c: 'ç', d: 't', ğ: 'k' };
function localGloss(w) {
  const lw = E.lc(w.replace(/[’'].*$/, '')), d = dict0();
  if (d[lw]) return { en: d[lw].en, root: d[lw].root, exact: 1 };
  for (let n = lw.length - 1; n >= 2; n--) {
    const stem = lw.slice(0, n), alt = SOFTB[stem.slice(-1)] ? stem.slice(0, -1) + SOFTB[stem.slice(-1)] : null;
    const hit = d[stem] || (alt && d[alt]);
    if (hit && (n >= 3 || lw.length <= 5)) return { en: hit.en, root: hit.root, rest: lw.slice(n) };
  }
  return null;
}
const TW_SEL = '.trl, .tr, .cw, .evo b, .story-tr';
const WRX = /[\p{L}\p{M}]+(?:[’'][\p{L}\p{M}]+)?/gu;
function glossify(root) {
  root.querySelectorAll(TW_SEL).forEach(el => {
    if (el.dataset.g || el.closest('button, a, summary, input, textarea, [contenteditable], .tiles')) return;
    el.dataset.g = '1';
    const text = el.textContent, words = [...text.matchAll(WRX)];
    const at = off => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, acc = 0; while ((n = w.nextNode())) { const L = n.nodeValue.length; if (off <= acc + L) return [n, off - acc]; acc += L; } return null; };
    for (let k = words.length - 1; k >= 0; k--) {
      const m = words[k], a = at(m.index), b = at(m.index + m[0].length); if (!a || !b) continue;
      const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]);
      const sp = document.createElement('span'); sp.className = 'tw'; sp.append(r.extractContents()); r.insertNode(sp);
    }
    el.querySelectorAll('*:empty:not(br)').forEach(x => { if (!x.classList.contains('tw')) x.remove(); });
  });
}
let GLO = null;
new MutationObserver(() => { cancelAnimationFrame(GLO); GLO = requestAnimationFrame(() => { glossify(document.body); preScan(); }); }).observe(document.body, { childList: true, subtree: true });
/* look up every word of a line in the background as soon as someone says it, so a tap is instant */
const PRE = {}; let PREQ = [], PRET = null, PREOFF = 0;
/* after a 429 or any failure, stop prefetching for 5 minutes so it doesn't eat the AI budget (a tap still looks a word up) */
const preOff = () => Date.now() < PREOFF;
function preScan() {
  if (!SAMPLE || preOff()) return;
  document.querySelectorAll('#dlg .trl, #dlg .story-tr, #sheet .trl').forEach(el => {
    if (el.dataset.pf || el.closest('button')) return;
    const sent = el.textContent.trim(); if (!sent) return; el.dataset.pf = '1';
    const words = [...sent.matchAll(WRX)].map(m => m[0]).filter(w => { const k = E.lc(w), l = localGloss(w); return !GL[k] && !PRE[k] && !(l && l.exact) && w.length > 1; });
    if (words.length) PREQ.push({ sent, words });
  });
  if (PREQ.length && !PRET) PRET = setTimeout(preRun, 250);
}
function preRun() {
  PRET = null; if (preOff()) { PREQ = []; return; } const batch = PREQ.splice(0, 6); if (!batch.length) return;
  const seen = new Set(), items = [];
  for (const b of batch) for (const w of b.words) { const k = E.lc(w); if (seen.has(k) || items.length >= 32) continue; seen.add(k); items.push({ w, k, sent: b.sent }); }
  if (!items.length) return;
  let res;
  const job = askJSON(`An English speaker learning Turkish is reading these Turkish lines:\n${batch.map(b => '- ' + b.sent).join('\n')}\nFor each word form below, explain it as used in its line. Reply with JSON only: {"words": {"<word exactly as listed>": {"en": "its meaning here, 1–6 English words", "root": "dictionary form", "root_en": "dictionary meaning", "parts": [{"m": "piece exactly as spelled", "g": "1–3 word gloss, e.g. house, plural, my, in"}], "note": "one short tip only if idiomatic or tricky, else empty"}}}\nThe parts of each word must join back into the word (ignore an apostrophe); one part when there are no suffixes.\nWords: ${items.map(i => i.w).join(', ')}`, 'quick')
    .then(v => {
      const out = (v && v.words) || {}, lower = {}; for (const [k, g] of Object.entries(out)) lower[E.lc(k)] = g;
      for (const i of items) { const g = lower[i.k]; if (g && str(g.en)) GL[i.k] = { en: str(g.en), root: str(g.root), root_en: str(g.root_en), parts: (Array.isArray(g.parts) ? g.parts : []).map(p => ({ m: str(p && p.m), g: str(p && p.g) })).filter(p => p.m), note: str(g.note) }; }
      glSave();
    })
    .finally(() => { items.forEach(i => { delete PRE[i.k]; }); if (PREQ.length) PRET = setTimeout(preRun, 150); });
  items.forEach(i => { PRE[i.k] = job; });
  job.catch(() => { PREOFF = Date.now() + 5 * 60e3; PREQ = []; });
}
function closeGloss() { const b = $('#gloss'); if (b) { b.hidden = true; delete b.dataset.side; } GLM = null; document.querySelectorAll('.tw.on').forEach(x => x.classList.remove('on')); }
async function openGloss(sp) {
  closeGloss(); sp.classList.add('on');
  if (DLG && !sp.dataset.counted) { sp.dataset.counted = 1; adapt(-.3); }
  const word = sp.textContent, host = sp.closest(TW_SEL), sent = (host ? host.textContent : word).trim(), key = E.lc(word);
  let b = $('#gloss'); if (!b) { b = document.createElement('div'); b.id = 'gloss'; b.setAttribute('role', 'dialog'); document.body.append(b); }
  const place = () => {
    const r = sp.getBoundingClientRect(), bw = Math.min(300, window.innerWidth - 24);
    b.style.width = bw + 'px'; b.style.left = Math.max(12, Math.min(window.innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)) + 'px';
    const vh = window.innerHeight, below = vh - r.bottom - 20, above = r.top - 20;
    b.style.maxHeight = 'none'; const h = b.scrollHeight;
    let side = b.dataset.side; if (!side || h > (side === 'down' ? below : above)) side = h <= below ? 'down' : h <= above ? 'up' : below >= above ? 'down' : 'up';
    b.dataset.side = side; b.style.maxHeight = Math.max(110, side === 'down' ? below : above) + 'px'; b.style.overflowY = 'auto';
    if (b.dataset.side === 'up') { b.style.top = 'auto'; b.style.bottom = (window.innerHeight - r.top + 8) + 'px'; } else { b.style.bottom = 'auto'; b.style.top = (r.bottom + 8) + 'px'; }
  };
  const draw = (g, busy) => {
    const parts = g && Array.isArray(g.parts) && g.parts.length > 1 ? `<div class="gparts">${g.parts.map(p => `<span><b>${esc(p.m)}</b><small>${esc(p.g)}</small></span>`).join('<i>+</i>')}</div>` : g && g.rest ? `<div class="gparts"><span><b>${esc(g.root)}</b><small>${esc(g.en)}</small></span><i>+</i><span><b>-${esc(g.rest)}</b><small>ending</small></span></div>` : '';
    const saved = !!S.cards['w:' + hash(word)];
    b.innerHTML = `<div class="row" style="flex-wrap:nowrap;gap:8px"><b class="gw">${esc(word)}</b>${spk(word)}<button class="x" data-act="gloss-close" aria-label="Close">×</button></div>
      ${g ? `<p class="ge">${esc(g.en)}</p>${g.root && E.lc(g.root) !== key ? `<p class="note" style="margin:0">from <b>${esc(g.root)}</b>${g.root_en ? ` — ${esc(g.root_en)}` : ''}</p>` : ''}${parts}${g.note ? `<p class="note" style="margin:6px 0 0">${esc(g.note)}</p>` : ''}${g.guess && busy ? '<p class="note" style="margin:4px 0 0">Looking it up…</p>' : ''}`
        : busy ? '<p class="note">Looking it up…</p>' : '<p class="note">No entry for this one yet.</p>'}
      ${g ? `<div class="row" style="margin-top:8px">${g.more ? '<button class="btn sm line" data-act="gloss-more">In this sentence ▸</button>' : ''}<button class="btn sm ${saved ? 'line' : ''}" data-act="gloss-save" data-w="${esc(word)}" data-en="${esc(g.en)}" ${saved ? 'disabled' : ''}>${saved ? 'Saved' : 'Save'}</button></div>` : ''}`;
    b.hidden = false; place();
  };
  if (GL[key]) { draw(GL[key]); return; }
  const lg = localGloss(word);
  if (PRE[key]) { draw(lg ? { ...lg, guess: 1 } : null, true); try { await PRE[key]; } catch (e) {} if (!sp.classList.contains('on')) return; if (GL[key]) { draw(GL[key]); return; } }
  if (lg && SAMPLE) { b.dataset.more = '1'; draw({ ...lg, guess: 1, more: 1 }); GLM = () => fetchGloss(); return; }
  draw(lg ? { ...lg, guess: 1 } : null, !!SAMPLE);
  if (!SAMPLE) return;
  fetchGloss();
  async function fetchGloss() {
  draw(lg ? { ...lg, guess: 1 } : null, true);
  try {
    const v = await askJSON(`An English speaker learning Turkish tapped the word "${word}" in this Turkish sentence: "${sent}"\nExplain that word form in context. Reply with JSON only: {"en": "its meaning here, 1–6 English words", "root": "dictionary form", "root_en": "dictionary meaning", "parts": [{"m": "piece exactly as spelled in the word", "g": "1–3 word gloss, e.g. house, plural, my, in"}], "note": "one short tip only if it’s idiomatic or tricky, else empty"}\nThe parts must join back into "${word}" (ignore an apostrophe). Use a single part when there are no suffixes.`, 'quick');
    const g = { en: str(v.en), root: str(v.root), root_en: str(v.root_en), parts: (Array.isArray(v.parts) ? v.parts : []).map(p => ({ m: str(p && p.m), g: str(p && p.g) })).filter(p => p.m), note: str(v.note) };
    if (g.en) { GL[key] = g; glSave(); }
    if (sp.classList.contains('on')) draw(g.en ? g : lg && { ...lg, guess: 1 });
  } catch (e) { if (sp.classList.contains('on')) draw(lg ? { ...lg, guess: 1 } : null); }
  }
}
let GLM = null;
document.addEventListener('click', e => {
  const sp = e.target.closest && e.target.closest('.tw');
  if (sp) { e.preventDefault(); e.stopPropagation(); openGloss(sp); return; }
  const gb = e.target.closest && e.target.closest('#gloss');
  if (gb) {
    const a = e.target.closest('[data-act]');
    if (a && a.dataset.act === 'gloss-close') { e.stopPropagation(); closeGloss(); }
    else if (a && a.dataset.act === 'gloss-more') { e.stopPropagation(); if (GLM) GLM(); }
    else if (a && a.dataset.act === 'gloss-save') { e.stopPropagation(); if (addCustom('w:' + hash(a.dataset.w), 'word', { kind: 'sent', tr: a.dataset.w, en: a.dataset.en })) { toast(`Saved “${a.dataset.w}” to your drills`); } a.disabled = true; a.textContent = 'In your drills'; a.classList.add('line'); }
    return;
  }
  closeGloss();
}, true);
window.addEventListener('scroll', closeGloss, true);
