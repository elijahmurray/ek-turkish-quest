import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
JS = """() => { const root = document.querySelector('#battle:not([hidden])') || document.querySelector('#sheet:not([hidden]) .sh') || document.querySelector('#dlg'); const out = {}; root.querySelectorAll('*').forEach(el => { const t = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(' '); if (!t) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const k = cs.fontSize + ' ' + cs.fontWeight + ' ' + cs.fontFamily.split(',')[0]; (out[k] = out[k] || []).push(t.slice(0, 28)); }); return out; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844})
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1200)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; ['ev','su'].forEach(w=>catchWord(w,'x')); persistGame(); hud()"))
        await pg.keyboard.press('`'); await pg.wait_for_timeout(400)
        n = await pg.evaluate(E("SBK.length")); allsizes = {}
        for i in range(n):
            await pg.wait_for_timeout(250)
            name = await pg.evaluate(E("SBK[SBI][0]"))
            r = await pg.evaluate(JS)
            sizes = sorted(set(k.split(' ')[0] for k in r))
            print(f"{i:02d} {name[:34]:34s} {len(sizes)} sizes: {' '.join(sizes)}")
            for k, v in r.items(): allsizes.setdefault(k, []).append(v[0])
            await pg.keyboard.press('ArrowRight')
        print('\nALL font styles:')
        for k in sorted(allsizes, key=lambda x: float(x.split('px')[0])): print(k, '|', allsizes[k][:3])
        await b.close()
asyncio.run(main())
