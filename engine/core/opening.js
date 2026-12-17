/* ================= onboarding v2: a title screen, Nermin's letter, then straight into the village.
   No setup screens and no forms: Ayşe's first conversation learns who you are (below),
   and your path (career) comes up after that first quest. ================= */

/* ---- title screen: Continue (with where your save is at) or Başla, restore with a save code, or a new game.
   The first key or tap also unlocks audio. The restore / new-game cards and the save-code helpers live in settings.js. ---- */
let TITLE_DONE = false;
// Automated test runs (navigator.webdriver) skip it unless the URL asks for it with ?title, so the regression suite keeps its flow,
// or a pack asks for it (titleWanted hook, first: e.g. a portal arrival must never skip its card).
const titleWanted = () => !TITLE_DONE && (!navigator.webdriver || /[?&]title\b/.test(location.search) || !!hooks.first('titleWanted'));
/* where a save is: name · Lv · words · area · how much of the story is done */
function titleProgress() {
  const g = game(), words = Object.keys(g.words || {}).filter(tr => WDX[tr]).length;
  const p = storyProgress(), top = areaTop(g.map || WORLD_START); /* chapters.js */
  return { name: g.name || '', lv: level(), words, area: areaName(top), pct: p.total ? Math.round(100 * p.done / p.total) : 0 };
}
/* opt.demo ('new' | 'back') and opt.card are for the storybook: nothing real happens there.
   Two hook points let a pack add to it: outLinks (filter, [], { where: 'title', back, opt }) adds buttons under the links
   ({ act, tr, en, key, icon }: a tap or the key runs the action), and titleArrive (first, { back }) returns the HTML of a card
   the title opens with (its button is data-tt="go"; ×, Esc or a tap outside it shows the title). opt.card 'arrive' + opt.arrive show one in the storybook. */
