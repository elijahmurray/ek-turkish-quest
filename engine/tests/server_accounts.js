// Server accounts / credits / save-code regression. Never calls Anthropic or Google: both upstreams are mocked here.
// Needs a THROWAWAY Postgres (this script drops Ek's tables in it):
//   EK_TEST_DATABASE_URL=postgres://localhost:54329/ek node engine/tests/server_accounts.js
// Prints "ERRORS []" on success.
const http = require('http'), path = require('path'), { spawn } = require('child_process');
const DBURL = process.env.EK_TEST_DATABASE_URL;
if (!DBURL) { console.error('set EK_TEST_DATABASE_URL to a throwaway database'); process.exit(2); }
const { Client } = require('pg');
const SERVER = path.join(__dirname, '..', '..', 'dist', 'server', 'server.js'); // run build_standalone.py first
const errors = [];
let passed = 0;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) errors.push(what); else passed++; };

// ---- mock upstreams ----
let upDelay = 0;
const mock = http.createServer((req, res) => {
  let b = ''; req.on('data', c => b += c); req.on('end', () => setTimeout(() => {
    const j = JSON.parse(b || '{}');
    if (req.url.startsWith('/v1/messages')) { // charge exactly the worst case the server reserves
      const p = j.messages[0].content;
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ content: [{ type: 'text', text: 'Merhaba!' }], usage: { input_tokens: Math.ceil(p.length / 3), output_tokens: 1200 } }));
    }
    if (req.url.startsWith('/tts')) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ audioContent: Buffer.from('ID3fake').toString('base64') })); }
    res.writeHead(404); res.end('{}');
  }, upDelay));
});

// ---- server process ----
let proc = null, PORT = 3911;
const BASE = () => `http://localhost:${PORT}`;
async function start(env) {
  proc = spawn(process.execPath, [SERVER], { env: { PATH: process.env.PATH, USER: process.env.USER || "", PORT: String(PORT), ANTHROPIC_API_KEY: 'test',
    EK_UPSTREAM_URL: `http://127.0.0.1:${mock.address().port}/v1/messages`, EK_TTS_UPSTREAM_URL: `http://127.0.0.1:${mock.address().port}/tts`,
    DATABASE_URL: DBURL, GOOGLE_TTS_API_KEY: 'fake', EK_FREE_USD_PER_DAY: '0.003', EK_FREE_IP_MULT: '3', ...env }, stdio: ['ignore', 'inherit', 'inherit'] });
  for (let i = 0; i < 100; i++) { try { await fetch(BASE() + '/api/budget'); return; } catch (e) { await new Promise(r => setTimeout(r, 100)); } }
  throw new Error('server did not start');
}
const stop = () => new Promise(r => { if (!proc) return r(); proc.on('exit', r); proc.kill(); proc = null; });

