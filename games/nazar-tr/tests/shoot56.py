"""Home-screen app and scenes that open by themselves.
1. × on a scene that opened by itself lets you out: Ayşe's pouch beat (the "Bir dakika… Bu nazar…" opening) stays shut
   after ×, its story state is kept, tapping Ayşe resumes it on the page you left, a map change also releases it; the
   same for the path choice (career) and Selim's ending letter;
2. iOS home-screen app (navigator.standalone, a screen taller than the window, as iOS 26 reports it): html.fullh, and
   the page, the world and its canvas are the full screen height; the status-bar strip (#sbar) only in the app;
3. the "Ana ekrana ekle" card: on an iPhone in Safari, after a quest, at a quiet moment; Later asks again 3 sessions
   on; never on desktop or in the installed app; Android's one-tap Install; Ayarlar › Kayıt reopens it.
Screenshots (390x844): shots/a2hs-*.png."""
import os, sys, asyncio, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
from playwright.async_api import async_playwright  # noqa: E402

TIPS = {'move': 1, 'grass': 1, 'sparkle': 1, 'talk': 1, 'catch': 1, 'menu': 1, 'pouch': 1, 'restless': 1, 'energy': 1, 'first': 1}
BASE = ("closeDlg(); const g = game(); g.intro = 1; g.gender = 'f'; g.name = 'Ada'; g.hiName = 1; g.hiDone = 1; g.start = 'new'; g.career = 'chef'; g.pouch = 8; "
        "g.seen = {pouch: 1, tame: 1, selim: 1, nhouse: 1}; g.tips = %s; g.mornDay = dkey(); g.lastDay = dkey(); g.saveAsk = 1; W.noWander = 1; " % json.dumps(TIPS))
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1'
ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'
STANDALONE_SERVER = "window.ekStandaloneBox = () => '';"
# iOS 26's installed app: navigator.standalone, and a window ~62px shorter than the screen
IOS_APP = "Object.defineProperty(navigator, 'standalone', { get: () => true }); Object.defineProperty(screen, 'height', { get: () => 874 }); Object.defineProperty(screen, 'width', { get: () => 402 });"


