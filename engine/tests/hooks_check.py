"""Hooks check: the extension points in hooks.js are registered as expected, and every hook point is actually reached.

1. hooks.list() must equal HOOKS (name -> handler ids, in run order), the dialog kinds must include KINDS, the
   actions and prefixes must include ACTIONS / PREFIXES. A new registration means updating this file (and
   docs/ARCHITECTURE.md, "Extension points"). Ids are the Nazar pack's (games/nazar-tr).
2. A spy is added to every hook point (order -999, so it runs first, returns nothing and changes nothing), then small scenarios drive
   each one: HUD, dialogs, talking to people, a quest win, a typed turn, the name, the road's edges, the bus,
   look tags, painting, travel. Every hook point must be reached at least once.
3. A few registrations are checked for their effect (the road's walk objective and edge exit, the morning card,
   the bag's g-book fallback to the book, gate cards, the teach card on the road).
Run build.py first. Prints "HOOKS OK" / "HOOKS PROBLEMS n" and "ERRORS [...]"."""
import os, sys, json, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from harness import E, make_page, open_page

HOOKS = {
    'npcTurn': ['story:beg', 'opening:hello'],
    'npcTurn:after': ['story:beg'],
    'npcPrompt': ['story:npcx', 'book:canon'],
    'questWin:before': ['book:page'],
    'questWon': ['opening:q1slim', 'book:page', 'verbs:quest'],
    'objective': ['istanbul:market', 'opening:firstwords', 'goals:objective', 'book:objective', 'desk:first'],
    'nextSetup': ['book:ending', 'loop:morning'],
    'gateCard': ['book:vouch', 'loop:fgate'],
    'openNpc': ['book:moment', 'story:beg', 'verbs:rica'],
    'npcOpened': ['story:beg', 'book:vouch'],
    'hud:before': ['book:pages', 'story:fill'],
    'hud:after': ['book:endpill', 'goals:tick'],
    'heart': ['goals:heart'],
    'identity': ['story:fill'],
    'dlg:before': ['settings:bigtext', 'bag:focus', 'install:one-prompt'],
    'dlg:after': ['bag:fit'],
    'tile:exit': ['world:links'],
    'keyBlocked': ['world:edges'],
    'tile': ['road:page', 'act:tile'],
    'teach': ['road:pieces'],
    'look': ['world:posts', 'road:look'],
    'paint': ['world:paint', 'road:paint'],
    'drawSpots': ['world:gates', 'road:goats', 'act:draw', 'cat:draw'],
    'npcMenu': ['act:menu', 'world:links'],
    'npcMarker': ['act:marker'],
    'bagTiles': ['act:bag'],
    'settingsSaveRows': ['whimia:save'],
    'outLinks': ['whimia:out'],
    'titleArrive': ['whimia:arrive'],
    'titleWanted': ['whimia:title'],
    'day': ['act:day'],
    'travel:arrive': ['road:walked', 'chapter:arrive'],
    'questPrep': ['careers:q4'],
    'npcAt': ['cat:home'],
    'frame': ['cat:step'],
    'walked': ['cat:trail'],
    'poke': ['act:poke'],
    'dlg:shown': ['cat:portrait'],
}
# hook points with no handler yet (call sites for later stages): they must still be reached
EMPTY = ['morningRows', 'thing', 'wordLevel']
KINDS = ['intro', 'give', 'gate', 'react', 'enc', 'menu', 'quest', 'chat', 'reward', 'idiom', 'chapterEnd', 'cut', 'wild', 'note',
         'pmenu', 'imap', 'import', 'career', 'cat', 'catch', 'bossintro', 'boss', 'rune', 'start', 'place', 'ride', 'arrive',
         'blocked', 'bye', 'catjoin', 'train', 'desk', 'door', 'who', 'name', 'nhint', 'phr', 'morning', 'fb', 'teach',
         'book', 'moment', 'letter2', 'epi', 'bag', 'savenudge', 'fast', 'rica', 'kur']
