import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json, base64
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
async def st(pg): return await pg.evaluate(E("JSON.stringify({dlg: DLG && DLG.kind, pg: DLG && DLG.p, foc: (document.activeElement||{}).textContent && document.activeElement.textContent.trim().slice(0,40), x: W.pl.x, y: W.pl.y, face: W.pl.face, tip: !$('#tip').hidden && $('#tip').textContent.slice(0,40)})"))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1100,'height':800}); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1500)
        print('start', await st(pg))
        for i in range(8):
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
            print('enter', i, await st(pg))
            if not await pg.evaluate(E("!!DLG")): break
        await pg.screenshot(path='shots/kb-1.png')
        # dismiss tips
        for i in range(3):
            if await pg.evaluate(E("!$('#tip').hidden")): await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        print('after tips', await st(pg))
        # hold right: sample smoothness
        x0 = await pg.evaluate(E("W.pl.px"))
        await pg.keyboard.down('ArrowRight')
        xs=[]
        for i in range(16):
            await pg.wait_for_timeout(50); xs.append(round(await pg.evaluate(E("W.pl.px")),1))
        await pg.keyboard.up('ArrowRight'); await pg.wait_for_timeout(400)
        print('hold right px', x0, xs, await st(pg))
        # mouse click on map does nothing
        await pg.mouse.click(300, 300); await pg.wait_for_timeout(300)
        print('mouse path', await pg.evaluate(E("W.pl.path.length")))
        # teleport next to ayse and talk with space
        a = await pg.evaluate(E("JSON.stringify(NPC.ayse)"))
        print('ayse', a[:60])
        await pg.evaluate(E("const n=NPC.ayse, p=W.pl; p.x=n.x; p.y=n.y+1; p.px=p.x*16; p.py=p.y*16; p.face='down'"))
        await pg.keyboard.press('ArrowUp'); await pg.wait_for_timeout(200)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(700)
        print('talk', await st(pg))
        await pg.screenshot(path='shots/kb-2.png')
        for i in range(3):
            await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(150); print('down', await st(pg))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300); print('esc', await st(pg))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500); print('menu', await st(pg))
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(150); await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(150)
        print('menu nav', await st(pg))
        await pg.screenshot(path='shots/kb-3.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300); print('closed', await st(pg))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
