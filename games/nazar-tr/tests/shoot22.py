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
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.seen={pouch:1,tame:1,selim:1}; g.pouch=8; g.arrived2=1; ['q1','q2','q2b','q3','q4','q5','qc_ent','q6','q7','q8','l1','l2','l3','l4','l5e'].forEach(k=>g.q[k]='done'); g.xp=2400; ['glue','possessive','cases','accusative','iyor','past'].forEach(r=>{g.runes=g.runes||{}; g.runes[r]=1}); persistGame(); travel('liman')"))
        await pg.wait_for_timeout(800)
        await pg.evaluate(E("openNpc(NPC.necati)")); await pg.wait_for_timeout(400)
        await pg.click('[data-act=g-hint]'); await pg.click('[data-act=g-sugg] >> nth=0'); await pg.wait_for_timeout(900)
        await pg.click('.dbox .btn.co'); await pg.wait_for_timeout(500)
        if await pg.query_selector('[data-act=g-rnext]'): await pg.click('[data-act=g-rnext]'); await pg.wait_for_timeout(400)
        await pg.click('.dbox .btn.co'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/w1-necati-beat.png')
        for i in range(4):
            if await pg.query_selector('[data-act=g-cut]'): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/w2-chapter2.png')
        await pg.click('[data-act=g-travel][data-v=kadikoy]'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/w3-selim.png')
        d = await pg.evaluate(E("W.st.toDataURL()")); open('shots/w-kadikoy-full.png','wb').write(base64.b64decode(d.split(',')[1]))
        for i in range(6):
            if await pg.query_selector('[data-act=g-cut]'): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(400)
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/w4-kadikoy.png')
        print(await pg.evaluate(E("JSON.stringify({obj:objective().text, map:CURMAP})")))
        await pg.evaluate(E("openThing('ferry')")); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/w5-imap.png')
        await pg.click('[data-act=g-close]')
        # finish tier 1 and words to trigger upgrade
        await pg.evaluate(E("['k1','k2','k3','k4','k5','k6'].forEach(k=>game().q[k]='done'); KWORDS().forEach(w=>{catchWord(w.tr,'x'); const c=S.cards['z:'+w.tr]; c.ivl=3; c.reps=2; c.due=Date.now()+2*864e5;}); persistGame(); nextSetup()")); await pg.wait_for_timeout(800)
        for i in range(3):
            if await pg.query_selector('[data-act=g-cut]'): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/w6-tier2.png')
        print(await pg.evaluate(E("JSON.stringify({tier:dtier('kadikoy'), obj:objective().text})")))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
