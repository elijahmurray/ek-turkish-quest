// Neural voice for the standalone game: GET /api/tts?t=<text>&l=tr|en&r=<rate> -> audio/mpeg.
// Google Cloud Text-to-Speech (Chirp 3 HD by default). Dependency-free.
//
// Auth (set one):
//   GOOGLE_TTS_API_KEY      an API key restricted to the Cloud Text-to-Speech API (sent as x-goog-api-key)
//   GOOGLE_TTS_CREDENTIALS  a service-account JSON key (the whole JSON as one env var); documented auth path
// Voices: the pack's game.json lang.tts.voices (Nazar: tr-TR-Chirp3-HD-Aoede, en-US-Chirp3-HD-Aoede); EK_TTS_VOICE_<LANG>
// (EK_TTS_VOICE_TR, EK_TTS_VOICE_EN) overrides one.
// Turkish voice list: https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types (checked 2026-12-13).
// Cost: EK_TTS_PRICE_PER_MCHARS (default 30, roughly Chirp 3 HD's list price; WaveNet is ~4). Every synthesis is
// charged against the same daily budget as the AI calls (and, with DATABASE_URL, the player's daily credits). Cached lines are free: each distinct line is paid for once
// per server process (or once ever with EK_TTS_CACHE_DIR on a persistent volume), and browsers cache the audio too.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const E = process.env;
const API_KEY = E.GOOGLE_TTS_API_KEY || '';
let SA = null; try { if (E.GOOGLE_TTS_CREDENTIALS) SA = JSON.parse(E.GOOGLE_TTS_CREDENTIALS); } catch (e) { console.error('GOOGLE_TTS_CREDENTIALS is not valid JSON; neural voice is off'); }
const UPSTREAM = E.EK_TTS_UPSTREAM_URL || 'https://texttospeech.googleapis.com/v1/text:synthesize';
const TOKEN_URL = E.EK_TTS_TOKEN_URL || 'https://oauth2.googleapis.com/token';
const PACK_VOICES = ((require('./pack').lang || {}).tts || {}).voices || { tr: 'tr-TR-Chirp3-HD-Aoede', en: 'en-US-Chirp3-HD-Aoede' };
const VOICE = Object.fromEntries(Object.entries(PACK_VOICES).map(([l, v]) => [l, E['EK_TTS_VOICE_' + l.toUpperCase()] || v]));
const LANG0 = Object.keys(VOICE)[0]; // the language a request without a known ?l= gets (the pack's target language)
// the voice's language code: the start of its name (tr-TR-Chirp3-HD-Aoede -> tr-TR)
const langCode = lang => (/^[a-z]{2,3}-[A-Z]{2}(?=-)/.exec(VOICE[lang]) || [lang === 'tr' ? 'tr-TR' : 'en-US'])[0];
// Per-character voices: the client may ask for one Chirp 3 HD voice by its short name (?v=Charon). Only these
// names are accepted, so the request can't pick an arbitrary (pricier) voice model.
const CHIRP = new Set(['Achernar', 'Aoede', 'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Gacrux', 'Kore', 'Laomedeia', 'Leda', 'Pulcherrima', 'Sulafat', 'Vindemiatrix', 'Zephyr',
  'Achird', 'Algenib', 'Algieba', 'Alnilam', 'Charon', 'Enceladus', 'Fenrir', 'Iapetus', 'Orus', 'Puck', 'Rasalgethi', 'Sadachbia', 'Sadaltager', 'Schedar', 'Umbriel', 'Zubenelgenubi']);
const voiceName = (lang, v) => CHIRP.has(v) && /-Chirp3-HD-/.test(VOICE[lang]) ? VOICE[lang].replace(/-Chirp3-HD-.*/, '-Chirp3-HD-' + v) : VOICE[lang];
const PRICE = +(E.EK_TTS_PRICE_PER_MCHARS || 30), MAXLEN = 400;
const PER_HOUR = +(E.EK_TTS_PER_HOUR || 300); // new (uncached) lines per IP per hour; cached lines don't count
const CACHE_MAX = +(E.EK_TTS_CACHE_MB || 64) * 1e6, DIR = E.EK_TTS_CACHE_DIR || '';
const enabled = !!(API_KEY || (SA && SA.client_email && SA.private_key));

