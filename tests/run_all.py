"""Run the engine tests and the Playwright regression set. Run from anywhere:  python3 tests/run_all.py
Needs: node, python3, `pip install playwright && playwright install chromium` (or set CHROME=/path/to/chrome)."""
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

REGRESSION = [12, 18, 19, 21, 22, 23, 24, 25, 26, 30, 31, 35, 37, 38, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50]
# non-shoot checks: script, and the line its output must contain
CHECKS = [('world_snapshot', 'WORLD OK'), ('registry_check', 'REGISTRY OK'), ('hooks_check', 'HOOKS OK')]

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    return r.returncode, (r.stdout + r.stderr)

subprocess.run([sys.executable, 'build.py'], check=True)

code, out = run(['node', 'games/nazar-tr/tests/lang_test.js'])
ok_engine = 'bad 0' in out or ' 0 bad' in out
print('engine  ', 'ok' if ok_engine else 'FAIL', out.strip().splitlines()[-1] if out.strip() else '')

fails = [] if ok_engine else ['engine']
for name, want in CHECKS:
    code, out = run([sys.executable, f'tests/{name}.py'])
    ok = code == 0 and want in out and 'ERRORS []' in out and 'Traceback' not in out
    print(f'{name:<15}', 'ok' if ok else 'FAIL')
    if not ok:
        fails.append(name)
        print('   ', '\n    '.join(out.strip().splitlines()[-20:]))
for n in REGRESSION:
    code, out = run([sys.executable, f'tests/shoot{n}.py'])
    ok = code == 0 and 'ERRORS []' in out and 'Traceback' not in out
    print(f'shoot{n:<3}', 'ok' if ok else 'FAIL')
    if not ok:
        fails.append(f'shoot{n}')
        print('   ', '\n    '.join(out.strip().splitlines()[-8:]))

print('\nall passed' if not fails else f'\nfailed: {", ".join(fails)}')
sys.exit(1 if fails else 0)
