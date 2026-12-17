/* Standalone neural voice: when the server offers /api/tts (it sets window.EK_TTS), give the game the same
   `tts` capability the Claude app provides — speak(text, {language, rate, voice}) and stop(). Any failure (offline,
   credits used up, autoplay blocked) rejects, and the game falls back to the browser's own voice. */
(function () {
  if (!window.EK_TTS || !window.ekStandaloneBox || !window.claude) return; // only on our standalone server
  const URLS = new Map(), MAXC = 150; // recent lines as object URLs, so replays are instant and free
  let cur = null, coolUntil = 0; // after a 429 (credits used up), use the browser voice for a while
  const stop = () => { if (cur) { const c = cur; cur = null; c.a.pause(); c.done(); } };
  async function audioUrl(text, lang, rate, voice) {
    const q = `${window.EK_TTS}?l=${lang}&r=${(Math.round(rate * 20) / 20).toFixed(2)}${voice ? '&v=' + encodeURIComponent(voice) : ''}&t=${encodeURIComponent(text)}`;
    if (URLS.has(q)) { const u = URLS.get(q); URLS.delete(q); URLS.set(q, u); return u; }
    if (Date.now() < coolUntil) throw { code: 'unavailable' };
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
    let r; try { r = await fetch(q, { ...window.ekAccount?.options?.(q), signal: ctl.signal }); } finally { clearTimeout(to); }
    if (r.status === 429) coolUntil = Date.now() + 5 * 60e3;
    if (!r.ok) throw { code: r.status === 503 ? 'not_granted' : 'unavailable' };
    const u = URL.createObjectURL(await r.blob()); URLS.set(q, u);
    if (URLS.size > MAXC) { const [k, old] = URLS.entries().next().value; URLS.delete(k); URL.revokeObjectURL(old); }
    return u;
  }
  const tts = {
    speak(text, o = {}) {
      stop();
      const lang = o.language === 'en' ? 'en' : 'tr', rate = o.rate || 1;
      return new Promise((res, rej) => {
        const me = { a: new Audio(), done: res }; cur = me;
        audioUrl(String(text).slice(0, 400), lang, rate, o.voice).then(u => {
          if (cur !== me) return res(); // stopped or replaced while loading
          me.a.src = u; me.a.onended = () => { if (cur === me) cur = null; res(); };
          me.a.onerror = () => { if (cur === me) cur = null; rej({ code: 'unavailable' }); };
          return me.a.play();
        }).catch(e => { if (cur === me) cur = null; rej(e && e.code ? e : { code: 'unavailable' }); });
      });
    },
    stop,
  };
  const use = window.claude.use;
  window.claude.use = async name => name === 'tts' ? tts : use(name);
})();
