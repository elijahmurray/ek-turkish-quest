/* ================= onboarding v2: a title screen, then straight into the village.
   No setup screens. The first person you talk to asks who you are and how much Turkish you know
   (one small card), and your path (career) comes up after your first quest. ================= */

/* ---- title screen: "Hazır mısın?" — one button, also unlocks audio on the first tap ---- */
let TITLE_DONE = false;
// Automated test runs (navigator.webdriver) skip it unless the URL asks for it with ?title, so the regression suite keeps its flow.
const titleWanted = () => !TITLE_DONE && (!navigator.webdriver || /[?&]title\b/.test(location.search));
function showTitle(next) {
  const wrap = $('#gwrap'); if (!wrap) { next(); return; }
  const g = game(), back = !!g.intro, el = document.createElement('div');
  el.id = 'title'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Nazar');
  el.innerHTML = `<div class="tt-in"><div class="tt-nz">${NAZAR}</div><h1 class="tt-logo">Nazar</h1>
    <p class="tt-sub">Türkçe konuşarak öğren<small>Learn Turkish by talking</small></p>
    <button class="btn co tt-go" data-tt="go">${back ? 'Devam ▶' : 'Başla ▶'}</button>
    <p class="tt-hint">${back ? `${g.name ? esc(g.name) + ' · ' : ''}Lv ${level()}` : 'Hazır mısın? · Ready?'}<small>Enter</small></p></div>`;
  wrap.append(el);
  const go = () => {
    if (TITLE_DONE) return; TITLE_DONE = true;
    document.removeEventListener('keydown', key, true);
    try { sfx('ok'); } catch (e) {}
    el.classList.add('out'); setTimeout(() => el.remove(), 320); next();
  };
  const key = e => { if (['Enter', ' '].includes(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); go(); } };
  document.addEventListener('keydown', key, true);
  el.addEventListener('click', e => { if (e.target.closest('[data-tt]') || e.target === el || e.target.closest('.tt-in')) go(); });
  setTimeout(() => { const b = el.querySelector('.tt-go'); if (b && KB) b.focus(); }, 60);
}

const MEET_HI = ['Hoş geldin! Önce biraz seni tanıyayım.', 'Welcome! Let me get to know you a little first.'];
/* ---- "who are you?" — asked by whoever you talk to first, not as a setup screen ---- */
const MEET_LV = [['new', 'Yeni başlıyorum', 'Brand new'], ['some', 'Biraz biliyorum', 'Some basics'], ['lots', 'Epey biliyorum', 'Quite a lot']];
const needsMeet = n => { const g = game(); return (!g.start || !g.gender) && n && !n.cat && !n.desk; };
function openMeet(n) {
  const g = game();
  DLG = { kind: 'meet', n, name: g.name || '', from: g.from || '', gender: g.gender || '', lv: g.start || '', askLv: !g.start };
  dlgRender(); sfx('talk'); say(storyTok(vline(n, 'meet', MEET_HI)[0]));
}
function dlgMeet(D) {
  if (D.kind !== 'meet') return '';
  const n = D.n, imported = !!game().imported;
  if (KB && !D.name) setTimeout(() => { const el = $('#mName'); if (el && !el.value && document.activeElement !== el) focusEl(el); }, 80);
  return `${dhead(n)}${(m => line(storyTok(m[0]), storyTok(m[1]), !!S.settings.showEn))(vline(n, 'meet', MEET_HI))}
    <div class="meet">
      <div class="mrow2"><label><b>Adın</b><small>Your name</small><input type="text" id="mName" value="${esc(D.name)}" maxlength="24" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="next" placeholder="Adın"></label>
      <label><b>Nerelisin?</b><small>Optional</small><input type="text" id="mFrom" value="${esc(D.from)}" maxlength="24" autocomplete="address-level2" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Örn. Berlin"></label></div>
      <p class="mq"><b>Sen…</b><small>so people address you right: kızım / oğlum</small></p>
      <div class="mchips">${[['f', 'Kadın', 'Woman'], ['m', 'Erkek', 'Man']].map(([v, t, en]) => `<button class="${D.gender === v ? 'on' : ''}" data-act="g-meetg" data-v="${v}" aria-pressed="${D.gender === v}"><b>${t}</b><small>${en}</small></button>`).join('')}</div>
      ${D.askLv ? `<p class="mq"><b>Türkçen nasıl?</b><small>How much Turkish do you know?</small></p>
      <div class="mchips three">${MEET_LV.filter(([v]) => !(imported && v === 'new')).map(([v, t, en]) => `<button class="${D.lv === v ? 'on' : ''}" data-act="g-meetl" data-v="${v}" aria-pressed="${D.lv === v}"><b>${t}</b><small>${en}</small></button>`).join('')}</div>
      ${imported ? '' : `<button class="mimp" data-act="g-import">Kelime listem var · <small>I have a word list (Duolingo, Anki)</small></button>`}` : ''}
    </div>
    <div class="row end"><button class="btn co" data-act="g-meet" ${D.gender && (D.lv || !D.askLv) ? '' : 'aria-disabled="true"'}>Tamam ▶</button></div>`;
}
function meetDraft() { const D = DLG; if (!D || D.kind !== 'meet') return; const a = $('#mName'), b = $('#mFrom'); if (a) D.name = a.value; if (b) D.from = b.value; }
function meetPick(k, v) { const D = DLG; if (!D || D.kind !== 'meet') return; meetDraft(); D[k] = v; sfx('select'); dlgRender(); }
function meetDone() {
  const D = DLG; if (!D || D.kind !== 'meet') return; meetDraft();
  if (!D.gender || (D.askLv && !D.lv)) { sfx('no'); toast(!D.gender ? 'Kadın mı, erkek mi? · Pick one so people address you right' : 'Türkçen nasıl? · Pick your level'); return; }
  const g = game(), n = D.n;
  g.gender = D.gender; if (D.askLv && D.lv) setStart(D.lv);
  if (cleanWho(D.name)) setPlayerName(D.name, D.from); else persistGame();
  SPR.clear(); sfx('ok');
  DLG = null; const d = $('#dlg'); if (d) { d.hidden = true; d.innerHTML = ''; }
  hud(); openNpc(n); // straight into the real conversation, which now uses your name
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !DLG || DLG.kind !== 'meet' || !e.target) return;
  if (e.target.id === 'mName') { e.preventDefault(); const f = $('#mFrom'); if (f) focusEl(f); }
  else if (e.target.id === 'mFrom') { e.preventDefault(); meetDone(); }
}, true);
document.addEventListener('input', e => { if (e.target && (e.target.id === 'mName' || e.target.id === 'mFrom')) meetDraft(); });

