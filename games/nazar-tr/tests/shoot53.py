"""Playtest fixes (fix/onboarding-import): the regressions for each finding.
1. a typed line that happens to equal a chip is your own words (score 2, "Kendi kelimenle söyledin!"); only a TAPPED chip
   counts as copied (score 1, the "İlk adım" end card);
2. the objective pill comes back for ~20 s when the objective changes and on a tap on the HUD; stale queued tips are
   dropped and never more than one shows;
4. a word you've never caught is always met with the "Bak!" card (see, hear, pick from two), at any level; typed recall
   only for words you've caught;
5. q8 is Erol's favor ("Çantamı Limanlı’ya götürür müsün?"); "Tabii, götürürüm!" wins it; the Chapter 1 card shows once,
   after q8 (not after q7), Turkish first, and says walk the coast road; Erol's lines on the road and in Limanlı agree;
6. Kelimelerim opens on "Hepsi" when a word is restless, and the HUD chip, the morning card and the bag agree;
7. a fluent first line sets the level and Ayşe still offers the word-list import ("Kelime listen var mı?" Var / Yok);
   the import result says what's next in plain words ("Sıradaki: geçmişi anlatmak"), no rule jargon;
8. with "Words come back every day" on, a grass meeting can be a restless word while new words are left;
3. vowel harmony: the question particle is built from the word (E.mI): Londra’dan mı, Su mu; the repo-wide harmony check is clean.
Screenshots (390x844): shots/pt-*.png."""
import os, sys, asyncio, json, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
from playwright.async_api import async_playwright  # noqa: E402

# Ayşe's first-talk judge and the import placement, scripted (as in shoot45)
AI = r"""
(() => {
  const base = window.claude.use;
  window.claude = { use: async n => {
    const f = await base(n); if (n !== 'sample' || !f) return f;
    const g = async (p, o) => {
      let r = null;
      if (p.includes('very first conversation')) { const last = p.split('Learner: ').pop().split('\n')[0]; r = Object.assign({ name: '', from: '', english: false, level: '', score: 2, reply: { tr: '', en: '' }, fix: null, praise: '', options: [] }, (window.__HELLO || {})[last] || {}); }
      else if (p.includes('Estimate their level')) r = { level: 'B1', summary: 'They know everyday words.', weak_rules: ['past'], meanings: [] };
      if (!r) return f(p, o);
      const text = JSON.stringify(r); if (o && o.onText) o.onText({ text, delta: text }); return { text, truncated: false };
    };
    g.json = async (p, o) => JSON.parse((await g(p, o)).text);
    return g;
  } };
})();
"""
TIPS = {'move': 1, 'grass': 1, 'sparkle': 1, 'talk': 1, 'catch': 1, 'menu': 1, 'pouch': 1, 'restless': 1, 'energy': 1, 'first': 1}
BASE = ("closeDlg(); const g = game(); g.intro = 1; g.gender = 'f'; g.name = 'Ada'; g.hiName = 1; g.hiDone = 1; g.career = 'chef'; g.pouch = 8; "
        "g.seen = {pouch: 1, tame: 1, selim: 1, nhouse: 1}; g.tips = %s; g.mornDay = dkey(); g.lastDay = dkey(); W.noWander = 1; " % json.dumps(TIPS))


