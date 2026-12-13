import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio, os
from playwright.async_api import async_playwright
exec(open('tests/shoot12.py').read().split('async def main')[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for (w,h,tag) in [(390,844,'m'),(1100,820,'d')]:
            pg = await b.new_page(viewport={'width':w,'height':h}, device_scale_factor=2 if tag=='m' else 1); errs=[]
            pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
            await pg.add_init_script(MOCK)
            await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(1200)
            await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.start='lots'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; g.pouch=5; ['ev','su'].forEach(w=>catchWord(w,'x')); persistGame(); hud()"))
            await pg.wait_for_timeout(400)
            await pg.keyboard.press('`'); await pg.wait_for_timeout(500)
            n = await pg.evaluate(E("SBK.length"))
            os.makedirs(f'shots/sbk-{tag}', exist_ok=True)
            for i in range(n):
                await pg.wait_for_timeout(450)
                await pg.screenshot(path=f'shots/sbk-{tag}/{i:02d}.png')
                await pg.keyboard.press('ArrowRight')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            print(tag, n, 'states', 'ERRORS', errs, await pg.evaluate(E("JSON.stringify({sbk: W.sbk, dlg: DLG && DLG.kind})")))
            await pg.close()
        await b.close()
asyncio.run(main())
