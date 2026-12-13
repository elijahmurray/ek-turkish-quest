import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio
from playwright.async_api import async_playwright
exec(open('tests/shoot12.py').read().split('async def main')[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1100,'height':820}); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(1200)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); W.noWander=1; hud()"))
        await pg.wait_for_timeout(300)
        x0 = await pg.evaluate(E("W.pl.px"))
        await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(60); await pg.keyboard.up('ArrowRight')
        await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(30)
        r = await pg.evaluate(E("JSON.stringify({px: W.pl.px, face: W.pl.face, path: W.pl.path})"))
        await pg.keyboard.up('ArrowLeft'); await pg.wait_for_timeout(500)
        print('start', x0, 'after reverse', r, 'end', await pg.evaluate(E("W.pl.x + ',' + W.pl.px")))
        await pg.keyboard.down('ArrowRight'); t0 = await pg.evaluate(E("W.pl.px")); await pg.wait_for_timeout(1000); t1 = await pg.evaluate(E("W.pl.px")); await pg.keyboard.up('ArrowRight')
        print('px per sec', t1 - t0)
        print('ERRORS', errs); await b.close()
asyncio.run(main())
