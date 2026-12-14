"""Stages (docs/GAME_DESIGN.md "What the player produces grows"): a beginner plays q2b → q3 → q4 answering with one word
or a short chunk, with the AI on and offline; a longer correct line also counts; a tier-2 player keeps the open talk.
The words each quest asks for are catchable nearby before it's offered. Screenshots: shots/stg-*.png."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
NOAI = "window.claude = { use: async n => n === 'tts' ? { speak: () => new Promise(r => setTimeout(r, 30)), stop(){}, onState(){} } : null };"
TIPS = {'move': 1, 'grass': 1, 'sparkle': 1, 'talk': 1, 'catch': 1, 'menu': 1, 'pouch': 1, 'first': 1, 'friend': 1, 'restless': 1}
def setup(start='new', done=('q1', 'q2')):
    return ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Ada'; g.hiName=1; g.from='Berlin'; g.start=%s; g.sk=null; g.career='ent'; g.pouch=5; g.xp=600; "
            "g.seen={pouch:1,tame:1,selim:1,nhouse:1}; g.nhouse=1; g.tips=%s; g.words={ördek:{t:1,src:'grass'},peynir:{t:1,src:'grass'},süt:{t:1,src:'grass'}}; "
            "%s.forEach(k=>g.q[k]='done'); g.given.q2=1; g.mornDay=dkey(); g.lastDay=dkey(); persistGame(); W.noWander=1; hud()") % (json.dumps(start), json.dumps(TIPS), json.dumps(list(done)))

async def main():
    fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        errs = []
        async def page(*scripts, mock=True, w=390, h=844):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 600 else 1)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            if mock: await pg.add_init_script(MOCK)
            for s in scripts: await pg.add_init_script(s)
            await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1100)
            return ctx, pg
        ev = lambda pg, s: pg.evaluate(E(s))
        last_npc = lambda pg: ev(pg, "DLG.msgs.filter(m => m.who === 'npc').pop().tr")
        chips = lambda pg: ev(pg, "DLG.opts.map(o => o.tr).sort().join(',')")
        async def talk(pg, npc):
            await ev(pg, f"closeDlg(); openNpc(NPC.{npc})"); await pg.wait_for_timeout(450)
        async def send(pg, text):
            await pg.fill('#gIn', text); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
        async def tap(pg, text):
            await pg.click(f'#dlg [data-act=g-sugg]:has-text("{text}")'); await pg.wait_for_timeout(800)
        state = lambda pg, q: ev(pg, f"game().q.{q} || ''")

        # ---- the words are out in the village before the quests ask for them
        ctx, pg = await page()
        await ev(pg, setup())
        spots = json.loads(await ev(pg, "JSON.stringify(SPOTS.filter(s => s.m === 'village').map(s => s.w))"))
        for w in ['çay', 'telefon', 'saat', 'çanta', 'kavanoz', 'defter', 'girişimci', 'internet', 'ekmek', 'bal', 'çiçek']:
            check(w in spots and await ev(pg, f"!!WDX['{w}']"), f'“{w}” is catchable in the village')
        check(await ev(pg, "['peynir','yumurta','süt'].every(w => STARTER.includes(w))"), 'food words for q2b/qf1 are starter grass words')

        # ---- q2b, beginner: Ayşe asks what you'll eat; one word
        await talk(pg, 'ayse')
        check(await ev(pg, "DLG.kind + ':' + DLG.q.id") == 'quest:q2b', 'q2b is a word-level talk for a beginner (not a pick-the-formula card)')
        check('Peynir mi, yumurta mı?' in await last_npc(pg) and await chips(pg) == 'peynir,süt,yumurta', f'Ayşe asks “Peynir mi, yumurta mı?” with word chips: {await chips(pg)}')
        check(await ev(pg, "!!DLG.ideas && !!DLG.enT"), 'day one: chips and English shown')
        await pg.screenshot(path='shots/stg-01-q2b.png')
        await tap(pg, 'peynir')
        check(await ev(pg, "DLG.kind") == 'reward' and await state(pg, 'q2b') == 'done', 'tapping “peynir” finishes q2b')
        check('Afiyet olsun' in await ev(pg, "DLG.win[0]"), 'her answer models the next stage: “Afiyet olsun, evladım!”')
        await pg.screenshot(path='shots/stg-02-q2b-win.png')

        # ---- q3, beginner with the AI on: çay mı, kahve mi? → a wrong chip, then çay, then Nermin
        await talk(pg, 'hasan')
        check(await ev(pg, "DLG.kind + ':' + DLG.q.id") == 'quest:q3' and 'Çay mı, kahve mi?' in await last_npc(pg), 'Hasan: “Ne içersin? Çay mı, kahve mi?”')
        check(await chips(pg) == 'kahve,su,çay', f'q3 chips are words: {await chips(pg)}')
        await pg.screenshot(path='shots/stg-03-q3.png')
        await tap(pg, 'kahve')
        check(await ev(pg, "DLG.kind") == 'quest' and 'çay bahçesi' in await last_npc(pg) and 'kahve' not in await chips(pg), 'kahve: Hasan laughs, it’s a tea garden, and asks again (kahve chip gone)')
        await send(pg, 'çay, lütfen')
        ln = await last_npc(pg)
        check(await ev(pg, "DLG.beg.i") == 1 and 'kimin torunusun' in ln, f'typed “çay, lütfen”: tea comes, he asks whose grandchild you are: {ln}')
        check((await ev(pg, "DLG.msgs.filter(m => m.who === 'me').pop().ok || ''")).startswith('Understood'), 'one word gets a kind “understood”')
        await pg.screenshot(path='shots/stg-04-q3-step2.png')
        await send(pg, 'Nermin')
        check(await ev(pg, "DLG.kind") == 'reward' and await state(pg, 'q3') == 'done', 'typed “Nermin”: q3 done')
        check('Nermin’in torunusun' in await ev(pg, "DLG.win[0]"), 'Hasan answers in a full sentence: “Demek Nermin’in torunusun!”')

        # ---- q4, stage 2: your job word + suffix
        await talk(pg, 'ali')
        check(await ev(pg, "DLG.kind + ':' + DLG.q.id") == 'quest:q4' and 'Girişimciyim.' in await chips(pg), f'Ali: chips at stage 2 (Girişimciyim.): {await chips(pg)}')
        await pg.screenshot(path='shots/stg-05-q4.png')
        await tap(pg, 'Futbolcuyum')
        check(await ev(pg, "DLG.kind") == 'quest' and 'Futbolcu benim' in await last_npc(pg), 'futbolcuyum: Ali laughs and asks again')
        await send(pg, 'girişimciyim')
        check(await ev(pg, "DLG.kind") == 'reward' and await state(pg, 'q4') == 'done', 'typed “girişimciyim”: q4 done')
        check('Girişimcisin' in await ev(pg, "DLG.win[0]"), 'Ali models the sentence: “Girişimcisin, yani bir şirket kuruyorsun!”')
        await pg.screenshot(path='shots/stg-06-q4-win.png')
        await ctx.close()

        # ---- offline (no AI at all): no text box, the word chips are the replies; misses settle locally too
        ctx, pg = await page(NOAI, mock=False)
        await ev(pg, setup(done=('q1', 'q2', 'q2b')))
        await talk(pg, 'hasan')
        check(not await pg.query_selector('#gIn') and await chips(pg) == 'kahve,su,çay', 'offline: Hasan’s word chips, no text box')
        await tap(pg, 'su')
        check(await ev(pg, "DLG.kind") == 'quest' and await ev(pg, "DLG.beg.i") == 0 and 'Çay içer misin' in await last_npc(pg), 'offline, a wrong word: Hasan asks again plainly')
        await tap(pg, 'çay')
        check(await ev(pg, "DLG.beg.i") == 1 and await chips(pg) == 'Ayşe,Mehmet,Nermin', 'offline: “çay” → step 2 (Nermin, Ayşe, Mehmet)')
        await tap(pg, 'Nermin')
        check(await state(pg, 'q3') == 'done', 'offline: “Nermin” finishes q3')
        await talk(pg, 'ali')
        await tap(pg, 'Bilmiyorum')
        check(await ev(pg, "DLG.kind") == 'quest' and 'Müzisyen misin' in await last_npc(pg), 'offline: “Bilmiyorum” → Ali lists the jobs')
        await tap(pg, 'Girişimciyim')
        check(await state(pg, 'q4') == 'done', 'offline: “Girişimciyim.” finishes q4')
        await pg.screenshot(path='shots/stg-07-offline.png')
        # the local check itself: longer correct lines, suffixes, and other careers' job words all count
        ok = await ev(pg, """['bir çay lütfen', 'Çayı alabilir miyim?'].every(t => begHit(QMAP.q3.steps[0].ok, begNorm(t)))
          && begHit(QMAP.q3.steps[1].ok, begNorm('Nermin’i tanıyor musunuz?')) && begHit(QMAP.q4.steps[0].ok, begNorm('Ben aşçıyım.'))
          && !begHit(QMAP.q3.steps[0].ok, begNorm('su lütfen')) && begHit(QMAP.qf2.steps[0].ok, begNorm('2 kavanoz'))""")
        check(ok, 'local check: “bir çay lütfen”, “Çayı…”, “Nermin’i…”, “Ben aşçıyım.”, “2 kavanoz” count; “su” is not tea')
        await ctx.close()

        # ---- one longer line can answer several steps at once; tier 1 has the chips behind Hint
        ctx, pg = await page()
        await ev(pg, setup(start='some', done=('q1', 'q2', 'q2b')))
        await talk(pg, 'hasan')
        check(await ev(pg, "!!DLG.beg && !DLG.ideas") and not await pg.query_selector('#dlg [data-act=g-sugg]') and await pg.query_selector('#dlg [data-act=g-hint]') is not None, 'tier 1: word steps, chips behind Hint')
        await send(pg, 'Bir çay, lütfen. Nermin’i tanıyor musunuz?')
        check(await state(pg, 'q3') == 'done', 'one full line (tea + Nermin) finishes q3 at once')
        await ctx.close()

        # ---- tier 2 keeps the open conversation (no word steps), and q2b stays the formula pick
        ctx, pg = await page()
        await ev(pg, setup(start='lots'))
        await talk(pg, 'ayse')
        check(await ev(pg, "DLG.kind") == 'react', 'tier 2: q2b is still “Rica ederim” (react)')
        await ev(pg, "game().q.q2b='done'; persistGame()")
        await talk(pg, 'hasan')
        check(await ev(pg, "DLG.kind") == 'quest' and not await ev(pg, "!!DLG.beg"), 'tier 2: q3 is open talk with the AI (no word steps)')
        await ctx.close()

        # ---- every quest with steps is well-formed
        ctx, pg = await page()
        bad = await ev(pg, """QUESTS.filter(q => q.steps).flatMap(q => q.steps.map((s, i) => {
          const p = []; if (!Array.isArray(s.ok) || !s.ok.length) p.push('ok'); if (!Array.isArray(s.chips) || s.chips.length < 2) p.push('chips');
          if (i < q.steps.length - 1 && !s.then) p.push('then'); if (!q.stage) p.push('stage');
          if (!(s.chips || []).some(c => begHit(s.ok, begNorm(storyTok(c[0]))))) p.push('no right chip');
          return p.length ? q.id + '[' + i + ']: ' + p.join(' ') : ''; })).filter(Boolean)""")
        n = await ev(pg, "QUESTS.filter(q => q.steps).map(q => q.id).join(',')")
        check(not bad, f'steps are well-formed ({n}): {bad}')
        await ctx.close()

        await b.close()
    print('FAILS', fails)
    print('ERRORS', errs if not fails else errs + fails)

asyncio.run(main())
