"""Scaffold check: runs every scaffolding tool in a temporary copy of the repo and checks that the result builds and
passes registry_check (the real repo is never touched).

  python3 tests/scaffold_check.py            (needs node and Playwright, like the other checks; CHROME= as usual)

In the copy, on the default pack: tools/new_area.py (a --dry-run writes nothing; a real run; a second run refuses to
overwrite), tools/new_chapter.py on that area, tools/new_activity.py on that chapter's host, then tools/new_game.py (a
new pack, built to out/<id>/) and tools/new_area.py on the new pack. Then: registry_check on both packs, and a smoke
test on the default pack's page (walk into the new area, talk to the new people, the activity's card and action, the
chapter's cards, the storybook state), which must raise no page errors. Prints "SCAFFOLD OK" and "ERRORS [...]"."""
import os, shutil, subprocess, sys, tempfile, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {'.git', 'dist', 'shots', 'out', 'node_modules', '__pycache__', 'index.html', 'index_t.html', '.claude'}
SMOKE = r"""(() => {
  closeDlg(); const g = game(); g.intro = 1; g.name = 'Deniz'; g.gender = 'f'; g.tips = { move: 1, grass: 1, sparkle: 1, talk: 1, catch: 1, menu: 1, pouch: 1, restless: 1 }; persistGame();
  const out = {};
  travel('cove'); closeDlg(); out.map = CURMAP;
  /* the first visit is a hello (teach); after that, the menu */
  for (let i = 0; i < 3 && !(DLG && DLG.kind === 'menu'); i++) { closeDlg(); openNpc(NPC.cove_host); }
  out.host = DLG && DLG.kind; out.menu = !!document.querySelector('[data-act="g-fishing"]');
  closeDlg(); openNpc(NPC.cove_guest); out.guest = DLG && DLG.kind;
  closeDlg(); DLG = { kind: 'fishing', n: NPC.cove_host }; dlgRender(); out.card = !!document.querySelector('[data-act="g-fishing-do"]');
  ACTIONS['g-fishing-do'][0]('g-fishing-do', document.body, ''); out.count = actPeek('fishing').n;
  DLG = { kind: 'arrive', ch: 'cove' }; dlgRender(); out.arrive = /TODO/.test(document.body.innerHTML);
  closeDlg(); DLG = { kind: 'chapterEnd', ch: 'cove' }; dlgRender(); out.end = /Chapter 4 complete/.test(document.body.innerHTML);
  closeDlg(); out.sbk = SBK.concat(typeof actSbk === 'function' ? actSbk() : []).some(s => s[0] === 'Fishing · the card') || !!DIALOGS.fishing;
  out.goal = goalsAll().some(x => x.id === 'fishing:5'); out.quest = questState(QMAP.c1);
  return out;
})()"""


def run(tmp, args, env=None, want=0):
    r = subprocess.run([sys.executable, *args], cwd=tmp, capture_output=True, text=True, env=dict(os.environ, **(env or {})))
    out = r.stdout + r.stderr
    if (want == 0 and r.returncode) or (want and not r.returncode):
        raise SystemExit(f'FAIL: {" ".join(args)} (exit {r.returncode}, wanted {"0" if want == 0 else "non-zero"})\n{out[-3000:]}')
    return out


def main():
    errors = []
    tmp = tempfile.mkdtemp(prefix='ek-scaffold-')
    try:
        shutil.copytree(ROOT, tmp, dirs_exist_ok=True, ignore=lambda d, names: [n for n in names if n in SKIP])
        with open(os.path.join(ROOT, 'games', 'DEFAULT'), encoding='utf-8') as f: gid = f.read().strip()
        G = ['--game', gid]
        # new_area: a dry run writes nothing
        before = open(os.path.join(tmp, 'games', gid, 'game.json'), encoding='utf-8').read()
        run(tmp, ['tools/new_area.py', 'cove', *G, '--w', '20', '--h', '14', '--link', 'road:n', '--name', 'Koy', '--en', 'the cove', '--dry-run'])
        assert not os.path.exists(os.path.join(tmp, 'games', gid, 'world', 'areas', 'cove.js')), 'dry run wrote the area'
        assert open(os.path.join(tmp, 'games', gid, 'game.json'), encoding='utf-8').read() == before, 'dry run changed game.json'
        print('new_area --dry-run   ok')
        run(tmp, ['tools/new_area.py', 'cove', *G, '--w', '20', '--h', '14', '--link', 'road:n', '--name', 'Koy', '--en', 'the cove', '--no-check'])
        print('new_area             ok')
        out = run(tmp, ['tools/new_area.py', 'cove', *G, '--link', 'road:n', '--no-check'], want=1)
        assert 'already exists' in out, out
        print('new_area (again)     refused')
        run(tmp, ['tools/new_chapter.py', 'cove', *G, '--n', '4', '--hub', 'cove', '--prefix', 'c', '--name', 'Koy', '--sub', 'the cove', '--no-check'])
        print('new_chapter          ok')
        run(tmp, ['tools/new_activity.py', 'fishing', *G, '--npc', 'cove_host', '--areas', 'cove', '--no-check'])
        print('new_activity         ok')
        run(tmp, ['tools/new_game.py', 'demo', '--lang', 'es', '--no-check'])
        assert os.path.isfile(os.path.join(tmp, 'out', 'demo', 'index.html')), 'new_game did not build out/demo/index.html'
        print('new_game             ok (built out/demo/index.html)')
        run(tmp, ['tools/new_area.py', 'meadow', '--game', 'demo', '--link', 'village:e', '--no-check'])
        print('new_area (new pack)  ok')
        for pack in (gid, 'demo'):
            run(tmp, ['build.py', '--game', pack])
            out = run(tmp, ['engine/tests/registry_check.py'], env={'EK_GAME': pack}, want=None)
            ok = 'REGISTRY OK' in out and 'ERRORS []' in out
            print(f'registry_check {pack:<6}', 'ok' if ok else 'FAIL')
            if not ok: errors.append(f'registry_check {pack}: ' + ' | '.join(out.strip().splitlines()[-12:]))
        # smoke test on the default pack's page
        sys.path.insert(0, os.path.join(tmp, 'engine', 'tests', 'lib'))
        os.environ['EK_GAME'] = gid
        import asyncio, importlib
        harness = importlib.import_module('harness')
        assert harness.ROOT == tmp or os.path.realpath(harness.ROOT) == os.path.realpath(tmp), harness.ROOT

        async def smoke():
            harness.make_page()
            async with harness.open_page() as (pg, errs):
                r = await pg.evaluate(harness.E(SMOKE))
                await pg.wait_for_timeout(300)
                return r, errs
        r, errs = asyncio.run(smoke())
        print('smoke               ', json.dumps(r, ensure_ascii=False))
        want = {'map': 'cove', 'host': 'menu', 'menu': True, 'card': True, 'count': 1, 'arrive': True, 'end': True, 'sbk': True, 'goal': True}
        bad = {k: r.get(k) for k, v in want.items() if r.get(k) != v}
        if r.get('guest') not in ('give', 'menu', 'teach'): bad['guest'] = r.get('guest')
        if bad: errors.append(f'smoke: unexpected {bad}')
        errors += errs
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print('SCAFFOLD OK' if not errors else f'SCAFFOLD PROBLEMS {len(errors)}')
    print('ERRORS', errors)
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
