"""Title screen + Ayarlar (docs/BAG_DESIGN.md stage B2): the title for a new and a returning player (progress line), restore with a
save code from the title and from the bag (bad format, unknown code, slow down, offline, success -> reload), New game with a confirm
(wipes the save, leaves the old account player first), the settings pages (every row changes S.settings, by key and by tap, and it
persists), the save code (show, copy, already have one, rotate with a confirm), today's talk allowance in plain words, Bize yaz
returning to the bag, the build line opening the storybook, the one-time "Save your progress?" prompt, and everything without
window.ekAccount (claude.ai / file://). window.ekAccount is mocked here. Screenshots: shots/b47-*.png."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()

GOOD, OTHER = 'kemo-tusa-bira-lugo-defi-nopa', 'bada-bede-bidi-bodo-budu-baba'
# a stand-in for account-shim.js: state in localStorage so it survives the reload after a restore
ACCT = r"""
(() => {
  const L = localStorage, log = k => { const a = JSON.parse(L.getItem('m.log') || '[]'); a.push(k); L.setItem('m.log', JSON.stringify(a)); };
  window.ekAccount = {
    async me() { log('me'); if (L.getItem('m.down')) throw { code: 'error' }; return { saved: !!L.getItem('m.saved'), creditsLeft: +(L.getItem('m.cred') || .6) }; },
    async saveCode() { log('saveCode'); if (L.getItem('m.saved')) return { saved: true }; L.setItem('m.saved', '1'); return { saved: true, code: '%s' }; },
    async rotate() { log('rotate'); L.setItem('m.saved', '1'); return { saved: true, code: '%s' }; },
    async restore(code) { log('restore:' + code);
      if (L.getItem('m.offline')) return { ok: false, error: 'offline' };
      if (L.getItem('m.slow')) return { ok: false, error: 'slow down' };
      if (code !== '%s') return { ok: false, error: 'invalid' };
      L.removeItem('ek.v1'); L.setItem('m.restored', '1'); return { ok: true }; },
    async newPlayer() { log('newPlayer'); return { ok: true }; },
  };
})();
""" % (GOOD, OTHER, GOOD)

RETURNING = r"""
closeDlg(); W.noWander = 1;
const g = game(); g.intro = 1; g.gender = 'f'; g.start = 'some'; g.career = 'ent'; g.name = 'Elif'; g.seen = { pouch: 1, tame: 1, nhouse: 1 }; g.nhouse = 1;
g.tips = { move: 1, grass: 1, sparkle: 1, talk: 1, catch: 1, menu: 1, pouch: 1, restless: 1, energy: 1 }; g.pouch = 5; g.xp = 1300; g.saveAsk = 1;
['q1', 'q2', 'q2b', 'q3'].forEach(k => g.q[k] = 'done');
['ev', 'ekmek', 'çay', 'su', 'zeytin', 'kum', 'çam'].forEach(w => catchWord(w, 'x'));
persistGame(); persistSettings(); hud(); 'ok'
"""

STATE = r"""JSON.stringify((() => {
  const d = $('#dlg'), box = d && d.querySelector('.dbox'), tt = $('#title'), card = tt && tt.querySelector('.tt-in');
  const txt = box ? box.innerText : '', emo = /\p{Extended_Pictographic}/u.test((txt + (tt ? tt.innerText : '')).replace(/[▶◀‹›×☰·—…▸◂]/g, ''));
  const sizes = new Set(); if (box) box.querySelectorAll('*').forEach(el => { if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.replace(/[‹›×▶◀·\s]/g, '').trim()) && el.offsetParent) sizes.add(parseFloat(getComputedStyle(el).fontSize)); });
  const r = card ? card.getBoundingClientRect() : null;
  return { kind: DLG && DLG.kind, pocket: DLG && DLG.pocket, chip: DLG && DLG.chip, card: DLG && DLG.card && DLG.card.t, view: VIEW, page: DLG && DLG.page,
    over: box ? box.scrollHeight - box.clientHeight : 0, dover: d ? d.scrollHeight - d.clientHeight : 0, hw: document.documentElement.scrollWidth - innerWidth,
    emo, sizes: [...sizes].sort((a, b) => a - b), txt, title: tt ? tt.innerText : null, ttOut: r ? (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) : false };
})())"""
ALLOWED = {11, 14, 15, 16, 20, 32}


async def newpage(b, w, h, acct=True, url='index_t.html'):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2)
    pg = await ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: pg.errs.append(m.text) if m.type == 'error' else None)
    await pg.add_init_script(MOCK)
    if acct: await pg.add_init_script(ACCT)
    await pg.goto('file://' + os.path.dirname(PAGE) + '/' + url); await pg.wait_for_timeout(1200)
    return ctx, pg


sec = lambda n: not os.environ.get('S47') or str(n) in os.environ['S47']


async def run(b, w, h, tag, errs, full):
    def err(m): errs.append(f'{tag} {m}')

    async def look(pg, name, shot=True):
        await pg.wait_for_timeout(250)
        s = json.loads(await pg.evaluate(E(STATE)))
        if s['kind'] in ('bag', 'savenudge'):
            if s['over'] > 1 or s['dover'] > 1: err(f'{name}: scrolls (box {s["over"]}, dlg {s["dover"]})')
        if s['kind'] == 'bag':
            bad = [x for x in s['sizes'] if round(x) not in ALLOWED]
            if bad: err(f'{name}: font sizes off the scale {s["sizes"]}')
        if s['hw'] > 1: err(f'{name}: page scrolls sideways by {s["hw"]}')
        if s['emo']: err(f'{name}: emoji on screen')
        if s['ttOut']: err(f'{name}: the title card does not fit the screen')
        if shot: await pg.screenshot(path=f'shots/b47-{name}-{tag}.png')
        return s

    if sec(1):
        # ======== 1. a first-time player: Başla + "I have a save code"; restore from the title ========
        ctx, pg = await newpage(b, w, h, url='index_t.html?title')
        ev = lambda s: pg.evaluate(E(s))
        s = await look(pg, 'title-new')
        t = s['title'] or ''
        if 'Başla' not in t or 'I have a save code' not in t: err(f'new-player title: {t!r}')
        if 'Devam et' in t or 'New game' in t or '% of the story' in t: err(f'new-player title shows returning-player things: {t!r}')
        await pg.click('#title [data-tt=restore]'); await pg.wait_for_timeout(300)
        s = await look(pg, 'title-restore')
        if not await pg.query_selector('#ttCode'): err('restore card has no input')
        if 'replaces the game on this device' not in (s['title'] or ''): err('restore card does not warn that it replaces the game')
        for code, want, name in [('', 'Type your save code', 'empty'), ('hello', 'six short words', 'format'), (OTHER.upper().replace('-', ' '), 'recognised', 'invalid')]:
            await pg.fill('#ttCode', code); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(350)
            tt = await ev("$('#title').innerText")
            if want not in tt: err(f'restore {name}: expected {want!r}, got {tt[-200:]!r}')
        await look(pg, 'title-restore-err')
        if 'restore:' + OTHER not in await pg.evaluate("localStorage.getItem('m.log')"): err('a code typed with capitals and spaces was not normalised before restore')
        await pg.evaluate("localStorage.setItem('m.slow', '1')"); await pg.fill('#ttCode', OTHER); await pg.click('#title [data-tt=restore-go]'); await pg.wait_for_timeout(300)
        if 'ait a little' not in await ev("$('#title').innerText"): err('slow down error not shown: ' + await ev("$('#title').innerText"))
        await pg.evaluate("localStorage.removeItem('m.slow'); localStorage.setItem('m.offline', '1')"); await pg.click('#title [data-tt=restore-go]'); await pg.wait_for_timeout(300)
        if 'No connection' not in await ev("$('#title').innerText"): err('offline error not shown')
        await pg.evaluate("localStorage.removeItem('m.offline')")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
        if await pg.query_selector('#ttCode'): err('Esc did not leave the restore card')
        if not await pg.query_selector('#title'): err('Esc on the restore card closed the title')
        # keyboard: arrows to the link, Enter opens it
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(100)
        if await ev("document.activeElement && document.activeElement.dataset.tt") != 'restore': err(f'arrows did not reach the code link: {await ev("document.activeElement && document.activeElement.dataset.tt")}')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        if not await pg.query_selector('#ttCode'): err('Enter on the code link did not open the restore card')
        await pg.evaluate("window.__before = 1")
        await pg.fill('#ttCode', ' ' + GOOD.replace('-', ', ') + ' '); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
        if 'Hoş geldin' not in (await ev("$('#title') ? $('#title').innerText : ''")): err('no welcome after a good code')
        await look(pg, 'title-restore-ok')
        await pg.wait_for_timeout(1800)
        if await pg.evaluate("window.__before === 1") or not await pg.evaluate("localStorage.getItem('m.restored')"): err('a good code did not restore and reload')
        errs.extend(f'{tag} ' + e for e in pg.errs); await ctx.close()

    if sec(2):
        # ======== 2. a returning player: Continue + progress; New game with a confirm ========
        ctx, pg = await newpage(b, w, h)
        ev = lambda s: pg.evaluate(E(s))
        await ev(RETURNING); await pg.wait_for_timeout(300)
        await pg.goto('file://' + PAGE + '?title'); await pg.wait_for_timeout(1300)
        s = await look(pg, 'title-back')
        t = s['title'] or ''
        for want in ['Devam et', 'Elif · Lv', '7 words', 'Çamlıköy', '% of the story', 'Restore with a code', 'New game']:
            if want not in t: err(f'returning title lacks {want!r}: {t!r}')
        pct = await ev("titleProgress().pct")
        if not (0 < pct < 100): err(f'story percent looks wrong: {pct}')
        await pg.click('#title [data-tt=new]'); await pg.wait_for_timeout(500)
        s = await look(pg, 'title-newgame')
        t = s['title'] or ''
        if 'This replaces your current save on this device' not in t or 'save code (if you made one) can still restore it' not in t: err(f'new-game card copy: {t!r}')
        if 'Get a save code first' not in t: err('no "get a save code first" for a player without a code')
        await pg.click('#title .tt-card [data-tt=back]'); await pg.wait_for_timeout(250)
        if 'Devam et' not in await ev("$('#title').innerText") or not await ev("game().intro"): err('Vazgeç did not keep the game')
        # get a code from the new-game card, then erase
        await pg.click('#title [data-tt=new]'); await pg.wait_for_timeout(400)
        await pg.click('#title [data-tt=getcode]'); await pg.wait_for_timeout(400)
        s = await look(pg, 'title-code')
        if GOOD.split('-')[0] not in (s['title'] or ''): err('the title did not show the new save code')
        await pg.click('#title .tt-card .btn.co'); await pg.wait_for_timeout(300)
        if 'Get a save code first' in await ev("$('#title').innerText"): err('still offers a code after making one')
        await pg.click('#title [data-tt=erase]'); await pg.wait_for_timeout(1200)
        st = json.loads(await ev("JSON.stringify({ intro: !!game().intro, words: Object.keys(game().words || {}).length, q: Object.keys(game().q || {}).length, xp: game().xp, title: !!$('#title'), dlg: DLG && DLG.kind, reset: !!S.settings.reset })"))
        if st['intro'] or st['words'] or st['q'] or st['xp'] or st['title'] or st['dlg'] != 'intro' or not st['reset']: err(f'erase did not start a fresh game: {st}')
        if 'newPlayer' not in await pg.evaluate("localStorage.getItem('m.log')"): err('New game did not leave the old account player')
        saved = json.loads(await pg.evaluate("localStorage.getItem('ek.v1')"))
        if (saved['settings'].get('game') or {}).get('intro'): err('the wiped game is not what is saved on the device')
        await look(pg, 'after-newgame')
        errs.extend(f'{tag} ' + e for e in pg.errs); await ctx.close()

    if sec(3):
        # ======== 3. Ayarlar: Ses, Oyun, Kayıt ========
        ctx, pg = await newpage(b, w, h)
        ev = lambda s: pg.evaluate(E(s))
        await ev(RETURNING); await pg.wait_for_timeout(300)
        await ev("gameAct('g-settings', document.body)"); await pg.wait_for_timeout(300)
        s = await look(pg, 'set-sound')
        if s['kind'] != 'bag' or s['pocket'] != 'settings' or s['chip'] != 'sound' or s['view'] != 'world': err(f'g-settings did not open Ayarlar › Ses: {s["kind"]} {s["pocket"]} {s["chip"]} {s["view"]}')
        for want in ['Sesler', 'Müzik', 'Türkçeyi sesli oku', 'Konuşma hızı']:
            if want not in s['txt']: err(f'Ses lacks {want}')
        persisted = lambda k: pg.evaluate(f"JSON.parse(localStorage.getItem('ek.v1')).settings[{json.dumps(k)}]")
        # keyboard: the first row is highlighted; → and Enter change it
        if await ev("document.activeElement && document.activeElement.dataset.v") != 'sfx': err(f'Ses: first row not highlighted: {await ev("document.activeElement && document.activeElement.outerHTML.slice(0, 80)")}')
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(150)
        if await ev("S.settings.sfx") != 0 or await persisted('sfx') != 0: err('→ on Sesler did not turn sound effects off (and save it)')
        if await ev("document.activeElement && document.activeElement.dataset.v") != 'sfx': err('focus left the row after a change')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(150)
        if await ev("S.settings.sfx") != 1: err('Enter on Sesler did not turn it back on')
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(100)
        if await ev("document.activeElement && document.activeElement.dataset.v") != 'music': err('↓ did not move to Müzik')
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(150)
        if await ev("S.settings.music") != 1 or await ev("S.settings.musicVol") != .5: err(f'← on Müzik should go Açık → Kısık: {await ev("[S.settings.music, S.settings.musicVol]")}')
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(150)
        if await ev("S.settings.music") != 0: err('← again should turn music off')
        await pg.click('#dlg .st-row[data-k=music] [data-d="1"]'); await pg.wait_for_timeout(150)
        if await ev("S.settings.music") != 1: err('tapping ▶ on Müzik did not turn it on')
        for k, js in [('auto', 'S.settings.auto'), ('slow', 'S.settings.slow')]:
            a = await ev(js); await pg.click(f'#dlg .st-row[data-k={k}] .st-main'); await pg.wait_for_timeout(150)
            if await ev(js) == a or await persisted(k) != await ev(js): err(f'tapping {k} did not change and save it')
        # Tab to Oyun
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(250)
        s = await look(pg, 'set-play')
        if s['chip'] != 'play': err(f'Tab did not go to Oyun: {s["chip"]}')
        async def row_all(k):
            while not await pg.query_selector(f'#dlg .st-row[data-k={k}]'):
                if not await ev("!!$('#dlg [data-act=g-bag-pg][data-v=\"1\"]:not([disabled])')"): return False
                await pg.click('#dlg [data-act=g-bag-pg][data-v="1"]'); await pg.wait_for_timeout(200)
            return True
        for k, js in [('showEn', 'S.settings.showEn'), ('big', 'S.settings.big'), ('produce', 'produce()'), ('typeReact', 'S.settings.typeReact')]:
            await ev("DLG.page = 0; dlgRender()")
            if not await row_all(k): err(f'Oyun has no {k} row'); continue
            a = await ev(js); await pg.click(f'#dlg .st-row[data-k={k}] .st-main'); await pg.wait_for_timeout(150)
            if await ev(js) == a: err(f'tapping {k} did not change it')
        if not await ev("document.body.classList.contains('ek-big')"): err('Büyük text did not set the class')
        await ev("S.settings.big = 0; bigText(); persistSettings(); DLG.page = 0; dlgRender()"); await row_all('tier')
        t0 = await ev("tier()")
        await ev("focusEl($('#dlg .st-row[data-k=tier] .st-main'))"); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(150)
        if await ev("tier()") != min(4, t0 + 1): err(f'→ on how people talk did not step up: {t0} -> {await ev("tier()")}')
        for _ in range(6): await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(60)
        if await ev("tier()") != 4: err('tier did not clamp at the top')
        await look(pg, 'set-play-p2' if await ev("DLG.page") else 'set-play-tier')
        await row_all('tier')
        await pg.click('#dlg [data-act=g-sv-studied]'); await pg.wait_for_timeout(250)
        s = await look(pg, 'set-studied')
        if s['card'] != 'studied' or 'Kelimelerimi getir' not in s['txt'] or 'Bildiklerimi atla' not in s['txt']: err(f'studied card: {s["txt"][:200]!r}')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        if await ev("DLG.card"): err('Esc on a settings card did not go back')
        await ev("S.settings.big = 0; bigText(); persistSettings()")
        # Kayıt
        await pg.click('#dlg [data-act=g-bag-chip][data-v=save]'); await pg.wait_for_timeout(500)
        s = await look(pg, 'set-save')
        for want in ['Kaydedildi', 'Kayıt kodu', 'Kodla devam et', 'Yeni oyun', 'Bugünkü sohbet hakkın', 'Sürüm']:
            if want not in s['txt']: err(f'Kayıt lacks {want!r}')
        if '$' in s['txt'] or 'USD' in s['txt'] or 'dollar' in s['txt'].lower(): err('the talk allowance shows money')
        if await ev("document.querySelectorAll('#dlg .st-tea svg').length") != 4: err('talk allowance meter is not four glasses')
        await pg.evaluate("localStorage.setItem('m.cred', '0')"); await ev("CRED = null; dlgRender()"); await pg.wait_for_timeout(400)
        s = await look(pg, 'set-save-empty')
        if 'Bugünlük bitti' not in s['txt']: err('an empty allowance is not said in plain words')
        await pg.evaluate("localStorage.removeItem('m.cred')")
        # the save code: first time, already have one, rotate
        await pg.click('#dlg [data-act=g-sv-code]'); await pg.wait_for_timeout(400)
        s = await look(pg, 'set-code')
        if s['card'] != 'code' or 'kemo-tusa-bira-' not in s['txt'].replace('\n', '') or 'another device' not in s['txt']: err(f'save code card: {s["txt"][:200]!r}')
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        await pg.click('#dlg [data-act=g-sv-copy]'); await pg.wait_for_timeout(300)
        clip = await pg.evaluate("navigator.clipboard.readText().catch(() => '')")
        if clip and clip != GOOD: err(f'copied {clip!r}')
        await pg.click('#dlg .bg-foot .btn.co'); await pg.wait_for_timeout(250)
        await pg.click('#dlg [data-act=g-sv-code]'); await pg.wait_for_timeout(400)
        s = await look(pg, 'set-have')
        if s['card'] != 'have' or 'Kodun var' not in s['txt']: err(f'second tap should say you have a code: {s["card"]}')
        await pg.click('#dlg [data-act=g-sv-rotate]'); await pg.wait_for_timeout(250)
        s = await look(pg, 'set-rotate')
        if s['card'] != 'rotate' or 'other devices sign out' not in s['txt']: err('rotate confirm card')
        await pg.click('#dlg [data-act=g-sv-rotate-go]'); await pg.wait_for_timeout(400)
        s = await look(pg, 'set-rotated', False)
        if s['card'] != 'code' or 'bada-bede-bidi-' not in s['txt'].replace('\n', ''): err('rotate did not show the new code')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        # restore in the bag
        await pg.click('#dlg [data-act=g-sv-restore]'); await pg.wait_for_timeout(300)
        s = await look(pg, 'set-restore')
        if s['card'] != 'restore' or not await pg.query_selector('#svCode'): err('bag restore card')
        await pg.fill('#svCode', 'kemo tusa'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        s = await look(pg, 'set-restore-err')
        if 'six short words' not in s['txt']: err(f'bag restore: format error not shown: {s["txt"][-200:]!r}')
        await pg.fill('#svCode', OTHER); await pg.click('#dlg [data-act=g-sv-restore-go]'); await pg.wait_for_timeout(300)
        if 'tanınmadı' not in await ev("$('#dlg').innerText"): err('bag restore: unknown code not shown')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        if await ev("DLG && DLG.card && DLG.card.t") == 'restore': err('Esc did not leave the bag restore card')
        # Bize yaz returns to the bag
        await ev("window.EK_PROXY = '/api/sample'; DLG.card = null; dlgRender()"); await pg.wait_for_timeout(200)
        await pg.click('#dlg [data-act=g-sv-fb]'); await pg.wait_for_timeout(300)
        if await ev("DLG.kind") != 'fb': err('Bize yaz did not open the feedback card')
        await pg.click('#dlg [data-act=g-close]'); await pg.wait_for_timeout(300)
        if await ev("DLG && DLG.kind + ':' + DLG.pocket + ':' + DLG.chip") != 'bag:settings:save': err(f'× on feedback did not return to Kayıt: {await ev("DLG && DLG.kind")}')
        await pg.click('#dlg [data-act=g-sv-fb]'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150)  # the first Esc leaves the text box
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        if await ev("DLG && DLG.kind + ':' + DLG.pocket") != 'bag:settings': err('Esc on feedback did not return to the bag')
        await ev("window.EK_PROXY = undefined")
        # five taps on the build line open the storybook
        for _ in range(5): await pg.click('#dlg [data-act=g-sv-build]'); await pg.wait_for_timeout(60)
        await pg.wait_for_timeout(300)
        if not await ev("!!(W && W.sbk)"): err('five taps on the build line did not open the storybook')
        # storybook: every new state renders and fits
        if full:
            idx = json.loads(await ev("JSON.stringify(SBK.map((s, i) => [i, s[0]]).filter(([i, n]) => /^(Settings|Save code|Restore|New game|Save prompt|Title) ·/.test(n)))"))
            if len(idx) < 20: err(f'storybook states missing: {[n for i, n in idx]}')
            for i, n in idx:
                await ev(f"sbkShow({i})"); await pg.wait_for_timeout(250)
                nm = 'sbk-' + n.lower().replace(' · ', '-').replace(' ', '-').replace(',', '').replace('(', '').replace(')', '')
                s = await look(pg, nm)
                if n.startswith('Title') and not s['title']: err(f'storybook {n}: no title shown')
                if not n.startswith('Title') and s['title']: err(f'storybook {n}: a title overlay was left behind')
            await ev("closeStorybook()")
        # New game from the bag: confirm, then a fresh game
        await ev("bagOpen('settings', 'save')"); await pg.wait_for_timeout(300)
        await pg.click('#dlg [data-act=g-sv-new]'); await pg.wait_for_timeout(400)
        s = await look(pg, 'set-newgame')
        if s['card'] != 'new' or 'Sil ve baştan başla' not in s['txt'] or 'Vazgeç' not in s['txt']: err(f'bag new-game card: {s["txt"][:200]!r}')
        await pg.click('#dlg .bg-foot .btn.co'); await pg.wait_for_timeout(200)
        if await ev("DLG.card") or not await ev("game().intro"): err('Vazgeç did not keep the game')
        await pg.click('#dlg [data-act=g-sv-new]'); await pg.wait_for_timeout(300)
        await pg.click('#dlg [data-act=g-sv-erase]'); await pg.wait_for_timeout(1300)
        st = json.loads(await ev("JSON.stringify({ intro: !!game().intro, words: Object.keys(game().words || {}).length, dlg: DLG && DLG.kind, sfx: S.settings.sfx, music: S.settings.music })"))
        if st['intro'] or st['words'] or st['dlg'] != 'intro': err(f'bag New game did not start over: {st}')
        errs.extend(f'{tag} ' + e for e in pg.errs); await ctx.close()

    if sec(4):
        # ======== 4. "Save your progress?" once, after the first quest ========
        ctx, pg = await newpage(b, w, h)
        ev = lambda s: pg.evaluate(E(s))
        await ev("closeDlg(); W.noWander = 1; const g = game(); g.intro = 1; g.gender = 'f'; g.start = 'new'; g.career = 'ent'; g.seen = { pouch: 1, tame: 1, nhouse: 1 }; g.nhouse = 1; g.tips = { move: 1, grass: 1, sparkle: 1, talk: 1, catch: 1, menu: 1, pouch: 1 }; persistGame(); 'ok'")
        await pg.wait_for_timeout(5500)
        if await ev("DLG && DLG.kind") == 'savenudge': err('the save prompt came before any quest was done')
        await ev("game().q.q1 = 'done'; persistGame()"); await pg.wait_for_timeout(5500)
        s = await look(pg, 'nudge')
        if s['kind'] != 'savenudge' or 'Use this code on another device to keep playing' not in s['txt']: err(f'the save prompt did not appear after the first quest: {s["kind"]}')
        await pg.click('#dlg [data-act=g-svn-code]'); await pg.wait_for_timeout(400)
        s = await look(pg, 'nudge-code')
        if 'kemo-tusa-bira-' not in s['txt'].replace('\n', ''): err('the save prompt did not show the code')
        await pg.click('#dlg .btn.co'); await pg.wait_for_timeout(300)
        if await ev("DLG && DLG.kind"): err('Tamam did not close the save prompt')
        await pg.wait_for_timeout(5500)
        if await ev("DLG && DLG.kind") == 'savenudge': err('the save prompt came back')
        # a player who already has a code is never asked; "Later" never comes back
        await ev("game().saveAsk = 0; persistGame()"); await pg.wait_for_timeout(5500)
        if await ev("DLG && DLG.kind") == 'savenudge' or not await ev("game().saveAsk"): err('asked a player who already has a code: ' + await ev("JSON.stringify([DLG && DLG.kind, game().saveAsk, SVQUIET, SVASKING, VIEW, !!$('#title'), document.hidden])") + await pg.evaluate("localStorage.getItem('m.log')"))
        errs.extend(f'{tag} ' + e for e in pg.errs); await ctx.close()

    if sec(5):
        # ======== 5. no window.ekAccount (claude.ai artifact / file://) ========
        ctx, pg = await newpage(b, w, h, acct=False)
        ev = lambda s: pg.evaluate(E(s))
        await ev(RETURNING); await pg.wait_for_timeout(300)
        await pg.goto('file://' + PAGE + '?title'); await pg.wait_for_timeout(1300)
        s = await look(pg, 'title-back-local')
        if 'code' in (s['title'] or '').lower() or 'New game' not in (s['title'] or '') or 'Devam et' not in (s['title'] or ''): err(f'title without accounts: {s["title"]!r}')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
        if await ev("!!$('#title')") or not await ev("TITLE_DONE"): err('Enter did not continue')
        await ev("W.noWander = 1; gameAct('g-settings', document.body); bagOpen('settings', 'save')"); await pg.wait_for_timeout(400)
        s = await look(pg, 'set-save-local')
        if 'Kayıt kodu' in s['txt'] or 'Kodla devam et' in s['txt'] or 'sohbet hakkın' in s['txt']: err('code features shown without an account')
        if 'Yedek' not in s['txt'] or 'bu cihazda' not in s['txt']: err(f'no-account Kayıt page: {s["txt"][:200]!r}')
        await pg.click('#dlg [data-act=g-sv-backup]'); await pg.wait_for_timeout(250)
        s = await look(pg, 'set-backup')
        if s['card'] != 'backup' or not await pg.query_selector('#svBak'): err('backup card')
        await pg.fill('#svBak', 'not a backup'); await pg.click('#dlg [data-act=g-sv-bakload]'); await pg.wait_for_timeout(200)
        if await ev("DLG.card && DLG.card.t") != 'backup': err('a bad backup should keep the card open')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.click('#dlg [data-act=g-sv-new]'); await pg.wait_for_timeout(300)
        s = await look(pg, 'set-newgame-local')
        if 'Everything on this device is erased' not in s['txt'] or 'save code' in s['txt'].lower(): err(f'local new-game copy: {s["txt"][:200]!r}')
        await ev("closeDlg(); game().q.q5 = 'done'; persistGame()"); await pg.wait_for_timeout(5000)
        if await ev("DLG && DLG.kind") == 'savenudge': err('save prompt without an account')
        errs.extend(f'{tag} ' + e for e in pg.errs); await ctx.close()


async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        try:
            await run(b, 390, 844, 'phone', errs, True)
            await run(b, 1280, 800, 'desk', errs, True)
            if len(sys.argv) < 2: await run(b, 360, 640, 'small', errs, False)
        except Exception as e:
            errs.append('CRASH ' + str(e).split('\n')[0]); print('ERRORS', errs); raise
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
