// Optional host for Railway (or any Node 18+ box): serves the game and proxies AI calls
// with your own ANTHROPIC_API_KEY, so players don't need a key. Basic per-IP rate limit,
// plus a total daily spend cap across all players (EK_DAILY_BUDGET_USD, UTC day, in memory).
// Optional neural voice at /api/tts (Google Cloud TTS, see tts.js), charged to the same budget.
// With DATABASE_URL (Postgres), accounts.js adds anonymous players, save codes, cloud saves and per-player daily
// credits, and the daily budget is kept in the database. Without it, everything below runs in memory as before.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const PACK = require('./pack'); // the game this server hosts (dist/game.json): its default model, its name in the logs
const KEY = process.env.ANTHROPIC_API_KEY, MODEL = process.env.EK_MODEL || (PACK.server || {}).model || 'claude-haiku-5-5';
const UPSTREAM = process.env.EK_UPSTREAM_URL || 'https://api.anthropic.com/v1/messages';
const LIMIT = +(process.env.EK_CALLS_PER_HOUR || 120), hits = new Map();
// Spend cap. Default prices are Claude Haiku 5.5 list prices (prompts up to 100k tokens; prompts here
// are capped at 50k chars): $0.10 / MTok input, $0.50 / MTok output.
// Source: https://platform.claude.com/docs/en/about-claude/pricing (checked 2026-12-13).
// If you change EK_MODEL, set EK_PRICE_IN_PER_MTOK / EK_PRICE_OUT_PER_MTOK to match it.
const BUDGET = +(process.env.EK_DAILY_BUDGET_USD || 10), MAX_OUT = 1200;
const PRICE_IN = +(process.env.EK_PRICE_IN_PER_MTOK || 0.10), PRICE_OUT = +(process.env.EK_PRICE_OUT_PER_MTOK || 0.50);
const cost = (inTok, outTok) => (inTok * PRICE_IN + outTok * PRICE_OUT) / 1e6;
const today = () => new Date().toISOString().slice(0, 10); // UTC calendar day
let day = today(), spent = 0, reserved = 0; // reserved = worst-case cost of calls still in flight
const roll = () => { const d = today(); if (d !== day) { day = d; spent = 0; } };
const ipOf = req => (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const acc = process.env.DATABASE_URL ? require('./accounts')({ url: process.env.DATABASE_URL, ipOf, budgetUsd: BUDGET,
  freeUsd: +(process.env.EK_FREE_USD_PER_DAY || (PACK.server || {}).freeUsdPerDay || 0.10), ipMult: +(process.env.EK_FREE_IP_MULT || 3) }) : null;
// Shared by every paid upstream (AI and voice): reserve the worst case first, settle to the real cost after.
// tryReserve resolves to a hold (pass it to settle) or { error } ('daily limit', or 'credits' when this player's
// daily allowance is used up). With a database the player's allowance, the IP cap and the global budget are all
// checked in one Postgres transaction; without one it's the in-memory global budget only.
async function tryReserve(usd, req, res) {
  if (acc) { const r = await acc.reserve(req, res, usd); return r.ok ? r.hold : { error: r.error }; }
  roll(); if (spent + reserved + usd > BUDGET) return { error: 'daily limit' }; reserved += usd; return { usd };
}
async function settle(hold, actual) {
  if (acc) return acc.settle(hold, actual);
  reserved -= hold.usd; roll(); spent += actual;
}
const tts = require('./tts')({ tryReserve, settle, ipOf });
// Commit Railway is serving (shown in Ayarlar next to the build stamp), so it's clear what's live.
const DEPLOY = (process.env.RAILWAY_GIT_COMMIT_SHA || '').slice(0, 7);
const page = () => fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace('<head>', `<head><script>window.EK_PROXY="/api/sample"${tts.enabled ? ';window.EK_TTS="/api/tts"' : ''}${acc ? ';window.EK_ACCOUNTS=1' : ''}${DEPLOY ? `;window.EK_DEPLOY=${JSON.stringify(DEPLOY)}` : ''}</script>`);
// The page, compressed when the browser accepts it (brotli, else gzip): 1.4 MB → about 0.4 MB. Cached per origin and
// encoding until index.html changes (a deploy replaces it), so each variant is compressed once.
const PAGE_CACHE = new Map();
function pageEncoding(req) {
  const ae = String(req.headers['accept-encoding'] || '').toLowerCase();
  const ok = n => ae.split(',').some(p => { const [name, ...ps] = p.trim().split(';'); const q = ps.find(x => x.trim().startsWith('q=')); return name.trim() === n && !(q && +q.trim().slice(2) === 0); });
  return ok('br') ? 'br' : ok('gzip') ? 'gzip' : '';
}
// Only explicitly enabled pack integrations can frame the game. The legacy
// return-link allowlist does not confer permission to embed it.
const frameParents = Object.values(PACK.integrations || {}).filter(i => i.embed === true).map(i => new URL(i.origin).origin);
const framePolicy = "frame-ancestors 'self'" + frameParents.map(o => ' ' + o).join('') +
  (process.env.NODE_ENV === 'development' && !process.env.RAILWAY_ENVIRONMENT_ID ? ' http://localhost:*' : '');
function sendPage(req, res) {
  res.setHeader('Content-Security-Policy', framePolicy);
  const origin = originOf(req), enc = pageEncoding(req);
  let mt = 0; try { mt = fs.statSync(path.join(__dirname, '..', 'index.html')).mtimeMs; } catch (e) {}
  const key = enc + '|' + origin; let hit = PAGE_CACHE.get(key);
  if (!hit || hit.mt !== mt) {
    const raw = Buffer.from(page().split('__ORIGIN__').join(origin), 'utf8');
    const body = enc === 'br' ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } })
      : enc === 'gzip' ? zlib.gzipSync(raw, { level: 9 }) : raw;
    if (PAGE_CACHE.size > 32) PAGE_CACHE.clear();
    PAGE_CACHE.set(key, hit = { mt, body });
  }
  const h = { 'content-type': 'text/html; charset=utf-8', 'vary': 'Accept-Encoding', 'content-length': hit.body.length };
  if (enc) h['content-encoding'] = enc;
  res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : hit.body);
}
const STATIC = { '/og.png': ['og.png', 'image/png'], '/icon-192.png': ['icon-192.png', 'image/png'], '/icon-512.png': ['icon-512.png', 'image/png'], '/apple-touch-icon.png': ['apple-touch-icon.png', 'image/png'], '/favicon.ico': ['icon-192.png', 'image/png'], '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'] };
// absolute URLs for the share tags: link previews need https://host/og.png, so fill __ORIGIN__ from the request
const originOf = req => { const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim().replace(/[^\w.:-]/g, ''); const proto = String(req.headers['x-forwarded-proto'] || (host.startsWith('localhost') ? 'http' : 'https')).split(',')[0].trim() === 'http' ? 'http' : 'https'; return proto + '://' + host; };
// Player feedback: logged as one JSON line starting with [feedback] (search Railway logs for it), and posted to
// EK_FEEDBACK_WEBHOOK if set (a Slack or Discord incoming-webhook URL). 5 per IP per hour; 8 KB max.
const FB_WEBHOOK = process.env.EK_FEEDBACK_WEBHOOK || '', fbHits = new Map();
function feedback(req, res) {
  const ip = ipOf(req), now = Date.now(), h = (fbHits.get(ip) || []).filter(t => now - t < 3600e3);
  const done = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
  if (h.length >= 5) return done(429, { error: 'slow down' });
  if (!/application\/json/.test(req.headers['content-type'] || '')) return done(415, { error: 'json only' });
  let body = ''; req.on('data', c => { body += c; if (body.length > 8192) req.destroy(); });
  req.on('end', async () => {
    let d; try { d = JSON.parse(body); } catch (e) { return done(400, { error: 'bad json' }); }
    const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, n);
    const text = clip(d.text, 2000).trim(); if (!text) return done(400, { error: 'empty' });
    h.push(now); fbHits.set(ip, h);
    const ctx = d.ctx && typeof d.ctx === 'object' ? Object.fromEntries(Object.entries(d.ctx).slice(0, 20).map(([k, v]) => [clip(k, 30), clip(v, 200)])) : {};
    const item = { at: new Date().toISOString(), kind: clip(d.kind, 20), text, email: clip(d.email, 120), ctx, host: clip(req.headers.host, 80) };
    console.log('[feedback] ' + JSON.stringify(item));
    if (FB_WEBHOOK) {
      const msg = `*${item.kind}* · Lv ${ctx.level || '?'} · ${ctx.map || ''} ${ctx.quest || ''} · ${ctx.screen || ''}${item.email ? ' · ' + item.email : ''}\n${text}${ctx.lastError ? '\n_error: ' + ctx.lastError + '_' : ''}`;
      fetch(FB_WEBHOOK, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: msg, content: msg.slice(0, 1900) }) }).catch(e => console.error('feedback webhook:', e.message));
    }
    done(200, { ok: true });
  });
}
const server = http.createServer(async (req, res) => {
  // share card, icons and manifest (dist/public); everything else that isn't /api/ gets the game page
  const pub = STATIC[req.url.split('?')[0]];
  if ((req.method === 'GET' || req.method === 'HEAD') && pub) { try { const b = fs.readFileSync(path.join(__dirname, '..', 'public', pub[0])); res.writeHead(200, { 'content-type': pub[1], 'content-length': b.length, 'cache-control': 'public, max-age=86400' }); return res.end(req.method === 'HEAD' ? undefined : b); } catch (e) { res.writeHead(404); return res.end(); } }
  if (req.method === 'GET' && req.url === '/api/budget') {
    let b; try { b = acc ? await acc.budget() : (roll(), { day, spentUsd: +spent.toFixed(6), budgetUsd: BUDGET }); } catch (e) { res.writeHead(500); return res.end('{}'); }
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(b));
  }
  if (req.method === 'POST' && req.url === '/api/feedback') return feedback(req, res);
  if (acc && req.url.startsWith('/api/') && await acc.handle(req, res)) return;
  if (req.method === 'GET' && req.url.startsWith('/api/tts?')) return tts.handle(req, res);
  if (req.method === 'POST' && req.url === '/api/sample') {
    if (!KEY) { res.writeHead(503); return res.end('{"error":"no key"}'); }
    const ip = ipOf(req), now = Date.now();
    const h = (hits.get(ip) || []).filter(t => now - t < 3600e3); if (h.length >= LIMIT) { res.writeHead(429); return res.end('{}'); } h.push(now); hits.set(ip, h);
    let body = ''; req.on('data', c => { body += c; if (body.length > 60000) req.destroy(); });
    req.on('end', async () => {
      let prompt;
      try { prompt = JSON.parse(body || '{}').prompt; } catch (e) {}
      if (!prompt) { res.writeHead(400); return res.end('{}'); }
      prompt = String(prompt).slice(0, 50000);
      // Reserve the worst case before calling, so concurrent calls can't push spend past the budget.
      const worst = cost(Math.ceil(prompt.length / 3), MAX_OUT);
      let hold; try { hold = await tryReserve(worst, req, res); } catch (e) { console.error('reserve:', e.message); res.writeHead(503); return res.end('{}'); }
      if (hold.error) { res.writeHead(429, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ error: hold.error })); }
      let charge = worst; // if we can't tell what happened, keep the worst case
      try {
        const r = await fetch(UPSTREAM, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: MODEL, max_tokens: MAX_OUT, messages: [{ role: 'user', content: prompt }] }) });
        const j = await r.json(); const u = j.usage;
        if (u) charge = cost(u.input_tokens || 0, u.output_tokens || 0); else if (!r.ok) charge = 0; // API errors aren't billed
        const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
        res.writeHead(r.ok ? 200 : 502, { 'content-type': 'application/json' }); res.end(JSON.stringify({ text }));
      } catch (e) { res.writeHead(400); res.end('{}'); }
      finally { settle(hold, charge); } // settle to actual usage (on the current UTC day)
    });
    return;
  }
  sendPage(req, res);
});
const listen = () => server.listen(process.env.PORT || 3000, () => console.log(`${PACK.id || 'game'}: listening on port ${process.env.PORT || 3000}, model ${MODEL}`));
if (acc) acc.init().then(listen, e => { console.error('database setup failed:', e.message); process.exit(1); });
else listen();