/* ---- voices: each villager speaks with their own neural voice (Google Chirp 3 HD names; the server allowlists them).
   Whoever you're talking to (DLG.n) voices the line; your own reply ideas use a voice that matches your gender. ---- */
const NPC_VOICE = {
  ayse: 'Sulafat', hatice: 'Gacrux', fadime: 'Vindemiatrix', fatma: 'Kore', nur: 'Despina', zeynep: 'Laomedeia', selin: 'Erinome', gul: 'Autonoe',
  muhtar: 'Charon', necati: 'Algenib', hasan: 'Rasalgethi', mehmet: 'Orus', selim: 'Sadaltager', nuri: 'Schedar', erol: 'Puck', erol2: 'Puck',
  huseyin: 'Alnilam', ali: 'Achird', kemal: 'Algieba', cem: 'Iapetus', burak: 'Fenrir', can: 'Zubenelgenubi', mert: 'Sadachbia', emre: 'Umbriel',
  kenan: 'Algieba', yusuf: 'Enceladus',
};
function voiceFor(who) {
  if (who === 'me') { const g = game(); return g.gender === 'm' ? 'Iapetus' : g.gender === 'f' ? 'Leda' : undefined; }
  const n = who && NPC[who] ? NPC[who] : DLG && DLG.n; // the person you're talking to; narration and drills keep the default voice
  return n && NPC_VOICE[n.id] || undefined;
}

/* ---- the learn moment: whenever a phrase becomes yours, a chime, the phrase pops up and flies into the bag ---- */
Object.assign(JINGLES, { learn: [[79, .05, 'triangle'], [84, .05, 'triangle'], [88, .05, 'triangle'], [91, .18, 'triangle']] });
let LFX_Q = [], LFX_ON = false;
function learnFx(list) {
  const g = game(); g.newPhr = (g.newPhr || 0) + list.length; persistGame();
  LFX_Q.push(...list.map(([tr, en]) => [String(tr), String(en || '')])); if (!LFX_ON) setTimeout(lfxNext, 450); // after the line that taught it
  LFX_ON = true;
}
function lfxNext() {
  const it = LFX_Q.shift(); if (!it) { LFX_ON = false; return; }
  const more = LFX_Q.length; if (more > 1) { LFX_Q = []; } // a quest that hands out three phrases: show one card that says so
  const el = document.createElement('div'); el.className = 'learnfx'; el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<p>YENİ · NEW</p><b>${esc(it[0])}</b>${it[1] ? `<small>${esc(it[1])}</small>` : ''}${more > 1 ? `<small>+${more} more in your bag</small>` : ''}`;
  document.body.append(el); try { sfx('learn'); } catch (e) {}
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => {
    const b = $('#hud [data-act="g-pmenu"]'), r = b && b.getBoundingClientRect();
    if (r && r.width) { el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.top + r.height / 2) + 'px'; }
    el.classList.add('fly');
    setTimeout(() => { el.remove(); hud(); const b2 = $('#hud [data-act="g-pmenu"]'); if (b2) { b2.classList.add('bump'); setTimeout(() => b2.classList.remove('bump'), 400); } lfxNext(); }, 560);
  }, 1300);
}
/* Sözlerim: every phrase you've learned, newest first, with its English and a listen button; pages of 6, no scrolling */
function phrEn(tr) { const c = S.cards['p:' + hash(tr)]; return (c && c.d && c.d.en) || ''; }
function dlgPhr(D) {
  if (D.kind !== 'phr') return '';
  const all = [...(game().phr || [])].reverse(), per = 6, pages = Math.max(1, Math.ceil(all.length / per)), p = Math.min(D.page || 0, pages - 1), list = all.slice(p * per, p * per + per);
  return `<div class="dh"><div class="plate">Sözlerim<small>${all.length} phrases · My phrases</small></div><button class="x" data-act="g-pmenu" aria-label="Back">×</button></div>
    ${list.length ? `<ul class="phl">${list.map(tr => `<li><div><b>${esc(tr)}</b><small>${esc(phrEn(tr))}</small></div>${spk(tr.replace(/…/g, ''))}</li>`).join('')}</ul>` : '<p class="note">Villagers will teach you phrases — they land here. · Henüz yok.</p>'}
    ${pages > 1 ? `<div class="row end"><button class="btn" data-act="g-phrpg" data-v="-1" ${p ? '' : 'disabled'}>‹</button><span class="note">${p + 1} / ${pages}</span><button class="btn" data-act="g-phrpg" data-v="1" ${p < pages - 1 ? '' : 'disabled'}>›</button></div>` : ''}`;
}
