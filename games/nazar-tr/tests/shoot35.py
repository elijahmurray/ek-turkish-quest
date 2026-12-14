import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for (w,h,tag) in [(1100,820,'d'),(390,844,'m')]:
            pg = await b.new_page(viewport={'width':w,'height':h}, device_scale_factor=2 if tag=='m' else 1); errs=[]
            pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
            await pg.add_init_script(MOCK)
            await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1200)
            await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.start='lots'; g.career='ent'; g.nhouse=1; g.seen={pouch:1,tame:1,nhouse:1}; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); W.noWander=1; hud(); const p=W.pl; Object.assign(p,{x:27,y:6,px:27*16,py:6*16,face:'up'})"))
            await pg.wait_for_timeout(600)
            await pg.keyboard.press('ArrowUp'); await pg.wait_for_timeout(900)
            print(tag, 'map', await pg.evaluate(E("CURMAP + ' ' + W.pl.x + ',' + W.pl.y + ' MW ' + MW")))
            await pg.screenshot(path=f'shots/r-room-{tag}.png')
            # walk to desk with keys: from (5,7) go up to (5,4), left to (3,4), face up, space
            for k in ['ArrowUp','ArrowUp','ArrowUp','ArrowLeft','ArrowLeft','ArrowUp']:
                await pg.keyboard.press(k); await pg.wait_for_timeout(260)
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
            print(tag, 'desk', await pg.evaluate(E("DLG && DLG.kind")), await pg.evaluate(E("W.pl.x + ',' + W.pl.y + ' ' + W.pl.face")))
            await pg.screenshot(path=f'shots/r-desk-{tag}.png')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            # exit: walk to door (5,8)
            await pg.evaluate(E("closeDlg(); const p=W.pl; p.path=pathTo(p.x,p.y,(x,y)=>x===5&&y===8)")); await pg.wait_for_timeout(2500)
            print(tag, 'out', await pg.evaluate(E("CURMAP + ' ' + W.pl.x + ',' + W.pl.y")))
            print(tag, 'ERRORS', errs); await pg.close()
        await b.close()
asyncio.run(main())