ACTIONS = ['g-chapter', 'g-morn', 'g-offtrain', 'g-offideas', 'g-book', 'g-grammar', 'g-bkpage', 'g-bkflip', 'g-bkch', 'g-bkback', 'g-bkread',
           'g-bkend', 'g-l2', 'g-epi', 'g-epiend', 'g-mtile', 'g-mundo', 'g-msend', 'g-mtiles', 'g-mnext', 'g-hintexit', 'g-pmenu',
           'g-sozdex', 'g-phr', 'g-nazar', 'g-music', 'g-settings', 'g-svn-code', 'g-close', 'g-fast', 'g-catsay', 'g-catjoin',
           'g-tame', 'g-trials', 'g-hands', 'g-rest', 'g-chat', 'g-goal', 'g-goal-all', 'g-whimia-return',
           'g-rica-tile', 'g-rica-undo', 'g-rica-send', 'g-rica-ok', 'g-vb-card', 'g-vb-train', 'g-kur', 'g-kur-tile', 'g-kur-undo', 'g-kur-next', 'g-kur-slow']
PREFIXES = ['g-tr', 'g-bag-', 'g-set-', 'g-sv-']

SPY = r"""(() => {
  window.HIT = {};
  for (const name of %s) {
    const kind = { objective: 'filter', drawSpots: 'filter', npcPrompt: 'filter', npcMenu: 'filter', bagTiles: 'filter', settingsSaveRows: 'filter', morningRows: 'filter', outLinks: 'filter' }[name];
    hooks.on(name, kind ? (v => { HIT[name] = (HIT[name] || 0) + 1; return v; }) : (() => { HIT[name] = (HIT[name] || 0) + 1; }), { order: -999, id: 'test:spy' });
  }
  return 1;
})()"""