// Only published lines are safe to keep on disk or in the browser cache.
// Generated dialogue (including names) stays in the bounded in-memory cache.
let published = '';
try { published = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); } catch (_) {}
const mem = new Map(); let memBytes = 0;           // LRU: Map keeps insertion order; re-insert on hit
const inflight = new Map(), hits = new Map();
const remember = (k, buf) => { if (mem.has(k)) return; mem.set(k, buf); memBytes += buf.length; for (const [o, b] of mem) { if (memBytes <= CACHE_MAX) break; mem.delete(o); memBytes -= b.length; } };
const fromCache = (k, scripted) => {
  const b = mem.get(k); if (b) { mem.delete(k); mem.set(k, b); return b; }
  if (DIR && scripted) { try { const f = fs.readFileSync(path.join(DIR, k + '.mp3')); remember(k, f); return f; } catch (e) {} }
  return null;
};

// Service-account auth: sign a JWT with node's crypto and swap it for an access token (cached until near expiry).
let tok = null;
const b64u = x => Buffer.from(x).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
async function token() {
  if (tok && tok.exp - 60 > Date.now() / 1000) return tok.v;
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({ iss: SA.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(SA.private_key);
  const r = await fetch(TOKEN_URL, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + b64u(sig) }) });
  const j = await r.json(); if (!r.ok || !j.access_token) throw new Error('token ' + r.status);
  tok = { v: j.access_token, exp: now + (j.expires_in || 3600) }; return tok.v;
}

async function synth(text, lang, rate, name) {
  const headers = { 'content-type': 'application/json' };
  if (API_KEY) headers['x-goog-api-key'] = API_KEY; else headers.authorization = 'Bearer ' + await token();
  const r = await fetch(UPSTREAM, { method: 'POST', headers, body: JSON.stringify({ input: { text }, voice: { languageCode: langCode(lang), name }, audioConfig: { audioEncoding: 'MP3', speakingRate: rate } }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.audioContent) { const e = new Error('tts ' + r.status + ' ' + JSON.stringify(j.error || j).slice(0, 200)); e.billed = false; throw e; }
  return Buffer.from(j.audioContent, 'base64');
}

module.exports = function makeTts({ tryReserve, settle, ipOf }) {
  const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
  async function handle(req, res) {
    if (!enabled) return send(res, 503, { error: 'no tts' });
    const u = new URL(req.url, 'http://x'), l = u.searchParams.get('l'), lang = l && l !== LANG0 && VOICE[l] ? l : LANG0;
    const text = (u.searchParams.get('t') || '').normalize('NFC').replace(/\s+/g, ' ').trim();
    const rate = Math.round(Math.min(1.5, Math.max(.5, +u.searchParams.get('r') || 1)) * 20) / 20; // few distinct rates = better cache hits
    const name = voiceName(lang, u.searchParams.get('v') || '');
    if (!text) return send(res, 400, { error: 'no text' });
    if (text.length > MAXLEN) return send(res, 413, { error: 'too long' });
    const k = crypto.createHash('sha1').update(name + '|' + rate + '|' + text).digest('hex');
    const scripted = published.includes(text);
    const ok = buf => { res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': buf.length, 'cache-control': scripted ? 'private, max-age=31536000, immutable' : 'private, no-store' }); res.end(buf); };
    const c = fromCache(k, scripted); if (c) return ok(c);
    let job = inflight.get(k);
    if (!job) {
      const ip = ipOf(req), now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 3600e3);
      if (h.length >= PER_HOUR) return send(res, 429, {});
      const usd = text.length * PRICE / 1e6;
      let hold; try { hold = await tryReserve(usd, req, res); } catch (e) { console.error('reserve:', e.message); return send(res, 503, { error: 'unavailable' }); }
      if (hold.error) return send(res, 429, { error: hold.error }); // 'credits' (this player's day is used up) or 'daily limit'
      job = inflight.get(k); // someone else started this line while we were reserving: use theirs, give ours back
      if (job) settle(hold, 0);
      else {
        h.push(now); hits.set(ip, h);
        job = synth(text, lang, rate, name).then(buf => { settle(hold, usd); remember(k, buf); if (DIR && scripted) fs.writeFile(path.join(DIR, k + '.mp3'), buf, () => {}); return buf; },
          e => { settle(hold, e.billed === false ? 0 : usd); throw e; }).finally(() => inflight.delete(k));
        inflight.set(k, job);
      }
    }
    try { ok(await job); } catch (e) { console.error(String(e.message || e)); send(res, 502, { error: 'tts failed' }); }
  }
  return { enabled, handle };
};
