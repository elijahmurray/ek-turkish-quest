"""Run a pack's tests: the language engine's tests, the engine checks and the pack's Playwright regression set.
    python3 tests/run_all.py                    # the default pack ($EK_GAME, else games/DEFAULT)
    python3 tests/run_all.py --game nazar-tr    # one pack
    python3 tests/run_all.py --game all         # every pack under games/
Per pack: build.py --game <id>; node <game.json tests.lang> (must print "bad 0"); the engine checks in engine/tests
(world_snapshot against the pack's golden copy, registry_check, hooks_check, harmony_check), tests/scaffold_check.py (the scaffolding
tools, in a temp copy; default pack only); then each script in the pack's
tests/regression.json ("playwright"), which must print ERRORS []. EK_GAME is set for every script (engine/tests/lib/harness.py).
Run from anywhere. Needs: node, python3, `pip install playwright && playwright install chromium` (or set CHROME=/path/to/chrome)."""
import argparse, json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, os.path.join(ROOT, 'engine', 'build'))
from ekbuild import default_game, games, load_game  # noqa: E402

# checks: script, the line its output must contain, and whether it runs for every pack (else only the default pack's run)
CHECKS = [('engine/tests/world_snapshot.py', 'WORLD OK', True), ('engine/tests/registry_check.py', 'REGISTRY OK', True),
          ('engine/tests/hooks_check.py', 'HOOKS OK', True),
          ('engine/tests/harmony_check.py', 'HARMONY OK', True),  # mı/mi/mu/mü after a word agrees with its last vowel
          ('tests/scaffold_check.py', 'SCAFFOLD OK', False)]  # the tools/new_*.py scaffolds, in a temp copy of the repo


def run(cmd, env):
    r = subprocess.run(cmd, capture_output=True, text=True, env=env)
    return r.returncode, (r.stdout + r.stderr)


def run_pack(gid):
    g = load_game(gid); P = os.path.join('games', gid); t = g.get('tests', {})
    env = dict(os.environ, EK_GAME=gid)
    print(f'== {gid}')
    subprocess.run([sys.executable, 'build.py', '--game', gid], check=True)
    fails = []
    if t.get('lang'):
        code, out = run(['node', os.path.join(P, t['lang'])], env)
        ok = code == 0 and ('bad 0' in out or ' 0 bad' in out)
        print('lang           ', 'ok' if ok else 'FAIL', next((l for l in out.splitlines() if 'bad' in l), ''))
        if not ok: fails.append('lang')
    for path, want, every in CHECKS:
        if not every and gid != default_game(): continue
        name = os.path.basename(path)[:-3]
        code, out = run([sys.executable, path], env)
        ok = code == 0 and want in out and 'ERRORS []' in out and 'Traceback' not in out
        print(f'{name:<15}', 'ok' if ok else 'FAIL')
        if not ok:
            fails.append(name)
            print('   ', '\n    '.join(out.strip().splitlines()[-20:]))
    reg = []
    if t.get('regression'):
        with open(os.path.join(P, t['regression']), encoding='utf-8') as f: reg = json.load(f).get('playwright', [])
    def regression(s):
        cmd = [sys.executable, os.path.join(P, 'tests', s)]
        if a.jobs == 1:
            return run(cmd, env)
        # Each browser gets a private harness page so concurrent builds cannot truncate it.
        with tempfile.TemporaryDirectory() as tmp:
            return run(cmd, dict(env, EK_PAGE=os.path.join(tmp, 'index_t.html')))

    with ThreadPoolExecutor(max_workers=a.jobs) as pool:
        for s, (code, out) in zip(reg, pool.map(regression, reg)):
            ok = code == 0 and 'ERRORS []' in out and 'Traceback' not in out
            print(f'{s[:-3]:<15}', 'ok' if ok else 'FAIL')
            if not ok:
                fails.append(s[:-3])
                print('   ', '\n    '.join(out.strip().splitlines()[-8:]))
    return [f'{gid}:{f}' for f in fails]


ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
ap.add_argument('--game', default=None, help='pack id, or "all" (default: $EK_GAME, else games/DEFAULT)')
ap.add_argument('--jobs', type=int, default=1, help='number of concurrent browser regressions (default 1)')
a = ap.parse_args()
if a.jobs < 1: ap.error('--jobs must be positive')
ids = games() if a.game == 'all' else [a.game or default_game()]
fails = [f for gid in ids for f in run_pack(gid)]
print('\nall passed' if not fails else f'\nfailed: {", ".join(fails)}')
sys.exit(1 if fails else 0)