# each step: [label, js]; js may return a problem string (or '' / undefined when fine)
STEPS = [
    ('setup', "closeDlg(); const g = game(); g.intro = 1; g.gender = 'f'; g.start = 'lots'; g.career = 'ent'; g.q.q1 = 'done'; g.hiDone = 1; g.tips = { move: 1, grass: 1, sparkle: 1, talk: 1, catch: 1, menu: 1, pouch: 1 }; persistGame(); ''"),
    ('hud + day', "DAYK = null; hud(); ''"),
    ('dialogs', "DLG = { kind: 'menu', n: NPC.hasan }; dlgRender(); const ok = /data-act=\"g-sub\"|g-rest|g-chat/.test($('#dlg').innerHTML); closeDlg(); ok ? '' : 'menu dialog did not render'"),
    ('bag + bagTiles', "bagOpen(); const ok = DLG && DLG.kind === 'bag'; closeDlg(); ok ? '' : 'bag did not open'"),
    ('settingsSaveRows', "try { sessionStorage.setItem('ek.whimia.from', '1'); sessionStorage.setItem('ek.whimia.return', 'http://127.0.0.1:4870/town.html'); } catch (e) {} bagOpen('settings', 'save'); const h = $('#dlg').innerHTML; const ok = /Whimsia/.test(h) && /g-whimia-return/.test(h); closeDlg(); ok ? '' : 'whimia save rows missing'"),
    ('outLinks + titleArrive (Back to Whimsia in the bag and on the title, the arrival card)', "bagOpen(); const b = /bg-ob[^>]*g-whimia-return|g-whimia-return[^>]*bg-ob/.test($('#dlg').innerHTML); closeDlg(); sessionStorage.removeItem('ek.whimia.seen'); titleWanted(); showTitle(() => {}); const t = $('#title'), h = t ? t.innerHTML : ''; if (t) t.remove(); b && /tt-arrive/.test(h) ? '' : 'bag button ' + b + ', arrival card ' + /tt-arrive/.test(h)"),
    ('g-book from the bag (bag action passes to the book outside the bag)', "bagOpen(); gameAct('g-book', document.body); const a = DLG && DLG.kind === 'book' && DLG.from === 'bag'; closeDlg(); gameAct('g-book', document.body); const b = DLG && DLG.kind === 'book' && DLG.from === ''; closeDlg(); a && b ? '' : 'g-book: ' + a + ' ' + b"),
    ('g-close fallthrough (settings action passes to the core switch)', "DLG = { kind: 'note', t: 'a', tx: 'b' }; dlgRender(); gameAct('g-close', document.body); DLG ? 'g-close left the dialog open' : ''"),
    ('morningRows + morning card', "const r = morningRows(); DLG = { kind: 'morning', who: 'ayse', rows: r }; dlgRender(); const ok = !!$('#dlg .morn'); closeDlg(); ok ? '' : 'morning card did not render'"),
    ('objective + npcMarker', "objective(); NPCS.forEach(n => npcMarker(n.id)); ''"),
    ('openNpc + npcOpened + teach', "closeDlg(); openNpc(NPC.hasan); const k = DLG && DLG.kind; closeDlg(); k ? '' : 'openNpc opened nothing'"),
    ('gateCard', "const q = QUESTS.find(q => q.giver || q.npc) ; DLG = { kind: 'gate', n: NPC[q.npc], q }; dlgRender(); const ok = !!$('#dlg').innerHTML; closeDlg(); ok ? '' : 'gate did not render'"),
    ('heart (a new heart)', "const r = rel('hasan'), p = r.p; r.p = 3; bumpRel('hasan', 1); r.p = p; persistGame(); ''"),
    ('activities: the trainer menu and practice entries (train, rest, chat; train, trials, listen)', r"""
      closeDlg(); const g = game(); g.q.q3 = 'done'; g.en = 1; g.rest = {}; DLG = { kind: 'menu', n: NPC.nuri }; dlgRender(); const h = $('#dlg').innerHTML;
      const a = ['g-sub', 'g-rest'].map(x => h.indexOf('data-act="' + x + '"')); DLG.sub = 'practice'; dlgRender(); const h2 = $('#dlg').innerHTML;
      const b = ['g-tame', 'g-trials', 'g-hands'].map(x => h2.indexOf('data-act="' + x + '"')); closeDlg(); g.en = EMAX; persistGame();
      return a.every(i => i >= 0) && a[0] < a[1] && b.every(i => i >= 0) && b[0] < b[1] && b[1] < b[2] ? '' : 'menu order ' + a + ' / ' + b;"""),
    ('wordLevel (a right answer lifts a word a level)', "catchWord('ev', 'spot'); Object.assign(S.cards['z:ev'], { reps: 1, ivl: 1, lapses: 0 }); const a = wordLv('ev'); record('z:ev', zUnit('z:ev'), 'good'); const b = wordLv('ev'); b > a && $('.wxpf.up') ? '' : 'no level-up float ' + a + ' ' + b"),
    ('identity', "setPlayerName(game().name || 'Elif', game().from || ''); ''"),
    ('nextSetup', "closeDlg(); nextSetup(); closeDlg(); ''"),
    ('paint + drawSpots + look', "paintStatic(); drawSpots(W.fx, 0, 0); objAt(0, 0); ''"),
    ('questPrep (q4 takes the career line)', "closeDlg(); const g = game(), xp = g.xp; g.xp = 2400; g.career = 'mus'; ['q1', 'q2', 'q2b', 'q3'].forEach(k => { g.q[k] = 'done'; }); g.given.q4 = 1; delete g.q.q4; openNpc(NPC.ali); const D = DLG, ok = D && D.kind === 'quest' && D.q.id === 'q4' && D.q.win[0] === CAREER_Q4.mus[2]; closeDlg(); g.xp = xp; g.career = 'ent'; persistGame(); ok ? '' : 'q4 did not open with the musician line: ' + (D && D.kind)"),
    ('walked (one step along a path)', "closeDlg(); Object.assign(W.pl, { path: [[W.pl.x, W.pl.y]], pend: null }); step(0.016); ''"),
    ('poke (Space next to the cat opens her card)', "closeDlg(); const g = game(), had = g.cat; g.cat = 1; Object.assign(W.pl, { path: [], face: 'up' }); W.cat = { x: W.pl.x + 1, y: W.pl.y, px: (W.pl.x + 1) * 16, py: W.pl.y * 16, dir: 'left', anim: 0, trail: [] }; interact(); const k = DLG && DLG.kind; closeDlg(); g.cat = had; W.cat = null; k === 'cat' ? '' : 'interact next to the cat opened ' + k"),
    ('thing (bus)', "closeDlg(); openThing('bus'); const k = DLG && DLG.kind; closeDlg(); k ? '' : 'the bus opened nothing'"),
    ('travel:arrive', "travel('liman'); closeDlg(); travel('village'); closeDlg(); ''"),
    ('road: walk objective, look tags, teach card', r"""
      const g = game(); ['q1','q2','q2b','q3','q4','q5','q6','q7','q8'].forEach(id => { g.q[id] = 'done'; }); delete g.walked; delete g.walkOld; delete g.arrived2; delete g.arrived; persistGame();
      const o = objective(); if (!o.walk || !o.exit || o.exit.join() !== '35,7') return 'village objective should walk the road: ' + JSON.stringify(o);
      useMap('road'); const t = objAt(ROAD.cesme[0], ROAD.cesme[1]); useMap('village'); if (t !== 'cesme') return 'road look tag: ' + t;
      travel('road'); closeDlg(); teachNext(NPC.sukriye); DLG = { kind: 'teach', n: NPC.sukriye, t: { tr: 'Sonra sola dönün.', en: 'Then turn left.', who: 'Lena', k: 2, total: 3 }, then: 'menu' }; dlgRender();
      const ok = /others on the road know the rest/.test($('#dlg').innerHTML); closeDlg(); travel('village'); closeDlg(); return ok ? '' : 'road teach card text';"""),
    ('tile:exit (walk off the village lane onto the road)', "closeDlg(); const r = mapExit(35, 7); r ? '' : 'mapExit(35, 7) should go to the road'"),
    ('tile + keyBlocked', "closeDlg(); onTile(1, 1); HELD = ['ArrowLeft']; Object.assign(W.pl, { x: 0, y: 7, path: [] }); keyStep(W.pl); HELD = []; ''"),
    ('questWin:before + questWon', "closeDlg(); const q = QMAP.q5 || QUESTS.find(q => q.side); delete game().q[q.id]; DLG = { kind: 'quest', n: NPC[q.npc], q, msgs: [], opts: [], draft: '' }; questWin(q.win); const k = DLG && DLG.kind; closeDlg(); k === 'reward' ? '' : 'questWin did not show the reward: ' + k"),
    ('npcTurn + npcTurn:after + npcPrompt', "closeDlg(); const q = QMAP.q3; delete game().q.q3; DLG = { kind: 'quest', n: NPC.hasan, q, msgs: [{ who: 'npc', tr: 'a', en: 'b' }], opts: [], draft: '' }; npcTurn('Merhaba, nasılsınız?'); ''"),
]


