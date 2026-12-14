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
            pg = await b.new_page(viewport={'width':w,'height':h}, device_scale_factor=2 if tag=='m' else 1)
            await pg.add_init_script(MOCK)
            await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1200)
            await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.gender='m'; g.start='lots'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); W.noWander=1; hud(); DLG={kind:'quest', n:NPC.mehmet, q:QUESTS.find(q=>q.id==='q2'), msgs:[{who:'npc',tr:'Günaydın! Buyurun, ne istersiniz?',en:'Good morning! What would you like?'}], opts:[], draft:''}; dlgRender()"))
            await pg.wait_for_timeout(500)
            await pg.evaluate(E("const D=DLG; D.msgs.push({who:'me',tr:'iki ekmek lütfen.',score:3,xp:3,hinted:1,ok:'Natural — exactly how a local would order.'},{who:'npc',tr:'Tamam, iki ekmek! Buyurun, sıcak sıcak.',en:'OK, two loaves! Here you go, piping hot.'}); D.msgs.push({who:'me',tr:'Ne kadar bu ekmek?', score:2, xp:5, fix:{better:'Bu ekmek ne kadar?', note:'Put “bu ekmek” first.'}},{who:'npc',tr:'Tanesi on lira.',en:'Ten lira each.'}); D.opts=[{tr:'Teşekkürler',en:'Thanks'}]; dlgRender()"))
            await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'shots/z-chat-{tag}.png')
            await pg.evaluate(E("closeDlg(); openNpc(NPC.desk)")); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'shots/z-desk-{tag}.png')
            await pg.close()
        await b.close()
asyncio.run(main())
