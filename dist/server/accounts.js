// Anonymous players, save codes, cloud saves and daily credits. Only loaded when DATABASE_URL is set
// (Railway Postgres); without it server.js keeps its in-memory budget and none of this exists.
//
// Players: an httpOnly cookie `ek_p` holds a random 32-byte token; only sha256(token) is stored. The player row is
// created lazily, the first time a request needs one (a save write, an AI call, a voice line, a save code).
// Save code: 6 random pronounceable words (consonant-vowel-consonant-vowel, ~12.8 bits each, ~77 bits total),
// e.g. `kemo-tusa-biral-...`; only sha256(normalized code) is stored. Restoring points this browser at that player.
// Credits: each player gets EK_FREE_USD_PER_DAY (pack server.freeUsdPerDay, fallback 0.10) of AI + voice spend per UTC day, then their paid_usd
// balance (scaffold, nothing sells it yet). Free spend per IP per day is capped at EK_FREE_IP_MULT (default 3) times
// that. The global EK_DAILY_BUDGET_USD is persisted in the `budget` table. Every reservation runs in one transaction
// with row locks, so a burst of concurrent calls can't overshoot any cap.
const crypto = require('crypto');
const { Pool } = require('pg');

const SAVE_MAX = 2 * 1024 * 1024;        // bytes of JSON per player save
const RESTORE_PER_HOUR = 10;             // restore attempts per IP per hour
const COOKIE = 'ek_p';
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const today = () => new Date().toISOString().slice(0, 10);
const num = v => +v || 0;

// Save-code words: C V C V with C from 17 consonants and V from 5 vowels = 7225 words, all lowercase ASCII.
const C = 'bcdfghklmnprstvyz', V = 'aeiou', NW = (C.length * V.length) ** 2;
const word = n => { const a = n % 85, b = (n / 85) | 0; return C[(a / 5) | 0] + V[a % 5] + C[(b / 5) | 0] + V[b % 5]; };
const newCode = () => Array.from({ length: 6 }, () => word(crypto.randomInt(NW))).join('-');
// Forgiving input: case, spaces/commas/dots instead of hyphens, Turkish keyboard letters.
const normCode = s => String(s || '').toLowerCase().replace(/\u0307/g, '').replace(/ı/g, 'i').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u')
  .split(/[^a-z]+/).filter(Boolean).join('-');

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS migrations (id int PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS players (
     id bigserial PRIMARY KEY,
     token_hash text UNIQUE NOT NULL,
     code_hash text UNIQUE,
     created_at timestamptz NOT NULL DEFAULT now(),
     last_seen timestamptz NOT NULL DEFAULT now(),
     save jsonb NOT NULL DEFAULT '{}'::jsonb,
     save_rev int NOT NULL DEFAULT 0,
     paid_usd numeric(14,8) NOT NULL DEFAULT 0)`,
  // Additive migration for existing players. One short-lived handoff per account.
  `ALTER TABLE players ADD COLUMN IF NOT EXISTS transfer_hash text,
     ADD COLUMN IF NOT EXISTS transfer_until timestamptz`,
  `CREATE UNIQUE INDEX IF NOT EXISTS players_transfer ON players (transfer_hash) WHERE transfer_hash IS NOT NULL`,
  // Extra browsers signed in with the save code (the first browser's token is players.token_hash).
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash text PRIMARY KEY,
     player_id bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
     created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS sessions_player ON sessions(player_id)`,
  `CREATE TABLE IF NOT EXISTS usage (
     player_id bigint NOT NULL REFERENCES players(id) ON DELETE CASCADE,
     day date NOT NULL,
     usd numeric(14,8) NOT NULL DEFAULT 0,       -- everything this player spent today (free + paid)
     free_usd numeric(14,8) NOT NULL DEFAULT 0,  -- the part charged to the free daily allowance
     PRIMARY KEY (player_id, day))`,
  `CREATE TABLE IF NOT EXISTS ip_usage (ip text NOT NULL, day date NOT NULL, usd numeric(14,8) NOT NULL DEFAULT 0, PRIMARY KEY (ip, day))`,
  `CREATE TABLE IF NOT EXISTS budget (day date PRIMARY KEY, usd numeric(14,8) NOT NULL DEFAULT 0)`,
  // Scaffold for paid credits; nothing writes here yet.
  `CREATE TABLE IF NOT EXISTS payments (
     id bigserial PRIMARY KEY,
     player_id bigint REFERENCES players(id) ON DELETE SET NULL,
     provider text NOT NULL DEFAULT 'stripe',
     provider_ref text UNIQUE,
     usd numeric(14,8) NOT NULL,
     status text NOT NULL DEFAULT 'pending',
     created_at timestamptz NOT NULL DEFAULT now())`,
  `INSERT INTO migrations (id) VALUES (1), (2) ON CONFLICT DO NOTHING`,
];

