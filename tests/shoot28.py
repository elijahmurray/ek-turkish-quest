import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio
from playwright.async_api import async_playwright
exec(open('tests/shoot12.py').read().split('async def main')[0])
MOCK2 = MOCK.replace("if (prompt.includes('role-playing game'))", """if (prompt.includes('For each word form below')) { window.__PRE=(window.__PRE||0)+1; const ws = prompt.split('Words: ')[1].split(', '); const o={}; ws.forEach(w=>o[w]={en:'mock '+w, root:w, root_en:'r', parts:[{m:w,g:'g'}], note:''}); text = JSON.stringify({words:o}); }
    else if (prompt.includes('role-playing game'))""")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1100,'height':820}); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK2)
        await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(2500)
        print(await pg.evaluate(E("JSON.stringify({calls: window.__PRE||0, gl: Object.keys(GL).length, sample: !!SAMPLE})")))
        sp = await pg.query_selector('#dlg .letter .tw')
        txt = await sp.text_content(); await sp.click(); await pg.wait_for_timeout(100)
        print(txt, await pg.evaluate(E("$('#gloss').textContent.slice(0,80)")))
        print('ERRORS', errs); await b.close()
asyncio.run(main())
