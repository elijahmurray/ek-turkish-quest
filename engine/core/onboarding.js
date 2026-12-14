/* ================= onboarding: a real opening, and tips the first time things happen (the letter and the logo: games/<id>/branding/) ================= */
function dlgIntro(D) {
  const p = D.page || 0;
  if (p === 0) return `<div class="plate solo">Bir mektup · A letter</div><div class="letter"><div class="ll lh"><span>Türkçe</span><small>English</small></div>${LETTER.map(([tr, en], i) => `<div class="ll ${i === LETTER.length - 1 ? 'sig' : ''}"><span class="trl">${esc(tr)}</span><small>${esc(en)}</small></div>`).join('')}</div><div class="row end">${spk(LETTER.map(l => l[0]).join(' '))}<button class="btn co" data-act="g-ipage">Devam ▶</button></div>`;
  if (p === 1) return `<div class="plate solo">Nazar boncuğu</div><div class="nzrow">${NAZAR}<p class="story" style="margin:0">The blue glass “evil eye” bead you see all over Turkey — on doors, cars, even babies’ clothes. It wards off <i>nazar</i>, the envious look that brings bad luck.</p></div><p class="story">Nermin’s is different. It <b>glows when Turkish words are near</b>… and it lets you understand cats.</p><div class="row end"><button class="btn co" data-act="g-ipage">Devam ▶</button></div>`;
  return `<div class="plate solo">Çamlıköy</div><p class="story"><span class="trl">Hoş geldin!</span> You step off the dolmuş in the village where Nermin grew up. The air smells of olives and the sea. Somebody here must remember her.</p><div class="row end"><button class="btn co" data-act="g-intro">Hadi gidelim ▶</button></div>`;
}

/* tips: shown once, the first time each thing matters */
const TIPS = {
  move: ['Yürü', 'Tap the ground to walk, tap a person to talk.'],
  talk: ['Konuş', 'Answer in your own Turkish. Tap any word to see what it means.'],
  pouch: ['Kelimelerim', 'Words hide in tall grass, rocks, pots and bushes.'],
  grass: ['Uzun otlar', 'Walk through tall grass — words jump out.'],
  sparkle: ['Parıltı', 'Something sparkles! Tap it to search (1 energy).'],
  catch: ['Yeni', 'New words take a slot in your bag. Practise them (Çalış) to calm them.'],
  energy: ['Enerji', 'Low energy. Tea or börek restores it; it refills every morning.'],
  restless: ['Seni özledi', 'Your words missed you — calm one for +XP. They don’t take a slot in your bag.'],
  menu: ['Çanta', 'The satchel is your bag: your words, Nermin’s book, stones, journal.'],
};
/* a queued tip whose moment has passed is dropped, never shown late (the queue fills while a dialog is open):
   TIP_STALE[id]() true = what it would tell you is already done. Other files add their own (opening.js: first). */
const TIP_STALE = {
  move: () => !!(game().tips || {}).move,
  pouch: () => Object.keys(game().words || {}).length >= 3,
  grass: () => Object.keys(game().words || {}).length >= 3,
  energy: () => (game().en || 0) > 2,
  restless: () => !restlessWords().length,
  catch: () => !pouchWords().length,
};
const tipStale = id => { try { return !!(TIP_STALE[id] && TIP_STALE[id]()); } catch (e) { return false; } };
let TIPQ = [], TIPT = null;
function tip(id) {
  const g = game(); g.tips = g.tips || {}; if (g.tips[id] || TIPQ.includes(id)) return;
  TIPQ.push(id); showTipNext();
}
function showTipNext() {
  const el = $('#tip'); if (!el || !el.hidden || !TIPQ.length) return;
  const g = game(); g.tips = g.tips || {};
  while (TIPQ.length && (g.tips[TIPQ[0]] || tipStale(TIPQ[0]))) { g.tips[TIPQ[0]] = 1; TIPQ.shift(); } /* stale: drop it, for good */
  if (!TIPQ.length) return;
  TIPQ = TIPQ.slice(-2); /* a backlog is old news: keep only the latest two */
  const id = TIPQ[0], t = TIPS[id]; if (!t) { TIPQ.shift(); return showTipNext(); }
  sfx('pop');
  el.innerHTML = `${NAZAR}<p><b>${esc(t[0])}.</b> ${esc(t[1])}</p><button data-act="g-tipok">Tamam</button>`;
  el.hidden = false; el.dataset.id = id; layoutTip();
}
function tipOk() {
  const el = $('#tip'); if (!el) return; const id = el.dataset.id; el.hidden = true; layoutTip();
  const g = game(); g.tips = g.tips || {}; if (id) g.tips[id] = 1; persistGame();
  TIPQ = TIPQ.filter(x => x !== id);
  if (id === 'catch') tip('menu');
  clearTimeout(TIPT); TIPT = setTimeout(showTipNext, 2500); /* a breath between tips, never a stack */
}

/* importing what you already know, as a game dialog */
const IMPSRC = {
  duo: ['Duolingo', 'On a computer: duolingo.com → Practice → Words. Scroll to the bottom so every word loads, then select the whole list, copy it, and paste it here.'],
  anki: ['Anki', 'In Anki: File → Export → “Notes in Plain Text”. Open the file, copy everything, and paste it here.'],
  list: ['Any list', 'One word or phrase per line. English after a dash or comma is optional: “ev — house”.'],
};
function dlgImport(D) {
  const r = IMP.res;
  if (r) return `<div class="plate solo">Bildiğin kelimeler</div><div class="qdone"><p class="qd-t">Geldi · Imported</p><b class="qd-n">${esc(r.head)}</b><p class="note" style="margin:4px 0 0">${esc(r.sub)}</p>${r.next ? `<p class="note" style="margin:6px 0 0"><b>Sıradaki: ${esc(r.next.map(x => x[0]).join(', '))}</b> · Next up: ${esc(r.next.map(x => x[1]).join(', '))}</p>` : ''}${r.summary ? `<p class="note" style="margin:6px 0 0">${esc(r.summary)}</p>` : ''}</div><div class="row end"><button class="btn co" data-act="g-impdone">Devam ▶</button></div>`;
  if (!D.src) return `<div class="dh"><div class="plate">Bildiğin kelimeler<small>Words you already know become light reviews, not lessons.</small></div><button class="x" data-act="g-impdone" aria-label="Close">×</button></div>
    <div class="chs">${Object.entries(IMPSRC).map(([k, v]) => `<button class="ch" data-act="g-impsrc" data-v="${k}"><b>${esc(v[0])}</b><small>${k === 'duo' ? 'Your Duolingo word list' : k === 'anki' ? 'An Anki deck export' : 'Paste any list of Turkish words'}</small></button>`).join('')}</div>`;
  return `<div class="dh"><div class="plate">${esc(IMPSRC[D.src][0])}<small>${esc(IMPSRC[D.src][1])}</small></div><button class="x" data-act="g-impdone" aria-label="Close">×</button></div>
    <textarea id="impText" class="imptx" placeholder="ev — house&#10;kitap&#10;gitmek, to go">${esc(IMP.text)}</textarea>
    <div class="row end"><button class="btn alt" data-act="g-impback">Geri</button><button class="btn co" data-act="g-import-go" ${IMP.busy ? 'disabled' : ''}>${IMP.busy ? 'Reading your list…' : 'Import ▶'}</button></div>`;
}

function layoutTip() {
  const el = $('#tip'), wrap = $('#gwrap'); if (!el || !wrap) return;
  const on = !el.hidden && !DLG;
  el.classList.toggle('behind', !!DLG);
  wrap.classList.toggle('tipping', on);
}
