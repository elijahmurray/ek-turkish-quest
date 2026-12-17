"""Standalone + accounts, end to end in a real browser: the Node server (dist/server) with a THROWAWAY Postgres.
Play a little, reload in a fresh browser context with the same cookie (progress is there), then restore with the
save code in a context with no cookie (progress is there). Also: a file:// page stays local-only and boots at once.
Never calls Anthropic or Google (no keys are set; the AI proxy answers 503).

  EK_TEST_DATABASE_URL=postgres://localhost:54329/ek CHROME=... uv run -q --with playwright python engine/tests/standalone_accounts.py

Run `python3 build_standalone.py` first. This drops Ek's tables in that database. Prints "ERRORS []" on success."""
import os, sys, json, shutil, tempfile, subprocess, time, asyncio, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)
CHROME = os.environ.get('CHROME') or None
DB = os.environ.get('EK_TEST_DATABASE_URL')
if not DB: sys.exit('set EK_TEST_DATABASE_URL to a throwaway database')
from playwright.async_api import async_playwright

# a copy of dist/ whose page has the test hook (window.__ek), served by the real server code
TMP = tempfile.mkdtemp(prefix='ek-sa-')
shutil.copytree('dist/server', os.path.join(TMP, 'server'))
shutil.copy('dist/game.json', TMP)
shutil.copytree('dist/public', os.path.join(TMP, 'public'))
h = open('dist/index.html').read(); i = h.rindex('initCloud();')
open(os.path.join(TMP, 'index.html'), 'w').write(h[:i] + 'window.__ek=s=>eval(s);' + h[i:])
def E(s): return "__ek(%s)" % json.dumps(s)
PORT = 3917; BASE = f'http://localhost:{PORT}'

subprocess.run(['node', '-e', "const {Client}=require('pg');const c=new Client({connectionString:process.argv[1]});c.connect().then(()=>c.query('DROP TABLE IF EXISTS payments, sessions, usage, ip_usage, budget, players, migrations CASCADE')).then(()=>c.end())", DB], check=True)
env = {'PATH': os.environ['PATH'], 'USER': os.environ.get('USER', ''), 'PORT': str(PORT), 'DATABASE_URL': DB,
       'NODE_PATH': os.path.join(ROOT, 'node_modules')}
srv = subprocess.Popen(['node', os.path.join(TMP, 'server', 'server.js')], env=env)
for _ in range(100):
    try: urllib.request.urlopen(BASE + '/api/budget'); break
    except Exception: time.sleep(0.1)