async def main():
    make_page(); probs = []
    async with open_page() as (pg, errs):
        got = json.loads(await pg.evaluate(E("JSON.stringify({ hooks: hooks.list(), kinds: Object.keys(DIALOGS), actions: Object.keys(ACTIONS), pfx: ACTPFX.map(p => p[0]) })")))
        if got['hooks'] != HOOKS:
            for k in sorted(set(HOOKS) | set(got['hooks'])):
                if HOOKS.get(k) != got['hooks'].get(k): probs.append(f'hook {k}: expected {HOOKS.get(k)}, registered {got["hooks"].get(k)}')
        probs += [f'dialog kind {k} is not registered' for k in KINDS if k not in got['kinds']]
        probs += [f'action {k} is not registered' for k in ACTIONS if k not in got['actions']]
        probs += [f'action prefix {k} is not registered' for k in PREFIXES if k not in got['pfx']]
        print('registrations:', len(got['hooks']), 'hooks,', len(got['kinds']), 'dialog kinds,', len(got['actions']), 'actions,', len(got['pfx']), 'prefixes')
        await pg.evaluate(E(SPY % json.dumps(sorted(set(HOOKS) | set(EMPTY)))))
        for label, js in STEPS:
            try:
                r = await pg.evaluate(E(js if not js.lstrip().startswith('\n') and 'return' not in js else '(() => {' + js + '})()'))
            except Exception as e:
                r = 'threw ' + str(e).splitlines()[0]
            await pg.wait_for_timeout(250)
            print(f'  {label}:', r or 'ok')
            if r: probs.append(f'{label}: {r}')
        await pg.wait_for_timeout(600)
        hit = json.loads(await pg.evaluate(E("JSON.stringify(HIT)")))
        miss = [k for k in sorted(set(HOOKS) | set(EMPTY)) if not hit.get(k)]
        print('hook points reached:', len(hit), '/', len(set(HOOKS) | set(EMPTY)))
        probs += [f'hook point {k} was never reached' for k in miss]
        e = list(errs)
    for p in probs: print('  -', p)
    print('HOOKS OK' if not probs and not e else f'HOOKS PROBLEMS {len(probs) + len(e)}')
    print('ERRORS', e)
    return 1 if probs or e else 0

sys.exit(asyncio.run(main()))