async def main():
    make_page(); fails = []

    def check(ok, what):
        print(('ok   ' if ok else 'FAIL ') + what)
        if not ok: fails.append(what)

    # ---- 3. the harmony check, in-process: the repo is clean, and it would catch the old lines
    spec = importlib.util.spec_from_file_location('harmony', os.path.join(ROOT, 'engine', 'tests', 'harmony_check.py'))
    H = importlib.util.module_from_spec(spec); sys.argv = ['harmony']; spec.loader.exec_module(H)
    check(H.check(os.environ.get('EK_GAME') or H.default_game()) == [], 'harmony check: no particle disagrees with its word')
    bad = [t for t in ['Londra’dan mi geldin?', 'Su mi?', 'Köy mu?'] if any(H.PART[H.last_vowel(m.group(1))] != m.group(2)[1] for m in H.PAT.finditer(t))]
    check(len(bad) == 3 and bool(H.VAR.search('`${abl} mi geldin?`')), f'harmony check flags the old lines: {bad}')

    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        errs = []

        async def page(w=390, h=844):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 600 else 1)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.add_init_script(MOCK12); await pg.add_init_script(AI)
            await pg.goto('file://' + PAGE); await pg.wait_for_timeout(1100)
            return ctx, pg

        ctx, pg = await page()
        ev = lambda s: pg.evaluate(E(s))
        me = lambda: ev("JSON.stringify(DLG.msgs.filter(m => m.who === 'me').pop())")

        # ---- 3. at runtime: the particle follows the word
        r = json.loads(await ev("JSON.stringify([E.mI('Londra’dan'), E.mI('Su'), E.mI('Peynir'), E.mI('köy'), E.mI(fromAbl('Londra'))])"))
        check(r == ['mı', 'mu', 'mi', 'mü', 'mı'], f'E.mI: Londra’dan mı, Su mu, Peynir mi, köy mü {r}')

        # ---- 1. the bakery, day one: typed "ekmek" is your own word; "su" typed gets "Su mu?"
        await ev(BASE + "g.start = 'new'; g.career = null; g.q.q1 = 'done'; g.given.q2 = 1; g.words = {ördek: {t: 1, src: 'grass'}, elma: {t: 1, src: 'grass'}, kuş: {t: 1, src: 'grass'}}; persistGame(); hud(); openNpc(NPC.mehmet)")
        await pg.wait_for_timeout(400)
        check(await ev("DLG.kind + ':' + DLG.q.id") == 'quest:q2', 'the bakery is open')
        await pg.fill('#gIn', 'su'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
        check((await ev("DLG.msgs.filter(m => m.who === 'npc').pop().tr")).startswith('Su mu?'), 'a typed "su": Mehmet says "Su mu?" (harmony)')
        await pg.fill('#gIn', 'ekmek'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
        m = json.loads(await me())
        check(await ev("DLG.kind") == 'reward' and m['score'] == 2 and not m['copied'] and 'Kendi kelimenle' in (m.get('ok') or ''), f'typed "ekmek" (a chip word): own words, score 2, warm note {m}')
        check(await ev("talkRank(DLG)") != 'echo', 'the end card is not "İlk adım" for a typed word')
        await pg.screenshot(path='shots/pt-1-typed.png')

        # ---- 1. a stage-2 quest with steps (q5): typed chip text = own words; a tapped chip = copied
        Q5 = BASE + "g.start = 'new'; ['q1','q2','q2b','q3','q4'].forEach(k => g.q[k] = 'done'); delete g.q.q5; g.given.q5 = 1; g.xp = 300; persistGame(); hud(); openNpc(NPC.huseyin)"
        await ev(Q5); await pg.wait_for_timeout(400)
        check(await ev("DLG.kind + ':' + DLG.q.id + ':' + !!DLG.beg") == 'quest:q5:true', 'Hüseyin: q5 with word steps')
        await pg.fill('#gIn', 'şarj aleti'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
        m = json.loads(await me())
        check(m['score'] == 2 and not m['copied'], f'typed "şarj aleti" (same as a chip): score 2, not copied {m}')
        if await ev("!!$('#dlg [data-act=g-rnext]')"): await pg.click('#dlg [data-act=g-rnext]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/pt-1-reward.png')
        rw = await ev("$('#dlg .qd-r') ? $('#dlg .qd-r').textContent : ''")
        check('+2 kelime: telefon (phone), kolonya (lemon cologne offered to guests)' in rw, f'reward chip reads "+2 kelime: telefon (phone), kolonya (…)": {rw!r}')
        await ev(Q5); await pg.wait_for_timeout(400)
        await pg.click('#dlg [data-act=g-sugg]:has-text("şarj aleti")'); await pg.wait_for_timeout(800)
        m = json.loads(await me())
        check(m['score'] == 1 and m['copied'], f'tapped chip "şarj aleti": copied, score 1 {m}')
        check(await ev("talkRank(DLG)") == 'echo', 'only tapped lines: the end card is "İlk adım"')
        # the career chip gloss is real words
        await ev(BASE + "g.start = 'new'; ['q1','q2','q2b','q3'].forEach(k => g.q[k] = 'done'); delete g.q.q4; g.given.q4 = 1; persistGame(); openNpc(NPC.ali)"); await pg.wait_for_timeout(400)
        chips = await ev("DLG.opts.map(o => o.tr + '=' + o.en).join(' | ')")
        check('Aşçıyım.=I’m a cook.' in chips, f'Ali: the career chip says "I’m a cook." {chips}')

        # ---- 2. the objective pill: back on a change, and on a tap of the HUD
        await ev(BASE + "g.start = 'some'; ['q1','q2','q2b','q3','q4','q5','q6'].forEach(k => g.q[k] = 'done'); delete g.q.q7; delete g.q.q8; persistGame(); closeDlg(); SESSW = 40; PILL0 = 0; PILLK = null; hud(); hud()")
        check(await ev("!$('#gq').hidden && $('#gq').classList.contains('compact')"), 'past the first 20 s: a compact quest button stays available')
        await ev("game().q.q7 = 'done'; persistGame(); hud()")
        check(await ev("!$('#gq').hidden && !$('#gq').classList.contains('compact')"), 'the objective changed (q7 done, Erol next): the pill shows again')
        await pg.screenshot(path='shots/pt-2-pill.png')
        await ev("SESSW += 21; hud()")
        check(await ev("!$('#gq').hidden && $('#gq').classList.contains('compact')"), '…and shrinks after ~20 s')
        await pg.click('#hud .hcol'); await pg.wait_for_timeout(200)
        check(await ev("!$('#gq').hidden && !$('#gq').classList.contains('compact')"), 'a tap on the HUD shows it again')
        # stale tips are dropped; one at a time
        await ev("closeDlg(); $('#tip').hidden = true; TIPQ = []; const g = game(); g.tips = {move: 1}; g.q.q2 = 'done'; g.en = 6; persistGame(); ['first', 'grass', 'pouch', 'energy', 'restless'].forEach(tip)"); await pg.wait_for_timeout(300)
        check(await ev("$('#tip').hidden && !TIPQ.length"), f'stale tips (bakery done, words caught, energy full, nothing restless) never show: {await ev("TIPQ.join()")}')
        await ev("['talk', 'menu'].forEach(tip)"); await pg.wait_for_timeout(200)
        check(await ev("!$('#tip').hidden && $('#tip').dataset.id === 'talk' && document.querySelectorAll('#tip button').length === 1"), 'live tips: one shows')
        await ev("tipOk()"); await pg.wait_for_timeout(600)
        check(await ev("$('#tip').hidden"), 'the next tip waits a breath, never stacks')
        await ev("$('#tip').hidden = true; TIPQ = []")

        # ---- 4. an uncaught word at a high level: "Bak!" first; a caught one: typed recall
        await ev(BASE + "g.start = 'lots'; g.xp = 4000; g.words = {ördek: {t: 1, src: 'grass'}, elma: {t: 1, src: 'grass'}, kuş: {t: 1, src: 'grass'}, ev: {t: 1, src: 'q1'}}; g.seenW = {yumurta: 1}; persistGame(); hud(); startWild(WDX.yumurta, 'grass')")
        await pg.wait_for_timeout(300)
        check(await ev("!!$('#dlg [data-act=g-wremember],#dlg [data-act=g-wsay]') && !$('#gWi')") and 'Bak!' in await ev("$('#dlg').textContent"), 'never-caught "yumurta" (seen before, level lots): the Bak! card, no typing')
        await pg.screenshot(path='shots/pt-4-bak.png')
        await ev("closeDlg(); startWild(WDX.ev, 'review')"); await pg.wait_for_timeout(300)
        check(await ev("!!$('#gWi')"), 'a caught word coming back: typed recall')
        await ev("closeDlg()")

        # ---- 5. q8: Erol's favor; the Chapter 1 card once, after q8
        q = json.loads(await ev("JSON.stringify([QMAP.q8.open[0], QMAP.q8.stage, isFinale(QMAP.q7), isFinale(QMAP.q8), QMAP.q8.goal])"))
        check('Çantamı Limanlı’ya götürür müsün' in q[0] and q[1] == 3 and not q[2] and q[3] and 'ticket' not in q[4].lower(), f'q8 is the bag favor, stage 3; the card is q8’s only {q}')
        await ev(BASE + "g.start = 'new'; ['q1','q2','q2b','q3','q4','q5','q6','q7'].forEach(k => g.q[k] = 'done'); delete g.q.q8; g.given.q8 = 1; g.xp = 900; g.walked = 0; persistGame(); hud(); openNpc(NPC.erol)")
        await pg.wait_for_timeout(400)
        check(await ev("DLG.kind + ':' + DLG.q.id") == 'quest:q8', 'Erol: q8 is open')
        await pg.screenshot(path='shots/pt-5-q8.png')
        await pg.fill('#gIn', 'Tabii, götürürüm!'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
        check(await ev("DLG.kind") == 'reward' and await ev("game().q.q8") == 'done', '"Tabii, götürürüm!" wins q8')
        for _ in range(3):
            if await ev("!!$('#dlg [data-act=g-chapter]')"): break
            await ev("const b = $('#dlg [data-act=g-rnext], #dlg [data-act=g-idiom]'); b && b.click()"); await pg.wait_for_timeout(300)
        check(await ev("!!$('#dlg [data-act=g-chapter]')"), 'q8 reward → the chapter card')
        await pg.click('#dlg [data-act=g-chapter]'); await pg.wait_for_timeout(300)
        t = await ev("$('#dlg').textContent")
        check('1. Bölüm bitti' in t and 'Chapter 1 complete' in t and t.index('1. Bölüm bitti') < t.index('Chapter 1 complete') and 'Sahil yolu' in t and 'coast road' in t, f'Chapter 1 card: Turkish first, says walk the coast road: {t[:200]!r}')
        await pg.screenshot(path='shots/pt-5-chapter.png')
        await ev("closeDlg()")
        o = json.loads(await ev("JSON.stringify(objective())"))
        check(o.get('exit') or 'road' in json.dumps(o).lower() or 'Sahil' in o.get('text', ''), f'after q8 the objective sends you walking: {o.get("text")}')
        lines = json.loads(await ev("JSON.stringify([ROAD_TXT.erolWalk[0], ROAD_TXT.busFull[0]])"))
        check(all('Çantam sende' in x for x in lines), f'Erol on the road: you have his bag {lines}')
        await ev("game().walked = 1; game().walkOld = 0; persistGame()")
        pages = await ev("JSON.stringify(STORY.find(s => s.id === 'rwalk').pages)")
        check('Çantamı getirdin' in pages and 'Yürüdün mü' in pages, 'in Limanlı: "Yürüdün mü? Helal! … Çantamı getirdin!"')
        # q7's reward no longer shows the card
        await ev(BASE + "['q1','q2','q2b','q3','q4','q5','q6'].forEach(k => g.q[k] = 'done'); delete g.q.q7; delete g.q.q8; persistGame()")
        check(not await ev("isFinale(QMAP.q7)"), 'q7 is not a finale: the card shows once')

        # ---- 6. the bag opens on "Hepsi" when something is restless (here on the road, the words are in the village)
        await ev(BASE + "g.start = 'some'; ['q1','q2','q2b','q3'].forEach(k => g.q[k] = 'done'); g.words = {ördek: {t: 1, src: 'grass'}, elma: {t: 1, src: 'grass'}, kuş: {t: 1, src: 'grass'}, ev: {t: 1, src: 'q1'}}; "
                 "const now = Date.now(); ['ördek', 'elma'].forEach(tr => { S.cards['z:' + tr] = { id: 'z:' + tr, rule: 'word', ease: 2.5, ivl: 2, reps: 2, lapses: 0, due: now - 864e5, created: now - 9e8, t: now - 9e8, d: { kind: 'sent', tr, en: WDX[tr].en } }; }); "
                 "persistGame(); travel('road'); closeDlg(); hud()")
        await pg.wait_for_timeout(500)
        n = json.loads(await ev("JSON.stringify([restlessWords().length, +($('#hud [data-v=restless] b') || {}).textContent || 0, morningRows().filter(r => r[0] === 'words').map(r => r[1]).join()])"))
        check(n[0] == 2 and n[1] == 2 and n[2].startswith('2 '), f'HUD chip, morning row and restlessWords agree: {n}')
        await ev("bagOpen('words')"); await pg.wait_for_timeout(300)
        a = json.loads(await ev("JSON.stringify([DLG.area, $('#dlg .bg-area b').textContent, document.querySelectorAll('#dlg .bg-t.rs').length])"))
        check(a[0] == 'all' and a[1].startswith('Hepsi') and a[2] == 2, f'Kelimelerim opens on Hepsi with the 2 restless words: {a}')
        await pg.screenshot(path='shots/pt-6-bag.png')
        icon = await ev("const r = [...document.querySelectorAll('#dlg .bg-pk.on .px rect')].map(x => getComputedStyle(x).fill); JSON.stringify([...new Set(r)])")
        check(len(json.loads(icon)) >= 2, f'the active pocket icon has two colors (not a blank square): {icon}')
        # Harita: the road is walkable after q1, so it isn't "kilitli"
        await ev("game().q.q6='done'; travel('village'); closeDlg(); bagOpen('map')"); await pg.wait_for_timeout(300)
        t = await ev("$('#dlg').textContent")
        check('Sahil yolu' in t and 'Sahil yoluthe coast road · kilitli' not in t.replace(' ', '') and 'the coast road · kilitli' not in t, f'Harita: Sahil yolu is open after q1: {t[:240]!r}')
        await pg.screenshot(path='shots/pt-10-map.png')
        await ev("closeDlg()")

        # ---- 8. "Words come back every day": a grass meeting can be a restless word while new ones are left
        found = await ev("const g = game(); g.en = 6; S.settings.respawn = 1; let xy = null; for (let y = 0; y < MH && !xy; y++) for (let x = 0; x < MW; x++) if ((TER[y] || [])[x] === 'h') { xy = [x, y]; break; } "
                         "const R = Math.random; Math.random = () => 0.05; W.grassCD = 0; const ok = grassStep(xy[0], xy[1]); Math.random = R; JSON.stringify([ok, DLG && DLG.src, DLG && DLG.w.tr])")
        f = json.loads(found)
        check(f[0] and f[1] == 'review' and f[2] in ('ördek', 'elma'), f'respawn on: a restless word comes back from the grass {f}')
        await ev("closeDlg(); S.settings.respawn = 0")
        f = json.loads(await ev("let xy = null; for (let y = 0; y < MH && !xy; y++) for (let x = 0; x < MW; x++) if ((TER[y] || [])[x] === 'h') { xy = [x, y]; break; } const R = Math.random; Math.random = () => 0.05; W.grassCD = 0; const ok = grassStep(xy[0], xy[1]); Math.random = R; JSON.stringify([ok, DLG && DLG.src])"))
        check(f == [True, 'grass'], f'respawn off: a new word {f}')
        await ev("closeDlg()")

        # ---- 9. Turkish-first screens
        await ev("showTitle(() => {}, { demo: 'back' })"); await pg.wait_for_timeout(300)
        t = (await ev("$('#title').innerText")).lower()
        check('devam et' in t and t.index('devam et') < t.index('continue') and t.index('kodum var') < t.index('restore with a code') and t.index('yeni oyun') < t.index('new game'), f'title: Turkish first {t!r}')
        await pg.screenshot(path='shots/pt-9-title.png')
        await ev("$('#title').remove(); DLG = { kind: 'career', n: NPC.ali }; dlgRender()"); await pg.wait_for_timeout(300)
        t = await ev("$('#dlg').innerText")
        check('Türkiye’de kimsin?' in t and t.index('Türkiye’de kimsin?') < t.index('Who are you in Turkey?'), f'career card: Turkish first {t[:120]!r}')
        await pg.screenshot(path='shots/pt-9-career.png')
        await ev("closeDlg(); DLG = { kind: 'note', t: ROAD_TXT.notYet[0], tx: ROAD_TXT.notYet[1], tr: ROAD_TXT.notYet[2] }; dlgRender()"); await pg.wait_for_timeout(200)
        t = await ev("$('#dlg').innerText")
        check(t.index('Limanlı hemen ileride') < t.index('Limanlı is just ahead'), 'the Limanlı "not yet" note: Turkish first')
        await pg.screenshot(path='shots/pt-9-notyet.png')
        await ctx.close()

        # ---- 7. a fluent first line: the level is set, and Ayşe still offers the import
        ctx, pg = await page()
        ev = lambda s: pg.evaluate(E(s))
        await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(600)
        line1 = 'Merhaba Ayşe Teyze! Ben Deniz, Londra’dan geliyorum ve uzun zamandır Türkçe öğreniyorum.'
        await ev("window.__HELLO = %s" % json.dumps({line1: {'name': 'Deniz', 'from': 'Londra', 'level': 'lots', 'score': 3, 'praise': 'Natural.'}}))
        await ev("closeDlg(); game().tips = %s; persistGame(); openNpc(NPC.ayse)" % json.dumps(TIPS)); await pg.wait_for_timeout(500)
        await pg.fill('#gIn', line1); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        said = await ev("DLG.msgs.filter(m => m.who === 'npc').pop().tr")
        lv = await ev("game().start")
        check(lv == 'lots' and 'Londra’dan mı geldin?' in said, f'fluent line: level {lv}; "Londra’dan mı geldin?" {said!r}')
        await pg.click('[data-act=g-hello][data-v=f]'); await pg.wait_for_timeout(650)
        st = await ev("DLG.hello && DLG.hello.stage")
        check(st == 'implist' and 'Türkçen çok iyi! Kelime listen var mı?' in await ev("DLG.msgs.filter(m => m.who === 'npc').pop().tr"), f'Ayşe: "Türkçen çok iyi! Kelime listen var mı?" ({st})')
        check(await ev("!!$('#dlg [data-act=g-import]') && !!$('#dlg [data-act=g-hello][data-v=no]')"), 'chips: Var! (import) and Yok')
        await pg.screenshot(path='shots/pt-7-offer.png')
        await pg.click('#dlg [data-act=g-import]'); await pg.wait_for_timeout(300)
        await pg.click('#dlg [data-act=g-impsrc][data-v=list]'); await pg.wait_for_timeout(200)
        await pg.fill('#impText', 'ev — house\nkitap — book\nkapı — door\nsu — water'); await pg.click('#dlg [data-act=g-import-go]'); await pg.wait_for_timeout(1200)
        t = await ev("$('#dlg').innerText")
        check('Sıradaki: geçmişi anlatmak' in t and 'Next up: talking about the past' in t and 'Focus set' not in t and 'Two pasts' not in t, f'import result in plain words: {t[:300]!r}')
        await pg.screenshot(path='shots/pt-7-result.png')
        await pg.click('#dlg [data-act=g-impdone]'); await pg.wait_for_timeout(600)
        check(await ev("DLG && DLG.kind") == 'reward', 'back from the import: Ayşe welcomes you (q1 done)')
        await ctx.close()

        # the other path: "Yok"
        ctx, pg = await page()
        ev = lambda s: pg.evaluate(E(s))
        await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(600)
        await ev("window.__HELLO = %s" % json.dumps({line1: {'name': 'Deniz', 'from': 'Londra', 'level': 'lots', 'score': 3}}))
        await ev("closeDlg(); game().tips = %s; persistGame(); openNpc(NPC.ayse)" % json.dumps(TIPS)); await pg.wait_for_timeout(500)
        await pg.fill('#gIn', line1); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        await pg.click('[data-act=g-hello][data-v=m]'); await pg.wait_for_timeout(650)
        await pg.click('[data-act=g-hello][data-v=no]'); await pg.wait_for_timeout(650)
        check(await ev("DLG && DLG.kind") == 'reward' and not await ev("game().imported"), '"Yok": straight to the welcome')
        await ctx.close()
        await b.close()

    print('\nFAILS', fails)
    print('ERRORS', errs + fails)

asyncio.run(main())
