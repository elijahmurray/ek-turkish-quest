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
        pg = await b.new_page(viewport={'width':1100,'height':820})
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1200)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); W.noWander=1; hud(); ['ev','su','deniz'].forEach(w=>catchWord(w,'x')); learnPhrases([['Türkçe bilen birini arıyoruz.','We’re looking for someone who knows Turkish.'],['Keşke burada olsaydın.','I wish you were here.']]); trainStart(); const D=DLG; const i=D.ids.findIndex(id=>id.startsWith('p:')); if(i>=0){ D.i=i; trainLoad(); D.mode='pick'; D.opts=shuffle([D.u.en, ...listenOpts(D.u)]); } dlgRender()"))
        await pg.wait_for_timeout(500); await pg.screenshot(path='shots/z-trpick.png')
        await pg.evaluate(E("closeDlg(); game().enc.mehmet=''; openNpc(NPC.mehmet)")); await pg.wait_for_timeout(500); await pg.screenshot(path='shots/z-enc.png')
        await b.close()
asyncio.run(main())