// a "browser": its own cookie jar and IP
function browser(ip) {
  let cookie = '';
  return {
    get cookie() { return cookie; }, set cookie(v) { cookie = v; },
    async req(method, url, body, raw, ctype) {
      const h = { 'x-forwarded-for': ip }; if (cookie) h.cookie = cookie;
      if (body !== undefined) h['content-type'] = ctype || 'application/json';
      const r = await fetch(BASE() + url, { method, headers: h, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
      return { status: r.status, j, t, setCookie: sc, cache: r.headers.get('cache-control') };
    },
  };
}
const PROMPT = 'x'.repeat(30); // worst case = (10*0.10 + 1200*0.50)/1e6 = $0.000601; allowance $0.003 -> 4 calls
const ask = b => b.req('POST', '/api/sample', { prompt: PROMPT });

async function main() {
  await new Promise(r => mock.listen(0, '127.0.0.1', r));
  const db = new Client({ connectionString: DBURL }); await db.connect();
  await db.query('DROP TABLE IF EXISTS payments, sessions, usage, ip_usage, budget, players, migrations CASCADE');

  await start({ EK_DAILY_BUDGET_USD: '10' });
  const page = await (await fetch(BASE() + '/')).text();
  check(page.includes('window.EK_ACCOUNTS=1'), 'page announces accounts when DATABASE_URL is set');
  const tables = (await db.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1`)).rows.map(r => r.table_name).join(',');
  check(tables === 'budget,ip_usage,migrations,payments,players,sessions,usage', 'schema created: ' + tables);

  // 1. allowance per player
  const A = browser('1.1.1.1'), B = browser('1.1.1.1');
  const me0 = await A.req('GET', '/api/me');
  check(me0.status === 200 && me0.j.creditsLeft === 1 && me0.j.saved === false && !me0.setCookie, '/api/me for a stranger: full credits, no player created');
  const a = []; for (let i = 0; i < 5; i++) a.push(await ask(A));
  check(a.slice(0, 4).every(r => r.status === 200 && r.j.text === 'Merhaba!'), 'player A: first 4 calls work');
  check(a[4].status === 429 && a[4].j.error === 'credits', 'player A: 5th call -> 429 {"error":"credits"}');
  check(/HttpOnly/.test(a[0].setCookie) && /SameSite=Lax/.test(a[0].setCookie) && !/Secure/.test(a[0].setCookie), 'cookie is HttpOnly, SameSite=Lax, not Secure on localhost');
  const meA = await A.req('GET', '/api/me');
  check(meA.j.creditsLeft < 0.21 && !('usd' in meA.j) && Object.keys(meA.j).sort().join() === 'creditsLeft,saved', `/api/me: fraction only (${JSON.stringify(meA.j)})`);
  check((await ask(B)).status === 200, 'player B (same IP, fresh cookies) still works');
  const cnt = +(await db.query('SELECT count(*) FROM players')).rows[0].count;
  check(cnt === 2, 'exactly two players created (' + cnt + ')');
  const stored = (await db.query('SELECT token_hash FROM players')).rows.map(r => r.token_hash);
  check(stored.every(h => /^[0-9a-f]{64}$/.test(h)) && !stored.includes(A.cookie.split('=')[1]), 'only sha256(token) stored');

  // 2. per-IP cap: 3 x $0.003 = $0.009 -> 14 calls across any number of players on one IP
  let okIp = 0, lastErr = null;
  for (let p = 0; p < 5; p++) { const P = browser('2.2.2.2'); for (let i = 0; i < 5; i++) { const r = await ask(P); if (r.status === 200) okIp++; else { lastErr = r.j; break; } } }
  check(okIp === 14 && lastErr && lastErr.error === 'credits', `per-IP cap: ${okIp} calls across 5 players (expected 14), then credits`);
  check((await ask(browser('2.2.2.3'))).status === 200, 'another IP is unaffected');

  // 3. concurrency: 20 parallel calls from one fresh player must not pass 4
  upDelay = 300;
  const C = browser('3.3.3.3'); await C.req('POST', '/api/session');
  const par = await Promise.all(Array.from({ length: 20 }, () => ask(C)));
  upDelay = 0;
  const parOk = par.filter(r => r.status === 200).length;
  check(parOk === 4 && par.filter(r => r.j && r.j.error === 'credits').length === 16, `20 concurrent calls: ${parOk} succeed (expected 4), rest credits`);
  const uc = (await db.query(`SELECT u.free_usd FROM usage u JOIN players p ON p.id=u.player_id WHERE u.day=current_date ORDER BY u.free_usd DESC LIMIT 1`)).rows[0];
  check(+uc.free_usd <= 0.003 + 1e-9, 'no player is over the allowance (' + uc.free_usd + ')');

  // 4. voice: charged, cached lines free
  const T = browser('4.4.4.4'), line = n => '/api/tts?l=tr&t=' + encodeURIComponent(String(n).repeat(50)); // 50 chars x $30/M = $0.0015
  const t1 = await T.req('GET', line(1)), t1b = await T.req('GET', line(1)), t2 = await T.req('GET', line(2)), t3 = await T.req('GET', line(3));
  check(t1.status === 200 && t1b.status === 200 && t2.status === 200, 'tts: two new lines + one cached replay work');
  check(t1.cache.includes('no-store') && t1b.cache.includes('no-store'), 'non-scripted speech never enters disk or browser HTTP caches');
  const speaker = browser('4.4.4.5');
  const script = await speaker.req('GET', '/api/tts?l=tr&t=' + encodeURIComponent('Görüşürüz'));
  check(script.status === 200 && script.cache.includes('immutable'), 'published speech can be replayed from the private browser cache');
  const replay = await T.req('GET', '/api/tts?l=tr&t=' + encodeURIComponent('Görüşürüz'.normalize('NFD')));
  check(replay.status === 200, 'equivalent Unicode spellings share a free replay even after credits run out');
  check(t3.status === 429 && t3.j.error === 'credits', 'tts: third new line -> 429 credits (cached replay was free)');
  check((await ask(T)).status === 429, 'voice and AI share the same allowance');

  // 5. save + save code + restore
  const S1 = browser('5.5.5.1');
  const empty = await S1.req('GET', '/api/save');
  check(empty.status === 200 && empty.j.rev === 0 && JSON.stringify(empty.j.docs) === '{}' && !empty.setCookie, 'GET /api/save for a stranger: empty, no player');
  const player = (await S1.req('POST', '/api/session')).j.player;
  const doc = { newPerDay: 10, t: 123, game: { intro: 1, xp: 640, q: { q1: 'done' } } };
  check((await S1.req('PUT', '/api/save/doc/settings', doc)).status === 409, 'blind writes cannot replace progress');
  check((await S1.req('PUT', '/api/save/doc/settings?rev=0&player=' + player, doc)).status === 200, 'PUT a doc');
  check((await S1.req('PUT', '/api/save/doc/cabc12?rev=1&player=' + player, { id: 'z:ekmek', t: 5 })).status === 200, 'PUT a card doc');
  check((await S1.req('PUT', '/api/save/doc/bad%2Fid', {})).status === 400, 'bad doc id rejected');
  check((await S1.req('PUT', '/api/save/doc/x', 'not json{', true)).status === 400, 'non-JSON rejected');
  check((await S1.req('PUT', '/api/save/doc/x', '{"a":1}', true, 'text/plain')).status === 415, 'non-JSON content type rejected (415)');
  check((await S1.req('PUT', '/api/save/doc/big', { s: 'a'.repeat(2.1e6) })).status === 413, 'over 2 MB rejected (413)');
  const sv = await S1.req('GET', '/api/save');
  check(sv.j.rev === 2 && sv.j.docs.settings.game.xp === 640 && sv.j.docs.cabc12.id === 'z:ekmek', 'save reads back');
  check((await S1.req('PUT', '/api/save', { rev: 1, docs: {} })).status === 409, 'whole-save PUT with a stale rev -> 409');
  const isolation = await fetch(BASE() + '/api/session', { method: 'POST', headers: { cookie: S1.cookie, 'x-ek-session': 'new' } });
  const isolated = await isolation.json();
  check(isolated.player !== player && isolated.token?.length === 43 && !isolation.headers.get('set-cookie'), 'a frame cannot read a first-party cookie or change it');
  check(!(await S1.req('POST', '/api/session')).j.token, 'first-party login never echoes the HttpOnly credential');
  const c1 = await S1.req('POST', '/api/save-code');
  check(c1.status === 200 && /^[a-z]{4}(-[a-z]{4}){5}$/.test(c1.j.code || ''), 'save code created');
  const c2 = await S1.req('POST', '/api/save-code');
  check(c2.status === 200 && c2.j.saved === true && !c2.j.code, 'second call: {saved:true}, no code');
  check((await S1.req('GET', '/api/me')).j.saved === true, '/api/me saved:true');
  const ch = (await db.query('SELECT code_hash FROM players WHERE code_hash IS NOT NULL')).rows;
  check(ch.length === 1 && /^[0-9a-f]{64}$/.test(ch[0].code_hash) && ch[0].code_hash !== c1.j.code, 'only sha256(code) stored');

  const N = browser('5.5.5.2');
  check(JSON.stringify((await N.req('GET', '/api/save')).j.docs) === '{}', 'new browser starts empty');
  const wrong = await N.req('POST', '/api/restore', { code: 'baba-baba-baba-baba-baba-baba' });
  check(wrong.status === 400 && wrong.j.error === 'invalid', 'wrong code -> 400 generic error');
  const frameLogin = await fetch(BASE() + '/api/restore', {method:'POST', headers:{'content-type':'application/json','x-ek-session':'new'}, body:JSON.stringify({code:c1.j.code})});
  const frameToken = (await frameLogin.json()).token;
  const fromFrame = async () => (await fetch(BASE() + '/api/save', {headers: {'x-ek-session':frameToken}})).json();
  check(!frameLogin.headers.get('set-cookie') && (await fromFrame()).player === player, 'save code restores a header-only frame session');
  const messy = '  ' + c1.j.code.toUpperCase().replace(/-/g, ' ').replace(/I/g, 'İ') + ' ';
  const ok = await N.req('POST', '/api/restore', { code: messy });
  check(ok.status === 200 && !!ok.setCookie, 'restore with the code (upper case, spaces, Turkish İ) works');
  const nsv = await N.req('GET', '/api/save');
  check(nsv.j.docs.settings && nsv.j.docs.settings.game.xp === 640 && nsv.j.docs.cabc12, 'new browser loads the same save');
  check((await S1.req('PUT', '/api/save/doc/settings?rev=1&player=' + player, {})).status === 409, 'stale doc refused');
  check((await N.req('PATCH', '/api/save?rev=2&player=wrong', {settings:{}})).status === 409, 'wrong player refused');
  await N.req('PUT', '/api/save/doc/log?rev=2&player=' + player, { days: {}, t: 9 });
  check(!!(await S1.req('GET', '/api/save')).j.docs.log, 'writes from the restored browser reach the same save');

  const rot = await S1.req('POST', '/api/save-code?rotate=1');
  check(!(await fromFrame()).player, 'rotating a code revokes framed sessions too');
  check(rot.status === 200 && rot.j.code && rot.j.code !== c1.j.code, 'rotate shows a new code');
  check(JSON.stringify((await N.req('GET', '/api/save')).j.docs) === '{}', 'rotate signs out the other browser');
  check((await S1.req('GET', '/api/save')).j.docs.settings, 'rotating browser keeps its save');
  const N2 = browser('5.5.5.3');
  check((await N2.req('POST', '/api/restore', { code: c1.j.code })).status === 400, 'old code no longer works');
  check((await N2.req('POST', '/api/restore', { code: rot.j.code })).status === 200, 'new code works');
  // "New game": sign out drops the cookie; the old save stays reachable with its code
  check((await N2.req('POST', '/api/signout')).status === 415, 'signout needs a JSON body (no cross-site form posts)');
  const so = await N2.req('POST', '/api/signout', {});
  check(so.status === 200 && /Max-Age=0/.test(so.setCookie || '') && N2.cookie === 'ek_p=', 'signout clears the cookie');
  check(JSON.stringify((await N2.req('GET', '/api/save')).j.docs) === '{}', 'after signout this browser starts empty');
  check((await S1.req('GET', '/api/save')).j.docs.settings.game.xp === 640, 'the old save is untouched by signout');

  const handoff = async () => {
    const s = (await S1.req('GET', '/api/save')).j;
    return (await S1.req('POST', '/api/transfer', {player: s.player, rev: s.rev})).j;
  };
  const expired = await handoff();
  check(!!expired.code, 'one-time install code available for an existing account');
  await db.query("UPDATE players SET transfer_until = now() - interval '1 second' WHERE id=$1", [player]);
  const install = () => browser('7.7.7.8');
  check((await install().req('POST', '/api/restore', expired)).status === 400, 'expired install code rejected');
  const one = await handoff();
  const results = await Promise.all([install(), install()].map(b => b.req('POST', '/api/restore', one)));
  check(results.filter(r => r.status === 200).length === 1 && results.some(r => r.status === 400), 'exactly one concurrent restore accepts the code');
  check((await install().req('POST', '/api/restore', {code:rot.j.code})).status === 200, 'permanent recovery code still works');

  // 6. restore rate limit: 10 per IP per hour
  const R = browser('6.6.6.6'); const rs = [];
  for (let i = 0; i < 11; i++) rs.push((await R.req('POST', '/api/restore', { code: 'kemo-kemo-kemo-kemo-kemo-kemo' })).status);
  check(rs.slice(0, 10).every(s => s === 400) && rs[10] === 429, 'restore: 10 tries then 429 (' + rs.join(',') + ')');
  check((await R.req('POST', '/api/restore', { code: rot.j.code })).status === 429, 'even the right code is refused while rate limited');

  // 7. global budget persists across a restart and is enforced
  const before = (await (await fetch(BASE() + '/api/budget')).json());
  await stop();
  await start({ EK_DAILY_BUDGET_USD: String(before.spentUsd + 0.001) });
  const after = (await (await fetch(BASE() + '/api/budget')).json());
  check(before.spentUsd > 0.01 && Math.abs(after.spentUsd - before.spentUsd) < 1e-9, `global spend survives restart (${before.spentUsd} -> ${after.spentUsd})`);
  const G = browser('7.7.7.7'), g1 = await ask(G), g2 = await ask(G);
  check(g1.status === 200 && g2.status === 429 && g2.j.error === 'daily limit', 'persisted global budget is enforced: 429 {"error":"daily limit"}');
  check((await S1.req('GET', '/api/save')).j.docs.settings.game.xp === 640, 'save survives restart');
  await stop();

  // 7b. global budget under a concurrent burst from many players and IPs: room for exactly 3 more calls
  const spentNow = +(await db.query(`SELECT usd FROM budget WHERE day = (now() AT TIME ZONE 'UTC')::date`)).rows[0].usd;
  await start({ EK_DAILY_BUDGET_USD: String(spentNow + 3 * 0.000601 + 0.0001) });
  upDelay = 300;
  const burst = await Promise.all(Array.from({ length: 25 }, (_, i) => ask(browser('9.9.' + (i % 5) + '.' + i))));
  upDelay = 0;
  const bOk = burst.filter(r => r.status === 200).length, bLim = burst.filter(r => r.j && r.j.error === 'daily limit').length;
  const spentAfter = +(await db.query(`SELECT usd FROM budget WHERE day = (now() AT TIME ZONE 'UTC')::date`)).rows[0].usd;
  check(bOk === 3 && bLim === 22, `25 concurrent calls (25 players, 5 IPs) against the global cap: ${bOk} succeed (expected 3), ${bLim} daily limit`);
  check(spentAfter <= spentNow + 3 * 0.000601 + 0.0001 + 1e-9, `global spend did not overshoot (${spentAfter.toFixed(6)})`);
  await stop();

  // 8. no DATABASE_URL: exactly as before
  await start({ DATABASE_URL: '', EK_DAILY_BUDGET_USD: '0.005' });
  const p2 = await (await fetch(BASE() + '/')).text();
  check(!p2.includes('window.EK_ACCOUNTS=1') && p2.includes('window.EK_PROXY="/api/sample"'), 'no DB: page has no accounts flag');
  const M = browser('8.8.8.8'), ms = [];
  for (let i = 0; i < 10; i++) ms.push(await ask(M));
  const mOk = ms.filter(r => r.status === 200).length;
  check(mOk === 8 && ms[8].j.error === 'daily limit', `no DB: no per-player credits, global in-memory cap only (${mOk} ok, then daily limit)`);
  check(!ms.some(r => r.setCookie), 'no DB: no cookies');
  const b0 = await (await fetch(BASE() + '/api/budget')).json();
  check(b0.budgetUsd === 0.005 && b0.spentUsd > 0.0045, 'no DB: /api/budget is the in-memory counter');
  const me = await M.req('GET', '/api/me');
  check(me.status === 200 && /<html/i.test(me.t), 'no DB: /api/me is not an endpoint (serves the page, like any unknown path)');
  await stop();
  await start({ DATABASE_URL: '', EK_DAILY_BUDGET_USD: '0.005' });
  check((await (await fetch(BASE() + '/api/budget')).json()).spentUsd === 0, 'no DB: budget resets on restart (as before)');
  await stop();

  await db.end(); mock.close();
  console.log(`\nSUMMARY: ${passed} passed, ${errors.length} failed -> ${errors.length ? 'FAIL' : 'PASS'}`);
  console.log('ERRORS', JSON.stringify(errors));
  process.exit(errors.length ? 1 : 0);
}
main().catch(async e => { console.error(e); await stop(); process.exit(1); });
