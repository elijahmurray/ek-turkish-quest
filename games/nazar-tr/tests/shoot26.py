import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
async def run(b, w, h, tag):
    pg = await b.new_page(viewport={'width':w,'height':h}); errs=[]
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    await pg.add_init_script(MOCK)
    await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1300)
    await pg.screenshot(path=f'shots/c-{tag}-letter.png')
    await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.seen={pouch:1,tame:1}; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1}; g.pouch=5; persistGame(); S.settings.produce=1; hud()"))
    await pg.wait_for_timeout(300)
    await pg.evaluate(E("openNpc(NPC.ayse)")); await pg.wait_for_timeout(700)
    print(tag, 'dlg', await pg.evaluate(E("DLG.kind+' opts:'+document.querySelectorAll('#dlg .chs .ch').length+' foot:'+!!$('#dlg .dfoot .bye')+' x:'+!!$('#dlg .dh .x')")))
    await pg.fill('#gIn', 'Benim adım Elijah, Miamiden geliyorum ben'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1800)
    print(tag, 'after', await pg.evaluate(E("JSON.stringify({kind: DLG.kind, me: DLG.msgs.filter(m=>m.who==='me').map(m=>[m.score,m.fix&&m.fix.better]), marks: document.querySelectorAll('#dlg mark').length, rank: talkRank(DLG)})")))
    await pg.screenshot(path=f'shots/c-{tag}-talk.png')
    if await pg.evaluate(E("DLG && ['quest','chat'].includes(DLG.kind)")):
        await pg.click('[data-act=g-log]'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'shots/c-{tag}-log.png')
        await pg.click('[data-act=g-bye]'); await pg.wait_for_timeout(500)
        print(tag, 'bye', await pg.evaluate(E("DLG && DLG.kind")))
        await pg.screenshot(path=f'shots/c-{tag}-bye.png')
    await pg.evaluate(E("closeDlg()")); await pg.wait_for_timeout(300)
    await pg.evaluate(E("game().q.q1='done'; gameAct('g-pmenu', document.body)")); await pg.wait_for_timeout(300)
    await pg.click('[data-act=g-bag-pk][data-v=words]'); await pg.wait_for_timeout(400)
    await pg.screenshot(path=f'shots/c-{tag}-sheet.png')
    print(tag, 'ERRORS', errs); await pg.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        await run(b, 1100, 820, 'desk'); await run(b, 390, 844, 'phone')
        await b.close()
asyncio.run(main())
