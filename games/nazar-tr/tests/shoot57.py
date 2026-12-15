"""Whimia Town portal: URL params, allowlist, Ayarlar › Kayıt rows, direct entry unchanged."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK12, PAGE, E, make_page  # noqa: E402
os.chdir(ROOT)
from playwright.async_api import async_playwright  # noqa: E402

make_page()
BASE = ("closeDlg(); const g = game(); g.intro = 1; g.gender = 'f'; g.name = 'Ada'; g.hiName = 1; g.hiDone = 1; g.start = 'new'; "
        "g.career = 'chef'; g.tips = {move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); ")
GOOD_RET = 'http://127.0.0.1:4870/town.html'
BAD_RET = 'https://evil.example/phish'


async def main():
    fails = []

    def check(ok, what):
        print(('ok   ' if ok else 'FAIL ') + what)
        if not ok:
            fails.append(what)

    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        errs = []

        async def page_with(q):
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.add_init_script(MOCK12)
            url = 'file://' + PAGE + ('?' + q if q else '')
            await pg.goto(url)
            await pg.wait_for_timeout(1100)
            return ctx, pg

        # direct entry: no whimia rows
        ctx, pg = await page_with('')
        ev = lambda s: pg.evaluate(E(s))
        await ev(BASE)
        await ev("bagOpen('settings', 'save')")
        await pg.wait_for_timeout(200)
        h = await ev("$('#dlg').innerHTML")
        check('g-whimia-return' not in h and 'Whimia Town' not in h, 'direct entry: no Whimia rows in Kayıt')
        await ctx.close()

        # from=whimia + good return: consume URL, show rows
        q = ('from=whimia&return=' + GOOD_RET.replace(':', '%3A').replace('/', '%2F').replace('?', '%3F').replace('=', '%3D'))
        ctx, pg = await page_with(q)
        ev = lambda s: pg.evaluate(E(s))
        loc = await ev("location.search")
        from_ss = await ev("sessionStorage.getItem('ek.whimia.from')")
        ret_ss = await ev("sessionStorage.getItem('ek.whimia.return')")
        check(loc == '', 'entry strips from/return from the address bar')
        check(from_ss == '1' and ret_ss == GOOD_RET, 'session stores from marker and allowlisted return (query stripped)')
        save_blob = await ev("JSON.stringify(localStorage.getItem('ek.v1') || '')")
        check(save_blob.find('whimia') < 0, 'nothing whimia-related in local save')
        await ev(BASE)
        await ev("bagOpen('settings', 'save')")
        await pg.wait_for_timeout(200)
        h = await ev("$('#dlg').innerHTML")
        check('g-whimia-return' in h and 'Whimia Town' in h, 'Kayıt shows note and return row')
        allow = await ev("whimiaAllowReturn('https://nazar.elijahmurray.com/evil')")
        check(allow is None, 'allowlist rejects third-party return host')
        hosted = await ev("whimiaAllowReturn('https://whimia.vandraventures.com/town.html?token=x#frag')")
        check(hosted == 'https://whimia.vandraventures.com/town.html', 'hosted Whimia origin accepts clean town.html return')
        check(await ev("whimiaAllowReturn('" + BAD_RET + "')") is None, 'allowlist rejects wrong path')
        await ctx.close()

        # return URL with token query is normalized away
        ctx, pg = await page_with('from=whimia&return=' + 'http%3A%2F%2F127.0.0.1%3A4870%2Ftown.html%3Ftoken%3Dsecret')
        ret_ss = await pg.evaluate(E("sessionStorage.getItem('ek.whimia.return')"))
        check(ret_ss == GOOD_RET, 'token query stripped from stored return URL')
        await ctx.close()

        # from=whimia without return: note only
        ctx, pg = await page_with('from=whimia')
        ev = lambda s: pg.evaluate(E(s))
        await ev(BASE)
        await ev("bagOpen('settings', 'save')")
        await pg.wait_for_timeout(200)
        h = await ev("$('#dlg').innerHTML")
        check('Whimia Town' in h and 'g-whimia-return' not in h, 'from=whimia alone: note without return button')
        await ctx.close()

        await b.close()

    print('FAILS', fails)
    print('ERRORS', errs + fails)


asyncio.run(main())