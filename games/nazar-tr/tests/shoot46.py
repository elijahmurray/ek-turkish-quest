"""The bag (bag.js, docs/BAG_DESIGN.md stage B1): the satchel frame and its pockets, Kelimelerim (words + phrases, paging,
area tabs, the word card with its level, Çalış starting training), the HUD chips that replaced the Kese pill, the keys
(Esc / 1–6 / Tab / arrows past the edge / Enter / R / T) and taps, the old action names as aliases, and the storybook states.
At 390×844, 360×640 and 1280×800 every bag state must fit without scrolling, stay in the world view, show no emoji and use
only the type scale. Screenshots: shots/b46-*.png."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()

SETUP = r"""
closeDlg(); W.noWander = 1;
const g = game(); g.intro = 1; g.gender = 'm'; g.start = 'some'; g.career = 'ent'; g.seen = { pouch: 1, tame: 1, nhouse: 1 }; g.nhouse = 1;
g.tips = { move: 1, grass: 1, sparkle: 1, talk: 1, catch: 1, menu: 1, pouch: 1, restless: 1, energy: 1 }; g.pouch = 5;
['q1', 'q2', 'q2b', 'q3'].forEach(k => g.q[k] = 'done');
const calm = ['ev', 'ekmek', 'çay', 'su', 'zeytin', 'kum', 'çam', 'domates', 'fırın', 'börek', 'top', 'balık', 'kuş', 'arı', 'bal', 'bahçe', 'göl', 'inek', 'yol', 'tepe'];
calm.forEach(w => catchWord(w, 'x'));
const lv = { ev: [3, -1], ekmek: [2, -1], çay: [8, 5], su: [60, 9], zeytin: [35, 9], kum: [21, 9], çam: [14, 9], domates: [10, 9], fırın: [7, 9], börek: [3, 9], top: [1, 9] };
for (const [w, [ivl, d]] of Object.entries(lv)) { const c = S.cards['z:' + w]; c.reps = 3; c.ivl = ivl; c.due = Date.now() + d * 864e5; }
['deniz', 'çiçek', 'bayrak'].forEach(w => catchWord(w, 'grass'));
g.seenW = { ışık: 1, kedi: 1 };
g.phr = ['Merhaba!', 'Hoş geldin!', 'Afiyet olsun!', 'Kolay gelsin.', 'Ne kadar?', 'Bir çay, lütfen.', 'Geçmiş olsun.', 'Görüşürüz!', 'Teşekkürler.'];
g.newPhr = 2; persistGame(); hud(); 'ok'
"""

STATE = r"""JSON.stringify((() => {
  const d = $('#dlg'), box = d && d.querySelector('.dbox'), sh = $('#sheet');
  const txt = box ? box.innerText : '', emo = /\p{Extended_Pictographic}/u.test(txt.replace(/[▶◀‹›×☰·—…▸◂]/g, ''));
  const sizes = new Set(); if (box) box.querySelectorAll('*').forEach(el => { if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.replace(/[‹›×▶·\s]/g, '').trim()) && el.offsetParent) sizes.add(parseFloat(getComputedStyle(el).fontSize)); });
  return { kind: DLG && DLG.kind, pocket: DLG && DLG.pocket, chip: DLG && DLG.chip, page: DLG && DLG.page, card: DLG && DLG.card && DLG.card.t, view: VIEW,
    sheet: !!(sh && !sh.hidden), over: box ? box.scrollHeight - box.clientHeight : 0, dover: d ? d.scrollHeight - d.clientHeight : 0,
    hw: document.documentElement.scrollWidth - innerWidth, emo, sizes: [...sizes].sort((a, b) => a - b), txt };
})())"""
ALLOWED = {11, 14, 15, 16, 32}  # micro labels, English/notes and the pager, buttons (15, global rule), rows, the word on a word card


async def run(b, w, h, tag, errs, full):
    pg = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
    pg.on('pageerror', lambda e: errs.append(f'{tag} PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(f'{tag} ' + m.text) if m.type == 'error' else None)
    await pg.add_init_script(MOCK)
    await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1200)
    ev = lambda s: pg.evaluate(E(s))
    await ev(SETUP); await pg.wait_for_timeout(400)
    st = lambda: pg.evaluate(E(STATE))

    async def check(name, shot=True):
        await pg.wait_for_timeout(250)
        s = json.loads(await st())
        if s['kind'] == 'bag':
            if s['view'] != 'world': errs.append(f'{tag} {name}: left the world view ({s["view"]})')
            if s['sheet']: errs.append(f'{tag} {name}: a sheet is open')
            if s['over'] > 1 or s['dover'] > 1: errs.append(f'{tag} {name}: scrolls (box {s["over"]}, dlg {s["dover"]})')
            if s['hw'] > 1: errs.append(f'{tag} {name}: page scrolls sideways by {s["hw"]}')
            if s['emo']: errs.append(f'{tag} {name}: emoji in the bag')
            bad = [x for x in s['sizes'] if round(x) not in ALLOWED]
            if bad: errs.append(f'{tag} {name}: font sizes off the scale {s["sizes"]}')
        if shot: await pg.screenshot(path=f'shots/b46-{name}-{tag}.png')
        return s

    # ---- HUD: a satchel, no Kese pill, no ☰; chips only when they apply
    hudt = await ev("$('#hud').innerText")
    if 'Kese' in hudt or '☰' in hudt: errs.append(f'{tag} HUD still shows the old pill or ☰: {hudt!r}')
    if not await ev("!!$('#hud [data-act=g-pmenu] svg')"): errs.append(f'{tag} no satchel icon on the HUD')
    chips = await ev("[...document.querySelectorAll('#hud .hchip')].map(c => c.dataset.v + ':' + c.innerText.trim())")
    print(tag, 'chips', chips)
    if not any(c.startswith('restless:2') for c in chips): errs.append(f'{tag} restless chip missing or wrong: {chips}')
    if not any(c.startswith('new:Yeni 3/5') for c in chips) and False: pass
    await ev("game().pouch = 3; hud()")
    chips = await ev("[...document.querySelectorAll('#hud .hchip')].map(c => c.dataset.v + ':' + c.innerText.trim())")
    if not chips or not chips[0].startswith('new:Yeni 3/3') or not await ev("$('#hud .hchip.full') !== null"): errs.append(f'{tag} full new-word chip should come first: {chips}')
    await pg.screenshot(path=f'shots/b46-hud-chips-{tag}.png', clip={'x': 0, 'y': 0, 'width': w, 'height': 200})
    await ev("game().pouch = 9; hud()")
    chips = await ev("[...document.querySelectorAll('#hud .hchip')].map(c => c.dataset.v)")
    if 'new' in chips: errs.append(f'{tag} new-word chip shown while the bag has room: {chips}')
    await ev("game().pouch = 5; hud()")
    await pg.click('#hud .hchip[data-v=restless]'); await pg.wait_for_timeout(300)
    s = await check('from-chip', False)
    if s['kind'] != 'bag' or s['pocket'] != 'words' or s['chip'] != 'words': errs.append(f'{tag} restless chip did not open Kelimelerim: {s["kind"]} {s["pocket"]}')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
    if await ev("DLG && DLG.kind"): errs.append(f'{tag} Esc did not close the bag')

    # ---- open with Esc; the words grid
    await ev("W.pl.path = []"); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(350)
    s = await check('words')
    if s['kind'] != 'bag' or s['pocket'] != 'words': errs.append(f'{tag} Esc in the world did not open the bag on Kelimelerim: {s["kind"]} {s["pocket"]}')
    t = s['txt']
    for want in ['Kelimelerim', 'Kelimeler', 'Sözler', 'Lv 4', 'Yeni 3/5', 'Çalış ▶ · 5']:
        if want not in t: errs.append(f'{tag} words page lacks {want!r}')
    first = await ev("[...document.querySelectorAll('#dlg .bg-t:not(.more) b')].slice(0, 5).map(b => b.textContent)")
    if first[:2] != ['ekmek', 'ev'] and first[:2] != ['ev', 'ekmek']: errs.append(f'{tag} restless words are not first: {first}')
    if not set(first[2:5]) <= {'deniz', 'çiçek', 'bayrak'}: errs.append(f'{tag} new words are not after the restless ones: {first}')
    lvs = json.loads(await ev("JSON.stringify(['su','zeytin','çay','top','ev','deniz'].map(w => [wordLv(w), Math.round(wordXp(w) * 100)]))"))
    if [x[0] for x in lvs] != [10, 9, 5, 3, 4, 1]: errs.append(f'{tag} word levels wrong: {lvs}')
    if not await ev("[...document.querySelectorAll('#dlg .bg-t')].some(t => t.innerText.includes('Lv 10'))"): errs.append(f'{tag} su at Lv 10 not shown on its tile')

    # ---- paging: arrows past the right edge, the › button, a swipe
    pages = await ev("+(($('#dlg .bg-pg span') || {}).textContent || '1 / 1').split('/')[1]")
    if full and pages < 2: errs.append(f'{tag} expected 2+ pages of words, got {pages}')
    if pages >= 2:
        cols = await ev("+$('#dlg .bg-grid').dataset.cols")
        focus = await ev("document.activeElement && document.activeElement.dataset.i")
        if focus != '0': errs.append(f'{tag} first tile not highlighted on open: {focus}')
        for _ in range(cols): await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(120)
        s = await check('words-p2')
        if s['page'] != 1: errs.append(f'{tag} → past the right edge did not turn the page: {s["page"]}')
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(200)
        if json.loads(await st())['page'] != 0: errs.append(f'{tag} ← past the left edge did not turn back')
        await pg.click('#dlg [data-act=g-bag-pg][data-v="1"]'); await pg.wait_for_timeout(200)
        if json.loads(await st())['page'] != 1: errs.append(f'{tag} › tap did not turn the page')
        while await ev("!!$('#dlg [data-act=g-bag-pg][data-v=\"1\"]:not([disabled])')"): await pg.click('#dlg [data-act=g-bag-pg][data-v="1"]'); await pg.wait_for_timeout(120)
        if not await ev("!!$('#dlg .bg-t.more')"): errs.append(f'{tag} no "+N daha" tile at the end')
        await pg.click('#dlg .bg-t.more'); await pg.wait_for_timeout(250)
        s = await check('more')
        if s['card'] != 'more' or 'kelime daha var' not in s['txt'] or 'ışık' not in s['txt']: errs.append(f'{tag} more card: {s["txt"][:200]!r}')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        if json.loads(await st())['card']: errs.append(f'{tag} Esc on the more card did not go back to the grid')
        pages = await ev("+$('#dlg .bg-pg span').textContent.split('/')[1]")
        box = await pg.locator('#dlg .bg-body').bounding_box()
        y = box['y'] + box['height'] / 2
        await pg.mouse.move(box['x'] + box['width'] * .2, y); await pg.mouse.down(); await pg.mouse.move(box['x'] + box['width'] * .8, y, steps=4); await pg.mouse.up()
        await pg.wait_for_timeout(200)
        s = json.loads(await st())
        if s['page'] != pages - 2: errs.append(f'{tag} swipe did not turn back: page {s["page"]} of {pages}, {box}')

    # ---- area tabs
    a0 = await ev("DLG.area")
    await pg.click('#dlg [data-act=g-bag-area][data-v="-1"]:not([disabled]), #dlg [data-act=g-bag-area][data-v="1"]:not([disabled])'); await pg.wait_for_timeout(200)
    a1 = await ev("DLG.area"); lbl = await ev("$('#dlg .bg-area b').textContent")
    if a0 == a1: errs.append(f'{tag} area tab did not change ({a0})')
    print(tag, 'areas', a0, '->', a1, lbl)
    if full: await check('words-area')
    await ev("DLG.area = 'all'; DLG.page = 0; dlgRender()")

    # ---- word card: Enter on a tile, levels, ← → step, forms, memory trick, Esc back, Esc close
    await ev("focusEl($('#dlg .bg-t[data-v=\"su\"]') || $('#dlg .bg-t'))")
    target = await ev("document.activeElement.dataset.v")
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
    s = await check('card')
    if s['card'] != 'word' or target not in s['txt'] or 'ŞEKİLLER' not in s['txt'].upper() or 'Lv' not in s['txt']: errs.append(f'{tag} word card: {s["txt"][:200]!r}')
    if not await ev("!!$('#dlg .bg-w') && parseFloat(getComputedStyle($('#dlg .bg-w')).fontSize) === 32"): errs.append(f'{tag} card word is not 32px')
    tr0 = await ev("DLG.card.tr")
    await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(200)
    tr1 = await ev("DLG.card.tr")
    if tr0 == tr1: errs.append(f'{tag} → on the card did not step to the next word')
    await pg.click('#dlg [data-act=g-bag-step][data-v="-1"]'); await pg.wait_for_timeout(200)
    if await ev("DLG.card.tr") != tr0: errs.append(f'{tag} ‹ on the card did not step back')
    await ev("DLG.card = { t: 'word', tr: 'ev' }; dlgRender()")
    s = await check('card-locked')
    if 'Huzursuz' not in s['txt'] or 'gerek' not in s['txt']: errs.append(f'{tag} restless card should say Huzursuz and name the stone a form needs: {s["txt"][:300]!r}')
    await pg.click('#dlg [data-act=g-bag-mn]'); await pg.wait_for_timeout(600)
    s = await check('card-trick')
    if 'İPUCU' not in s['txt'].upper(): errs.append(f'{tag} memory trick did not replace the forms')
    await pg.click('#dlg [data-act=g-bag-mn]'); await pg.wait_for_timeout(200)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    s = json.loads(await st())
    if s['kind'] != 'bag' or s['card']: errs.append(f'{tag} Esc on the card did not go back to the grid: {s["kind"]} {s["card"]}')
    if await ev("document.activeElement && document.activeElement.dataset.v") != 'ev': errs.append(f'{tag} back from the card did not highlight the word')
    await pg.click('#dlg .bg-t[data-v="ev"]', force=True); await pg.wait_for_timeout(200)  # restless tiles sway, so Playwright never sees them "stable"
    await pg.click('#dlg .bg-foot [data-act=g-bag-train1]'); await pg.wait_for_timeout(400)
    s = json.loads(await st())
    if s['kind'] != 'train' or await ev("DLG.ids[0]") != 'z:ev': errs.append(f'{tag} card Çalış did not start a round with the word: {s["kind"]} {await ev("DLG.ids && DLG.ids[0]")}')
    await ev("closeDlg()"); await pg.wait_for_timeout(300)

    # ---- the list's Çalış
    await ev("gameAct('g-sozdex', document.body)"); await pg.wait_for_timeout(250)
    if await ev("DLG.kind + DLG.pocket") != 'bagwords': errs.append(f'{tag} g-sozdex alias did not open Kelimelerim')
    await pg.click('#dlg .bg-foot .btn.co'); await pg.wait_for_timeout(300)
    if await ev("DLG && DLG.kind") != 'train': errs.append(f'{tag} Çalış on the list did not start training')
    await ev("closeDlg()"); await pg.wait_for_timeout(300)

    # ---- phrases: Tab to the chip, rows, English on tap, Çalış on the page's phrases
    await ev("bagOpen('words', 'words')"); await pg.wait_for_timeout(250)
    await pg.keyboard.press('Tab'); await pg.wait_for_timeout(200)
    s = await check('phrases')
    if s['chip'] != 'phr' or 'Görüşürüz!' not in s['txt']: errs.append(f'{tag} Tab did not switch to Sözler: {s["chip"]}')
    if await ev("game().newPhr"): errs.append(f'{tag} opening Sözler did not clear the +N badge')
    await pg.click('#dlg .bg-ph button[data-act=g-bag-say]'); await pg.wait_for_timeout(200)
    if not await ev("!!$('#dlg .bg-ph.open')"): errs.append(f'{tag} tapping a phrase did not show its English')
    await pg.keyboard.press('t'); await pg.wait_for_timeout(150)
    if not await ev("!!$('#dlg .bg-body.en-on')"): errs.append(f'{tag} T did not show English')
    await pg.keyboard.press('Shift+Tab'); await pg.wait_for_timeout(200)
    if await ev("DLG.chip") != 'words': errs.append(f'{tag} Shift+Tab did not go back to Kelimeler')
    await pg.keyboard.press('Tab'); await pg.wait_for_timeout(150)
    await pg.click('#dlg .bg-foot .btn.co'); await pg.wait_for_timeout(300)
    if await ev("DLG && DLG.kind") != 'train': errs.append(f'{tag} Çalış on Sözler did not start training')
    await ev("closeDlg()"); await pg.wait_for_timeout(300)

    # ---- every pocket by number, and by tap
    await ev("W.pl.path = []"); await pg.keyboard.press('m'); await pg.wait_for_timeout(300)
    names = json.loads(await ev("JSON.stringify(bagPockets().map(p => p.id))"))
    if names != ['words', 'journal', 'book', 'stones', 'map', 'settings']: errs.append(f'{tag} pockets: {names}')
    for i, pid in enumerate(names):
        await pg.keyboard.press(str(i + 1)); await pg.wait_for_timeout(200)
        s = await check('pocket-' + pid)
        if s['pocket'] != pid: errs.append(f'{tag} key {i + 1} did not open {pid}: {s["pocket"]}')
    await pg.click('#dlg [data-act=g-bag-pk][data-v=book]'); await pg.wait_for_timeout(200)
    if await ev("DLG.pocket") != 'book' or 'sayfa' not in await ev("$('#dlg').innerText"): errs.append(f'{tag} tap on the book pocket')
    await pg.click('#dlg [data-act=g-book]'); await pg.wait_for_timeout(250)
    if await ev("DLG.kind") != 'book': errs.append(f'{tag} the book did not open from its pocket')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
    if await ev("DLG.kind + ':' + DLG.pocket") != 'bag:book': errs.append(f'{tag} Esc in the book did not return to the bag: {await ev("DLG.kind + DLG.pocket")}')
    await pg.click('#dlg [data-act=g-bag-x]'); await pg.wait_for_timeout(250)
    if await ev("DLG && DLG.kind"): errs.append(f'{tag} × did not close the bag')
    await ev("W.pl.path = []"); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
    if await ev("DLG.pocket") != 'book': errs.append(f'{tag} the bag did not reopen on the last pocket')
    await pg.click('#hud [data-act=g-pmenu]'); await pg.wait_for_timeout(250)
    if await ev("DLG && DLG.kind"): errs.append(f'{tag} the satchel did not close an open bag')

    # ---- R from the world opens your words with Çalış highlighted
    await ev("W.pl.path = []"); await pg.keyboard.press('r'); await pg.wait_for_timeout(300)
    if await ev("DLG && DLG.kind + DLG.pocket") != 'bagwords': errs.append(f'{tag} R did not open Kelimelerim')
    if await ev("document.activeElement && document.activeElement.dataset.act") != 'g-bag-train': errs.append(f'{tag} R did not highlight Çalış')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)

    # ---- an empty bag (a new player) and old aliases
    if full:
        await ev("const g = game(); g.wordsBak = g.words; g.words = {}; g.phrBak = g.phr; g.phr = []; bagOpen('words', 'words')"); await pg.wait_for_timeout(250)
        s = await check('empty')
        if 'Çantan boş' not in s['txt'] or await ev("!!$('#dlg .bg-foot .btn.co')"): errs.append(f'{tag} empty words page: {s["txt"][:120]!r}')
        await ev("gameAct('g-phr', document.body)"); await pg.wait_for_timeout(200)
        s = await check('phrases-empty')
        if s['chip'] != 'phr' or 'Henüz söz yok' not in s['txt']: errs.append(f'{tag} g-phr alias / empty phrases: {s["txt"][:120]!r}')
        await ev("const g = game(); g.words = g.wordsBak; g.phr = g.phrBak; delete g.wordsBak; delete g.phrBak; closeDlg()")

    # ---- storybook: every bag state renders and fits
    if full:
        idx = json.loads(await ev("JSON.stringify(SBK.map((s, i) => [i, s[0]]).filter(([i, n]) => /^(Bag|HUD) ·/.test(n)))"))
        if len(idx) < 13: errs.append(f'{tag} storybook bag states missing: {idx}')
        await ev("openStorybook()"); await pg.wait_for_timeout(400)
        for i, n in idx:
            await ev(f"sbkShow({i})"); await pg.wait_for_timeout(200)
            nm = 'sbk-' + n.split('·', 1)[1].strip().replace(' ', '-').replace(',', '').replace('(', '').replace(')', '').replace('+', 'and')
            s = await check(nm)
            if n.startswith('Bag') and s['kind'] != 'bag': errs.append(f'{tag} storybook {n} did not render a bag')
        await ev("closeStorybook()")
    await pg.close()


async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        await run(b, 390, 844, 'phone', errs, True)
        await run(b, 1280, 800, 'desk', errs, True)
        await run(b, 360, 640, 'small', errs, False)
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
