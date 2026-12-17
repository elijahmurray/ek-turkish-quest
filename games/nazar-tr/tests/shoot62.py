"""Bag progression, met-only rounds, old saves and Hasan's desk errand."""
import asyncio, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, ROOT, CHROME, MOCK12, PAGE, make_page
from playwright.async_api import async_playwright

os.chdir(ROOT)
os.makedirs('shots', exist_ok=True)
make_page()


async def play(b, w, h):
    pg = await b.new_page(viewport=dict(width=w, height=h), has_touch=w == 390, is_mobile=w == 390)
    errors = []
    pg.on('pageerror', lambda err: errors.append(str(err)))
    await pg.add_init_script(MOCK12)
    await pg.goto('file://' + PAGE)
    await pg.wait_for_function("window.__ek && __ek('BOOTED && !!W')")
    ev = lambda js: pg.evaluate(E(js))
    async def choose(sel):
        target = pg.locator('#dlg ' + sel).first
        if w == 390:
            await target.tap(timeout=3000)
        else:
            await target.focus(timeout=3000)
            await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(110)

    async def shot(name):
        await pg.wait_for_timeout(160)
        await pg.screenshot(path=f'shots/learn-{name}-{w}.png')
        assert await ev("[...document.querySelectorAll('#dlg .dbox,#dlg .bg-body')].every(b=>b.scrollHeight<=b.clientHeight+2)"), name

    await ev("bagOpen()")
    assert await ev("bagPockets().map(p=>p.id).join()") == 'settings'
    await shot('start')
    await ev("""closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Ada'; g.start='new'; g.career='chef';
        g.q.q1='done'; g.pouch=5; g.seen={pouch:1,nhouse:1}; g.nhouse=1; g.tips={move:1,talk:1,first:1,pouch:1};
        g.given.q2=1; g.mornDay=dkey(); g.lastDay=dkey(); g.saveAsk=1; W.noWander=1;
        ['ev','ayran','su'].forEach(t=>catchWord(t,'q1')); bagOpen('words')""")
    assert not await ev("!!$('#dlg [data-act=g-bag-train],#dlg [data-v=phr],#dlg .more')")
    await shot('pouch')
    await ev("closeDlg(); game().start='some'; game().xp=235; IDLE=80; SESSW=80; PILLK=null; PILL0=0; hud()")
    await pg.wait_for_timeout(2300)
    await shot('quest')
    await ev("openNpc(NPC.mehmet)")
    assert await ev("$('#gnz').hidden && !!$('#dlg [data-act=g-sugg]')")
    await shot('bakery')
    await ev("game().start='new'")
    await ev("""closeDlg(); DLG={kind:'quest',q:QMAP.q2,n:NPC.mehmet,msgs:[{who:'me',tr:'ekmek'}]};
      questWin(['Buyurun, sıcak sıcak!', 'Here you go!']); closeDlg(); bagOpen('words')""")
    assert await ev("metPhrases().join()") == 'Buyurun.'
    assert await ev("!!$('#dlg [data-v=phr]') && !!$('#dlg [data-v=fiil]')")
    await ev("""closeDlg(); const g=game(); g.q.q2b='done'; g.q.q3='done'; g.xp=700; g.seen.tame=1;
        STORY.find(b=>b.id==='tame').after(); catchVerb('ye','q2b','ayran'); bagOpen('words','fiil');
        gameAct('g-vb-card',{dataset:{v:'ye'}})""")
    assert await ev("objective().npc === 'desk' && !bagReady('practice') && !$('#dlg [data-act=g-vb-train]')")
    assert 'Ayran ye' not in await pg.inner_text('#dlg')
    await pg.wait_for_timeout(2400)
    await shot('verb')
    assert await ev("const test={given:{},q:{}}; QMAP.q4.bagLine(test); !!test.given.q5")
    await ev("closeDlg(); openNpc(NPC.desk)")
    await shot('desk')
    await choose('[data-act=g-trstart]')
    assert await ev('DLG.first && DLG.ids.length===3')
    await shot('practice')
    for i in range(3):
        assert await ev("DLG.opts.length>=2 && DLG.opts.every(t=>Object.keys(game().words).some(k=>zUnit('z:'+k).en===t))")
        await choose('[data-act=g-trpick]')
        await choose('[data-act=g-trnext]')
    assert await ev("DLG.phase==='done' && bagReady('practice') && objective().npc !== 'desk'")
    await shot('unlock')
    await ev("""closeDlg(); learnPhrases([['Afiyet olsun!', 'Enjoy your meal!']]);
        const id='p:'+hash('Gizli'); addCustom(id,'world',{tr:'Gizli',en:'Secret'}); game().phr.push('Gizli');
        game().trCarry=[id,scriptIds()[0]]; bagOpen('words','phr')""")
    assert await ev("!metPhrases().includes('Gizli') && trainIds(100).every(metCard)")
    await choose('[data-act=g-bag-trainp]')
    assert await ev("DLG.id.startsWith('p:') && posOf(DLG.id,DLG.u)==='phrase' && DLG.opts.length===2 && !DLG.opts.includes('Secret')")
    await ev("closeDlg(); bagOpen('journal','quests')")
    assert await ev("!$('#dlg [data-act=g-talkp],#dlg [data-act=g-bag]') && !$('#dlg').innerText.includes(QMAP.q5.title)")
    await shot('journal')
    assert not await ev("bagReady('stones') || bagReady('map') || bagReady('book')")
    await ev("game().q.q4='done'; game().q.q6='done'; grantRune('lazim'); bagOpen('stones')")
    assert await ev("bagReady('map') && bagReady('book') && $('#dlg').innerText.includes(RUNES.lazim) && !$('#dlg').innerText.includes(RUNES.past)")
    await shot('stones')
    await ev("bagOpen('settings','save',{demoAcct:1,demoCred:1})")
    await shot('save')
    await choose('[data-act=g-sv-privacy]')
    await shot('privacy')
    await choose('[data-act=g-sv-remove]')
    await shot('confirm')
    await ev("delete actState('train').desk")
    assert await ev("bagReady('practice')"), 'pre-quest save keeps access'
    assert not errors, errors
    await pg.close()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        for size in [(390, 844), (1280, 800)]:
            await play(b, *size)
        await b.close()
    print('ERRORS []')


asyncio.run(main())
