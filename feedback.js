/* ================= feedback: players tell the maker what's working and what isn't. One card, from the bag.
   Sends the text, an optional email, and a little context (build, map, quest, level, device) to POST /api/feedback.
   Only on the standalone server (window.EK_PROXY); the claude.ai artifact has nowhere to send it. ================= */
const FB_KINDS = [['love', 'Sevdim', 'Loved it'], ['confused', 'Kafam karıştı', 'Confusing'], ['bug', 'Hata', 'Bug'], ['idea', 'Fikir', 'Idea']];
const fbOn = () => !!window.EK_PROXY;
let FB_ERR = ''; window.addEventListener('error', e => { FB_ERR = String(e.message || '').slice(0, 200); });
function fbContext() {
  const g = game(), o = (() => { try { return objective(); } catch (e) { return {}; } })();
  return { build: typeof EK_BUILD !== 'undefined' ? EK_BUILD : '', deploy: window.EK_DEPLOY || '', map: CURMAP, quest: o && o.q ? o.q.id : '', level: level(), start: g.start || '', imported: !!g.imported,
    done: Object.keys(g.q || {}).filter(k => g.q[k] === 'done').length, ua: navigator.userAgent.slice(0, 160), screen: `${innerWidth}x${innerHeight}`, lastError: FB_ERR };
}
function openFeedback() { DLG = { kind: 'fb', mood: '', text: '', email: '', busy: 0, sent: 0, err: '' }; dlgRender(); sfx('menu'); setTimeout(() => { const t = $('#fbText'); if (t) focusEl(t); }, 50); }
function fbDraft() { const D = DLG; if (!D || D.kind !== 'fb') return; const t = $('#fbText'), m = $('#fbMail'); if (t) D.text = t.value; if (m) D.email = m.value; }
dialog('fb', dlgFeedback);
function dlgFeedback(D) {
  if (D.kind !== 'fb') return '';
  const head = `<div class="dh"><div class="plate">Geri bildirim<small>Feedback · the maker reads every one</small></div><button class="x" data-act="g-close" aria-label="Close">×</button></div>`;
  if (D.sent) return `${head}<p class="fb-thx"><b>Sağ ol!</b> <span>Thank you — it’s on its way.</span></p><div class="row end"><button class="btn co" data-act="g-close">Tamam ▶</button></div>`;
  return `${head}<div class="meet fb">
    <div class="mchips fb-k">${FB_KINDS.map(([k, tr, en]) => `<button class="${D.mood === k ? 'on' : ''}" data-act="g-fbmood" data-v="${k}" aria-pressed="${D.mood === k}"><b>${tr}</b><small>${en}</small></button>`).join('')}</div>
    <label class="fb-l" for="fbText">Ne düşünüyorsun? <small>What’s on your mind?</small></label>
    <textarea id="fbText" maxlength="2000" placeholder="${D.mood === 'bug' ? 'Ne oldu? · What happened, and what did you expect?' : 'Yaz… · Write anything'}">${esc(D.text)}</textarea>
    <label class="fb-l" for="fbMail">E-posta <small>Optional — only if you’d like a reply</small></label>
    <input type="email" id="fbMail" maxlength="120" autocomplete="email" value="${esc(D.email)}" placeholder="sen@ornek.com">
    <p class="fb-n">Also sends your level, where you are in the game and your device type — nothing else.</p>
    ${D.err ? `<p class="fb-e">${esc(D.err)}</p>` : ''}
    <div class="row end"><button class="btn co" data-act="g-fbsend" ${D.busy ? 'disabled' : ''}>${D.busy ? 'Gönderiliyor…' : 'Gönder ▶'}</button></div></div>`;
}
async function fbSend() {
  const D = DLG; if (!D || D.kind !== 'fb' || D.busy) return; fbDraft();
  if (!D.text.trim()) { D.err = 'Birkaç kelime yaz · Write a few words first'; dlgRender(); sfx('no'); return; }
  D.busy = 1; D.err = ''; dlgRender();
  try {
    const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: D.mood || 'note', text: D.text.trim(), email: D.email.trim(), ctx: fbContext() }) });
    if (DLG !== D) return;
    if (r.status === 429) throw new Error('Çok fazla mesaj — biraz sonra tekrar dene · Too many messages, try again later');
    if (!r.ok) throw new Error('Gönderilemedi · Couldn’t send — try again');
    D.sent = 1; D.busy = 0; sfx('ok');
  } catch (e) { if (DLG !== D) return; D.busy = 0; D.err = e.message || 'Gönderilemedi · Couldn’t send'; sfx('no'); }
  dlgRender();
}
document.addEventListener('input', e => { if (e.target && (e.target.id === 'fbText' || e.target.id === 'fbMail')) { fbDraft(); const x = $('.fb-e'); if (x && DLG && DLG.err) { DLG.err = ''; x.remove(); } } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && DLG && DLG.kind === 'fb') { e.preventDefault(); fbSend(); } }, true);
