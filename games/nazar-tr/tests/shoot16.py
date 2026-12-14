import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
async def tapTile(pg, tx, ty):
    pos = await pg.evaluate(E(f"(()=>{{const r=W.cv.getBoundingClientRect(); return [r.left + ({tx}*16+8 - W.cam.x)*W.U/W.dpr, r.top + ({ty}*16+6 - W.cam.y)*W.U/W.dpr]}})()"))
    await pg.evaluate("([x,y])=>document.querySelector('#gcv').dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerType:'touch',bubbles:true}))", [pos[0], pos[1]])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.q.q1='done'; persistGame()")); await pg.wait_for_timeout(900)
        await tapTile(pg, 17, 2); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/q1-bus.png')
        await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(500)
        await tapTile(pg, 20, 9); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/q2-look.png')
        await pg.evaluate(E("['q2','q2b','q3','q4','q5','qc_ent','q6','q7','q8'].forEach(k=>game().q[k]='done'); g=game(); g.arrived2=1; travel('liman'); Object.assign(W.pl,{x:16,y:22,px:256,py:352,path:[]})")); await pg.wait_for_timeout(1500)
        await tapTile(pg, 18, 23); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/q3-ferry.png')
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
