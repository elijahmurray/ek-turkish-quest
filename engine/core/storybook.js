/* ================= storybook: flip through every dialog and card type for QA (Ayarlar → UI storybook, or the ` key) ================= */
const SBK_W = () => WDX.deniz || WORDS[0];
function sbkTeach(n, who, tr, en, k, total) {
  return `<div class="teach"><p class="tl">${esc(n.name)} leans in</p>${line(`${dat(who.name)} şunu söyle:`, `Say this to ${who.name}:`, false)}<div class="tcard"><b class="trl">${esc(tr)}</b><small>${esc(en)}</small>${spk(tr.replace(/___/g, ''))}</div><p class="tn">${k} of ${total} pieces · ask around for the rest</p></div>`;
}
function sbkTrain(extra) {
  return Object.assign({ kind: 'train', ids: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], i: 2, right: 2, streak: 2, best: 2, xp: 8, calmed: 0, again: [], phase: 'ask', id: 'z:deniz', u: { tr: 'deniz', en: 'sea' }, mode: 'type' }, extra);
}
const SBK_SAID = [{ who: 'npc', tr: 'Günaydın! Buyurun, ne istersiniz?', en: 'Good morning! What would you like?' }, { who: 'me', tr: 'Ne kadar bu ekmek?', score: 2, xp: 5, fix: { better: 'Bu ekmek ne kadar?', note: 'Put “bu ekmek” first — the thing comes before the question.' } }, { who: 'npc', tr: 'Tanesi on lira.', en: 'Ten lira each.' }];
/* Ayşe's first talk (game18.js) in a given state; the real dialog object, so the chips and the fill-in render as in play */
function sbkHello(extra, more) {
  const q = QMAP.q1, D = { kind: 'quest', n: NPC.ayse, q, msgs: [{ who: 'npc', tr: q._open ? q._open[0] : q.open[0], en: q._open ? q._open[1] : q.open[1] }, ...(more || [])], opts: [fillChip('who')], ideas: 1, enT: 1, draft: '', hello: { stage: 'who' } };
  return Object.assign(D, extra);
}
const SBK = [
  ['Intro · the letter', () => ({ kind: 'intro', page: 0 })],
  ['Intro · the nazar', () => ({ kind: 'intro', page: 1 })],
  ['Intro · arrival', () => ({ kind: 'intro', page: 2 })],
  ['Start · who are you', () => ({ kind: 'who' })],
  ['First meeting · not Ayşe: “go see her”', () => ({ kind: 'teach', n: NPC.mehmet, t: { point: 1, line: fillDeep(vline(NPC.mehmet, 'meet', MEET_HI)), to: 'ayse' }, then: 'close' })],
  ['First talk · Ayşe: Adın ne? Nerelisin?', () => sbkHello({})],
  ['First talk · fill in the blanks', () => sbkHello({ fill: 'who', hfFocus: 1, hf: { name: 'Elif', from: 'Berlin' } })],
  ['First talk · fill in: exonym', () => sbkHello({ fill: 'who', hfFocus: 1, hf: { name: '', from: 'London' } })],
  ['First talk · “Elif, değil mi?”', () => sbkHello({ hello: { stage: 'confirm', name: 'Elif', from: 'Berlin' } }, [{ who: 'me', tr: 'ben elif berlinliyim', score: 2, xp: 5, ok: 'Understood — that works.' }, { who: 'npc', tr: 'Elif, değil mi?', en: 'Elif, is that right?' }])],
  ['First talk · English answer', () => sbkHello({ opts: [{ tr: 'Benim adım John. Ohio’dan geliyorum.', en: 'My name is John. I’m from Ohio.' }] }, [{ who: 'me', tr: 'My name is John, I am from Ohio', score: 1, xp: 2, fix: { better: 'Benim adım John. Ohio’dan geliyorum.', note: 'Here it is in Turkish: tap it below to say it.' } }, { who: 'npc', tr: 'John! Ne güzel isim. Hadi, bir de Türkçe söyle!', en: 'John! What a lovely name. Come on, now say it in Turkish!' }])],
  ['First talk · kızım or oğlum?', () => sbkHello({ hello: { stage: 'gender' } }, [{ who: 'me', tr: 'Benim adım Elif. Berlin’den geliyorum.', score: 2, xp: 5, ok: 'Right — that’s exactly how you say it.' }, { who: 'npc', tr: 'Elif! Ne güzel isim. Berlin’den mi geldin? Hoş geldin! Sana “kızım” mı diyeyim, “oğlum” mu?', en: 'Elif! What a lovely name. All the way from Berlin? Welcome! Should I call you “kızım” (my girl) or “oğlum” (my boy)?' }])],
  ['First talk · Türkçen nasıl?', () => sbkHello({ hello: { stage: 'level' } }, [{ who: 'me', tr: 'Bana “kızım” de.', chip: 1 }, { who: 'npc', tr: 'Tamam, kızım! Peki, Türkçen nasıl?', en: 'All right, dear girl! So, how’s your Turkish?' }])],
  ['Your name · askName()', () => ({ kind: 'name' })],
  ['Start · how much Turkish', () => ({ kind: 'start' })],
  ['Start · career', () => ({ kind: 'career' })],
  ['Story · narration', () => ({ kind: 'cut', b: STORY.find(s => s.id === 'nhouse') || STORY[0], i: 0 })],
  ['Person · menu (Hasan)', () => ({ kind: 'menu', n: NPC.hasan, helpH: '' })],
  ['Person · menu with a nudge', () => ({ kind: 'menu', n: NPC.huseyin, helpH: `<p class="nudge">Ayşe Teyze seni bekliyor. <span>Ayşe Teyze is waiting for you — ${esc(NPC.ayse.where)}.</span></p>` })],
  ['Person · teaches you a piece', () => ({ kind: 'teach', n: NPC.mehmet, t: { tr: 'Benim adım ___.', en: 'My name is ___.', who: 'Ayşe Teyze', k: 2, total: 3 }, then: 'menu' })],
  ['Quick reaction · ask', () => ({ kind: 'enc', n: NPC.mehmet, order: [0, 1, 2] })],
  ['Quick reaction · result', () => ({ kind: 'enc', n: NPC.mehmet, order: [0, 1, 2], pick: ENC.mehmet[2][1], helpH: '' })],
  ['Conversation · first chat (Ayşe)', () => ({ kind: 'quest', n: NPC.ayse, q: QMAP.q1, msgs: [{ who: 'npc', tr: QMAP.q1.open[0], en: QMAP.q1.open[1] }], opts: QMAP.q1.opts.map(o => ({ tr: o[0], en: o[1] })), ideas: 1, draft: '' })],
  ['Conversation · help (an English answer)', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, msgs: [SBK_SAID[0], { who: 'me', tr: 'two breads please', score: 1, xp: 2, fix: { better: 'İki ekmek, lütfen.', note: 'Try it in Turkish — he’s listening.' } }, (h => ({ who: 'npc', tr: h[0], en: h[1] }))(helpLine(NPC.mehmet, ['İki ekmek, lütfen.', 'Two loaves, please.']))], opts: [{ tr: 'İki ekmek, lütfen.', en: 'Two loaves, please.' }, { tr: 'Bir ekmek ne kadar?', en: 'How much is one loaf?' }, { tr: 'Teşekkürler!', en: 'Thanks!' }], ideas: 1, draft: '' })],
  ['Conversation · kind wrap-up (turn cap)', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, msgs: [SBK_SAID[0], { who: 'me', tr: 'ekmek… şey…', score: 2, xp: 5, ok: 'Understood — that works.' }, { who: 'npc', tr: `Tamam, düşün biraz. ${vline(NPC.mehmet, 'bye', ['', ''])[0]}`, en: `All right, have a think. ${vline(NPC.mehmet, 'bye', ['', ''])[1]}` }], opts: [], ended: 1, wrapped: 1, draft: '' })],
  ['Conversation · notes unlocked', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, have: [0, 1], msgs: SBK_SAID.slice(0, 1), opts: [{ tr: 'İki ekmek, lütfen.', en: 'Two loaves, please.' }], draft: '' })],
  ['Conversation · start', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, msgs: SBK_SAID.slice(0, 1), opts: [{ tr: 'İki ekmek, lütfen.', en: 'Two loaves, please.' }], draft: '' })],
  ['Conversation · with a correction', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, msgs: SBK_SAID, opts: [{ tr: 'İki tane alayım.', en: 'I’ll take two.' }], draft: '' })],
  ['Conversation · praise', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, msgs: [SBK_SAID[0], { who: 'me', tr: 'İki ekmek, lütfen.', score: 3, xp: 8, ok: 'Natural — exactly how a local would order.' }, SBK_SAID[2]], opts: [{ tr: 'Teşekkürler!', en: 'Thanks!' }], draft: '' })],
  ['Conversation · hints shown', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, msgs: SBK_SAID, hint: 1, opts: [{ tr: 'İki tane alayım.', en: 'I’ll take two.' }, { tr: 'Çok pahalı!', en: 'Too expensive!' }, { tr: 'Peki, teşekkürler.', en: 'OK, thanks.' }], draft: '' })],
  ['Conversation · whole log', () => ({ kind: 'quest', n: NPC.mehmet, q: QMAP.q2, msgs: SBK_SAID, showLog: 1, opts: [], draft: '' })],
  ['Quest done · last line', () => ({ kind: 'reward', n: NPC.mehmet, q: QMAP.q2, win: ['Afiyet olsun!', 'Enjoy!'], msgs: SBK_SAID })],
  ['Quest done · reward card', () => ({ kind: 'reward', n: NPC.mehmet, q: QMAP.q2, win: ['Afiyet olsun!', 'Enjoy!'], rshown: 1, msgs: SBK_SAID, grade: 'good', outcome: 'He bought two loaves and asked the price.', learned: 2, caught: ['ekmek'], rbonus: 10 })],
  ['Quest done · first friendship heart', () => ({ kind: 'reward', n: NPC.ayse, q: QMAP.q1, win: QMAP.q1.win, rshown: 1, msgs: [{ who: 'me', tr: 'Merhaba!', score: 3 }, { who: 'me', tr: 'Amerika’dan geliyorum.', score: 2 }], grade: 'good', outcome: 'A new neighbor, from so far away!', learned: 3, hup: 1, heartNote: 1 })],
  ['Leaving · chat summary', () => ({ kind: 'bye', n: NPC.mehmet, q: QMAP.q2, msgs: SBK_SAID, rbonus: 0 })],
  ['Leaving · after the wrap-up', () => ({ kind: 'bye', n: NPC.mehmet, q: QMAP.q2, msgs: SBK_SAID, rbonus: 0, wrapped: 1 })],
  ['Wild word · ask', () => ({ kind: 'wild', w: SBK_W(), src: 'spot', phase: 'ask' })],
  ['Wild word · caught', () => ({ kind: 'wild', w: SBK_W(), src: 'spot', phase: 'caught' })],
  ['Wild word · escaped', () => ({ kind: 'wild', w: SBK_W(), src: 'spot', phase: 'fled', tried: 'denis', close: 1 })],
  ['Wild word · I don’t know', () => ({ kind: 'wild', w: SBK_W(), src: 'spot', phase: 'idk' })],
  ['Wild word · pouch full', () => ({ kind: 'wild', w: SBK_W(), src: 'spot', phase: 'full' })],
  ['Nermin’s desk', () => ({ kind: 'desk', n: NPC.desk })],
  ['Training · type the word', () => sbkTrain({})],
  ['Training · listen and pick', () => sbkTrain({ mode: 'pick', id: 'p:x', u: { tr: 'Türkçe bilen birini arıyoruz.', en: 'We’re looking for someone who knows Turkish.' }, opts: ['We’re looking for someone who knows Turkish.', 'After breakfast I work.', 'Get well soon.', 'One second, let me think.'], showTr: 1 })],
  ['Training · type what you hear', () => sbkTrain({ mode: 'hear', id: 'p:y', u: { tr: 'Bir çay, lütfen.', en: 'A tea, please.' } })],
  ['Training · say it', () => sbkTrain({ mode: 'say', id: 'p:z', u: { tr: 'Nasılsınız?', en: 'How are you?' } })],
  ['Training · fix your line', () => sbkTrain({ mode: 'fix', id: 'f:x', u: { tr: 'Bu ekmek ne kadar?', en: 'Ne kadar bu ekmek?', why: 'Put “bu ekmek” first.' } })],
  ['Training · right', () => sbkTrain({ phase: 'res', res: { ok: true, v: 'deniz' }, streak: 3 })],
  ['Training · wrong', () => sbkTrain({ phase: 'res', res: { ok: false, v: 'denis', close: true } })],
  ['Training · round done', () => sbkTrain({ phase: 'done', right: 7, xp: 38, calmed: 3, best: 5 })],
  ['Door · locked', () => ({ kind: 'door', d: ['Kapı kilitli.', 'The door is locked.'] })],
  ['Door · Ayşe’s house (nap)', () => ({ kind: 'door', d: ['Ayşe Teyze’nin evi', 'Your room is upstairs.', 'nap'], nap: true })],
  ['Cat · winning her over', () => ({ kind: 'catjoin', order: [CATSAY[0], CATBAD[0]] })],
  ['Nazar · hint', () => ({ kind: 'nhint', o: { text: `Talk to Ayşe Teyze — ${NPC.ayse.where}`, npc: 'ayse' } })],
  ['Panel · journal', null, () => gameAct('g-bag', document.body)],
  ['Tip · first steps', null, () => { TIPQ = ['move']; const el = $('#tip'); if (el) el.hidden = true; showTipNext(); }],
];
let SBI = 0;
/* states registered with dialog(kind, render, { sbk }) (hooks.js) join the end of the list, once */
function sbkCollect() {
  const have = new Set(SBK.map(s => s[0]));
  for (const R of Object.values(DIALOGS)) for (const s of R.sbk) if (!have.has(s[0])) { SBK.push(s); have.add(s[0]); }
  return SBK;
}
function sbkShow(i) {
  sbkCollect();
  SBI = (i + SBK.length) % SBK.length;
  const [name, make, run] = SBK[SBI];
  const sh = $('#sheet'); if (sh) sh.hidden = true; const tp = $('#tip'); if (tp) tp.hidden = true; TIPQ = [];
  const tt = $('#title.demo'); if (tt) tt.remove(); /* the title-screen states (settings.js) */
  if (DLG && DLG.timer) clearTimeout(DLG.timer);
  DLG = null; const d = $('#dlg'); if (d) { d.hidden = true; d.innerHTML = ''; }
  try { if (make) { DLG = make(); dlgRender(); } if (run) run(); } catch (e) { toast('Storybook: ' + e.message); }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const bar = $('#sbk'); if (bar) bar.querySelector('span').textContent = `${SBI + 1}/${SBK.length} · ${name}`;
}
function openStorybook() {
  if (VIEW !== 'world') { go('world'); return setTimeout(openStorybook, 400); }
  W.sbk = 1; W.noWander = 1;
  let bar = $('#sbk'); if (!bar) { bar = document.createElement('div'); bar.id = 'sbk'; bar.innerHTML = '<b>Storybook</b><span></span><button data-sbk="-1" aria-label="Previous">◀</button><button data-sbk="1" aria-label="Next">▶</button><button data-sbk="x" aria-label="Close">×</button>'; $('#gwrap').append(bar); }
  bar.hidden = false; sbkShow(SBI);
}
function closeStorybook() { const bar = $('#sbk'); if (bar) bar.hidden = true; const tt = $('#title.demo'); if (tt) tt.remove(); if (W) { W.sbk = 0; W.noWander = 0; } const sh = $('#sheet'); if (sh) sh.hidden = true; DLG = null; closeDlg(); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sbk]'); if (!b) return; e.stopPropagation(); const v = b.dataset.sbk; if (v === 'x') closeStorybook(); else sbkShow(SBI + +v); }, true);
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName) && !(W && W.sbk)) return;
  if (e.key === '`' && VIEW === 'world' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); if (W && W.sbk) closeStorybook(); else openStorybook(); return; }
  if (!W || !W.sbk) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); sbkShow(SBI + (e.key === 'ArrowRight' ? 1 : -1)); }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeStorybook(); }
}, true);