module.exports = function makeAccounts({ url, freeUsd, ipMult, budgetUsd, ipOf }) {
  const pool = new Pool({ connectionString: url, max: +(process.env.EK_PG_POOL || 10),
    ssl: /sslmode=require/.test(url) ? { rejectUnauthorized: false } : undefined });
  pool.on('error', e => console.error('pg pool:', e.message));
  const ipCap = freeUsd * ipMult;
  const restoreHits = new Map();

  async function init() { for (const q of SCHEMA) await pool.query(q); }
  async function tx(fn) {
    const c = await pool.connect();
    try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
    catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; }
    finally { c.release(); }
  }

  // ---- session cookie ----
  // A frame explicitly opts out of cookie auth. Never echo a cookie as a JS
  // credential, even when the browser sends one alongside the frame header.
  const frame = req => req.headers['x-ek-session'] !== undefined;
  const tokenOf = req => {
    if (frame(req)) return /^[A-Za-z0-9_-]{43}$/.test(req.headers['x-ek-session']) ? req.headers['x-ek-session'] : null;
    const m = /(?:^|;\s*)ek_p=([A-Za-z0-9_-]{43})(?:;|$)/.exec(req.headers.cookie || ''); return m ? m[1] : null;
  };
  const local = req => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');
  const setCookie = (req, res, token) => res.setHeader('set-cookie',
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${400 * 86400}${local(req) ? '' : '; Secure'}`);
  async function find(req) {
    const t = tokenOf(req); if (!t) return null;
    const h = sha(t);
    const r = await pool.query(`SELECT id FROM players WHERE token_hash = $1 UNION ALL SELECT player_id FROM sessions WHERE token_hash = $1 LIMIT 1`, [h]);
    if (!r.rows.length) return null;
    pool.query(`UPDATE players SET last_seen = now() WHERE id = $1 AND last_seen < now() - interval '1 hour'`, [r.rows[0].id]).catch(() => {});
    return { id: r.rows[0].id, tokenHash: h };
  }
  async function ensure(req, res) {
    const p = await find(req); if (p) return p;
    const t = crypto.randomBytes(32).toString('base64url'), h = sha(t);
    const r = await pool.query(`INSERT INTO players (token_hash) VALUES ($1) RETURNING id`, [h]);
    if (frame(req)) return { id: r.rows[0].id, tokenHash: h, token: t };
    setCookie(req, res, t);
    req.headers.cookie = `${COOKIE}=${t}`;
    return { id: r.rows[0].id, tokenHash: h };
  }

  // ---- credits ----
  // Reserve `usd` (worst case) for this request. Returns { ok:true, hold } or { ok:false, error:'credits'|'daily limit' }.
  async function reserve(req, res, usd) {
    const p = await ensure(req, res), ip = ipOf(req) || '?', d = today();
    return tx(async c => {
      await c.query(`INSERT INTO budget (day) VALUES ($1) ON CONFLICT DO NOTHING`, [d]);
      const g = num((await c.query(`SELECT usd FROM budget WHERE day = $1 FOR UPDATE`, [d])).rows[0].usd);
      const paid = num((await c.query(`SELECT paid_usd FROM players WHERE id = $1 FOR UPDATE`, [p.id])).rows[0].paid_usd);
      await c.query(`INSERT INTO usage (player_id, day) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [p.id, d]);
      const used = num((await c.query(`SELECT free_usd FROM usage WHERE player_id = $1 AND day = $2 FOR UPDATE`, [p.id, d])).rows[0].free_usd);
      await c.query(`INSERT INTO ip_usage (ip, day) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [ip, d]);
      const ipUsed = num((await c.query(`SELECT usd FROM ip_usage WHERE ip = $1 AND day = $2 FOR UPDATE`, [ip, d])).rows[0].usd);
      const freeAvail = Math.max(0, Math.min(freeUsd - used, ipCap - ipUsed));
      const free = Math.min(usd, freeAvail), fromPaid = usd - free;
      if (fromPaid > 1e-12 && fromPaid > paid) return { ok: false, error: 'credits' };
      if (g + usd > budgetUsd) return { ok: false, error: 'daily limit' };
      await c.query(`UPDATE budget SET usd = usd + $2 WHERE day = $1`, [d, usd]);
      await c.query(`UPDATE usage SET usd = usd + $3, free_usd = free_usd + $4 WHERE player_id = $1 AND day = $2`, [p.id, d, usd, free]);
      await c.query(`UPDATE ip_usage SET usd = usd + $3 WHERE ip = $1 AND day = $2`, [ip, d, free]);
      if (fromPaid > 0) await c.query(`UPDATE players SET paid_usd = paid_usd - $2 WHERE id = $1`, [p.id, fromPaid]);
      return { ok: true, hold: { player: p.id, ip, day: d, usd, free, paid: fromPaid } };
    });
  }
  // Settle a reservation to what the call really cost, on the day it was reserved. Refunds go to paid first.
  async function settle(hold, actual) {
    const delta = actual - hold.usd; if (Math.abs(delta) < 1e-12) return;
    let dPaid = 0, dFree = delta;
    if (delta < 0) { dPaid = -Math.min(hold.paid, -delta); dFree = delta - dPaid; }
    await tx(async c => {
      // same row order as reserve (budget, player, usage, ip) so the two can't deadlock
      await c.query(`UPDATE budget SET usd = GREATEST(0, usd + $2) WHERE day = $1`, [hold.day, delta]);
      if (dPaid) await c.query(`UPDATE players SET paid_usd = paid_usd - $2 WHERE id = $1`, [hold.player, dPaid]);
      await c.query(`UPDATE usage SET usd = GREATEST(0, usd + $3), free_usd = GREATEST(0, free_usd + $4) WHERE player_id = $1 AND day = $2`, [hold.player, hold.day, delta, dFree]);
      await c.query(`UPDATE ip_usage SET usd = GREATEST(0, usd + $3) WHERE ip = $1 AND day = $2`, [hold.ip, hold.day, dFree]);
    }).catch(e => console.error('settle failed:', e.message));
  }
  async function budget() {
    const d = today(), r = await pool.query(`SELECT usd FROM budget WHERE day = $1`, [d]);
    return { day: d, spentUsd: +num(r.rows[0] && r.rows[0].usd).toFixed(6), budgetUsd };
  }
  async function creditsLeft(req, p) {
    const d = today(), ip = ipOf(req) || '?';
    const [u, i, pl] = await Promise.all([
      p ? pool.query(`SELECT free_usd FROM usage WHERE player_id = $1 AND day = $2`, [p.id, d]) : { rows: [] },
      pool.query(`SELECT usd FROM ip_usage WHERE ip = $1 AND day = $2`, [ip, d]),
      p ? pool.query(`SELECT paid_usd, code_hash FROM players WHERE id = $1`, [p.id]) : { rows: [] }]);
    const used = num(u.rows[0] && u.rows[0].free_usd), ipUsed = num(i.rows[0] && i.rows[0].usd);
    const paid = num(pl.rows[0] && pl.rows[0].paid_usd);
    const left = Math.max(0, Math.min(freeUsd - used, ipCap - ipUsed)) + paid;
    return { creditsLeft: freeUsd > 0 ? Math.max(0, Math.min(1, +(left / freeUsd).toFixed(3))) : (paid > 0 ? 1 : 0), saved: !!(pl.rows[0] && pl.rows[0].code_hash) };
  }

  // ---- HTTP ----
  const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); return true; };
  const readBody = (req, max) => new Promise((ok, bad) => {
    const parts = []; let n = 0;
    req.on('data', c => { n += c.length; if (n <= max) parts.push(c); else if (n > 4 * max) req.destroy(); }); // drain a bit so we can answer 413
    req.on('end', () => n > max ? bad(Object.assign(new Error('too big'), { status: 413 })) : ok(Buffer.concat(parts).toString('utf8')));
    req.on('error', bad); req.on('close', () => { if (n > 4 * max) bad(Object.assign(new Error('too big'), { status: 413 })); });
  });
  const readJson = async (req, max) => { // JSON only: also means a cross-site <form> can't post here without a CORS preflight
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw Object.assign(new Error('json only'), { status: 415 });
    const b = await readBody(req, max);
    try { return JSON.parse(b); } catch (e) { throw Object.assign(new Error('bad json'), { status: 400 }); }
  };
  const DOC_ID = /^[A-Za-z0-9_-]{1,64}$/;

  async function route(req, res) {
    const u = new URL(req.url, 'http://x'), m = req.method, pth = u.pathname;
    if (m === 'GET' && pth === '/api/me') { const p = await find(req); return send(res, 200, await creditsLeft(req, p)); }
    if (m === 'POST' && pth === '/api/session') { const p = await ensure(req, res); return send(res, 200, { ok: true, player: p.id, token: p.token }); }
    // "New game" on a device: forget this browser's player (drop the cookie). The old save stays on the server,
    // reachable only with its save code; the next write makes a new anonymous player.
    if (m === 'POST' && pth === '/api/signout') {
      await readJson(req, 100); // JSON only, so a cross-site form can't sign a player out
      if (!frame(req)) res.setHeader('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${local(req) ? '' : '; Secure'}`);
      return send(res, 200, { ok: true });
    }
    if (m === 'DELETE' && pth === '/api/account') {
      const b = await readJson(req, 200), p = await find(req);
      if (!p || b?.confirm !== 'delete' || p.id !== b.player || !Number.isInteger(b.rev))
        return send(res, 409, { error: 'conflict' });
      // Sessions and per-player usage cascade. Shared IP limits and global spend stay in force.
      const r = await pool.query('DELETE FROM players WHERE id = $1 AND save_rev = $2', [p.id, b.rev]);
      if (!r.rowCount) return send(res, 409, { error: 'conflict' });
      if (!frame(req)) res.setHeader('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${local(req) ? '' : '; Secure'}`);
      return send(res, 200, { ok: true });
    }
    if (m === 'POST' && pth === '/api/transfer') {
      const p = await find(req), b = await readJson(req, 200);
      if (!p || p.id !== b?.player || !Number.isInteger(b.rev)) return send(res, 409, { error: 'conflict' });
      const code = newCode();
      const r = await pool.query(`UPDATE players SET transfer_hash = $1, transfer_until = now() + interval '15 minutes'
        WHERE id = $2 AND save_rev = $3 AND save ? 'settings'`, [sha(code), p.id, b.rev]);
      return r.rowCount ? send(res, 200, { code }) : send(res, 409, { error: 'conflict' });
    }
    if (m === 'POST' && pth === '/api/save-code') {
      const p = await ensure(req, res), rotate = u.searchParams.get('rotate') === '1';
      for (let i = 0; i < 5; i++) {
        const code = newCode();
        try {
          const r = await tx(async c => {
            const cur = (await c.query(`SELECT code_hash FROM players WHERE id = $1 FOR UPDATE`, [p.id])).rows[0];
            if (cur.code_hash && !rotate) return { saved: true };
            await c.query(`UPDATE players SET code_hash = $2 WHERE id = $1`, [p.id, sha(code)]);
            if (rotate) { // a leaked code may have signed in other browsers: keep only this one
              await c.query(`UPDATE players SET token_hash = $2, transfer_hash = NULL, transfer_until = NULL WHERE id = $1`, [p.id, p.tokenHash]);
              await c.query(`DELETE FROM sessions WHERE player_id = $1`, [p.id]);
            }
            return { saved: true, code };
          });
          return send(res, 200, r);
        } catch (e) { if (e.code !== '23505') throw e; } // astronomically unlikely code collision: try again
      }
      return send(res, 500, { error: 'try again' });
    }
    if (m === 'POST' && pth === '/api/restore') {
      const ip = ipOf(req), now = Date.now(), h = (restoreHits.get(ip) || []).filter(t => now - t < 3600e3);
      if (h.length >= RESTORE_PER_HOUR) return send(res, 429, { error: 'slow down' });
      h.push(now); restoreHits.set(ip, h);
      let code = ''; try { code = normCode((await readJson(req, 2000)).code); } catch (e) {}
      const t = crypto.randomBytes(32).toString('base64url');
      // Consume the temporary code and create its session atomically. Concurrent
      // restores cannot both win, and the permanent recovery code is unaffected.
      const restored = code.split('-').length === 6 && await tx(async c => {
        const key = sha(code);
        const r = await c.query(`SELECT id, transfer_hash FROM players
          WHERE code_hash = $1 OR (transfer_hash = $1 AND transfer_until > now()) FOR UPDATE`, [key]);
        if (r.rowCount !== 1) return false;
        const player = r.rows[0];
        if (player.transfer_hash === key) await c.query('UPDATE players SET transfer_hash = NULL, transfer_until = NULL WHERE id = $1', [player.id]);
        await c.query('INSERT INTO sessions (token_hash, player_id) VALUES ($1, $2)', [sha(t), player.id]);
        return true;
      });
      if (!restored) return send(res, 400, { error: 'invalid' });
      if (frame(req)) return send(res, 200, { ok: true, token: t });
      setCookie(req, res, t);
      return send(res, 200, { ok: true });
    }
    if (m === 'GET' && pth === '/api/save') {
      const p = await find(req); if (!p) return send(res, 200, { rev: 0, docs: {} });
      const r = await pool.query(`SELECT save, save_rev FROM players WHERE id = $1`, [p.id]);
      return send(res, 200, { player: p.id, rev: r.rows[0].save_rev, docs: r.rows[0].save });
    }
    const dm = /^\/api\/save\/doc\/([^/]+)$/.exec(pth);
    if ((m === 'PUT' && dm) || (m === 'PATCH' && pth === '/api/save')) {
      // Compare and update under the same row lock. A cookie can change in another tab,
      // so a matching revision alone is insufficient. Reject pre-upgrade blind writes too.
      const id = dm && decodeURIComponent(dm[1]);
      if (dm && !DOC_ID.test(id)) return send(res, 400, { error: 'bad id' });
      const body = await readJson(req, SAVE_MAX);
      const docs = dm ? { [id]: body } : body;
      if (!docs || Array.isArray(docs) || typeof docs !== 'object' || !Object.keys(docs).every(k => DOC_ID.test(k)))
        return send(res, 400, { error: 'bad docs' });
      const p = await find(req), rev = u.searchParams.get('rev');
      if (!p || p.id !== u.searchParams.get('player') || !/^[0-9]{1,10}$/.test(rev) || Number(rev) > 2147483647)
        return send(res, 409, { error: 'conflict' });
      const r = await pool.query(`UPDATE players SET save = save || $2::jsonb, save_rev = save_rev + 1
        WHERE id = $1 AND save_rev = $3 AND octet_length((save || $2::jsonb)::text) <= $4 RETURNING save_rev`,
        [p.id, JSON.stringify(docs), rev, SAVE_MAX]);
      if (r.rowCount) return send(res, 200, { rev: r.rows[0].save_rev });
      const cur = await pool.query('SELECT save_rev FROM players WHERE id = $1', [p.id]);
      return cur.rows[0]?.save_rev === Number(rev) ? send(res, 413, { error: 'too big' }) : send(res, 409, { error: 'conflict' });
    }
    if (m === 'PUT' && pth === '/api/save') { // replace the whole save, only if `rev` is still current
      const b = await readJson(req, SAVE_MAX + 100);
      if (!b || typeof b.docs !== 'object' || Array.isArray(b.docs) || !Number.isInteger(b.rev)) return send(res, 400, { error: 'bad save' });
      const p = await ensure(req, res);
      const r = await pool.query(`UPDATE players SET save = $2::jsonb, save_rev = save_rev + 1 WHERE id = $1 AND save_rev = $3 RETURNING save_rev`, [p.id, JSON.stringify(b.docs), b.rev]);
      if (r.rows.length) return send(res, 200, { rev: r.rows[0].save_rev });
      const cur = await pool.query(`SELECT save_rev FROM players WHERE id = $1`, [p.id]);
      return send(res, 409, { error: 'conflict', rev: cur.rows[0].save_rev });
    }
    return false;
  }
  async function handle(req, res) {
    try { return await route(req, res); }
    catch (e) { if (!res.headersSent) send(res, e.status || 500, { error: e.status === 413 ? 'too big' : e.status === 400 || e.status === 415 ? 'bad json' : 'server' }); if (!e.status) console.error(e); return true; }
  }
  return { init, handle, reserve, settle, budget, end: () => pool.end(), _normCode: normCode, _newCode: newCode };
};
