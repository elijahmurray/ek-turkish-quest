/* Standalone runtime: stands in for the Claude artifact runtime outside claude.ai.
   AI calls go straight from the browser to the Anthropic API with the player's own key,
   or to a proxy URL if one is configured. Saves stay in this browser. */
(function () {
  if (window.claude && typeof window.claude.use === 'function') return;
  const KEY = (window.EK_STORAGE || 'ek') + '.ai'; // the pack's storage prefix (build_standalone sets it)
  const cfg = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  /* one request with a 20s timeout; the body read counts too. A network failure or a 5xx gets one retry, a 429 never */
  const TIMEOUT = window.EK_TIMEOUT || 20000;
  async function once(url, init) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), TIMEOUT);
    try {
      const r = await fetch(url, { ...(window.ekAccount?.options?.(url, init) || init), signal: ac.signal });
      let j = null; try { j = await r.json(); } catch (e) { if (ac.signal.aborted) throw e; }
      return { status: r.status, ok: r.ok, j };
    } catch (e) { throw { code: ac.signal.aborted ? 'timeout' : 'network' }; } finally { clearTimeout(t); }
  }
  async function send(url, init) {
    let r = await once(url, init).catch(e => e);
    if (r.code === 'network' || r.status >= 500) { await new Promise(f => setTimeout(f, 800)); r = await once(url, init).catch(e => e); }
    if (r.code) throw r;
    return r;
  }
  async function call(prompt) {
    const c = cfg();
    const px = c.proxy || window.EK_PROXY;
    if (!c.key && px) {
      const r = await send(px, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt }) });
      /* the proxy says "daily limit" when the day's budget is spent and "credits" when this player's daily credits are
         (both back at midnight UTC); a bare 429 is the per-hour limit */
      if (r.status === 429) { const er = (r.j && r.j.error) || ''; throw er === 'credits' ? { code: 'rate_limited', credits: true } : { code: 'rate_limited', daily: /daily limit/i.test(er), hourly: !/daily limit/i.test(er) }; }
      if (!r.ok) throw { code: 'error' };
      return (r.j && r.j.text) || '';
    }
    const r = await send('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: c.model || 'claude-haiku-5-5', max_tokens: 1200, messages: [{ role: 'user', content: prompt }] }),
    });
    if (r.status === 401 || r.status === 403) throw { code: 'not_granted' };
    if (r.status === 429) throw { code: 'rate_limited' };
    if (!r.ok) throw { code: 'error' };
    return ((r.j && r.j.content) || []).filter(b => b.type === 'text').map(b => b.text).join('');
  }
  function sample() {
    const f = async (prompt, opts = {}) => { const text = await call(prompt); if (opts.onText) opts.onText({ text, delta: text }); return { text, truncated: false }; };
    return f;
  }
  window.claude = { use: async name => {
    const c = cfg();
    if (name === 'sample') return (c.key || c.proxy || window.EK_PROXY) ? sample() : null;
    return null;
  } };
  window.ekStandaloneBox = () => {
    const c = cfg(), on = !!(c.key || c.proxy);
    return `<div class="pcard" style="margin:12px 0 18px"><p class="lead">AI conversations</p>
      <p class="note" style="margin:4px 0 10px">${on ? 'Connected — villagers can talk freely.' : 'Without a key, villagers stick to scripted lines and multiple choice.'} Paste an Anthropic API key (console.anthropic.com). It stays in this browser and is sent only to Anthropic.</p>
      <input id="ekKey" type="password" placeholder="sk-ant-…" value="${c.key ? '••••••••' : ''}" autocomplete="off" style="width:100%;min-height:46px;border-radius:10px;padding:0 12px">
      <div class="row" style="margin-top:8px"><button class="btn" data-sa="save">Save key</button>${on ? '<button class="btn line" data-sa="clear">Remove</button>' : ''}</div></div>`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-sa]'); if (!b) return;
    const c = cfg();
    if (b.dataset.sa === 'save') { const v = (document.getElementById('ekKey').value || '').trim(); if (v && !v.startsWith('••')) { c.key = v; localStorage.setItem(KEY, JSON.stringify(c)); location.reload(); } }
    if (b.dataset.sa === 'clear') { delete c.key; delete c.proxy; localStorage.setItem(KEY, JSON.stringify(c)); location.reload(); }
  });
})();
