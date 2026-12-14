import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json, base64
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
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.seen={pouch:1,tame:1}; g.tips={move:1,grass:1,sparkle:1}; g.pouch=5; ['q1','q2','q2b','q3'].forEach(k=>g.q[k]='done'); ['ev','su','kum'].forEach(w=>catchWord(w,'x')); persistGame(); hud()"))
        await pg.wait_for_timeout(500)
        d = await pg.evaluate(E("W.st.toDataURL()")); open('shots/aa-village-full.png','wb').write(base64.b64decode(d.split(',')[1]))
        print(await pg.evaluate(E("JSON.stringify({MW, MH, path: !!pathTo(17,7,(x,y)=>x===27&&y===6), farm: !!pathTo(17,7,(x,y)=>x===31&&y===21)})")))
        await pg.evaluate(E("const p=W.pl; p.path=pathTo(p.x,p.y,(x,y)=>x===27&&y===6)")); await pg.wait_for_timeout(6000)
        await pg.screenshot(path='shots/aa-doorstep.png')
        for i in range(4):
            if await pg.query_selector('[data-act=g-cut]'): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(400)
        print(await pg.evaluate(E("JSON.stringify({hasret: caught('hasret'), words: Object.keys(game().words).length})")))
        # reset
        await pg.evaluate(E("go('me')")); await pg.wait_for_timeout(500)
        await pg.click('[data-act=reset]'); await pg.wait_for_timeout(200); await pg.click('[data-act=reset]'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/aa-reset.png')
        print(await pg.evaluate(E("JSON.stringify({words: Object.keys(game().words||{}).length, intro: !!game().intro, cards: Object.keys(S.cards).length, view: VIEW, dlg: DLG && DLG.kind})")))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
