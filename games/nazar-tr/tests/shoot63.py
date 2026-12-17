"""Find and practise the last market words by touch and by keyboard, then reach Kadıköy II."""
import asyncio, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..','..','..','engine','tests','lib'))
from harness import E, MOCK12, PAGE, ROOT, CHROME, make_page
from playwright.async_api import async_playwright
os.chdir(ROOT)
os.makedirs('shots', exist_ok=True)
make_page()


async def play(browser, width):
    phone = width == 390
    pg = await browser.new_page(viewport=dict(width=width, height=844 if phone else 800), is_mobile=phone, has_touch=phone)
    errors = []
    pg.on('pageerror', lambda err: errors.append(str(err)))
    await pg.add_init_script(MOCK12)
    await pg.goto('file://' + PAGE)
    await pg.wait_for_function("window.__ek && __ek('BOOTED && !!W')")
    ev = lambda js: pg.evaluate(E(js))
    pg.set_default_timeout(9000)

    async def choose(selector):
        if phone:
            await pg.locator(selector).last.tap()
        else:
            await pg.wait_for_function("[...document.querySelectorAll('#dlg .ty')].every(t=>+getComputedStyle(t).opacity>=.99)")
            await pg.locator(selector).last.focus()
            await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(200)

    async def follow():
        if phone:
            await choose('#gq')
        else:
            await pg.keyboard.press('h')
            await choose('[data-act=g-hintexit]')

    async def shot(n):
        await pg.screenshot(path=f'shots/market-{n}-{width}.png')
        assert await ev("[...document.querySelectorAll('#dlg .dbox')].every(b=>b.scrollHeight<=b.clientHeight+2)")

    await pg.wait_for_timeout(600)
    await ev("""closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.start='some'; g.career='ent'; g.name='Ada'; g.pouch=8; g.xp=12000;
      g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1};
      g.seen=Object.fromEntries(STORY.filter(s=>['k_market','kadikoy2','k_sofra'].indexOf(s.id)<0).map(s=>[s.id,1]));
      g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); g.nhouse=1; W.noWander=1; SESSW=2;
      for(const q of QUESTS) if(q.map!=='kadikoy'||q.tier===1) {
        g.q[q.id]='done'; if(q.map==='kadikoy') for(const w of q.words||[]) catchWord(w,q.id);
      }
      travel('kadikoy'); hud();""")
    await pg.wait_for_timeout(1100)
    print(width, await ev("[DLG?.kind,DLG?.b?.id,objective().text, tierProgress('kadikoy')]"))
    assert await ev("DLG?.b?.id==='k_market'")
    await pg.wait_for_timeout(1300)
    await shot('selim')
    for _ in range(2):
        await choose('[data-act=g-cut]')
    await pg.wait_for_timeout(450)
    await shot('hunt')
    found = []
    for i in range(5):
        if await ev('!!objective().review'):
            break
        word = await ev("objective().spot.w")
        await follow()
        await pg.wait_for_selector('[data-act=g-wremember]')
        if i == 0:
            await shot('look')
        await choose('[data-act=g-wremember]')
        assert await ev("!$('#dlg .wcard') && DLG.two.length===3 && DLG.two.every(t=>t===DLG.w.tr || caught(t))")
        assert await ev("DLG.w.tr") == word
        found.append(word)
        if i == 0:
            await shot('catch')
        await choose(f'[data-act=g-wsay][data-v="{word}"]')
        await choose('#dlg [data-act=g-close]')
    print(width, found, await ev("objective().text"))
    assert found and set(await ev("objective().review")) == set(found)
    await follow()
    assert await ev("DLG.kind==='train' && DLG.focused")
    await shot('recall')
    for i in range(len(found)):
        answer = await ev("DLG.u.en")
        await choose(f'[data-act=g-trpick][data-v="{answer}"]')
        await choose('[data-act=g-trnext]')
    assert await ev("tierReady('kadikoy') && !marketHunt()")
    await choose('#dlg [data-act=g-close]')
    await pg.wait_for_timeout(800)
    assert await ev("DLG?.b?.id==='kadikoy2'")
    await shot('level')
    for _ in range(3):
        await choose('[data-act=g-cut]')
    assert await ev("dtier('kadikoy')===2 && objective().q?.id==='k7'")
    assert not errors, errors
    await pg.close()


async def main():
    async with async_playwright() as api:
        browser = await api.chromium.launch(executable_path=CHROME)
        await asyncio.gather(*(play(browser, w) for w in [390,1280]))
        await browser.close()
    print('ERRORS []')


asyncio.run(main())
