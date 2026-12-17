"""The return loop: a morning card on day 2 (not day 1), restless words don't block catching, quest/encounter/import
words never overflow the pouch, Duolingo meanings get cleaned, the out-of-credits message (wording, local time, buttons,
offline reply ideas), training rounds stay at 8 with misses carried over, the muhtar's friendship gate, the cat's
Turkish-first lines, the walk tip, and the objective pill in the first seconds of a session."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
# day offset from localStorage, so a reload can jump to tomorrow with the same save
SHIFT = r"""(() => { const off = +(localStorage.getItem('__off') || 0) * 864e5; if (!off) return; const _D = Date;
  class D2 extends _D { constructor(...a) { if (!a.length) super(_D.now() + off); else super(...a); } static now() { return _D.now() + off; } }
  window.Date = D2; })();"""
MOCK42 = MOCK + r"""
(() => { const use = window.claude.use;
  window.claude.use = async n => { const f = await use(n); if (n !== 'sample' || !f) return f;
    const g = async (p, o) => { const m = window.__MODE;
      if (m === 'credits') throw { code: 'rate_limited', credits: true };
      if (m === 'daily') throw { code: 'rate_limited', daily: true };
      return f(p, o); };
    g.json = async (p, o) => JSON.parse((await g(p, o)).text); return g; }; })();
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York')
        await ctx.add_init_script(SHIFT); await ctx.add_init_script(MOCK42)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        ev = lambda s: pg.evaluate(E(s))
        kind = lambda: ev("DLG ? DLG.kind : null")
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1500)

        # ---- day 1: letter, meet Ayşe. No morning card on the very first session.
        for i in range(4):
            if await kind() == 'intro': await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
        await pg.wait_for_timeout(600)
        if await kind() == 'morning': errs.append('morning card on the first session')
        await ev("openNpc(NPC.ayse)"); await pg.wait_for_timeout(400)
        assert await pg.evaluate(E("DLG && DLG.hello && DLG.hello.stage")) == 'who', 'Ayşe asks who you are in the conversation (no meet card)'; await pg.evaluate(E("game().gender='f'; setStart('some'); persistGame()")); await pg.wait_for_timeout(500)
        await ev("closeDlg(); const g=game(); g.career='ent'; g.name='Eli'; g.pouch=5; g.tips={grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; W.noWander=1; persistGame(); addXP(5)")
        # five words caught and calmed once: tomorrow they're restless
        await ev("['su','kum','çam','domates','zeytin'].forEach(w => { catchWord(w,'spot'); record('z:'+w, zUnit('z:'+w), 'good'); }); persistGame(); saveLocal()")
        print('day1', await ev("JSON.stringify({last: game().lastDay, pouch: pouchWords().length, restless: restlessWords().length})"))

        # walk tip: once you've walked it never comes back
        await ev("closeDlg(); $('#tip').hidden = true; TIPQ = []; delete game().tips.move")
        await pg.keyboard.down('d'); await pg.wait_for_timeout(500); await pg.keyboard.up('d'); await pg.wait_for_timeout(400)
        if not await ev("!!game().tips.move"): errs.append('walking did not retire the walk tip')
        await ev("tip('move')"); await pg.wait_for_timeout(200)
        if await ev("!$('#tip').hidden && $('#tip').dataset.id === 'move'"): errs.append('walk tip shown after walking')
        await ev("persistGame(); saveLocal()"); await pg.wait_for_timeout(300)

        # ---- day 2: reload with the same save
        await ev("localStorage.setItem('__off', '1')")
        await pg.reload(); await pg.wait_for_timeout(2200)
        txt = await ev("($('#dlg')||{}).innerText || ''")
        print('day2', await kind(), '|', txt.replace('\n', ' | '))
        if await kind() != 'morning': errs.append('no morning card on day 2: ' + str(await kind()))
        if 'Günaydın' not in txt or 'huzursuz' not in txt or 'Ayşe' not in txt: errs.append('morning card content: ' + txt)
        await pg.screenshot(path='shots/l42-morning.png')
        await pg.set_viewport_size({'width': 1280, 'height': 800}); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/l42-morning-desk.png')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(200)
        await pg.click('[data-act=g-morn]'); await pg.wait_for_timeout(1200)
        if await kind() == 'morning': errs.append('Devam did not close the morning card')
        if not await ev("!$('#gq').hidden"): errs.append('objective pill not shown at session start')
        await pg.screenshot(path='shots/l42-pill.png')
        await ev("SESSW = 21; hud()")
        if not await ev("!$('#gq').hidden && $('#gq').classList.contains('compact')"): errs.append('no compact quest button after 20s')
        # only once a day
        await pg.reload(); await pg.wait_for_timeout(2000)
        if await kind() == 'morning': errs.append('morning card twice on one day')
        await ev("closeDlg(); W.noWander=1; $('#tip').hidden = true")

        # ---- restless words don't block catching
        st = json.loads(await ev("JSON.stringify({restless: restlessWords().length, pouch: pouchWords().length, full: pouchFull(), cap: pouchCap()})")); print('pouch', st)
        if st['restless'] != 5 or st['pouch'] != 0 or st['full']: errs.append('restless words fill the pouch ' + str(st))
        await ev("closeDlg(); startWild(WDX['çiçek'], 'spot')"); await pg.wait_for_timeout(300)
        if await ev("DLG.phase") != 'ask': errs.append('restless words blocked a catch: ' + str(await ev("DLG.phase")))
        await ev("closeDlg()")
        # ---- quest, encounter and story words go in calm, never past the cap
        await ev("['çiçek','ışık','deniz','bayrak','yakamoz'].forEach(w => catchWord(w,'spot'))")
        await ev("catchWord('şirket','q4'); catchWord('fırın','enc'); catchWord('kedi','cat'); catchWord('hasret','story')")
        st = json.loads(await ev("JSON.stringify({pouch: pouchWords().length, cap: pouchCap(), gifts: ['şirket','fırın','kedi','hasret'].map(w => mood(w).s)})")); print('gifts', st)
        if st['pouch'] > st['cap'] or any(s < 1 for s in st['gifts']): errs.append('gift words overflow the pouch ' + str(st))
        await ev("startWild(WDX['kum'] && WDX['gönül'], 'spot')"); await pg.wait_for_timeout(200)
        if await ev("DLG && DLG.phase") != 'full': errs.append('a truly full pouch no longer says so')
        await pg.screenshot(path='shots/l42-full.png'); await ev("closeDlg()")
        # ---- imported words: not wild, "Zaten biliyorsun!"
        await ev("S.cards['d:' + hash('martı')] = { id: 'd:' + hash('martı'), rule: 'word', ivl: 9, reps: 1, lapses: 0, due: Date.now() + 9e8, d: { kind: 'sent', tr: 'martı', en: 'seagull' } }")
        if await ev("GPOOL.liman.filter(w => !caught(w) && !knownImported(w)).includes('martı')"): errs.append('imported word still in the grass pool')
        await ev("startWild(WDX['martı'], 'grass')"); await pg.wait_for_timeout(300)
        t = await ev("$('#dlg').innerText"); print('known', t.replace('\n', ' | '))
        if 'Zaten biliyorsun' not in t or await ev("mood('martı').s") < 1: errs.append('imported word caught as wild')
        await pg.screenshot(path='shots/l42-known.png'); await ev("closeDlg()")
        clean = json.loads(await ev("JSON.stringify(parseList(\"bebek, doll's, folks', houses\\naday, (the/a) candidate\\nev — house, houses\\nvar\\t(is/are) there is\").map(w => w.en))")); print('clean', clean)
        if clean != ['houses', 'candidate', 'house', 'there is']: errs.append('Duolingo meanings not cleaned ' + str(clean))

        # ---- out of credits: wording in local time, no "send it again", muted, two buttons
        when = await ev("JSON.stringify(aiBackAt())"); print('back at', when)
        # New York: the reset (UTC midnight) is 19:00 local, this evening before 7 PM and tomorrow after it
        exp = ('Bu akşam 19:00’da yenilenir.', 'back this evening at 7 PM') if await ev("new Date().getHours() < 19") else ('Yarın 19:00’da yenilenir.', 'back tomorrow at 7 PM')
        if exp[0] not in when or exp[1][5:] not in when: errs.append('reset time wording ' + when)
        out = await ev("const c0 = CURMAP; CURMAP = 'liman'; const r = claudeErr({code:'rate_limited', daily:true}); CURMAP = c0; r")
        if not out.startswith('Herkes dinleniyor.') or 'village' in out: errs.append('outside the village: ' + out)
        await ev("game().q.q1 = undefined; closeDlg(); openNpc(NPC.ayse)"); await pg.wait_for_timeout(400)
        if await kind() != 'quest': errs.append('ayse quest not open: ' + str(await kind()))
        await ev("window.__MODE = 'credits'")
        await pg.fill('#gIn', 'Merhaba, benim adım Eli.'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
        st = json.loads(await ev("JSON.stringify({err: DLG.err, col: getComputedStyle($('#dlg .err')).color, acts: [...document.querySelectorAll('#dlg .aiopts button')].map(b => b.dataset.act), input: !!$('#gIn')})")); print('credits', st)
        if 'Bugünlük kredin bitti. ' + exp[0] not in st['err'] or 'Send it again' in st['err'] or exp[1] not in st['err']: errs.append('credits wording ' + st['err'])
        if st['col'] in ('rgb(200, 68, 44)', 'rgb(200, 53, 42)'): errs.append('credits message is red')
        if st['acts'] != ['g-offtrain', 'g-offideas']: errs.append('credits buttons ' + str(st['acts']))
        await pg.screenshot(path='shots/l42-credits.png')
        await pg.set_viewport_size({'width': 1280, 'height': 800}); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/l42-credits-desk.png')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(200)
        await pg.click('[data-act=g-offideas]'); await pg.wait_for_timeout(400)
        st = json.loads(await ev("JSON.stringify({chips: document.querySelectorAll('#dlg .chs .ch').length, input: !!$('#gIn'), err: DLG.err})")); print('ideas', st)
        if not st['chips'] or st['input']: errs.append('reply ideas path not shown ' + str(st))
        await pg.screenshot(path='shots/l42-ideas.png')
        # Ayşe's first talk offline: the "Benim adım ___." fill-in finishes it without the AI
        await pg.click('#dlg [data-act=g-hfill]'); await pg.fill('#hName', 'Eli'); await pg.click('[data-act=g-hsay]'); await pg.wait_for_timeout(1200)
        print('offline win', await kind(), await ev("game().q.q1"))
        if await ev("game().q.q1") != 'done': errs.append('offline reply ideas did not finish the quest')
        await ev("window.__MODE = ''; AIREST = 0; closeDlg()")

        # ---- training: 8 cards, misses carried over, first look is pick, friendly ending
        await ev("closeDlg(); trainStart()"); await pg.wait_for_timeout(300)
        n = await ev("DLG.ids.length")
        modes = []
        for i in range(20):
            ph = await ev("DLG && DLG.kind === 'train' && DLG.phase")
            if ph == 'done' or not ph: break
            modes.append(await ev("DLG.mode + ':' + goodReviews(DLG.id)"))
            await ev("trainAnswer(null, true)"); await ev("trainNext()")
        t = await ev("$('#dlg').innerText"); print('train', n, modes, '|', t.replace('\n', ' | '))
        if n > 8 or await ev("DLG.ids.length") > 8: errs.append('training round grew past 8')
        if any(m.startswith(('type', 'hear')) and m.endswith(':0') for m in modes): errs.append('typed recall on a first review ' + str(modes))
        if 'Bugünlük tamam' not in t or ' of 8' in t: errs.append('training ending: ' + t)
        await pg.screenshot(path='shots/l42-train.png')
        carry = await ev("JSON.stringify(game().trCarry)")
        await ev("trainStart()"); await pg.wait_for_timeout(200)
        if not await ev(f"{carry}.every(id => DLG.ids.includes(id))"): errs.append('misses not carried to the next round')
        await ev("closeDlg()")

        # ---- the muhtar: friends or calm words, gently
        await ev("const g = game(); ['q1','q2','q2b','q3','q4','qc_ent','q5','q6'].forEach(k => g.q[k] = 'done'); g.xp = Math.max(g.xp, 500); g.rel = {}; g.seen = Object.assign(g.seen || {}, {pouch: 1, tame: 1}); Object.values(game().words).forEach(w => w.gift = 1); persistGame(); closeDlg(); hud()")
        st = json.loads(await ev("JSON.stringify({s: questState(QMAP.q7), o: objective().text, npc: objective().npc, calm: calmCount()})")); print('gate', st)
        if st['s'] != 'gated': errs.append('muhtar not gated without friends ' + str(st))
        await ev("openNpc(NPC.muhtar)"); await pg.wait_for_timeout(400)
        t = await ev("$('#dlg').innerText"); print('gate card', t.replace('\n', ' | '))
        if ((await ev("GATE_VOUCH.q7 ? GATE_VOUCH.q7.line[0].slice(0, 20) : 'tanımıyor'")) not in t) or '0/2' not in t: errs.append('gate card ' + t)  # the vouching line (or the old muhtar line without one) + progress
        await pg.screenshot(path='shots/l42-gate.png')
        await pg.set_viewport_size({'width': 1280, 'height': 800}); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/l42-gate-desk.png')
        await pg.set_viewport_size({'width': 390, 'height': 844})
        await ev("closeDlg(); rel('ayse').p = 4; rel('mehmet').p = 5"); await pg.wait_for_timeout(400)
        await ev("openNpc(NPC.muhtar)"); await pg.wait_for_timeout(400)
        if await kind() != 'bossintro': errs.append('two friends did not open the muhtar: ' + str(await kind()))
        await ev("closeDlg(); game().rel = {}")
        if await ev("questState(QMAP.q7)") != 'gated': errs.append('gate did not close again')
        await ev("Object.keys(game().words).slice(0, 6).forEach(w => { const c = S.cards['z:' + w]; c.reps = 3; c.ivl = Math.max(c.ivl, 1); })")
        if await ev("questState(QMAP.q7)") != 'open': errs.append('6 calm words did not open the muhtar')

        # ---- the cat: Turkish first, and where she'll be tomorrow
        await ev("closeDlg(); game().cat = 0; game().catDay = dkey(); openNpc(CATNPC)"); await pg.wait_for_timeout(400)
        t = await ev("$('#dlg').innerText"); print('cat', t.replace('\n', ' | '))
        if not t.split('\n')[1:2] or 'Uyuyor. Yarın gel.' not in t or 'Tomorrow she’ll be near' not in t: errs.append('cat lines ' + t)
        await pg.screenshot(path='shots/l42-cat.png'); await ev("closeDlg()")
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