function showTitle(next, opt) {
  opt = opt || {};
  const wrap = $('#gwrap'); if (!wrap) { next(); return; }
  const old = $('#title'); if (old) old.remove();
  const g = game(), back = opt.demo ? opt.demo === 'back' : !!g.intro, acct = opt.demo ? true : !!ACCT(), el = document.createElement('div');
  el.id = 'title'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', BRAND.name); if (opt.demo) el.classList.add('demo');
  const arrive = opt.demo ? opt.arrive || '' : hooks.first('titleArrive', { back }) || '';
  const ios = !opt.demo && !!ACCT()?.transfer;
  const resume = ios && !back && instInstalled() && instPlatform()?.startsWith('ios');
  const T = { card: opt.card || (arrive ? 'arrive' : resume ? 'resume' : ''), err: opt.err ? codeErrText(opt.err) : '', input: opt.input || '', busy: 0, ok: 0, code: '', saved: opt.demo ? false : null };
  let OUTS = [];
  const outsHtml = () => { OUTS = hooks.filter('outLinks', [], { where: 'title', back, opt });
    return OUTS.length ? `<div class="tt-out">${OUTS.map((o, i) => `<button class="btn alt tt-ob" data-tt="out:${i}" data-act="${esc(o.act)}" aria-label="${esc(o.tr)} · ${esc(o.en)}"${o.key ? ` aria-keyshortcuts="${esc(o.key.toUpperCase())}"` : ''}>${o.icon || ''}<span>${esc(o.tr)}<small>${esc(o.en)}</small></span>${o.key && KB ? `<u class="tt-kh">${esc(o.key.toUpperCase())}</u>` : ''}</button>`).join('')}</div>` : ''; };
  const home = () => {
    const p = back ? (opt.demo ? { name: 'Elif', lv: 4, words: 37, area: 'Limanlı', pct: 42 } : titleProgress()) : null;
    return `<div class="tt-nz">${NAZAR}</div><h1 class="tt-logo">${esc(BRAND.name)}</h1>
    <p class="tt-sub">${esc(BRAND.tagline[0])}<small>${esc(BRAND.tagline[1])}</small></p>
    ${back ? `<button class="btn co tt-go" data-tt="go">Devam et ▶<small>Continue</small></button>
    <div class="tt-prog"><b>${p.name ? esc(p.name) + ' · ' : ''}Lv ${p.lv}</b><span>${p.words} word${p.words === 1 ? '' : 's'} · ${esc(p.area)} · ${p.pct}% of the story</span><i class="tt-bar"><i style="width:${Math.max(2, p.pct)}%"></i></i></div>`
      : `<button class="btn co tt-go" data-tt="go">Başla ▶<small>Start</small></button><p class="tt-hint">Hazır mısın? · Ready?</p>`}
    <div class="tt-links">${ios && iosBrowser() ? '<button data-tt="install"><u>Ana ekrana ekle</u><small>Install on iPhone</small></button>' : ''}${acct ? `<button data-tt="restore"><u>Kodum var</u><small>${back ? 'Restore with a code' : 'I have a save code'}</small></button>` : ''}${back ? '<button data-tt="new"><u>Yeni oyun</u><small>New game</small></button>' : ''}</div>${outsHtml()}`;
  };
  const card = () => {
    if (T.card === 'arrive') return `<div class="tt-card sv tt-arrive"><button class="x tt-x" data-tt="back" aria-label="Kapat · Close">×</button>${arrive}</div>`;
    if (T.card === 'resume') return `<div class="tt-card sv">
      <h2 class="sv-h">Bu oyuna devam mı ediyorsun?<small>Are you continuing a game?</small></h2>
      <p class="sv-p"><b>Kodunu buraya getir.</b><small>Use your save code, or open Nazar in your original browser and tap Ana ekrana ekle to get a transfer code.</small></p>
      <div class="sv-btns"><button class="btn alt" data-tt="go">İlk oyunum<small>Start fresh</small></button><button class="btn co" data-tt="restore">Devam et<small>Use a code</small></button></div></div>`;
    if (T.card === 'install') return `<div class="tt-card sv"><h2 class="sv-h">Ana ekrana ekle<small>Add to Home Screen</small></h2>${installBody(T, back, true)}<div class="sv-btns"><button class="btn alt" data-tt="back">‹ Geri · Back</button></div></div>`;
    if (T.card === 'restore') return `<div class="tt-card sv">${restoreCardHtml(T, 'tt')}</div>`;
    if (T.card === 'code') return `<div class="tt-card sv">${codeShowHtml(T.code)}<div class="sv-btns"><button class="btn alt" data-tt="copy">Kopyala<small>Copy</small></button><button class="btn co" data-tt="new">Tamam ▶</button></div></div>`;
    return `<div class="tt-card sv">${newGameCardHtml(acct, T, 'tt')}</div>`;
  };
  const paint = () => {
    el.innerHTML = `<div class="tt-in ${T.card ? 'tt-c' : ''}">${T.card ? card() : home()}</div>`;
    setTimeout(() => {
      if (!el.isConnected) return;
      const f = el.querySelector('#ttCode') || el.querySelector(T.card ? '.tt-card .btn.co' : '.tt-go');
      if (f && (KB || f.id === 'ttCode') && !opt.demo) focusEl(f);
    }, 60);
  };
  const done = () => { TITLE_DONE = true; document.removeEventListener('keydown', key, true); };
  const go = () => {
    if (TITLE_DONE || opt.demo) return; done();
    try { sfx('ok'); } catch (e) {}
    el.classList.add('out'); setTimeout(() => el.remove(), 320); next();
  };
  const open = c => {
    T.card = c; T.err = ''; T.busy = 0; try { sfx(c ? 'menu' : 'close'); } catch (e) {} paint();
    if (c === 'new' && acct && !opt.demo && T.saved == null) ACCT().me().then(m => { T.saved = !!(m && m.saved); if (T.card === 'new') paint(); }, () => {});
  };
  const act = async a => {
    if (a === 'go') return go();
    if (a.startsWith('out:')) { const o = OUTS[+a.slice(4)]; if (!o) return; if (opt.demo) { try { sfx('select'); } catch (e) {} return; } actRun(o.act, el.querySelector(`[data-tt="${a}"]`)); return; }
    if (a === 'install') return open('install');
    if (a === 'transfer-copy') return codeCopy(T.code);
    if (a === 'transfer') {
      if (opt.demo || T.busy) return;
      T.busy = 1; T.err = ''; paint(); sfx('select');
      try { T.code = await installTransfer(); sfx('quest'); }
      catch (_) { T.err = 1; sfx('no'); }
      T.busy = 0; return paint();
    }
    if (a === 'restore') return open('restore');
    if (a === 'new') return open('new');
    if (a === 'back') return open(resume && T.card === 'restore' ? 'resume' : '');
    if (a === 'copy') return codeCopy(T.code);
    if (a === 'getcode') {
      if (opt.demo || T.busy) return; T.busy = 1; paint();
      try { const r = await ACCT().saveCode(); T.busy = 0; T.saved = true; if (r && r.code) { T.code = r.code; T.card = 'code'; sfx('quest'); } else { T.card = 'new'; sfx('select'); } }
      catch (e) { T.busy = 0; toast('Bağlantı yok · No connection'); sfx('no'); }
      return paint();
    }
    if (a === 'restore-go') {
      if (T.busy || T.ok) return; const v = (el.querySelector('#ttCode') || {}).value || ''; T.input = v;
      if (opt.demo) { T.err = codeErrText('invalid'); sfx('no'); return paint(); }
      T.busy = 1; T.err = ''; paint();
      const r = await codeRestore(v); T.busy = 0;
      if (!r.ok) { T.err = r.msg; sfx('no'); paint(); return; }
      T.ok = 1; sfx('quest'); paint(); codeReload(); return;
    }
    if (a === 'erase') {
      if (opt.demo || T.busy) return; T.busy = 1; paint(); done();
      await freshStart(false); /* rebuilds the world (this screen goes with it) and opens Nermin's letter */
    }
  };
  /* Enter starts; arrows move between the buttons; Esc leaves a card; nothing reaches the world underneath */
  const key = e => {
    if (!el.isConnected) { document.removeEventListener('keydown', key, true); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || (W && W.sbk && /^Arrow|^Escape$|^`$/.test(e.key))) return;
    const inp = e.target && e.target.id === 'ttCode', k = e.key;
    e.stopPropagation();
    if (inp) {
      if (k === 'Enter') { e.preventDefault(); act('restore-go'); }
      else if (k === 'Escape') { e.preventDefault(); open(''); }
      else if (k === 'ArrowDown') { e.preventDefault(); const b = el.querySelector('.tt-card .btn.co'); if (b) focusEl(b); }
      return;
    }
    if (k === 'Escape') { e.preventDefault(); if (T.card) open(''); return; }
    const oi = T.card && T.card !== 'arrive' ? -1 : OUTS.findIndex(o => o.key && o.key === k.toLowerCase());
    if (oi >= 0) { e.preventDefault(); act('out:' + oi); return; }
    const bs = [...el.querySelectorAll('button, input')].filter(b => !b.disabled), i = bs.indexOf(document.activeElement);
    if (/^Arrow/.test(k)) { e.preventDefault(); const d = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1, n = bs[i < 0 ? 0 : (i + d + bs.length) % bs.length]; if (n) { focusEl(n); try { sfx('nav'); } catch (x) {} } return; }
    if (k === 'Enter' || k === ' ') { e.preventDefault(); if (i >= 0) bs[i].click(); else if (!T.card) go(); }
  };
  document.addEventListener('keydown', key, true);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-tt]'); if (b) { e.stopPropagation(); act(b.dataset.tt); return; }
    if (e.target === el && !T.card) go(); /* a tap on the sky starts, as before */
    else if (T.card === 'arrive' && !e.target.closest('.tt-card')) open(''); /* a tap outside the arrival card shows the title */
  });
  wrap.append(el); paint();
}

/* ================= the first conversation IS the onboarding: no form, no setup screen.
   Anyone else you meet first says hello and sends you to Ayşe. Ayşe asks "Adın ne? Nerelisin?" and you answer
   in Turkish (typed, spoken, or by writing your name into the blank of "Benim adım ___.") and the game learns your
   name and home from what you said. Then two taps, in her voice: kızım or oğlum (or just your name), and how much
   Turkish you know (skipped when your typing already showed it). ================= */
const MEET_HI = ['Hoş geldin! Sen Ayşe Teyze’nin misafiri olmalısın. Evi şurada, kırmızı çatılı.', 'Welcome! You must be Ayşe Teyze’s guest. Her house is just over there, with the red roof.'];
/* before you've met your host, each villager greets you once and points the way: no questions */
const needsMeet = n => { try { return !!n && !n.cat && !n.desk && !!NPC.ayse && n.id !== 'ayse' && !qDone('q1') && !(game().greet || {})[n.id]; } catch (e) { return false; } };
function openMeet(n) {
  const g = game(); (g.greet = g.greet || {})[n.id] = 1; g.enc[n.id] = dkey(); persistGame(); // no etiquette quiz from the same person in the same breath
  DLG = { kind: 'teach', n, t: { point: 1, line: fillDeep(vline(n, 'meet', MEET_HI)), to: 'ayse' }, then: 'close' };
  dlgRender(); sfx('talk');
}

const HELLO = {
  again: ['Pardon, kuzum! Adın ne? Bir daha söyle.', 'Sorry, dear! What’s your name? Say it once more.'],
  notr: ['Anlamadım, kuzum… Türkçe söyler misin?', 'I didn’t understand, dear… Can you say it in Turkish?'],
  back: ['Geldin mi, kuzum?', 'You’re back, dear!'],
  gender: ['Sana “kızım” mı diyeyim, “oğlum” mu?', 'Should I call you “kızım” (my girl) or “oğlum” (my boy)?'],
  implist: ['Türkçen çok iyi! Kelime listen var mı?', 'Your Turkish is great! Got a word list?'],
  level: ['Peki, Türkçen nasıl?', 'So, how’s your Turkish?'],
  home: ['Evimiz senin evin.', 'Our home is your home.'],
};
const HELLO_G = [['f', 'Bana “kızım” de.', 'Call me kızım · I’m a woman'], ['m', 'Bana “oğlum” de.', 'Call me oğlum · I’m a man'], ['n', 'Sadece adım, lütfen.', 'Just my name, please']];
const HELLO_L = [['new', 'Hiç bilmiyorum.', 'None yet'], ['some', 'Biraz biliyorum.', 'A little'], ['lots', 'İyi sayılır.', 'Pretty good']];
const HELLO_LR = {
  new: ['Hiç önemli değil! Ben yardım ederim. Yavaş yavaş öğrenirsin.', 'That doesn’t matter at all! I’ll help you. You’ll learn little by little.'],
  some: ['Aferin! Konuşa konuşa öğrenirsin.', 'Good for you! You learn by talking.'],
  lots: ['Maşallah! O zaman bol bol konuşuruz.', 'Wonderful! Then we’ll talk lots.'],
  imp: ['Kelimelerini de getirmişsin! Maşallah.', 'You brought your words with you! Wonderful.'],
  noimp: ['Olsun! Konuşa konuşa öğrenirsin.', 'No matter! You learn by talking.'],
};

/* ---- reading a name and a home out of what you said (Turkish or English); the AI judge, when there is one, has the last word ---- */
const WCH = 'A-Za-zÀ-ÖØ-öø-ÿçğıöşüÇĞİÖŞÜâîû', WRD = new RegExp(`^[${WCH}][${WCH}\\-]*$`);
const NOT_NAME = new Set('merhaba selam selamlar ben benim adım adim ismim iyiyim iyi de da çok cok burada buradan uzaktan uzak evet hayır hayir teşekkür tesekkur teşekkürler tesekkurler sağ sag ol olun hoş hos bulduk geldim geliyorum türk turk öğrenci ogrenci yeni ve bir bu şu o nerelisin ne adın adin from a an the here fine good ok okay not so very just new learning happy glad and hello hi hey yes no thanks thank you sorry called name is am im i me my turkish english american german british french'.split(' '));
const lowTr = s => String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
const capW = w => String(w || '').split(/([\s-])/).map(p => p && /[a-zçğıöşü]/.test(p[0]) ? (p[0] === 'ı' ? 'I' : p[0].toUpperCase()) + p.slice(1) : p).join('');
const nmCap = w => { w = cleanWho(w); return w ? (w[0] === 'ı' ? 'I' : w[0].toUpperCase()) + w.slice(1) : ''; };
function parseWho(text) {
  const raw = String(text || '').replace(/[“”"«»()]/g, ' ').replace(/\s+/g, ' ').trim();
  const toks = raw.split(' ').filter(Boolean), bare = t => t.replace(/^[^A-Za-zÀ-ÿçğıöşüÇĞİÖŞÜ]+|[^A-Za-zÀ-ÿçğıöşüÇĞİÖŞÜ’']+$/g, '').replace(/['’]+$/, '');
  const lo = lowTr(raw), r = { name: '', from: '', strong: false, far: /uzak|far away/i.test(raw), en: false };
  r.en = /\b(my|name|i'm|i’m|i am|from|hello|hi|hey|called)\b/i.test(raw) && !/(ad[ıi]m|ismim|geliyorum|geldim|merhaba|benim|l[ıiuü]y[ıiuü]m\b)/i.test(lo);
  const okName = w => !!w && WRD.test(w) && !NOT_NAME.has(lowTr(w)) && w.length <= 24;
  const placey = w => /['’]/.test(w) || /(d|t)(e|a)n$|l[ıiuü]y[ıiuü]m$/i.test(w);
  /* where from: "Berlin’den geliyorum", "New York’tan geldim", "Berlinliyim", "Berlin’denim", "Berlin’de yaşıyorum", "from Berlin" */
  for (let i = 0; i < toks.length && !r.from; i++) {
    const t = bare(toks[i]), nx = lowTr(bare(toks[i + 1] || '')); let m;
    if (/^(geliyorum|geldim|gelmişim|yaşıyorum|yasiyorum|oturuyorum)$/.test(nx)) { if ((m = t.match(/^y|^o/.test(nx) ? /^(.+?)['’]?(?:d|t)(?:e|a)$/i : /^(.+?)['’]?(?:d|t)(?:e|a)n$/i))) r.from = m[1]; }
    else if ((m = t.match(/^(.+?)['’]?l[ıiuü]y[ıiuü]m$/i)) && m[1].length > 1 && !/^(iyi|güzel|guzel|ev|evli)$/i.test(m[1])) r.from = m[1];
    else if ((m = t.match(/^(.+?)['’](?:d|t)(?:e|a)n[ıi]m$/i))) r.from = m[1];
    if (/^(çok|cok)?\s*uzak/i.test(r.from)) r.from = '';
    if (r.from && i > 1) { const pv = bare(toks[i - 1]); if (/^[A-ZÇĞİÖŞÜ]/.test(pv) && /^[A-ZÇĞİÖŞÜ]/.test(toks[i]) && !/[.,!?]$/.test(toks[i - 1]) && WRD.test(pv) && !/^(ben|benim)$/.test(lowTr(pv)) &&!/^(ben|benim|adım|adim|ismim)$/.test(lowTr(bare(toks[i - 2])))) r.from = pv + ' ' + r.from; }
  }
  if (!r.from) { const m = raw.match(/\bfrom\s+(?:the\s+)?([A-Za-zÀ-ÿ][\w’'.-]*(?:\s+[A-Z][\w.-]*)?)/i); if (m) r.from = m[1]; }
  r.from = capW(cleanWho(r.from.replace(/[.,!?]+$/, '')));
  /* the name: "Benim adım Elif", "Adım Elif", "İsmim Elif", "Ben Elif", "My name is Elif", "I'm Elif", or just "Elif" */
  const pats = [[/(?:^|[\s,.!])(?:benim\s+)?(?:ad[ıi]m|[iİı]smim)\s*[:,-]?\s*(\S+)/i, 1], [/\bmy name(?:'s|’s| is)\s+(\S+)/i, 1], [/\bname\s*[:=-]\s*(\S+)/i, 1], [/\bcall me\s+(\S+)/i, 1], [/(?:^|[\s,.!])ben\s+(\S+)/i, 0], [/\bi(?:'m|’m| am)\s+(\S+)/i, 0]];
  for (const [re, strong] of pats) {
    const m = raw.match(re); if (!m) continue;
    const w = bare(m[1]).replace(/['’](?:y?[ıiuü]m|d[ıiuü]r)$/i, '');
    if (!okName(w) || placey(bare(m[1]).replace(/['’](?:y?[ıiuü]m)$/i, '')) || (r.from && lowTr(w) === lowTr(r.from))) continue;
    r.name = w; r.strong = !!strong || /^[A-ZÇĞİÖŞÜ]/.test(w); break;
  }
  if (!r.name && !r.from && !r.far && toks.length && toks.length <= 2 && toks.every(t => okName(bare(t)))) r.name = bare(toks[0]); // just "Elif": probably, but she'll check
  r.name = nmCap(r.name);
  return r;
}

/* ---- the conversation ---- */
const helloOn = D => !!(D && D.hello && D.kind === 'quest');
const helloTyping = D => helloOn(D) && ['who', 'from'].includes(D.hello.stage) && !D.fill;
const fillChip = st => st === 'from' ? { tr: '… geliyorum.', en: 'I’m from … (fill in your city)', fill: 'from' } : { tr: 'Benim adım … · … geliyorum.', en: 'My name is … · I’m from … (fill in the blanks)', fill: 'who' };
const FAR_IDEA = { tr: 'Çok uzaktan geliyorum.', en: 'I come from far away.' };
function helloInit(D) {
  const g = game();
  D.ideas = 1; if (!g.start) D.enT = 1; // day one: the reply ideas and the English are out from the start
  if (g.name && !g.hiName) { // a save that filled in the old name card: Ayşe still wants to hear it in Turkish, once
    D.hello = { stage: 'who', legacy: 1 }; D.opts = [{ tr: identityLines().intro[0], en: identityLines().intro[1] }, fillChip('who')]; return;
  }
  if (g.name) { // you told her before and walked off mid-chat: pick up where you left off
    const st = !g.gender ? 'gender' : !g.start ? 'level' : 'done', ask = st === 'gender' ? HELLO.gender : st === 'level' ? HELLO.level : ['', ''];
    D.hello = { stage: st }; D.opts = []; D.msgs = [{ who: 'npc', tr: `${HELLO.back[0]} ${ask[0]}`.trim(), en: `${HELLO.back[1]} ${ask[1]}`.trim() }];
    if (st === 'done') D.hello = { stage: 'confirm', name: g.name, from: g.from || '', far: !g.from, resume: 1 };
    return;
  }
  D.hello = { stage: 'who' }; D.opts = [fillChip('who')];
}
function npcSays(D, l) { D.msgs.push({ who: 'npc', tr: l[0], en: l[1] }); if (S.settings.auto) say(l[0]); }
const joinL = (a, b) => [`${a[0]} ${b[0]}`.trim(), `${a[1]} ${b[1]}`.trim()];
function helloNext(D, pre) {
  const g = game(); pre = pre || ['', ''];
  if (!g.gender) { D.hello = { stage: 'gender' }; npcSays(D, joinL(pre, HELLO.gender)); }
  else if (!g.start) { D.hello = { stage: 'level' }; npcSays(D, joinL(pre, HELLO.level)); }
  /* your first line set the level: she skips "Türkçen nasıl?" but still offers the word-list import */
  else if (g.autoLv && !g.imported && !g.impAsk) { g.impAsk = 1; persistGame(); D.hello = { stage: 'implist' }; npcSays(D, joinL(pre, HELLO.implist)); }
  else return helloFinish(D, pre[0] ? pre : null);
  D.busy = false; D.fill = 0; D.opts = []; if (DLG === D) { dlgRender(); sfx('reply'); }
}
function helloFinish(D, pre) {
  const g = game(); D.busy = false; D.fill = 0; D.hello = null; g.hiDone = 1;
  D.grade = ownScores(D).some(s => s >= 3) ? 'great' : 'good';
  D.outcome = `${g.name || 'My guest'}${g.from ? ` from ${g.from}` : ''} is staying with me!`;
  questWin(pre ? joinL(pre, HELLO.home) : joinL(['Hadi bakalım!', 'Come on, then!'], HELLO.home));
}
/* the name is settled: something warm about it, then where from (if you didn't say), then on */
function helloKnown(D, name, from, far, pre) {
  const g = game(); setPlayerName(name, from || ''); g.hiName = 1; persistGame();
  const nm = g.name, abl = from ? fromAbl(from) : '';
  if (!from && !far) { D.hello = { stage: 'from' }; D.opts = [fillChip('from'), FAR_IDEA]; D.busy = false; D.fill = 0; npcSays(D, [`${nm}! Ne güzel isim. Peki, nerelisin?`, `${nm}! What a lovely name. And where are you from?`]); if (DLG === D) { dlgRender(); sfx('reply'); } return; }
  helloNext(D, pre || (abl ? [`${nm}! Ne güzel isim. ${abl} ${E.mI(abl)} geldin? Hoş geldin!`, `${nm}! What a lovely name. All the way from ${from}? Welcome!`] : [`${nm}! Ne güzel isim. Çok uzaktan, ha? Hoş geldin!`, `${nm}! What a lovely name. From far away, eh? Welcome!`]));
}
function helloPrompt(D) {
  const n = D.n, st = D.hello.stage, tr = D.msgs.slice(-8).map(m => m.who === 'npc' ? `${n.name}: ${m.tr}` : `Learner: ${m.tr}`).join('\n');
  return `${persona()}
This is a role-playing game set in ${MAPS[CURMAP].desc}. You are ${n.name}, ${n.role}. Stay in character.${npcxPrompt(n)} ${npcLevel()}
This is the learner's very first conversation in the game, on their first day.${game().start ? '' : ' You don’t know their level yet: speak as to a beginner, in very short, very simple Turkish.'} ${st === 'from' ? 'You asked where they are from.' : 'You asked their name and where they are from ("Adın ne? Nerelisin?").'}
They speak through speech-to-text or quick typing: ignore spelling, missing Turkish letters, capitals and punctuation. Only correct grammar, word choice or meaning, and only the single most useful fix.
Conversation:
${tr}
Reply with JSON only: {"name": "", "from": "", "english": true or false, "level": "", "score": 1 or 2 or 3, "reply": {"tr": "...", "en": "..."}, "fix": null or {"better": "their last line, corrected", "note": "one short plain-English line"}, "praise": "", "options": [{"tr": "...", "en": "..."}, {"tr": "...", "en": "..."}, {"tr": "...", "en": "..."}]}
"name": the first name they gave in their last line, capitalized (e.g. "Elif"), or "" if they didn't clearly give one. Never guess a name from other words.
"from": the city or country they said they are from, without any Turkish suffix (e.g. "Berlin" for "Berlin’den"), or "" if they didn't say.
"english": true when their last line is mostly English (or another language) instead of an attempt at Turkish.
"level": judged from their last line only: "lots" for fluent, natural Turkish well beyond a textbook sentence; "some" for a correct sentence they clearly built themselves; "new" for a few words or broken Turkish; "" if you can't tell.
"score": 3 = natural, correct Turkish a local would say; 2 = clearly understood but with a slip; 1 = hard to understand, mostly English, or one or two words.
"praise": when there is no fix, one short English line on what they did well; empty when there is a fix.
"reply": if they gave their name, react warmly to it (and to where they're from) in one or two very short, simple sentences that use their name, and don't ask anything. If they didn't give their name, gently ask again in very simple Turkish. If "english" is true, react kindly but ask them to say it in Turkish.
"options" are three short things they could say next.`;
}
async function helloTurn(text, how, known) {
  const D = DLG; text = String(text || '').trim(); if (!helloOn(D) || D.busy || !text) return;
  const st = D.hello.stage, legacy = D.hello.legacy;
  if (!how) how = tappedLine(D, text) ? 'idea' : 'typed'; /* only a tapped chip is "from the ideas" */
  D.fill = 0; D.showLog = 0; D.err = ''; D.errOut = 0; D.msgs.push({ who: 'me', tr: text, copied: how === 'idea' }); D.draft = ''; D.opts = []; D.busy = true; dlgRender(); sfx('send');
  const tok = D.tok = (D.tok || 0) + 1, g = game(); g.stats.talk++;
  const loc = known || parseWho(text); let v = null, err = null;
  if (how === 'typed' && SAMPLE && !aiOff(D)) { try { v = await askJSON(helloPrompt(D)); } catch (e) { v = null; err = e || {}; } } else await wait(450);
  if (D.tok !== tok || DLG !== D) return;
  const last = D.msgs[D.msgs.length - 1];
  /* the AI failed and the line alone doesn't tell us who you are: like any chat, the line goes back in the box to resend
     (at the daily limit: the usual notice, then you carry on with the fill-in). A passing glitch with a name in the line: she just goes on. */
  if (err && (aiOut(err) || !(st === 'from' ? loc.from || loc.far : loc.name))) {
    D.msgs.pop(); D.draft = text; D.err = claudeErr(err); D.errOut = aiOut(err); if (!D.errOut) D.err += ' Tekrar gönder · Send it again.';
    D.opts = [fillChip(st === 'from' ? 'from' : 'who')]; D.busy = false; dlgRender(); return;
  }
  if (v && v.fix && v.fix.better && E.loose(v.fix.better) !== E.loose(text)) { last.fix = { better: str(v.fix.better), note: str(v.fix.note) }; addCustom('f:' + hash(last.fix.better), 'talk', { kind: 'sent', tr: last.fix.better, en: text, why: last.fix.note }); }
  last.score = v ? Math.max(1, Math.min(3, Math.round(+v.score || (last.fix ? 2 : 3)))) : how === 'idea' ? 1 : 2; if (last.fix && last.score > 2) last.score = 2;
  if (!last.fix) last.ok = v ? (str(v.praise) || 'Understood — that works.') : how === 'fill' ? 'Right — that’s exactly how you say it.' : 'Ayşe understood you.';
  last.xp = { 3: 8, 2: 5, 1: 2 }[last.score] || 1; addXP(last.xp);
  const english = v ? v.english === true : loc.en, rp = v && v.reply && str(v.reply.tr) ? [str(v.reply.tr), str(v.reply.en)] : null;
  /* how much Turkish you know, read from a line you wrote yourself: the level question is skipped */
  if (v && how === 'typed' && !english && !g.start) { const lv = str(v.level), words = text.split(/\s+/).length; if (lv === 'lots' && last.score >= 3) setStart('lots'); else if ((lv === 'some' || lv === 'lots') && last.score >= 2 && words >= 7) setStart('some'); if (g.start) g.autoLv = 1; }
  if (st === 'from') { // any answer will do: a place, or "far away"
    const fr = (v && capW(cleanWho(v.from))) || loc.from || (!loc.far && !english && text.split(/\s+/).length <= 2 ? capW(cleanWho(text.replace(/[.,!?]+$/, ''))) : '');
    if (english && !fr && !loc.far) return helloRetry(D, HELLO.notr, v);
    setPlayerName(g.name, fr); const abl = fr ? fromAbl(fr) : '';
    return helloNext(D, rp && !english ? rp : abl ? [`${abl} ${E.mI(abl)} geldin? Hoş geldin!`, `All the way from ${fr}? Welcome!`] : ['Çok uzaktan, ha? Hoş geldin!', 'From far away, eh? Welcome!']);
  }
  const ai = v ? { name: nmCap(v.name), from: capW(cleanWho(v.from)) } : {};
  const name = ai.name || loc.name || (how === 'idea' && g.name) || '';
  const from = ai.from || loc.from || (how === 'idea' && g.from) || '', far = !!loc.far && !from;
  const same = (a, b) => E.loose(a) === E.loose(b);
  const sure = how !== 'typed' || (ai.name && (!loc.name || same(ai.name, loc.name))) || (!v && loc.name && loc.strong);
  if (!name) return helloRetry(D, english ? HELLO.notr : rp || QMAP.q1.nudge, v);
  if (english) { // you told her in English: she catches the name, and hands you the Turkish to say
    setPlayerName(name, from); g.hiName = 1; persistGame(); const L = identityLines();
    if (!last.fix) { last.fix = { better: L.intro[0], note: 'Here it is in Turkish: tap it below to say it.' }; delete last.ok; }
    D.hello = { stage: 'who' }; D.opts = [{ tr: L.intro[0], en: L.intro[1] }];
    npcSays(D, [`${g.name}! Ne güzel isim. Hadi, bir de Türkçe söyle!`, `${g.name}! What a lovely name. Come on, now say it in Turkish!`]);
    D.busy = false; dlgRender(); sfx('reply'); return;
  }
  if (!sure && !legacy) { D.hello = { stage: 'confirm', name, from, far }; D.busy = false; npcSays(D, [`${name}, değil mi?`, `${name}, is that right?`]); dlgRender(); sfx('reply'); return; }
  helloKnown(D, name, from, far || (legacy && !from), rp && how === 'typed' ? rp : null);
}
function helloRetry(D, l, v) {
  const st = D.hello.stage === 'from' ? 'from' : 'who'; D.hello = { stage: st, legacy: D.hello.legacy };
  const more = (v && Array.isArray(v.options) ? v.options : []).slice(0, 2).map(o => ({ tr: str(o && o.tr), en: str(o && o.en) })).filter(o => o.tr);
  D.opts = st === 'from' ? [fillChip('from'), FAR_IDEA] : [fillChip('who'), ...more];
  D.busy = false; npcSays(D, l); dlgRender(); sfx('reply');
}
/* the taps: is that your name, kızım or oğlum, how much Turkish */
function helloPick(v) {
  const D = DLG; if (!helloOn(D) || D.busy) return; const h = D.hello, g = game();
  const me = tr => D.msgs.push({ who: 'me', tr, chip: 1 });
  if (h.stage === 'confirm') {
    me(v === 'yes' ? 'Evet.' : 'Hayır.');
    if (v === 'yes') { if (h.resume) return helloFinish(D, null); return helloKnown(D, h.name, h.from, h.far); }
    D.hello = { stage: 'who' }; D.opts = [fillChip('who')]; D.fill = 'who'; D.hfFocus = 0; D.hf = { name: '', from: h.from || '' };
    npcSays(D, HELLO.again); dlgRender(); return;
  }
  if (h.stage === 'gender') {
    const c = HELLO_G.find(x => x[0] === v); if (!c) return;
    g.gender = v; persistGame(); SPR.clear(); me(c[1]);
    const nm = g.name;
    return helloNext(D, v === 'f' ? ['Tamam, kızım!', 'All right, dear girl!'] : v === 'm' ? ['Tamam, oğlum!', 'All right, dear boy!'] : nm ? [`Tamam, ${nm}!`, `All right, ${nm}!`] : ['Tamam, canım!', 'All right, dear!']);
  }
  if (h.stage === 'implist') { me('Yok.'); return helloFinish(D, HELLO_LR.noimp); } /* "Var" is the import (g-import), back through helloImported */
  if (h.stage === 'level') {
    const c = HELLO_L.find(x => x[0] === v); if (!c) return;
    setStart(v); me(c[1]);
    return helloFinish(D, HELLO_LR[v]);
  }
}
/* back from the word-list import (the link under "Türkçen nasıl?"): the list placed you, so she moves on */
function helloImported(D) {
  DLG = D; if (!helloOn(D)) { dlgRender(); return; }
  if ((D.hello.stage === 'level' || D.hello.stage === 'implist') && game().start && game().imported) { D.msgs.push({ who: 'me', tr: 'Kelime listem var.', chip: 1 }); return helloFinish(D, HELLO_LR.imp); }
  dlgRender();
}
/* "Benim adım ___. ___’den geliyorum.": the sentence with blanks for a total beginner; the suffix follows the place as you type */
function hfSuf(fr) {
  const t = String(fr || '').trim(); if (!t) return '’den';
  const w = trPlace(t), abl = fromAbl(capW(t)); if (!abl) return '’den';
  return lowTr(w) === lowTr(t) && abl.startsWith(capW(w)) ? abl.slice(w.length) : ` → ${abl}`;
}
function helloFill(D) {
  const who = D.fill === 'who', f = D.hf || (D.hf = { name: '', from: '' }), suf = hfSuf(f.from);
  if (!D.hfFocus) { D.hfFocus = 1; setTimeout(() => { const el = $(who && !f.name ? '#hName' : '#hFrom'); if (el && document.activeElement !== el) focusEl(el); }, 80); }
  return `<div class="hfill" role="group" aria-label="${who ? 'Your name and where you’re from' : 'Where you’re from'}">
    ${who ? `<p class="hf-s"><span>Benim adım</span><input id="hName" class="slot" type="text" value="${esc(f.name)}" maxlength="24" placeholder="adın" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="next" aria-label="Your first name"><span>.</span></p>` : ''}
    <p class="hf-s"><input id="hFrom" class="slot" type="text" value="${esc(f.from)}" maxlength="24" placeholder="${who ? 'şehrin' : 'şehrin, ülken'}" autocomplete="address-level2" autocapitalize="words" spellcheck="false" enterkeyhint="send" aria-label="Your city or country (optional)"><span class="hf-suf ${f.from.trim() ? '' : 'ph'}">${esc(suf)}</span><span>geliyorum.</span></p>
    <small class="hf-en">${who ? 'My name is … I’m from …' : 'I’m from …'} <i>No city? Leave it empty.</i></small>
    <div class="row end"><button class="btn alt" data-act="g-hfill" data-v="">Geri</button><button class="btn co" data-act="g-hsay">Söyle ▶</button></div></div>`;
}
function hfDraft() { const D = DLG; if (!helloOn(D) || !D.fill) return; const a = $('#hName'), b = $('#hFrom'); D.hf = D.hf || { name: '', from: '' }; if (a) D.hf.name = a.value; if (b) D.hf.from = b.value; }
function helloFillOpen(st) { const D = DLG; if (!helloOn(D) || D.busy) return; hfDraft(); D.fill = st || 0; D.hfFocus = 0; D.hf = D.hf || { name: '', from: '' }; if (st) sfx('pop'); dlgRender(); }
function helloSay() {
  const D = DLG; if (!helloOn(D) || !D.fill || D.busy) return; hfDraft();
  const who = D.fill === 'who', nm = nmCap(D.hf.name), fr = capW(cleanWho(D.hf.from));
  if (who && !nm) { sfx('no'); toast('Adını yaz · Write your name in the blank'); const el = $('#hName'); if (el) focusEl(el); return; }
  const abl = fr ? fromAbl(fr) : '', from = abl ? `${abl} geliyorum.` : FAR_IDEA.tr, text = who ? `Benim adım ${nm}. ${from}` : from;
  say(text, { who: 'me' });
  helloTurn(text, 'fill', who ? { name: nm, from: fr, far: !fr, strong: true } : { from: fr, far: !fr });
}
/* everything you'd say goes through the same door: typed, spoken, or a reply idea */
hooks.on('npcTurn', (D, text) => helloTyping(D) ? helloTurn(text) : breadLocal(D, text) ? breadTurn(text) : undefined, { order: -10, id: 'opening:hello' });
/* the chips and the fill-in, in place of the usual reply ideas */
function helloBody(D, showEn) {
  if (D.fill) return helloFill(D);
  const st = D.hello.stage, ch = (act, v, tr, en, i) => `<button class="ch" data-act="${act}" ${i != null ? `data-i="${i}"` : `data-v="${esc(v)}"`}><b>${esc(tr)}</b><small>${esc(en)}</small></button>`;
  let list = [];
  if (st === 'who' || st === 'from') list = D.opts.map((o, i) => o.fill ? ch('g-hfill', o.fill, o.tr, o.en) : ch('g-sugg', '', o.tr, o.en, i));
  else if (st === 'confirm') list = [ch('g-hello', 'yes', 'Evet.', 'Yes'), ch('g-hello', 'no', 'Hayır.', 'No')];
  else if (st === 'gender') list = HELLO_G.map(([v, tr, en]) => ch('g-hello', v, tr, en));
  else if (st === 'level') list = HELLO_L.filter(([v]) => !(game().imported && v === 'new')).map(([v, tr, en]) => ch('g-hello', v, tr, en));
  else if (st === 'implist') list = [`<button class="ch" data-act="g-import"><b>Var!</b><small>Yes: Duolingo, Anki or any list</small></button>`, ch('g-hello', 'no', 'Yok.', 'No')];
  if (!list.length) return '';
  const enOn = showEn || D.enT || !['who', 'from'].includes(st);
  return `<div class="chs talk hchs ${enOn ? 'en-on' : ''}">${list.join('')}</div>${st === 'level' && !game().imported ? `<button class="mimp" data-act="g-import">Kelime listem var · <small>I have a word list (Duolingo, Anki)</small></button>` : ''}`;
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target || !helloOn(DLG) || !DLG.fill) return;
  if (e.target.id === 'hName') { e.preventDefault(); e.stopPropagation(); const f = $('#hFrom'); if (f) focusEl(f); }
  else if (e.target.id === 'hFrom') { e.preventDefault(); e.stopPropagation(); helloSay(); }
}, true);
document.addEventListener('input', e => {
  if (!e.target || !['hName', 'hFrom'].includes(e.target.id)) return; hfDraft();
  if (e.target.id === 'hFrom') { const s = $('#dlg .hf-suf'); if (s) { s.textContent = hfSuf(e.target.value); s.classList.toggle('ph', !e.target.value.trim()); } }
});

/* ================= the first visit is one scene: Ayşe's welcome → Nermin's pouch → "catch a few words, then get bread".
   No closing and re-talking, no career picker in the middle (that comes after the bread, game2.js nextSetup). ================= */
function flowAfterQ1() {
  const sb = storyNext();
  if (sb && sb.id === 'pouch') { DLG = { kind: 'cut', b: sb, i: 0, then: 'q2' }; dlgRender(); sfx('pop'); const p = sb.pages[0]; if (p[0] !== 'nar') say(p[1], { who: sb.n }); return; }
  closeDlg();
}
/* the last page of the pouch cut hands straight over to Ayşe asking for bread (the give card, with its Accept) */
function cutThen(D) {
  if (!D || D.then !== 'q2' || questState(QMAP.q2) !== 'give') return false;
  DLG = { kind: 'give', n: NPC.ayse, q: QMAP.q2, flow: 1, enT: !game().start || game().start === 'new' ? 1 : 0 }; dlgRender(); sfx('talk'); if (S.settings.auto) say(QMAP.q2.give[0], { who: 'ayse' });
  return true;
}
/* q1's reward card stays small inside this scene: no rank row, no book panel; the first-heart note waits for the bread */
hooks.on('questWon', D => { if (D && D.q && D.q.id === 'q1' && DLG === D) { D.slim = 1; if (D.heartNote) { D.heartNote = 0; game().tips.friend = 0; persistGame(); } dlgRender(); } }, { id: 'opening:q1slim' });

/* your first words: everyday things (duck, apple, dog, milk), and the objective sends you to the grass before the bakery */
const STARTER = ['ördek', 'kuş', 'tavuk', 'köpek', 'kedi', 'elma', 'ağaç', 'çiçek', 'süt', 'peynir', 'yumurta'].filter(w => WDX[w]);
GPOOL.village = [...STARTER, ...GPOOL.village.filter(w => !STARTER.includes(w))];
/* "ekmek" waits in a bread basket by the bakery door, on the way to Mehmet */
SPOTS.push({ m: 'village', k: 'basket', x: 7, y: 13, w: 'ekmek' }); MAPS.village.SOLID[13][7] = true;
TIPS.first = ['İlk kelimeler', 'Walk through the tall grass next to Ayşe’s house: words jump out. Catch 3, then go to the bakery.'];
TIP_STALE.first = () => qDone('q2') || !firstWordsLeft(); /* "Catch 3, then go to the bakery" once that's done is noise */
const firstWordsLeft = () => Math.max(0, 3 - Object.values(game().words || {}).filter(x => x && WILD_SRC.includes(x.src)).length); // words you caught yourself, not gifts
hooks.on('objective', o => {
  if (o.q && o.q.id === 'q2' && !o.travel && questState(o.q) === 'open' && CURMAP === 'village' && pouchCap() && firstWordsLeft()) return { q: o.q, text: `İlk kelimelerini topla · Catch your first 3 words in the tall grass by Ayşe’s house (${3 - firstWordsLeft()}/3)`, first: 1 };
  return o;
}, { order: -10, id: 'opening:firstwords' });

/* ---- the bakery for a beginner: Mehmet asks what you'd like, you answer with a word ("ekmek") ---- */
const BREAD_WORDS = [['ekmek', 'bread'], ['su', 'water'], ['peynir', 'cheese']];
function breadInit(D) {
  if (!(game().start === 'new' || tier() === 0)) return; // day-one players: one word is enough
  D.words = 1; D.ideas = 1; D.opts = shuffle(BREAD_WORDS.map(([tr, en]) => ({ tr, en })));
}
/* "ekmek", "iki ekmek", "ekmek lütfen" all count; a short line or no AI is settled right here, a long one goes to the AI judge */
function breadLocal(D, text) {
  if (!D || D.kind !== 'quest' || !D.q || D.q.id !== 'q2' || D.busy || !text || qDone('q2')) return false;
  const t = lowTr(E.loose(text)), short = t.split(/\s+/).length <= 4;
  return /ekmek/.test(t) ? (D.words || short || !SAMPLE || aiOff(D)) : !!(D.words && short && BREAD_WORDS.some(([w]) => t.includes(w)));
}
async function breadTurn(text) {
  const D = DLG, t = lowTr(E.loose(text)), copied = tappedLine(D, text);
  D.showLog = 0; D.msgs.push({ who: 'me', tr: text, copied }); D.draft = ''; D.opts = []; D.busy = true; D.err = ''; dlgRender(); sfx('send');
  const tok = D.tok = (D.tok || 0) + 1; game().stats.talk++; await wait(450); if (D.tok !== tok || DLG !== D) return;
  const last = D.msgs[D.msgs.length - 1], ok = /ekmek/.test(t);
  last.score = copied ? 1 : ok && /iki|lütfen|lutfen|ne kadar/.test(t) ? 3 : 2; last.xp = { 3: 8, 2: 5, 1: 2 }[last.score]; addXP(last.xp);
  if (ok) { if (!copied) last.ok = /iki/.test(t) ? 'Just right: “iki ekmek”, two loaves.' : 'Kendi kelimenle söyledin! · You said it in your own words!'; D.grade = last.score >= 3 ? 'great' : 'good'; D.outcome = 'Fresh bread for Ayşe Teyze’s table.'; return questWin(D.q.win); }
  const w = BREAD_WORDS.find(([x]) => t.includes(x)) || ['', ''], W = w[0] ? w[0][0].toUpperCase() + w[0].slice(1) : '';
  D.msgs.push({ who: 'npc', tr: `${W ? `${W} ${E.mI(W)}?` : 'Hı?'} Kusura bakmayın, burası fırın. Ekmek var, sıcak sıcak!`, en: `${W ? w[1][0].toUpperCase() + w[1].slice(1) : 'That'}? Sorry, this is a bakery. There’s bread, piping hot!` });
  D.opts = BREAD_WORDS.filter(([x]) => x !== w[0]).map(([tr, en]) => ({ tr, en })); D.busy = false; dlgRender(); sfx('reply'); if (S.settings.auto) say(D.msgs[D.msgs.length - 1].tr);
}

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
  if (DLG && ['bag', 'desk', 'train', 'kur'].includes(DLG.kind)) { LFX_Q = []; LFX_ON = false; return; }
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
dialog('phr', dlgPhr);
function dlgPhr(D) {
  if (D.kind !== 'phr') return '';
  const all = [...(game().phr || [])].reverse(), per = 6, pages = Math.max(1, Math.ceil(all.length / per)), p = Math.min(D.page || 0, pages - 1), list = all.slice(p * per, p * per + per);
  return `<div class="dh"><div class="plate">Sözlerim<small>${all.length} phrases · My phrases</small></div><button class="x" data-act="g-pmenu" aria-label="Back">×</button></div>
    ${list.length ? `<ul class="phl">${list.map(tr => `<li><div><b>${esc(tr)}</b><small>${esc(phrEn(tr))}</small></div>${spk(tr.replace(/…/g, ''))}</li>`).join('')}</ul>` : '<p class="note">Villagers will teach you phrases — they land here. · Henüz yok.</p>'}
    ${pages > 1 ? `<div class="row end"><button class="btn" data-act="g-phrpg" data-v="-1" ${p ? '' : 'disabled'}>‹</button><span class="note">${p + 1} / ${pages}</span><button class="btn" data-act="g-phrpg" data-v="1" ${p < pages - 1 ? '' : 'disabled'}>›</button></div>` : ''}`;
}
