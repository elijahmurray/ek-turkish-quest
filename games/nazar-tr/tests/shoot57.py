"""Whimsia portal: ?from=whimia|whimsia&return=…, the allowed origins (whimsia.vandraventures.com, and the old whimia one) and the fallback, a bad origin, the
"Whimsia'ya dön · Back to Whimsia" button (title + bag, tap and key B, same tab), the arrival card once per session
(new player → the letter, returning player → Continue), the save untouched, Ayarlar › Kayıt rows, direct entry unchanged.
Screenshots at 390px and desktop width to shots/whimia-*.png."""
import os, sys, asyncio, json
from urllib.parse import quote
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK12, PAGE, E, make_page  # noqa: E402
os.chdir(ROOT)
from playwright.async_api import async_playwright  # noqa: E402

make_page()
os.makedirs('shots', exist_ok=True)
BASE = ("closeDlg(); const g = game(); g.intro = 1; g.gender = 'f'; g.name = 'Ada'; g.hiName = 1; g.hiDone = 1; g.start = 'new'; "
        "g.career = 'chef'; g.tips = {move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); ")
CFG = json.load(open(os.path.join(ROOT, 'games', 'nazar-tr', 'game.json')))['integrations']['whimia']
ORIGIN = CFG['origin']
OLD = 'https://whimia.vandraventures.com'  # the old domain (301s to the new one): its return links still work
assert ORIGIN == 'https://whimsia.vandraventures.com' and OLD in CFG['alsoAllow'], CFG
TOWN = ORIGIN + '/town.html'
LOCAL = 'http://127.0.0.1:4870/town.html'
q = lambda ret, frm='whimia': f'from={frm}' + ('' if ret is None else '&return=' + quote(ret, safe=''))


