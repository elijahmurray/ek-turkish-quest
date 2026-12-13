// Optional host for Railway (or any Node 18+ box): serves the game and proxies AI calls
// with your own ANTHROPIC_API_KEY, so players don't need a key. Basic per-IP rate limit.
const http = require('http'), fs = require('fs'), path = require('path');
const KEY = process.env.ANTHROPIC_API_KEY, MODEL = process.env.EK_MODEL || 'claude-haiku-5-5';
const LIMIT = +(process.env.EK_CALLS_PER_HOUR || 120), hits = new Map();
const page = () => fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace('<head>', '<head><script>window.EK_PROXY="/api/sample"</script>');
http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/sample') {
    if (!KEY) { res.writeHead(503); return res.end('{"error":"no key"}'); }
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), now = Date.now();
    const h = (hits.get(ip) || []).filter(t => now - t < 3600e3); if (h.length >= LIMIT) { res.writeHead(429); return res.end('{}'); } h.push(now); hits.set(ip, h);
    let body = ''; req.on('data', c => { body += c; if (body.length > 60000) req.destroy(); });
    req.on('end', async () => {
      try {
        const { prompt } = JSON.parse(body || '{}'); if (!prompt) throw new Error('no prompt');
        const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: MODEL, max_tokens: 1200, messages: [{ role: 'user', content: String(prompt).slice(0, 50000) }] }) });
        const j = await r.json(); const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
        res.writeHead(r.ok ? 200 : 502, { 'content-type': 'application/json' }); res.end(JSON.stringify({ text }));
      } catch (e) { res.writeHead(400); res.end('{}'); }
    });
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(page());
}).listen(process.env.PORT || 3000);