async def main():
    make_page(); fails = []

    def check(ok, what):
        print(('ok   ' if ok else 'FAIL ') + what)
        if not ok: fails.append(what)

    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        errs = []

        async def page(w=390, h=844, ua=None, init=()):
            o = {'viewport': {'width': w, 'height': h}, 'device_scale_factor': 2 if w < 600 else 1}
            if ua: o.update(user_agent=ua, has_touch=True, is_mobile=True)
            ctx = await b.new_context(**o)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e) + ' ' + str(e.stack)[:300]))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.add_init_script(MOCK12)
            for s in init: await pg.add_init_script(s)
            await pg.goto('file://' + PAGE); await pg.wait_for_timeout(1100)
            return ctx, pg

        # ---- 1. × lets you out of a scene that opened by itself
        ctx, pg = await page()
        ev = lambda s: pg.evaluate(E(s))
        await ev(BASE + "g.career = 'chef'; delete g.seen.pouch; ['q2','q2b'].forEach(k => delete g.q[k]); g.q.q1 = 'done'; persistGame(); hud(); flowAfterQ1()")
        await pg.wait_for_timeout(300)
        check(await ev("DLG && DLG.kind + ':' + DLG.b.id") == 'cut:pouch', 'the pouch beat opens after q1 (Bir dakika… Bu nazar…)')
        await pg.screenshot(path='shots/a2hs-0-pouch.png')
        await pg.click('#dlg .x'); await pg.wait_for_timeout(900)
        check(await ev("!DLG && $('#dlg').hidden"), '× closes it, and it does not come back by itself')
        check(await ev("!game().seen.pouch && storyNext() && storyNext().id === 'pouch'"), 'the story state is kept (the beat is still next)')
        await ev("nextSetup()"); await pg.wait_for_timeout(200)
        check(await ev("!DLG"), 'another nextSetup (e.g. after a toast) leaves it shut')
        await ev("openNpc(NPC.hasan)"); await pg.wait_for_timeout(200)
        check(await ev("!DLG || DLG.kind !== 'cut'"), 'talking to someone else does not bring it back')
        await ev("closeDlg()"); await pg.wait_for_timeout(600)
        check(await ev("!DLG || DLG.kind !== 'cut'"), '… nor does closing their card')
        await ev("closeDlg(); openNpc(NPC.ayse)"); await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind === 'cut' && DLG.b.id === 'pouch' && DLG.i === 0 && DLG.then === 'q2'"), 'tapping Ayşe resumes it (still hands over to the bread)')
        await pg.click('#dlg [data-act=g-cut]'); await pg.wait_for_timeout(200)
        await pg.click('#dlg .x'); await pg.wait_for_timeout(700)
        check(await ev("!DLG"), '× on page 2 closes it too')
        await ev("openNpc(NPC.ayse)"); await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind === 'cut' && DLG.i === 1"), '… and Ayşe picks up on page 2')
        await pg.click('#dlg .x'); await pg.wait_for_timeout(600)
        await ev("travel('road'); closeDlg()"); await pg.wait_for_timeout(700)
        check(await ev("DLG && DLG.kind === 'cut' && DLG.b.id === 'pouch'") or await ev("SCENEHOLD === null"), 'a map change releases the hold')
        # the path choice (career) after the bread
        await ev(BASE + "g.career = null; ['q1','q2','q2b'].forEach(k => g.q[k] = 'done'); persistGame(); travel('village'); closeDlg(); SCENEHOLD = null; nextSetup()")
        await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind") == 'career', 'the path choice opens by itself after the bread')
        await ev("closeDlg()"); await pg.wait_for_timeout(700)
        check(await ev("!DLG"), 'closing the path choice does not reopen it at once')
        # Selim's ending letter
        await ev(BASE + "g.career = 'chef'; g.seen = Object.assign(g.seen, {road1: 1, rwalk: 1, necati: 1, k_sofra: 1}); QUESTS.forEach(q => { g.q[q.id] = 'done'; }); g.endSeen = 0; persistGame(); SCENEHOLD = null; closeDlg()")
        await pg.wait_for_timeout(700)
        k = await ev("DLG && DLG.kind")
        check(k in ('letter2', 'epi'), f'the ending opens by itself ({k})')
        await pg.click('#dlg .x'); await pg.wait_for_timeout(800)
        check(await ev("!DLG && !game().endSeen"), '× on the ending lets you out and keeps it unseen')
        await ctx.close()

        # ---- 2. the iOS home-screen app: full screen height
        ctx, pg = await page(402, 812, IPHONE, [IOS_APP, STANDALONE_SERVER])
        ev = lambda s: pg.evaluate(E(s))
        r = json.loads(await ev("JSON.stringify({ fullh: document.documentElement.classList.contains('fullh'), appH: getComputedStyle(document.documentElement).getPropertyValue('--app-h').trim(), body: Math.round(document.body.getBoundingClientRect().height), wrap: Math.round($('#gwrap').getBoundingClientRect().height), cv: $('#gcv').height, sbar: getComputedStyle($('#sbar')).display })"))
        check(r['fullh'] and r['appH'] == '874px' and r['body'] == 874 and r['wrap'] == 874 and r['cv'] >= 874, f'the world fills the full screen height, not the short window {r}')
        check(r['sbar'] != 'none', 'the status-bar strip is on in the app')
        r = json.loads(await ev("JSON.stringify({ hud: Math.round($('#hud').getBoundingClientRect().top), sbar: Math.round($('#sbar').getBoundingClientRect().height), fade: getComputedStyle($('#sbar')).backgroundImage.includes('gradient') })"))
        check(r['hud'] == 24 and r['sbar'] == 12 and r['fade'], f'in the app the HUD row sits 24px below the inset, the strip runs 12px past it and fades {r}')
        await ev("dispatchEvent(new Event('resize'))")
        check(await ev("document.documentElement.classList.contains('fullh')"), 're-measured on resize')
        check(await ev("instCan() === false"), 'no install card inside the installed app')
        await ctx.close()
        ctx, pg = await page()
        ev = lambda s: pg.evaluate(E(s))
        r = json.loads(await ev("JSON.stringify({ fullh: document.documentElement.classList.contains('fullh'), sbar: getComputedStyle($('#sbar')).display, wrap: Math.round($('#gwrap').getBoundingClientRect().height) })"))
        check(not r['fullh'] and r['sbar'] == 'none' and r['wrap'] == 844, f'a normal browser tab is untouched {r}')
        check(await ev("Math.round($('#hud').getBoundingClientRect().top)") == 10, 'a browser tab keeps the HUD 10px from the top')
        check(await ev("instCan() === false"), 'no install card on desktop')
        await ctx.close()

        # ---- 3. the install card on an iPhone in Safari
        ctx, pg = await page(390, 844, IPHONE, [STANDALONE_SERVER, "localStorage.removeItem('ek.a2hs')"])
        ev = lambda s: pg.evaluate(E(s))
        await ev(BASE + "persistGame(); hud(); INST_WAIT = 0; INST_QUIET = 0; ''")
        await pg.wait_for_timeout(2500)
        check(await ev("!DLG"), 'not before a quest is done (never over the opening)')
        await ev("game().q.q1 = 'done'; persistGame(); INST_QUIET = 6; ''"); await pg.wait_for_timeout(2600)
        check(await ev("DLG && DLG.kind === 'install' && DLG.p === 'ios'"), 'after a quest, at a quiet moment: the card, iOS steps')
        t = await ev("$('#dlg').textContent")
        check('Ana ekrana ekle' in t and 'Paylaş' in t and 'Ana Ekrana Ekle' in t and 'Add to Home Screen' in t, 'Turkish heading, Share › Add to Home Screen')
        check(await ev("(() => { const r = $('#dlg .dbox').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()"), 'the card fits the phone screen')
        await pg.screenshot(path='shots/a2hs-1-ios.png')
        await pg.click('#dlg [data-act=g-inst-later]'); await pg.wait_for_timeout(300)
        st = json.loads(await ev("localStorage.getItem(INST_KEY)"))
        check(await ev("!DLG") and st['next'] == st['n'] + 3 and st['asks'] == 1, f'Later: asks again 3 sessions on {st}')
        await ev("INST_QUIET = 6; ''"); await pg.wait_for_timeout(2500)
        check(await ev("!DLG"), 'not again this session')
        # Ayarlar › Kayıt › Ana ekrana ekle
        await ev("bagOpen('settings', 'save')"); await pg.wait_for_timeout(200)
        check(await ev("!!$('#dlg [data-act=g-inst]')"), 'Ayarlar › Kayıt has "Ana ekrana ekle"')
        await pg.click('#dlg [data-act=g-inst]'); await pg.wait_for_timeout(200)
        check(await ev("DLG.kind === 'install' && DLG.back === 'settings' && !$('#dlg [data-act=g-inst-never]')"), 'it reopens the steps (with Back, no "never")')
        await pg.screenshot(path='shots/a2hs-2-settings.png')
        await pg.click('#dlg .x'); await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind === 'bag' && DLG.pocket === 'settings'"), '× goes back to Ayarlar')
        await ev("closeDlg(); INST.never = 1; instSave(INST); INST.next = 0; INST_QUIET = 6; ''"); await pg.wait_for_timeout(2500)
        check(await ev("!DLG || DLG.kind !== 'install'"), '"Bir daha sorma": never again')
        await ctx.close()

        # ---- Android: one tap Install from beforeinstallprompt
        ctx, pg = await page(390, 844, ANDROID, [STANDALONE_SERVER, "localStorage.removeItem('ek.a2hs')"])
        ev = lambda s: pg.evaluate(E(s))
        await ev("window.__inst = 0; const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__inst = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); ''")
        await ev("instOpen()"); await pg.wait_for_timeout(200)
        check(await ev("DLG.p === 'android' && !!$('#dlg [data-act=g-inst-go]') && !$('#dlg .in-steps')"), 'Android with the install event: one Yükle button')
        await pg.screenshot(path='shots/a2hs-3-android.png')
        await pg.click('#dlg [data-act=g-inst-go]'); await pg.wait_for_timeout(300)
        check(await ev("window.__inst === 1 && !DLG && INST.never === 1"), 'Yükle runs the browser install; accepted = never ask again')
        await ev("instOpen()"); await pg.wait_for_timeout(200)
        check(await ev("!!$('#dlg .in-steps') && $('#dlg').textContent.includes('⋮')"), 'without the event: the ⋮ menu steps')
        await ctx.close()

        await b.close()
    print('FAILS', fails)
    print('ERRORS', errs + fails)

asyncio.run(main())
