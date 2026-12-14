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
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.seen={pouch:1,tame:1}; g.pouch=5; ['q1','q2','q2b','q3'].forEach(k=>g.q[k]='done'); ['kum','ev','çay','su','zeytin','deniz','çam'].forEach(w=>catchWord(w,'x')); S.cards['z:ev'].ivl=3; S.cards['z:ev'].reps=2; S.cards['z:ev'].due=Date.now()-1000; S.cards['z:çay'].ivl=8; S.cards['z:çay'].reps=4; S.cards['z:çay'].due=Date.now()+5*864e5; persistGame(); hud()"))
        await pg.wait_for_timeout(500)
        print(await pg.evaluate(E("JSON.stringify({wild:wildWords(), restless:restlessWords(), cap:pouchCap()})")))
        await pg.evaluate(E("startWild(WDX['ev'],'review')")); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v1-restless.png')
        await pg.fill('#gWi', 'ev'); await pg.click('[data-act=g-wtype]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-calmed.png')
        await pg.click('[data-act=g-close]')
        await pg.evaluate(E("bagOpen('words', 'words')")); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v3-kese.png')
        print(await pg.evaluate(E("JSON.stringify({wild:wildWords(), ev:S.cards['z:ev'].ivl})")))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
