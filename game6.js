/* ================= onboarding: a real opening, and tips the first time things happen ================= */
const LETTER = [
  ['Sevgili torunum,', 'My dear grandchild,'],
  ['Ben Çamlıköy’de doğdum. Orada bir kitap yazdım: Kelimeler Kitabı.', 'I was born in Çamlıköy. There I wrote a book: the Book of Words.'],
  ['Bir gün büyük bir fırtına çıktı. Kitabın sayfaları uçtu, kelimeler her yere dağıldı.', 'One day a great storm came. The pages flew away, and the words scattered everywhere.'],
  ['Sana nazar boncuğumu bırakıyorum. Kelimeleri bulmana yardım edecek.', 'I’m leaving you my nazar bead. It will help you find the words.'],
  ['Çamlıköy’e git. Kelimelerimi bul.', 'Go to Çamlıköy. Find my words.'],
  ['Seni seven babaannen, Nermin', 'With love, your grandmother, Nermin'],
];
const NAZAR = `<svg class="nazar" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#1f4fa8"/><circle cx="20" cy="20" r="13.5" fill="#fff"/><circle cx="20" cy="20" r="9" fill="#7cc4ff"/><circle cx="20" cy="20" r="4.6" fill="#111"/><circle cx="16" cy="15" r="2.4" fill="#fff" opacity=".85"/></svg>`;
function dlgIntro(D) {
  const p = D.page || 0;
  if (p === 0) return `<div class="plate solo">Bir mektup · A letter</div><div class="letter"><div class="ll lh"><span>Türkçe</span><small>English</small></div>${LETTER.map(([tr, en], i) => `<div class="ll ${i === LETTER.length - 1 ? 'sig' : ''}"><span class="trl">${esc(tr)}</span><small>${esc(en)}</small></div>`).join('')}</div><div class="row end">${spk(LETTER.map(l => l[0]).join(' '))}<button class="btn co" data-act="g-ipage">Devam ▶</button></div>`;
  if (p === 1) return `<div class="plate solo">Nazar boncuğu</div><div class="nzrow">${NAZAR}<p class="story" style="margin:0">The blue glass “evil eye” bead you see all over Turkey — on doors, cars, even babies’ clothes. It wards off <i>nazar</i>, the envious look that brings bad luck.</p></div><p class="story">Nermin’s is different. It <b>glows when Turkish words are near</b>… and it lets you understand cats.</p><div class="row end"><button class="btn co" data-act="g-ipage">Devam ▶</button></div>`;
  return `<div class="plate solo">Çamlıköy</div><p class="story"><span class="trl">Hoş geldin!</span> You step off the dolmuş in the village where Nermin grew up. The air smells of olives and the sea. Somebody here must remember her.</p><div class="row end"><button class="btn alt" data-act="g-import">I already know words</button><button class="btn co" data-act="g-intro">Hadi gidelim ▶</button></div>`;
}

/* tips: shown once, the first time each thing matters */
const TIPS = {
  move: ['Yürü', 'Tap the ground to walk, tap a person to talk.'],
  talk: ['Konuş', 'Answer in your own Turkish. Tap any word to see what it means.'],
  pouch: ['Kese', 'Words hide in tall grass, rocks, pots and bushes.'],
  grass: ['Uzun otlar', 'Walk through tall grass — words jump out.'],
  sparkle: ['Parıltı', 'Something sparkles! Tap it to search (1 energy).'],
  catch: ['Yabani', 'New words are wild. Answer them again later to calm them.'],
  energy: ['Enerji', 'Low energy. Tea or börek restores it; it refills every morning.'],
  restless: ['Huzursuz', 'This word is due for review. Calm it to free your pouch.'],
  menu: ['Çanta', '☰ is your bag: words, grammar book, stones, journal.'],
};
let TIPQ = [], TIPT = null;
function tip(id) {
  const g = game(); g.tips = g.tips || {}; if (g.tips[id] || TIPQ.includes(id)) return;
  TIPQ.push(id); showTipNext();
}
function showTipNext() {
  const el = $('#tip'); if (!el || !el.hidden || !TIPQ.length) return;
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
  setTimeout(showTipNext, 400);
}

/* importing what you already know, as a game dialog */
const IMPSRC = {
  duo: ['Duolingo', 'On a computer: duolingo.com → Practice → Words. Scroll to the bottom so every word loads, then select the whole list, copy it, and paste it here.'],
  anki: ['Anki', 'In Anki: File → Export → “Notes in Plain Text”. Open the file, copy everything, and paste it here.'],
  list: ['Any list', 'One word or phrase per line. English after a dash or comma is optional: “ev — house”.'],
};
function dlgImport(D) {
  const r = IMP.res;
  if (r) return `<div class="plate solo">Bildiğin kelimeler</div><div class="qdone"><p class="qd-t">Imported</p><b class="qd-n">${esc(r.head)}</b><p class="note" style="margin:4px 0 0">${esc(r.sub)}</p>${r.summary ? `<p class="note" style="margin:6px 0 0">${esc(r.summary)}</p>` : ''}</div><div class="row end"><button class="btn co" data-act="g-impdone">Devam ▶</button></div>`;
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