async def main():
    errs = []
    with urllib.request.urlopen(urllib.request.Request(BASE + '/og.png', method='HEAD')) as r:
        assert r.headers.get_content_type() == 'image/png' and int(r.headers['content-length']) == os.path.getsize('dist/public/og.png')
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        async def open_page(ctx, url=BASE + '/'):
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            await pg.goto(url)
            await pg.wait_for_function("window.__ek && __ek('BOOTED')", timeout=30000)
            await pg.wait_for_timeout(800)
            return pg
        state = lambda pg: pg.evaluate(E("JSON.stringify({sync: SYNC, intro: game().intro, xp: game().xp || 0, q1: (game().q||{}).q1 || null, name: game().name || null})"))

        # 1. a new player: plays through the intro, walks a bit, earns some progress
        A = await b.new_context(viewport={'width': 390, 'height': 844})
        pa = await open_page(A)
        if not await pa.evaluate("!!window.ekAccount"): errs.append('no window.ekAccount on the server page')
        for _ in range(10):
            if not await pa.evaluate(E("DLG && DLG.kind")): break
            await pa.keyboard.press('Enter'); await pa.wait_for_timeout(450)
        for _ in range(3):
            if await pa.evaluate(E("!$('#tip').hidden")): await pa.keyboard.press('Enter'); await pa.wait_for_timeout(300)
        for k in 'ddss': await pa.keyboard.press(k); await pa.wait_for_timeout(250)
        await pa.evaluate(E("const g = game(); g.xp = (g.xp || 0) + 777; g.q = g.q || {}; g.q.q1 = 'done'; persistSettings()"))
        await pa.wait_for_timeout(1500)
        sa = json.loads(await state(pa)); print('A', sa)
        if not (sa['intro'] and sa['xp'] >= 777 and sa['sync'] == 'cloud'): errs.append('A: progress not saved to the cloud ' + str(sa))
        cloud = await pa.evaluate("fetch('/api/save').then(r => r.json())")
        if ((cloud['docs'].get('settings') or {}).get('game') or {}).get('xp', 0) < 777: errs.append('server save lacks the progress')
        cookies = await A.cookies()
        ek = [c for c in cookies if c['name'] == 'ek_p']
        print('cookie', {k: ek[0][k] for k in ('httpOnly', 'sameSite', 'secure')} if ek else None)
        if not ek or not ek[0]['httpOnly'] or ek[0]['sameSite'] != 'Lax': errs.append('ek_p cookie missing or not httpOnly/Lax')
        if await pa.evaluate("document.cookie.includes('ek_p')"): errs.append('ek_p readable from JS')

        # 2. a fresh context (no localStorage) with the same cookie: the progress comes back from the server
        B = await b.new_context(viewport={'width': 390, 'height': 844}); await B.add_cookies(ek)
        pb = await open_page(B)
        sb = json.loads(await state(pb)); print('B (same cookie)', sb)
        if not (sb['intro'] and sb['xp'] == sa['xp'] and sb['q1'] == 'done' and sb['sync'] == 'cloud'): errs.append('B: progress did not load ' + str(sb))
        if await pb.evaluate(E("DLG && DLG.kind")) == 'intro': errs.append('B: shows the intro again')

        # 3. save code, then restore it in a context with no cookie
        me0 = await pa.evaluate("ekAccount.me()"); print('me before', me0)
        sc = await pa.evaluate("ekAccount.saveCode()"); print('save code issued', bool(sc.get('code')))
        again = await pa.evaluate("ekAccount.saveCode()")
        if not sc.get('code') or again.get('code'): errs.append('save code not shown exactly once')
        me1 = await pa.evaluate("ekAccount.me()")
        if not me1.get('saved') or set(me1) != {'saved', 'creditsLeft'}: errs.append('me() after saving: ' + str(me1))
        C = await b.new_context(viewport={'width': 390, 'height': 844})
        pc = await open_page(C)
        sc0 = json.loads(await state(pc)); print('C fresh', sc0)
        if sc0['xp'] or await pc.evaluate(E("DLG && DLG.kind")) != 'intro': errs.append('C did not start as a new player ' + str(sc0))
        bad = await pc.evaluate("ekAccount.restore('baba-baba-baba-baba-baba-baba')")
        if bad.get('ok') or bad.get('error') != 'invalid': errs.append('wrong code: ' + str(bad))
        ok = await pc.evaluate("c => ekAccount.restore(c)", sc['code'].upper().replace('-', ' '))
        if not ok.get('ok'): errs.append('restore failed ' + str(ok))
        await pc.reload(); await pc.wait_for_function("window.__ek && __ek('BOOTED')", timeout=30000); await pc.wait_for_timeout(800)
        sc1 = json.loads(await state(pc)); print('C restored', sc1)
        if not (sc1['intro'] and sc1['xp'] == sa['xp'] and sc1['q1'] == 'done'): errs.append('C: restore did not load the progress ' + str(sc1))
        await pc.screenshot(path='shots/sa-restored.png')
        # progress made after restoring reaches the other browser
        await pc.evaluate(E("game().xp += 5; persistSettings()")); await pc.wait_for_timeout(1200)
        # A is stale. Its clock is later, but its snapshot must not replace C's.
        await pa.evaluate(E("game().xp = 12; persistSettings()"))
        await pa.wait_for_selector('#saveConflict', timeout=5000)
        cloud = await pc.evaluate("fetch('/api/save').then(r => r.json())")
        assert cloud['docs']['settings']['game']['xp'] == sa['xp'] + 5
        await pa.screenshot(path='shots/sa-conflict.png')
        await pa.click('#saveConflict button')
        await pa.wait_for_function("window.__ek && __ek('BOOTED') && !document.querySelector('#saveConflict')")
        assert json.loads(await state(pa))['xp'] == sa['xp'] + 5
        assert await pa.evaluate("!!localStorage.getItem('ek.v1.bak')")
        pa2 = await open_page(A)
        if json.loads(await state(pa2))['xp'] != sa['xp'] + 5: errs.append('A did not see C\'s later progress')

        # Real cross-site frame, both hosts intercepted. Never contact either live service.
        town = 'https://whimsia.vandraventures.com/town.html'
        nazar = 'https://nazar.elijahmurray.com'
        for blocked, width in [(False, 390), (True, 1280)]:
            ctx = await b.new_context(viewport={'width': width, 'height': 844}, has_touch=True)
            page = await ctx.new_page()
            page.on('pageerror', lambda e: errs.append('frame: ' + str(e)))
            if blocked:
                await page.add_init_script('''for (const k of ['localStorage','sessionStorage'])
                  Object.defineProperty(window,k,{get(){throw new DOMException('blocked','SecurityError')}})''')
            async def intercept(route):
                req = route.request
                if req.url == town:
                    return await route.fulfill(content_type='text/html', body=f'''
                      <style>iframe{{position:fixed;inset:0;border:0;width:100%;height:100%}}</style>
                      <script>window.events=[];onmessage=e=>events.push(e.data)</script>
                      <iframe src="{nazar}/?from=whimsia&embed=whimsia&return={town}"></iframe>''')
                if not req.url.startswith(nazar + '/'):
                    return await route.abort()
                if '/api/' in req.url:
                    assert 'cookie' not in await req.all_headers()
                response = await route.fetch(url=BASE + req.url[len(nazar):])
                assert 'set-cookie' not in response.headers
                if req.resource_type == 'document':
                    assert response.headers['content-security-policy'] == "frame-ancestors 'self' https://whimsia.vandraventures.com"
                    assert 'x-frame-options' not in response.headers
                await route.fulfill(response=response)
            await page.route('**/*', intercept)
            await page.goto(town)
            f = page.frames[1]
            await f.wait_for_selector('.tt-arrive [data-tt=restore]', timeout=8000)
            await page.screenshot(path=f'shots/sa-portal-{width}.png')
            await f.tap('.tt-arrive [data-tt=restore]')
            await f.fill('#ttCode', sc['code'])
            await f.press('#ttCode', 'Enter')
            await f.wait_for_function("window.__ek && __ek('BOOTED && game().xp >= 777 && !frozen')", timeout=10000)
            assert json.loads(await state(f))['sync'] == 'cloud'
            assert sc['code'] not in f.url and not await ctx.cookies()
            assert await f.evaluate("ekAccount.transient") == blocked
            if not blocked:
                assert await f.evaluate("localStorage.getItem('ek.frame.session').length === 43 && !localStorage.getItem('ek.v1')")
            await page.screenshot(path=f'shots/sa-portal-restored-{width}.png')
            assert await f.evaluate(E("game().xp += 7; persistGame(); gpT === null"))  # host may close immediately
            await f.wait_for_function(E("!qBusy && !Q.size && SYNC === 'cloud'"))
            target = sa['xp'] + 5 + (14 if blocked else 7)
            assert (await pc.evaluate("fetch('/api/save').then(r => r.json())"))['docs']['settings']['game']['xp'] == target
            assert all(msg == {'type': 'nazar:ready'} for msg in await page.evaluate('events'))
            if not blocked:
                await page.reload()
                f = page.frames[1]
                await f.wait_for_function("window.__ek && __ek('BOOTED')")
                assert json.loads(await state(f))['xp'] == target
                assert (await f.evaluate('ekAccount.me()'))['saved']
            await ctx.close()
            print('Frame cloud round trip, storage blocked', blocked, 'ok')

        # 3b. the same restore through the title screen UI, then "New game" there: the code still brings the old game back
        D = await b.new_context(viewport={'width': 390, 'height': 844})
        pd = await open_page(D, BASE + '/?title')
        await pd.click('#title [data-tt=restore]'); await pd.wait_for_timeout(300)
        await pd.fill('#ttCode', 'baba-baba-baba-baba-baba-baba'); await pd.keyboard.press('Enter'); await pd.wait_for_timeout(800)
        if 'tanınmadı' not in await pd.inner_text('#title'): errs.append('title restore: wrong code not reported')
        await pd.fill('#ttCode', sc['code']); await pd.keyboard.press('Enter')
        await pd.wait_for_timeout(2500); await pd.wait_for_function("window.__ek && __ek('BOOTED')", timeout=30000); await pd.wait_for_timeout(800)
        sd = json.loads(await state(pd)); print('D restored via the title', sd)
        if not (sd['intro'] and sd['xp'] >= sa['xp'] and sd['q1'] == 'done'): errs.append('D: title restore did not load the progress ' + str(sd))
        await pd.goto(BASE + '/?title'); await pd.wait_for_function("window.__ek && __ek('BOOTED')", timeout=30000); await pd.wait_for_timeout(800)
        if 'Devam et' not in await pd.inner_text('#title'): errs.append('D: returning title lacks Devam et')
        await pd.click('#title [data-tt=new]'); await pd.wait_for_timeout(500)
        await pd.click('#title [data-tt=erase]'); await pd.wait_for_timeout(2500)
        sd2 = json.loads(await state(pd)); print('D after New game', sd2)
        if sd2.get('intro') or sd2['xp']: errs.append('D: New game did not start fresh ' + str(sd2))
        if (await pd.evaluate("fetch('/api/save').then(r => r.json())"))['docs'].get('settings', {}).get('game', {}).get('xp', 0): errs.append('D: New game wrote over the old player')
        E2 = await b.new_context(); pe = await open_page(E2)
        r = await pe.evaluate("c => ekAccount.restore(c)", sc['code'])
        await pe.reload(); await pe.wait_for_function("window.__ek && __ek('BOOTED')", timeout=30000); await pe.wait_for_timeout(800)
        se = json.loads(await state(pe)); print('E restored after D\'s New game', se)
        if not (r.get('ok') and se['xp'] >= sa['xp']): errs.append('the save code no longer restores after New game elsewhere ' + str(se))

        # Destruction requires separate confirmation, revokes the code and linked sessions.
        await pe.evaluate(E("bagOpen('settings','save')"))
        await pe.click('[data-act=g-sv-privacy]')
        assert 'Anthropic' in await pe.inner_text('#dlg')
        await pe.click('[data-act=g-sv-remove]')
        await pe.click('.bg-foot [data-act=g-bag-back]')
        assert (await pe.evaluate('ekAccount.me()'))['saved']
        await pe.click('[data-act=g-sv-privacy]')
        await pe.click('[data-act=g-sv-remove]')
        await pe.click('[data-act=g-sv-remove-go]')
        await pe.wait_for_function("window.__ek && __ek('BOOTED') && !__ek('game().xp')")
        assert not (await pe.evaluate("c => ekAccount.restore(c)", sc['code']))['ok']
        assert not (await pc.evaluate("fetch('/api/save').then(r=>r.json())"))['docs']
        await pc.reload()
        await pc.wait_for_function("window.__ek && __ek('BOOTED')")
        assert not (await pc.evaluate("fetch('/api/save').then(r=>r.json())"))['docs']
        # Old ek.v1 without revision metadata is uploaded intact to an empty account.
        old = await b.new_context()
        await old.add_init_script('''if (!localStorage.getItem("ek.v1")) localStorage.setItem("ek.v1", JSON.stringify({
            settings:{game:{intro:1,xp:354,q:{q1:"done"},words:{su:{t:1}}},t:321},cards:{},log:{}}));''')
        po = await open_page(old)
        assert await po.evaluate(E("game().xp >= 354 && !!game().words.su && S.cloud.rev > 0"))
        assert (await po.evaluate("fetch('/api/save').then(r=>r.json())"))['docs']['settings']['game']['words']['su']
        await po.wait_for_timeout(2000)
        await po.close()
        # Safari and the home-screen app have separate storage. Start from the
        # migrated save above in a Safari-like tab, then use an empty context.
        iphone = dict(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True,
                      user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) Version/26.2 Mobile Safari/604.1')
        safari = await b.new_context(**iphone)
        await safari.add_cookies(await old.cookies())
        ps = await open_page(safari, BASE + '/?title')
        await ps.screenshot(path='shots/sa-install-title.png')
        await ps.tap('[data-tt=install]')
        await ps.tap('[data-tt=transfer]')
        await ps.wait_for_selector('#title .sv-code,#title .sv-err,#saveConflict', timeout=7000)
        assert await ps.query_selector('#title .sv-code'), (await ps.inner_text('#title'), await ps.evaluate(E("[SYNC,frozen,qBusy,Q.size]")))
        transfer = await ps.get_attribute('#title .sv-code', 'data-code')
        assert transfer and transfer not in ps.url
        assert await ps.evaluate("document.querySelector('#title .tt-card').getBoundingClientRect().bottom <= innerHeight")
        await ps.screenshot(path='shots/sa-install-code.png')
        app = await b.new_context(**iphone)
        await app.add_init_script("Object.defineProperty(navigator, 'standalone', {value:true})")
        pi = await open_page(app, BASE + '/?title')
        assert 'Are you continuing' in await pi.inner_text('#title')
        await pi.screenshot(path='shots/sa-install-continue.png')
        await pi.tap('[data-tt=restore]')
        await pi.fill('#ttCode', transfer)
        await pi.tap('[data-tt=restore-go]')
        await pi.wait_for_function("window.__ek && __ek('BOOTED && game().xp >= 354')", timeout=10000)
        assert await pi.evaluate(E("!!game().words.su && !instCan()"))
        assert 'Are you continuing' not in await pi.inner_text('#title')
        assert not (await ps.evaluate("code => ekAccount.restore(code)", transfer))['ok']
        await pi.screenshot(path='shots/sa-install-restored.png')
        # 4. file:// page: no account capability, local-only, boots at once
        F = await b.new_context()
        pf = await F.new_page(); pf.on('pageerror', lambda e: errs.append('PAGEERR file ' + str(e)))
        await pf.goto('file://' + os.path.join(TMP, 'index.html')); await pf.wait_for_timeout(600)
        sf = await pf.evaluate(E("JSON.stringify({booted: BOOTED, sync: SYNC, acc: !!window.ekAccount})")); print('file://', sf)
        if json.loads(sf) != {'booted': True, 'sync': 'local', 'acc': False}: errs.append('file:// not local-only ' + sf)
        await b.close()
    print('ERRORS', errs)
    return errs

try: errs = asyncio.run(main())
finally:
    srv.terminate(); srv.wait(); shutil.rmtree(TMP, ignore_errors=True)
sys.exit(1 if errs else 0)
