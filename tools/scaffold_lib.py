"""Shared helpers for the scaffolding tools (tools/new_area.py, new_chapter.py, new_activity.py, new_game.py).

A scaffold builds a Plan: new files (it refuses to overwrite one that exists) and small edits to existing files (each
must match exactly once, or nothing is written). `--dry-run` prints the plan and writes nothing. After writing, the
tool builds the pack and runs engine/tests/registry_check.py (skip with --no-check), then prints the next steps.
Docs: docs/EXTENDING.md §17."""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'engine', 'build'))
from ekbuild import default_game, games, load_game, BuildError  # noqa: E402

ID_RX = re.compile(r'^[a-z][a-z0-9_]*$')


def die(msg, code=2):
    print(f'error: {msg}', file=sys.stderr)
    sys.exit(code)


def check_id(kind, x):
    if not ID_RX.match(x or ''): die(f'{kind} id {x!r} must be lowercase letters, digits and _ (starting with a letter)')
    return x


def pack_path(gid, *p):
    return os.path.join('games', gid, *p)


def js_str(s):
    """A JS single-quoted string literal (the repo's style)."""
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def game_json_text(g):
    return json.dumps(g, indent=2, ensure_ascii=False) + '\n'


class Plan:
    """Files to create and edits to make, applied all at once (or printed with --dry-run)."""

    def __init__(self):
        self.new, self.edits, self.notes = [], [], []

    def add(self, rel, text):
        self.new.append((rel, text))

    def edit(self, rel, old, new, what=''):
        """Replace `old` (must occur exactly once in the file as it is after earlier edits) with `new`."""
        self.edits.append((rel, old, new, what))

    def append(self, rel, text, what=''):
        self.edits.append((rel, None, text, what))

    def set_json(self, rel, g, what=''):
        self.edits.append((rel, 'JSON', game_json_text(g), what))

    def _final(self):
        """The final text of every touched file, or an error string."""
        out = {}
        for rel, text in self.new:
            if os.path.exists(os.path.join(ROOT, rel)): return None, f'{rel} already exists (scaffolds never overwrite; pick another id or delete it first)'
            if rel in out: return None, f'{rel} is planned twice'
            out[rel] = text
        for rel, old, new, what in self.edits:
            if rel not in out:
                p = os.path.join(ROOT, rel)
                if not os.path.isfile(p): return None, f'{rel} does not exist (needed for: {what or "an edit"})'
                with open(p, encoding='utf-8') as f: out[rel] = f.read()
            cur = out[rel]
            if old == 'JSON': out[rel] = new
            elif old is None: out[rel] = cur + ('' if cur.endswith('\n') else '\n') + new
            else:
                n = cur.count(old)
                if n != 1: return None, f'{rel}: expected one match for the edit "{what}", found {n}'
                out[rel] = cur.replace(old, new, 1)
        return out, None

    def apply(self, dry):
        out, err = self._final()
        if err: die(err)
        made = [r for r, _ in self.new]
        touched = sorted({e[0] for e in self.edits} - set(made))
        print(('would create' if dry else 'create') + ':')
        for r in made: print('  +', r)
        if touched:
            print(('would edit' if dry else 'edit') + ':')
            for r in touched: print('  ~', r, '·', '; '.join(e[3] for e in self.edits if e[0] == r and e[3]))
        if dry:
            for r, t in self.new:
                print(f'\n----- {r} -----\n{t}', end='' if t.endswith('\n') else '\n')
            print('\n(dry run: nothing written)')
            return False
        for rel, text in out.items():
            p = os.path.join(ROOT, rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'w', encoding='utf-8') as f: f.write(text)
        return True


def slot_insert(g, slot, path, before=None):
    """Add a pack file to a game.json slot (at the end, or before `before` if that is listed)."""
    s = g.setdefault('slots', {}).setdefault(slot, [])
    if path in s: return
    if before and before in s: s.insert(s.index(before), path)
    else: s.append(path)


def build(gid):
    r = subprocess.run([sys.executable, 'build.py', '--game', gid], cwd=ROOT, capture_output=True, text=True)
    if r.returncode: print(r.stdout + r.stderr, file=sys.stderr)
    return r.returncode == 0


def registry_check(gid):
    """Build the pack, then run engine/tests/registry_check.py on it. Returns True when it prints REGISTRY OK."""
    if not build(gid):
        print('build: FAILED'); return False
    print('build: ok')
    r = subprocess.run([sys.executable, os.path.join('engine', 'tests', 'registry_check.py')], cwd=ROOT,
                       capture_output=True, text=True, env=dict(os.environ, EK_GAME=gid))
    out = r.stdout + r.stderr
    ok = r.returncode == 0 and 'REGISTRY OK' in out
    print('registry_check:', 'ok' if ok else 'PROBLEMS')
    if not ok: print('  ' + '\n  '.join(out.strip().splitlines()[-25:]))
    return ok


def page_eval(gid, js):
    """Build the pack and evaluate `js` on a fresh page (through the tests' __ek hook). Needs Playwright."""
    if not build(gid): die(f'the pack {gid} does not build; fix that first')
    os.environ['EK_GAME'] = gid
    sys.path.insert(0, os.path.join(ROOT, 'engine', 'tests', 'lib'))
    import asyncio
    import harness  # noqa: E402  (reads EK_GAME when imported)

    async def go():
        harness.make_page()
        async with harness.open_page(wait=800) as (pg, errs):
            return await pg.evaluate(harness.E(js))
    try: return asyncio.run(go())
    except ModuleNotFoundError: die('Playwright is needed to read the built world: pip install playwright (or uv run --with playwright …)')


def finish(gid, ok_steps, check=True):
    ok = registry_check(gid) if check else True
    print('\nnext steps:')
    for s in ok_steps: print('  -', s)
    return 0 if ok else 1
