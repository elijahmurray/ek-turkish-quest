import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1000)
        await pg.screenshot(path='shots/x1-letter.png')
        await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/x2-nazar.png')
        await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/x3-arrive.png')
        # The letter no longer offers the import; it lives under Ayşe's "Türkçen nasıl?" in the first talk.
        assert not await pg.query_selector('[data-act=g-import]'), 'import button still on the letter'
        await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(700)
        await pg.evaluate('__ek("openNpc(NPC.ayse)")'); await pg.wait_for_timeout(400)
        await pg.click('[data-act=g-hfill][data-v=who]'); await pg.fill('#hName', 'Ali'); await pg.click('[data-act=g-hsay]'); await pg.wait_for_timeout(900)
        await pg.click('[data-act=g-hello][data-v=m]'); await pg.wait_for_timeout(600)
        await pg.click('[data-act=g-import]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/x4-import.png')
        await pg.click('[data-act=g-impsrc][data-v=duo]'); await pg.wait_for_timeout(300)
        await pg.fill('#impText', 'ev - house\nkitap - book\ngitmek - to go\nsu - water\nekmek - bread')
        await pg.screenshot(path='shots/x5-import2.png')
        await pg.click('[data-act=g-import-go]'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/x6-imported.png')
        await pg.click('[data-act=g-impdone]'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='shots/x7-level.png')
        # Back with Ayşe: the name she heard is kept, and the import answered the level question, so she welcomes you.
        assert await pg.evaluate('__ek("DLG && DLG.kind")') == 'reward'
        assert await pg.evaluate('__ek("game().name + game().gender")') == 'Alim'
        assert await pg.evaluate("window.__ek ? __ek('game().start') : 'some'") == 'some'
        await pg.evaluate("__ek(\"DLG={kind:'place'}; dlgRender()\")"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/x8-place.png')
        await pg.click('[data-act=g-place-test]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/x9-quiz.png')
        await pg.click('[data-act=idk]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/x10-idk.png')
        await pg.click('[data-act=end]'); await pg.wait_for_timeout(400)
        await pg.click('[data-act=home]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/x11-career.png')
        if await pg.query_selector('[data-act=g-career]'): await pg.click('[data-act=g-career][data-v=ent]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/x12-movetip.png')
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
