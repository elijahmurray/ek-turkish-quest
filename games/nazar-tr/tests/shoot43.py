"""Nermin's book (book.js): the book view and the page reader (keys and taps), a page handed over on a quest win and shown
on the reward card, pages for old saves granted quietly, QUEST_WHY on the give card, the village moment built from word
tiles (beginner) and typed (with a near miss), a vouching gate, the ending after k_sofra (letter, epilogue, the blank
pages, the objective, replay from the book), and the CANON + shared-facts blocks in the NPC prompt.
Entries the writer hasn't filled yet in story_pages.js are filled here with test data, so this runs either way."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()

FILL = r"""
if (!pageData('q2')) PAGES.q2 = { by: 'mehmet', title: ['Sıcak ekmek', 'Warm bread'], lines: [['Her sabah fırına giderdim.', 'Every morning I went to the bakery.'], ['“İki ekmek, lütfen” derdim.', 'I used to say “Two loaves, please.”']] };
if (!pageData('q3')) PAGES.q3 = { by: 'hasan', title: ['Çay bahçesi', 'The tea garden'], lines: [['Hasan her gün bana çay verirdi.', 'Hasan gave me tea every day.']] };
if (!QUEST_WHY.q2) QUEST_WHY.q2 = { need: ['Ayşe bu akşam sana sofra kuruyor.', 'Ayşe is setting a table for you tonight.'], why: ['Mehmet Usta seni henüz tanımıyor.', 'Mehmet Usta doesn’t know you yet.'], change: ['Sofrada sıcak ekmek olacak.', 'There will be warm bread at the table.'] };
if (!GATE_VOUCH.q7) GATE_VOUCH.q7 = { by: 'hasan', line: ['Muhtar Bey seni sordu. Biraz daha insan tanı, sonra git.', 'The muhtar asked about you. Get to know a few more people, then go.'], hint: ['Köyde iki arkadaş edin.', 'Make two friends in the village.'] };
if (!LETTER2 || !LETTER2.pages || !LETTER2.pages.length) LETTER2 = { by: 'selim', pages: [['Sevgili {ad}, bu mektubu okuyorsan geldin demek.', 'Dear {ad}, if you’re reading this, you came.'], ['Artık burası senin de evin.', 'This is your home now too.']] };
if (!EPILOGUE || !EPILOGUE.lines || !Object.keys(EPILOGUE.lines).length) EPILOGUE = { title: ['Herkes seni tanıyor', 'Everyone knows you'], lines: { ayse: ['{ad}, kızım, kapım hep açık.', '{ad}, dear, my door is always open.'], mehmet: ['Ekmeğin hazır, {ad}!', 'Your bread is ready, {ad}!'], hasan: ['Çayın soğumasın, {ad}.', 'Don’t let your tea get cold, {ad}.'] }, close: ['Kelimeler insanı insana bağlar.', 'Words connect people to people.'] };
if (!CANON.length) CANON.push('Nermin was the village storyteller and a teacher.', 'Her book of words scattered in a storm last summer.');
'ok'"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1200)
        ev = lambda s: pg.evaluate(E(s))
        kind = lambda: ev("DLG ? DLG.kind : null")
        text = lambda: ev("($('#dlg')||{}).innerText || ''")

        async def fits(name):
            st = json.loads(await ev("JSON.stringify((() => { const d = $('#dlg'); return { sh: d.scrollHeight, ch: d.clientHeight, w: document.documentElement.scrollWidth, vw: innerWidth }; })())"))
            if st['sh'] > st['ch'] + 2 or st['w'] > st['vw'] + 1: errs.append(f'{name} scrolls {st}')
        async def shot(name):
            await pg.wait_for_timeout(350); await fits(name + '@390')
            await pg.screenshot(path=f'shots/b43-{name}.png')
            await pg.set_viewport_size({'width': 1280, 'height': 800}); await pg.wait_for_timeout(300); await fits(name + '@1280')
            await pg.screenshot(path=f'shots/b43-{name}-desk.png')
            await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(200)

        await ev(FILL)
        await ev("closeDlg(); const g = game(); g.intro = 1; g.gender = 'f'; g.start = 'some'; g.career = 'mus'; g.name = 'Eli'; g.from = 'Berlin'; g.seen = {}; STORY.forEach(s => g.seen[s.id] = 1); delete g.seen.k_sofra; g.pouch = 5; g.tips = {grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,move:1}; W.noWander = 1; persistGame(); storyFill(true)")

        # ---- an old save: q1 already done, the page arrives quietly
        await ev("game().q.q1 = 'done'; game().pages = []; persistGame(); hud()"); await pg.wait_for_timeout(700)
        if not await ev("game().pages.includes('q1')"): errs.append('old save: q1 page not granted')
        if await ev("!!document.querySelector('.bkfx')"): errs.append('old save: page fx shown for a silent grant')

        # ---- QUEST_WHY on the give card
        await ev("closeDlg(); openNpc(NPC.ayse)"); await pg.wait_for_timeout(400)
        t = await text(); print('give |', t.replace('\n', ' | '))
        if await kind() != 'give' or (await ev("QUEST_WHY.q2.need[0]")) not in t: errs.append('QUEST_WHY not on the give card: ' + t)
        await shot('give')
        await pg.click('[data-act=g-accept]'); await pg.wait_for_timeout(400)

        # ---- the quest card: a small why header; the prompt has CANON and what the learner told people
        await ev("rel('ali').notes = ['They play the saz at weddings']; rel('ali').p = 4; rel('kemal').notes = ['They miss the lake near their home']; persistGame()")
        await ev("closeDlg(); openNpc(NPC.mehmet)"); await pg.wait_for_timeout(400)
        if await kind() != 'quest': errs.append('mehmet quest not open: ' + str(await kind()))
        if not await ev("!!$('#dlg .qwhy1')"): errs.append('no why header on the quest card')
        await pg.fill('#gIn', 'Merhaba, nasılsınız?'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
        pr = await ev("(window.__P || []).slice(-1)[0] || ''")
        for need in ['CANON. Facts about Nermin', 'never invent others', 'village storyteller', 'WHAT THE LEARNER HAS TOLD PEOPLE', 'their name is Eli', 'they come from Berlin', 'a musician', 'Ali heard: They play the saz', 'never invent anything they didn']:
            if need not in pr: errs.append('prompt missing: ' + need)
        if 'Mehmet Usta heard' in pr: errs.append('prompt lists what the NPC itself heard as gossip')
        if 'Things other people in town know' in pr: errs.append('old gossip block still in the prompt')
        print('prompt |', '\n'.join(l for l in pr.split('\n') if 'CANON' in l or 'heard' in l or 'Everyone knows' in l))

        # ---- the quest win: page on the reward card, it flies into the bag, Oku opens the reader
        right = await ev("QMAP.q2.opts.find(o => o[2])[0]")
        await pg.fill('#gIn', right); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
        if await ev("DLG && DLG.kind") != 'reward': errs.append('q2 not won: ' + str(await kind()))
        if not await ev("game().pages.includes('q2')"): errs.append('q2 page not granted on the win')
        if await ev("DLG.rshown ? 0 : 1"): await pg.click('[data-act=g-rnext]'); await pg.wait_for_timeout(300)
        t = await text(); print('reward |', t.replace('\n', ' | '))
        if 'sana Nermin’in bir sayfasını veriyor' not in t or 'Oku' not in t: errs.append('page not on the reward card: ' + t)
        await pg.wait_for_timeout(1300)
        if not await ev("!!document.querySelector('.learnfx.bkfx') || window.__bkfx"): print('note: page fx not caught in flight')
        await shot('reward')
        await pg.click('[data-act=g-bkread]'); await pg.wait_for_timeout(300)
        if await ev("DLG.kind + ':' + DLG.qid") != 'book:q2': errs.append('Oku did not open the reader on the page')
        await shot('reader-from-reward')
        await pg.click('[data-act=g-bkback]'); await pg.wait_for_timeout(300)
        if await kind() != 'reward': errs.append('reader did not return to the reward card')
        await ev("closeDlg()"); await pg.wait_for_timeout(500)

        # ---- the book from the bag after Ali introduces the pocket
        await ev("game().q.q4 = 'done'")
        await ev("closeDlg()"); await pg.wait_for_timeout(400)
        await pg.click('[data-act=g-pmenu]'); await pg.wait_for_timeout(300)
        await pg.click('[data-act=g-bag-pk][data-v=book]'); await pg.wait_for_timeout(200)
        t = await text()
        if 'sayfa' not in t: errs.append('bag tile does not count pages: ' + t)
        await pg.click('[data-act=g-book]'); await pg.wait_for_timeout(300)
        t = await text(); print('book |', t.replace('\n', ' | '))
        if await kind() != 'book' or 'Nermin’in Kitabı' not in t or 'İlk sayfa' not in t or 'Dilbilgisi notları' not in t: errs.append('book list: ' + t)
        if await ev("document.querySelectorAll('#dlg .bk-row.un').length") < 1: errs.append('no quiet ? for missing pages')
        await shot('list')
        await pg.click('#dlg .bk-row[data-v=q1]'); await pg.wait_for_timeout(300)
        t = await text()
        if await ev("DLG.qid") != 'q1' or (await ev("PAGES.q1.lines[0][0]")) not in t or not await ev("document.querySelectorAll('#dlg .bk-ln .spk').length >= 2"): errs.append('reader: ' + t)
        await shot('reader')
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(250)
        if await ev("DLG.qid") != 'q2': errs.append('→ did not flip to the next page: ' + str(await ev("DLG.qid")))
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(250)
        if await ev("DLG.qid") != 'q1': errs.append('← did not flip back')
        await pg.click('[data-act=g-bkflip][data-v="1"]'); await pg.wait_for_timeout(250)
        if await ev("DLG.qid") != 'q2': errs.append('› tap did not flip')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
        if await kind() != 'book' or await ev("DLG.qid"): errs.append('Esc in the reader did not go back to the list')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
        if await ev("DLG.kind + ':' + DLG.pocket") != 'bag:book': errs.append('Esc in the list did not go back to the bag: ' + str(await kind()))
        await pg.click('[data-act=g-book]'); await pg.wait_for_timeout(250)
        await pg.click('[data-act=g-grammar]'); await pg.wait_for_timeout(500)
        if await ev("VIEW") != 'rules': errs.append('grammar link did not open the grammar notes')
        await pg.click('.toworld'); await pg.wait_for_timeout(900)

        # ---- the village moment, beginner: word tiles (keys 1–9, Backspace), a wrong order first
        await ev("closeDlg(); const g = game(); delete g.q.q4; g.start = 'new'; g.sk = 8; ['q2','q2b','q3'].forEach(k => g.q[k] = 'done'); g.moments = {}; persistGame(); W.noWander = 1")
        mom = await ev("momentFor(NPC.hasan)")
        if mom != 'village': errs.append('no moment for Hasan after q3: ' + str(mom))
        await ev("openNpc(NPC.hasan)"); await pg.wait_for_timeout(400)
        if await kind() != 'moment' or not await ev("DLG.tiles"): errs.append('beginner moment not in tiles: ' + str(await kind()))
        t = await text(); print('moment |', t.replace('\n', ' | '))
        if 'Başın sağ olsun' not in t: errs.append('moment opener missing')
        await shot('moment-tiles')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(150)
        if await ev("DLG.built.length") != 1: errs.append('key 1 did not place a tile')
        await pg.keyboard.press('Backspace'); await pg.wait_for_timeout(150)
        if await ev("DLG.built.length") != 0: errs.append('Backspace did not undo')
        # wrong order: tiles in display order (shuffled so it's never right)
        n = await ev("DLG.words.length")
        for k in range(n): await pg.keyboard.press(str(k + 1)); await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(200)
        if not await ev("DLG.miss") or await ev("DLG.phase") != 'say': errs.append('wrong order did not show the gentle fix')
        if 'Dostlar sağ olsun' not in await text(): errs.append('the right line not shown after a miss')
        await shot('moment-tiles-miss')
        # right order, by tapping
        for wi in range(n): await pg.click(f'#dlg .mo-tiles button[data-i="{wi}"]'); await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(400)
        t = await text(); print('moment done |', t.replace('\n', ' | '))
        if await ev("DLG.phase") != 'done' or (await ev("MOMENTS.village.reply[0]")) not in t: errs.append('tiles moment did not finish: ' + t)
        if not await ev("!!game().moments.village") or await ev("rel('hasan').p") < 3: errs.append('moment not saved or no relationship bump')
        if not await ev("game().phr.includes(MOMENTS.village.say[0])"): errs.append('the moment line not added to your phrases')
        await shot('moment-done')
        await pg.click('[data-act=g-mnext]'); await pg.wait_for_timeout(400)
        await ev("closeDlg(); openNpc(NPC.hasan)"); await pg.wait_for_timeout(300)
        if await kind() == 'moment': errs.append('moment happened twice')

        # ---- the moment, typed (not a beginner): a near miss, then right
        await ev("closeDlg(); const g = game(); g.start = 'lots'; g.sk = 60; delete g.moments.village; persistGame()")
        await ev("openNpc(NPC.hasan)"); await pg.wait_for_timeout(400)
        if await kind() != 'moment' or await ev("DLG.tiles"): errs.append('typed moment not shown for a non-beginner')
        await pg.fill('#bkIn', 'dostlar sag olsn'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        t = await text()
        if ('Az kaldı' not in t and 'Şöyle de denir' not in t) or await ev("DLG.phase") != 'say': errs.append('near miss not gentle: ' + t)
        await shot('moment-typed-miss')
        await pg.fill('#bkIn', 'dostlar sag olsun'); await pg.click('[data-act=g-msend]'); await pg.wait_for_timeout(300)
        if await ev("DLG.phase") != 'done': errs.append('typed right answer (no Turkish letters) not accepted')
        await ev("closeDlg()")

        # ---- a vouching gate: the muhtar, with Hasan's line first and the counters small
        await ev("const g = game(); ['q4','qc_mus','q5','q6'].forEach(k => g.q[k] = 'done'); delete g.q.q7; g.xp = Math.max(g.xp, 900); g.rel = {}; Object.values(g.words || {}).forEach(w => w.gift = 1); persistGame(); closeDlg(); hud()")
        if await ev("questState(QMAP.q7)") != 'gated': errs.append('q7 not gated: ' + str(await ev("questState(QMAP.q7)")))
        await ev("openNpc(NPC.muhtar)"); await pg.wait_for_timeout(400)
        t = await text(); print('gate |', t.replace('\n', ' | '))
        vl = await ev("GATE_VOUCH.q7.line[0]")
        if vl.split('.')[0] not in t or '0/2' not in t or await ev("!!$('#dlg .bk-prog')") is False: errs.append('vouch gate card: ' + t)
        if 'Muhtar Bey seni tanımıyor daha' in t: errs.append('old counters-first gate copy still shown')
        hint = await ev("GATE_VOUCH.q7.hint ? GATE_VOUCH.q7.hint[0] : ''")
        if hint and hint not in await ev("objective().text"): errs.append('objective does not use the vouch hint: ' + await ev("objective().text"))
        await shot('gate')
        await ev("closeDlg()")

        # ---- the ending: after k_sofra, Selim reads the letter, everyone says your name, the blank pages
        await ev("const g = game(); QUESTS.forEach(q => g.q[q.id] = 'done'); g.seen.k_sofra = 1; delete g.endSeen; persistGame(); closeDlg()"); await pg.wait_for_timeout(600)
        await ev("nextSetup()"); await pg.wait_for_timeout(400)
        if await kind() != 'letter2': errs.append('letter did not open after k_sofra: ' + str(await kind()))
        t = await text(); print('letter |', t.replace('\n', ' | '))
        if '{ad}' in t: errs.append('token left in the letter')
        await shot('letter')
        if await ev("letterPages().length>1"):
            await pg.click('[data-act=g-l2]')
            await pg.click('#dlg .x')
            await pg.wait_for_timeout(500)
            assert await ev("objective().resume && !DLG && !$('#gq').hidden")
            await shot('resume')
            await pg.click('#gq')
            assert await ev("DLG.kind==='letter2' && DLG.i===1 && !isHeld('ending')")
        for i in range(12):
            if await kind() != 'letter2': break
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250)
        if await kind() != 'epi': errs.append('no epilogue after the letter: ' + str(await kind()))
        t = await text(); print('epi |', t.replace('\n', ' | '))
        if 'Eli' not in t or '{ad}' in t: errs.append('epilogue line without your name: ' + t)
        await shot('epi')
        seen_close = False
        for i in range(30):
            if await kind() != 'epi': break
            if await ev("!!$('#dlg .bk-close')") and not seen_close: seen_close = True; await shot('epi-close')
            if await ev("!!$('#dlg .bk-blank')"): break
            await pg.click('[data-act=g-epi]'); await pg.wait_for_timeout(200)
        if not seen_close: errs.append('no close line card')
        t = await text()
        if 'Kitabın boş sayfaları senin' not in t: errs.append('no blank pages card: ' + t)
        await shot('blank')
        await pg.click('[data-act=g-epiend]'); await pg.wait_for_timeout(500)
        if not await ev("game().endSeen") or await kind(): errs.append('ending did not finish')
        if 'Kitap senin' not in await ev("objective().text"): errs.append('objective after the ending: ' + await ev("objective().text"))
        await ev("SESSW = 1; hud()")
        if await ev("$('#gq').hidden") or 'Kitap senin' not in await ev("$('#gq').textContent"): errs.append('objective pill not showing the ending line')
        await pg.screenshot(path='shots/b43-pill.png'); await ev("SESSW = 21; hud()")
        await ev("nextSetup()"); await pg.wait_for_timeout(300)
        if await kind() == 'letter2': errs.append('ending replayed by itself')
        # replay from the book
        await ev("closeDlg(); openBook({})"); await pg.wait_for_timeout(300)
        if not await ev("!!$('#dlg [data-act=g-bkend]')"): errs.append('no replay button in the book after the ending')
        await pg.click('[data-act=g-bkend]'); await pg.wait_for_timeout(300)
        if await kind() != 'letter2': errs.append('replay did not open the letter')
        await ev("closeDlg()")

        # ---- storybook states render
        await ev("openStorybook()"); await pg.wait_for_timeout(300)
        names = await ev("JSON.stringify(SBK.map(s => s[0]).filter(n => /Book ·|Moment ·|Ending ·|why it matters|a page from Nermin|vouches/.test(n)))")
        for nm in json.loads(names):
            await ev(f"sbkShow(SBK.findIndex(s => s[0] === {json.dumps(nm)}))"); await pg.wait_for_timeout(200)
            if not (await text()).strip(): errs.append('storybook state empty: ' + nm)
        await ev("closeStorybook()")
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