async def main():
    fails, errs = [], []

    def check(ok, what):
        print(('ok   ' if ok else 'FAIL ') + what)
        if not ok:
            fails.append(what)

    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

        async def ctx_page(w=390, h=844, touch=False):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=touch, is_mobile=touch)
            for o in (ORIGIN, OLD):
                await ctx.route(o + '/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<title>Whimsia town</title>town'))
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'vandraventures' not in m.text else None)
            await pg.add_init_script(MOCK12)
            return ctx, pg

        async def go(pg, query):
            await pg.goto('file://' + PAGE + ('?' + query if query else ''))
            await pg.wait_for_timeout(1100)
            return lambda s: pg.evaluate(E(s))

        # The real cross-origin frame contract, served entirely from local fixtures.
        frame_url = 'https://nazar.elijahmurray.com/?embed=whimsia&' + q(TOWN, 'whimsia')
        for w, h in [(390, 844), (1280, 800)]:
            ctx, pg = await ctx_page(w, h)
            await pg.route('https://nazar.elijahmurray.com/**', lambda r: r.fulfill(path=PAGE, content_type='text/html'))
            await pg.goto(TOWN)
            await pg.evaluate('''url => {
              window.received = [];
              const f = document.createElement('iframe');
              addEventListener('message', e => {
                if (e.source === f.contentWindow && e.origin === new URL(url).origin) received.push(e.data);
              });
              f.style = 'position:fixed;inset:0;border:none;width:100%;height:100%';
              f.src = url; document.body.append(f);
            }''', frame_url)
            await pg.wait_for_function('received.length > 0', timeout=6000)
            frame = pg.frames[1]
            await frame.wait_for_selector('.tt-arrive')
            check(not await frame.query_selector('[data-act=g-whimia-return]'), f'{w} embedded arrival has no back button')
            await pg.screenshot(path=f'shots/whimia-embed-{w}.png')
            await frame.click('.tt-x')
            check(not await frame.query_selector('.tt-ob'), 'no second Back on title')
            await frame.locator('.tt-go').evaluate('el => el.click()')  # animated button
            await pg.wait_for_timeout(800)
            await frame.evaluate(E(BASE + "bagOpen('settings','save')"))
            check(not await frame.query_selector('[data-act=g-whimia-return]'), 'no Back in bag or settings')
            await frame.press('body', 'b')
            await pg.wait_for_function('received.length === 2', timeout=5000)
            check(await pg.evaluate('received') == [{'type': 'nazar:ready'}, {'type': 'nazar:exit'}]
                  and pg.url == TOWN and frame.url.startswith('https://nazar.elijahmurray.com/'), 'exact messages once each without navigation')
            await pg.goto(frame_url)
            await pg.wait_for_selector('.tt-arrive .wp-back', timeout=5000)
            await ctx.close()

        # ---- direct entry: nothing Whimsia anywhere
        ctx, pg = await ctx_page()
        ev = await go(pg, '')
        await ev(BASE)
        await ev("bagOpen('settings', 'save')"); await pg.wait_for_timeout(200)
        h = await ev("$('#dlg').innerHTML")
        check('g-whimia-return' not in h and 'Whimsia' not in h, 'direct entry: no Whimsia rows in Kayıt')
        await ev("bagOpen('words')"); await pg.wait_for_timeout(200)
        check(not await ev("!!$('#dlg .bg-ob')"), 'direct entry: no Back button in the bag')
        await ctx.close()

        # ---- the allowlist: one origin, exact match, query/fragment stripped, local only in a dev build
        ctx, pg = await ctx_page()
        ev = await go(pg, q(TOWN + '?token=secret#frag'))
        check(await ev("location.search") == '', 'entry strips from/return from the address bar')
        check(await ev("sessionStorage.getItem('ek.whimia.from')") == '1', 'session marks the arrival')
        check(await ev("sessionStorage.getItem('ek.whimia.return')") == TOWN, 'return on the allowed origin kept, token query and fragment stripped')
        check(await ev("whimiaReturnUrl()") == TOWN, 'whimiaReturnUrl is the checked return')
        for bad in ['https://evil.example/town.html', 'not a url', 'javascript:alert(1)', 'https://vandraventures.com/town.html',
                    'https://whimsia.vandraventures.com.evil.example/town.html', 'http://whimsia.vandraventures.com/town.html',
                    'https://whimsia.vandraventures.com:8443/town.html', '//whimsia.vandraventures.com/town.html',
                    'https://whimia.vandraventures.com.evil.example/town.html', 'http://whimia.vandraventures.com/town.html',
                    'https://whimia.vandraventures.com:8443/town.html', '//whimia.vandraventures.com/town.html']:
            check(await ev(f"whimiaCheck({json.dumps(bad)}, false)") is None, f'rejects {bad}')
        check(await ev(f"whimiaCheck({json.dumps(ORIGIN + '/home?pass=1')}, false)") == ORIGIN + '/home', 'any path on the allowed origin, query dropped')
        check(await ev(f"whimiaCheck({json.dumps(OLD + '/town.html?x=1#y')}, false)") == OLD + '/town.html', 'the old whimia origin is still allowed (old links)')
        check(await ev(f"whimiaCheck({json.dumps(LOCAL)}, false)") is None, 'localhost rejected outside a dev build')
        check(await ev(f"whimiaCheck({json.dumps(LOCAL)}, true)") == LOCAL, 'localhost allowed in a dev build (file:/localhost page)')
        check(await ev("WHIMIA_DEV") is True, 'a file:// page counts as a dev build')
        check(await ev("WHIMIA_ORIGIN") == ORIGIN and await ev("WHIMIA_HOME") == TOWN, 'origin comes from game.json integrations.whimia.origin')
        check(TOWN == 'https://whimsia.vandraventures.com/town.html', 'the fallback is the new town.html')
        await ctx.close()

        # ---- bad origin and missing return: fall back to <origin>/town.html
        for label, query in [('bad origin', q('https://evil.example/phish')), ('no return', q(None)), ('from=whimsia, bad origin', q('https://evil.example/x', 'whimsia'))]:
            ctx, pg = await ctx_page()
            ev = await go(pg, query)
            check(await ev("sessionStorage.getItem('ek.whimia.return')") is None and await ev("whimiaReturnUrl()") == TOWN, f'{label}: falls back to {TOWN}')
            await ev(BASE)
            await ev("bagOpen('settings', 'save')"); await pg.wait_for_timeout(200)
            h = await ev("$('#dlg').innerHTML")
            check('Whimsia’dan geldin' in h and 'g-whimia-return' in h, f'{label}: Kayıt shows the note and the Back row')
            await ctx.close()
        # a later bad return clears an earlier good one (the fallback wins, never a stale URL)
        ctx, pg = await ctx_page()
        await go(pg, q(LOCAL))
        ev = await go(pg, q('https://evil.example/x'))
        check(await ev("whimiaReturnUrl()") == TOWN, 'a new bad return replaces an older good one with the fallback')
        await ctx.close()

        # ---- returning player: arrival card once, Continue, the save untouched, the button in title and bag, same-tab Back
        for w, h_, tag in [(390, 844, 'phone'), (1280, 800, 'desktop')]:
            ctx, pg = await ctx_page(w, h_)
            ev = await go(pg, '')
            await ev(BASE + "game().words = game().words || {}; game().xp = 321; persistGame();")
            await pg.wait_for_timeout(1200)  # let pending writes from the fixture settle
            before = await ev("localStorage.getItem('ek.v1')")
            ev = await go(pg, 'title&' + q(TOWN))
            card = await ev("$('#title .tt-arrive') ? $('#title .tt-arrive').textContent : ''")
            check('Kapıdan geçtin' in card and 'Whimsia' in card and 'Devam et' in card, f'{tag}: arrival card for a returning player, with Continue')
            await pg.screenshot(path=f'shots/whimia-arrive-back-{tag}.png')
            fits = await ev("(() => { const r = $('#title .tt-card').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()")
            check(fits, f'{tag}: arrival card fits on one screen')
            check(await ev("localStorage.getItem('ek.v1')") == before, f'{tag}: save unchanged by the arrival')
            check(await ev("Object.keys(sessionStorage).filter(k => /whimia/.test(k)).length") >= 2 and 'whimia' not in (before or '').lower(), f'{tag}: Whimsia state only in sessionStorage')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
            tb = await ev("$('#title .tt-ob') ? $('#title .tt-ob').textContent : ''")
            check('Whimsia’ya dön' in tb and 'Back to Whimsia' in tb and await ev("!!$('#title .tt-go')"), f'{tag}: title home shows Continue and the Back button')
            await pg.screenshot(path=f'shots/whimia-title-{tag}.png')
            await ev("$('#title [data-tt=\"go\"]').click()"); await pg.wait_for_timeout(700)
            check(not await ev("!!$('#title')") and await ev("!DLG || DLG.kind !== 'intro'"), f'{tag}: Continue goes straight to the game (no letter)')
            g = json.loads(await ev("localStorage.getItem('ek.v1')") or '{}')
            gb = json.loads(before or '{}')
            check(json.dumps(g.get('game', g).get('name') if isinstance(g.get('game', g), dict) else None) == json.dumps(gb.get('game', gb).get('name') if isinstance(gb.get('game', gb), dict) else None)
                  and 'whimia' not in json.dumps(g).lower(), f'{tag}: save keeps the player, nothing Whimsia in it')
            await ev("bagOpen('words')"); await pg.wait_for_timeout(300)
            bb = await ev("$('#dlg .bg-ob') ? $('#dlg .bg-ob').textContent : ''")
            check('Whimsia’ya dön' in bb, f'{tag}: bag top level shows the Back button')
            box = await ev("(() => { const r = $('#dlg .bg-ob').getBoundingClientRect(); return [r.width, r.height]; })()")
            check(box[1] >= 44 and box[0] >= 44, f'{tag}: Back button tap target {box}')
            await pg.screenshot(path=f'shots/whimia-bag-{tag}.png')
            await ev("gameAct('g-bag-word', $('#dlg [data-act=\"g-bag-word\"]') || document.body)") if await ev("!!$('#dlg [data-act=\"g-bag-word\"]')") else None
            if await ev("!!(DLG && DLG.card)"):
                check(not await ev("!!$('#dlg .bg-ob')"), f'{tag}: no Back button inside a bag card')
                await ev("bagBack()")
            # reload in the same tab: no second arrival card
            ev = await go(pg, 'title')
            check(not await ev("!!$('#title .tt-arrive')") and await ev("!!$('#title .tt-ob')"), f'{tag}: arrival card once per session; the Back button stays')
            if tag == 'phone':
                # B on the title goes back, same tab
                async with pg.expect_navigation(url=TOWN, timeout=4000):
                    await pg.keyboard.press('b')
                check(pg.url == TOWN, f'{tag}: key B on the title goes back to Whimsia in the same tab ({pg.url})')
            else:
                await ev("$('#title [data-tt=\"go\"]').click()"); await pg.wait_for_timeout(600)
                await ev("bagOpen('words')"); await pg.wait_for_timeout(300)
                async with pg.expect_navigation(url=TOWN, timeout=4000):
                    await pg.keyboard.press('b')
                check(pg.url == TOWN, f'{tag}: key B in the bag goes back to Whimsia in the same tab ({pg.url})')
            await ctx.close()

        # ---- a portal entry never skips the title, even in an automated run without ?title (fresh and existing save)
        ctx, pg = await ctx_page()
        ev = await go(pg, q(TOWN))
        check(await ev("!!$('#title .tt-arrive')") and await ev("!(DLG && DLG.kind === 'intro')"), 'automation, no ?title: a fresh portal entry shows the arrival card, not the letter')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
        check(await ev("!!$('#title [data-tt^=\"out:\"]')") and 'Back to Whimsia' in (await ev("$('#title .tt-ob').textContent")), 'automation, no ?title: the title shows Back to Whimsia')
        check(await ev("$('#title [data-act=\"g-whimia-return\"]') === $('#title .tt-ob')"), 'the title button carries data-act="g-whimia-return" like the bag one')
        await ctx.close()
        ctx, pg = await ctx_page()
        ev = await go(pg, '')
        await ev(BASE + "game().xp = 450; persistGame();")  # a real save: S = { cards, settings: { game }, log } in ek.v1
        await pg.wait_for_timeout(300)
        ev = await go(pg, q(TOWN))
        t = await ev("$('#title .tt-arrive') ? $('#title .tt-arrive').textContent : ''")
        check('Devam et' in t and 'Başla' not in t, 'automation, no ?title: an existing save gets Continue on the arrival card')
        ev = await go(pg, q(TOWN))  # second portal entry in the same tab: card seen, title + Continue + Back still there
        check(not await ev("!!$('#title .tt-arrive')") and await ev("!!$('#title .tt-go')") and 'Devam et' in await ev("$('#title .tt-go').textContent") and await ev("!!$('#title .tt-ob')"),
              'second portal entry: title with Continue and Back (card once per session)')
        ev = await go(pg, '')
        check(not await ev("!!$('#title')"), 'a plain reload in an automated run still skips the title')
        await ctx.close()

        # ---- a phone with no keyboard (390px touch, taps only): the card has ×, a Back button, and a tap outside closes it
        for how in ['x', 'outside', 'back']:
            ctx, pg = await ctx_page(touch=True)
            ev = await go(pg, q(TOWN))
            check(await ev("!!$('#title .tt-arrive')"), f'touch/{how}: arrival card up')
            if how == 'x':
                box = await ev("(() => { const r = $('#title .tt-arrive .tt-x').getBoundingClientRect(); return [r.width, r.height]; })()")
                check(box[0] >= 44 and box[1] >= 44, f'touch: the card’s × is a 44px tap target {box}')
                bb = await ev("(() => { const r = $('#title .tt-arrive [data-act=\"g-whimia-return\"]').getBoundingClientRect(); return [r.width, r.height, r.bottom <= innerHeight]; })()")
                check(bb[1] >= 44 and bb[2], f'touch: Back to Whimsia on the card is a visible tap target {bb}')
                await pg.screenshot(path='shots/whimia-arrive-touch.png')
                await pg.tap('#title .tt-arrive .tt-x')
            elif how == 'outside':
                await pg.tap('#title', position={'x': 195, 'y': 40})
            if how in ('x', 'outside'):
                await pg.wait_for_timeout(300)
                check(not await ev("!!$('#title .tt-arrive')") and await ev("!!$('#title .tt-go')") and await ev("!!$('#title .tt-ob')"), f'touch/{how}: the card closes to the title, with Back to Whimsia')
                check(await ev("!(DLG && DLG.kind === 'intro')") and await ev("!!$('#title')"), f'touch/{how}: closing the card does not start the game')
                async with pg.expect_navigation(url=TOWN, timeout=4000):
                    await pg.tap('#title .tt-ob')
                check(pg.url == TOWN, f'touch/{how}: then a tap on the title’s Back goes to Whimsia')
            else:
                async with pg.expect_navigation(url=TOWN, timeout=4000):
                    await pg.tap('#title .tt-arrive [data-act="g-whimia-return"]')
                check(pg.url == TOWN, 'touch: a tap on the card’s own Back goes to Whimsia')
            await ctx.close()

        # ---- new player: arrival card says Başla, then the letter; a tap on the bag button navigates
        ctx, pg = await ctx_page()
        ev = await go(pg, 'title&' + q(TOWN, 'whimsia'))
        card = await ev("$('#title .tt-arrive') ? $('#title .tt-arrive').textContent : ''")
        check('Kapıdan geçtin' in card and 'Başla' in card, 'new player: arrival card with Başla (from=whimsia accepted)')
        await pg.screenshot(path='shots/whimia-arrive-new-phone.png')
        check(await ev("localStorage.getItem('ek.v1')") is None or 'whimia' not in (await ev("localStorage.getItem('ek.v1')") or '').lower(), 'new player: nothing Whimsia in the save')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
        check(await ev("!!(DLG && DLG.kind === 'intro')"), 'new player: Başla goes into Nermin’s letter')
        await ev(BASE); await ev("bagOpen('words')"); await pg.wait_for_timeout(300)
        async with pg.expect_navigation(url=TOWN, timeout=4000):
            await pg.click('#dlg .bg-ob')
            await pg.wait_for_selector('#wp-away', timeout=900)
            check('Görüşürüz!' in await pg.inner_text('#wp-away'), 'farewell teaches how to say see you soon')
            await pg.screenshot(path='shots/whimia-farewell.png')
        check(pg.url == TOWN, 'tap on the bag button goes back in the same tab')
        ev = await go(pg, q(TOWN, 'whimsia'))
        check('Yine hoş geldin!' in await pg.inner_text('#title') and 'Hoş bulduk!' in await pg.inner_text('#title'), 'a second crossing gets a welcome back and its Turkish reply')
        await pg.screenshot(path='shots/whimia-again.png')
        await ctx.close()

        # ---- old links: from=whimia with a return on the old whimia origin; Back goes there (it redirects to the new one)
        ctx, pg = await ctx_page()
        ev = await go(pg, q(OLD + '/town.html'))
        check(await ev("!!$('#title .tt-arrive')") and await ev("whimiaReturnUrl()") == OLD + '/town.html', 'old origin, from=whimia: arrival card, return kept')
        async with pg.expect_navigation(url=OLD + '/town.html', timeout=4000):
            await pg.click('#title .tt-arrive [data-act="g-whimia-return"]')
        check(pg.url == OLD + '/town.html', 'old origin: Back goes to the old town.html')
        await ctx.close()
        # ---- the live portal link: from=whimsia, return on the new origin
        ctx, pg = await ctx_page()
        ev = await go(pg, q(TOWN, 'whimsia'))
        check(await ev("!!$('#title .tt-arrive')") and await ev("whimiaReturnUrl()") == TOWN, 'new origin, from=whimsia: arrival card, return kept')
        async with pg.expect_navigation(url=TOWN, timeout=4000):
            await pg.click('#title .tt-arrive [data-act="g-whimia-return"]')
        check(pg.url == TOWN, 'new origin, from=whimsia: Back goes to the new town.html')
        await ctx.close()

        # ---- storybook states exist and render
        ctx, pg = await ctx_page()
        ev = await go(pg, '')
        await ev(BASE)
        names = await ev("sbkCollect().map(s => s[0]).filter(n => /^Whimsia/.test(n))")
        check(len(names) == 4, f'storybook states: {names}')
        for w, h_, tag in [(390, 844, 'phone'), (1280, 800, 'desktop')]:
            await pg.set_viewport_size({'width': w, 'height': h_})
            for n in names:
                await ev(f"(() => {{ if (!W.sbk) openStorybook(); sbkShow(sbkCollect().findIndex(s => s[0] === {json.dumps(n)})); }})()")
                await pg.wait_for_timeout(350)
                slug = n.split('·')[1].strip().replace(' ', '-').replace(',', '')
                shown = await ev("!!($('#title.demo .tt-arrive') || $('#title.demo .tt-ob') || $('#dlg .bg-ob'))")
                check(shown, f'storybook {n} ({tag}) shows the card or the button')
                await pg.screenshot(path=f'shots/sbk-whimia-{slug}-{tag}.png')
            await ev("closeStorybook()")
        await ctx.close()
        await b.close()

    print('FAILS', fails)
    print('ERRORS', errs + fails)


asyncio.run(main())
