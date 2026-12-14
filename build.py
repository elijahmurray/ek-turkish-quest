"""Build the single-file game.  python3 build.py  ->  index.html (artifact build)

File order lives in manifest.json: template.html <- core.js (at /*__CORE__*/) and app.js (at /*__APP__*/);
inside app.js, /*__GAME__*/ is replaced by the "game" files, in order. Each file gets a banner line
`/* @@file x.js */` (tools/where.py maps an index.html line back to file:line with them).

Checks (the build fails on any of them):
- a file listed in the manifest is missing;
- a top-level *.js file is neither listed nor in NOT_GAME;
- the same top-level name (`function X`, `const/let/var X`) is declared in two files of the shared block
  scope (app.js + game files), unless manifest.json "dup_allow" lists it;
- a top-level function (app.js + game files) is reassigned anywhere (`fn = function…`, `fn = (…) =>`, `fn = x =>`), the old
  way of wrapping it: use the hooks, dialog() and action() registries in hooks.js instead. manifest.json
  "reassign_allow" lists exceptions (empty);
- `node --check` fails on the game block wrapped in a function.
"""
import datetime, json, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
# top-level .js files that are not game files (engine, app shell, standalone shims, engine tests)
# .js files under these folders that are not game files (the standalone server, the engine tests)
SCAN = ['engine/core', 'engine/ui', 'engine/runtime', 'games']
NOT_GAME = {'games/nazar-tr/tests/lang_test.js'}
BANNER = '/* @@file {} */'


class BuildError(Exception):
    pass


def _git(*a):
    try: return subprocess.run(['git', *a], capture_output=True, text=True, cwd=ROOT).stdout.strip()
    except Exception: return ''


def _read(name):
    p = os.path.join(ROOT, name)
    if not os.path.isfile(p): raise BuildError(f'manifest.json lists {name}, but it does not exist')
    with open(p, encoding='utf-8') as f: return f.read()


def banner(name, text):
    return BANNER.format(name) + '\n' + text


def load_manifest():
    with open(os.path.join(ROOT, 'engine', 'manifest.json'), encoding='utf-8') as f: return json.load(f)


def check_unlisted(m):
    listed = set(m['game']) | {m['core'], m['app']} | set(m.get('shims', []))
    found = set()
    for d in SCAN:
        for dp, dn, fn in os.walk(os.path.join(ROOT, d)):
            dn[:] = [x for x in dn if x not in ('node_modules', '__pycache__')]
            found |= {os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/') for f in fn if f.endswith('.js')}
    extra = sorted(found - listed - NOT_GAME)
    if extra: raise BuildError('.js file not in engine/manifest.json (add it to "game" in the right place, or to NOT_GAME in build.py): ' + ', '.join(extra))


DECL = re.compile(r'^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)')


def check_duplicates(m, texts):
    """Top-level names declared in more than one file of the shared block scope (app.js + game files)."""
    seen, dups = {}, []
    allow = set(m.get('dup_allow', []))
    for name in [m['app'], *m['game']]:
        for i, line in enumerate(texts[name].split('\n'), 1):
            r = DECL.match(line)
            if not r: continue
            x = r.group(1) or r.group(2)
            if x in seen and seen[x][0] != name and x not in allow: dups.append(f'{x}: {seen[x][0]}:{seen[x][1]} and {name}:{i}')
            seen.setdefault(x, (name, i))
    if dups: raise BuildError('duplicate top-level names across files (rename, or patch the original):\n  ' + '\n  '.join(dups))


def check_reassign(m, texts):
    """No top-level function is wrapped by reassigning it: extend it through hooks.js (hooks, dialog(), action())."""
    files = [m['app'], *m['game']]
    fns = set()
    for name in files:
        for line in texts[name].split('\n'):
            r = DECL.match(line)
            if r and r.group(1): fns.add(r.group(1))
    allow = set(m.get('reassign_allow', []))
    names = '|'.join(sorted((re.escape(f) for f in fns - allow), key=len, reverse=True))
    if not names: return
    rx = re.compile(r'(?<![\w$.\'"-])(?<!const )(?<!let )(?<!var )(' + names + r')\s*=(?![=>])\s*(?:async\s+)?(?:function\b|\(|[A-Za-z_$][\w$]*\s*=>)')
    hits = []
    for name in files:
        for i, line in enumerate(texts[name].split('\n'), 1):
            for r in rx.finditer(line): hits.append(f'{r.group(1)}: {name}:{i}')
    if hits: raise BuildError('top-level functions reassigned (wrap them with hooks.on / dialog() / action() from hooks.js instead):\n  ' + '\n  '.join(hits))


def where(text, line):
    """Map a 1-based line in built text to (file, line) using the @@file banners. None if before any banner."""
    rx = re.compile(r'^/\* @@file (\S+?)(?::(\d+))? \*/$')
    lines = text.split('\n')
    if not 1 <= line <= len(lines): raise ValueError(f'line {line} is out of range (1-{len(lines)})')
    for k in range(min(line, len(lines)) - 1, -1, -1):
        r = rx.match(lines[k])
        if r:
            if k == line - 1: return (r.group(1), None)  # the banner line itself
            start = int(r.group(2) or 1)
            return (r.group(1), start + (line - 1) - (k + 1))
    return None


def check_syntax(game_block):
    node = shutil.which('node')
    if not node:
        print('build: node not found, skipping the syntax check', file=sys.stderr); return
    src = 'function __ek_game_block() {\n' + game_block + '\n}\n'
    fd, p = tempfile.mkstemp(suffix='.js')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f: f.write(src)
        r = subprocess.run([node, '--check', p], capture_output=True, text=True)
    finally:
        os.unlink(p)
    if r.returncode:
        out = r.stderr or r.stdout
        hit = re.search(r':(\d+)\n', out)
        loc = where(src, int(hit.group(1))) if hit else None
        raise BuildError('node --check failed on the game block' + (f' at {loc[0]}:{loc[1]}' if loc else '') + ':\n' + out.replace(os.path.realpath(p), '<game block>').replace(p, '<game block>'))


def build(game=None, stamp=True, out='index.html'):
    """Build the artifact page into `out` (relative to the repo root; None = don't write) and return the HTML.
    `game` is reserved for game packs (refactor stage S4b); only the default (None) exists today.
    `stamp=False` leaves out the EK_BUILD stamp (Ayarlar then shows "dev")."""
    if game is not None: raise BuildError(f'unknown game {game!r}: game packs are not implemented yet')
    m = load_manifest()
    check_unlisted(m)
    texts = {n: _read(n) for n in [m['template'], m['core'], m['app'], *m['game']]}
    check_duplicates(m, texts)
    check_reassign(m, texts)
    game_block = '\n'.join(banner(n, texts[n]) for n in m['game'])
    check_syntax(game_block)
    app = texts[m['app']]
    if app.count('/*__GAME__*/') != 1: raise BuildError(f"{m['app']} must contain /*__GAME__*/ exactly once")
    head, tail = app.split('/*__GAME__*/')
    # the rest of app.js after the game files: its banner says which app.js line comes next
    # (when the marker ends its line, the line after the banner is the next app.js line)
    nxt = head.count('\n') + 1 + (1 if tail.startswith('\n') else 0)
    app = banner(m['app'], head + game_block + '\n' + BANNER.format(f"{m['app']}:{nxt}") + tail)
    if stamp:
        # Build stamp shown in Ayarlar: UTC date + the commit this was built from (+ "*" if built with uncommitted changes).
        dirty = _git('status', '--porcelain', '--', 'engine', 'games')
        BUILD = f"{datetime.datetime.now(datetime.timezone.utc):%Y-%m-%d %H:%M} · {_git('rev-parse', '--short', 'HEAD') or 'nogit'}{'*' if dirty else ''}"
        app = 'const EK_BUILD = ' + repr(BUILD) + ';\n' + app
    t = texts[m['template']]
    h = t.replace('/*__CORE__*/', banner(m['core'], texts[m['core']])).replace('/*__APP__*/', app)
    if out:
        with open(os.path.join(ROOT, out), 'w', encoding='utf-8') as f: f.write(h)
    return h


def shims():
    """The standalone shims, in manifest order, with banners (tts-shim and account-shim wrap the shim's window.claude)."""
    m = load_manifest()
    return '\n'.join(banner(n, _read(n)) for n in m['shims'])


if __name__ == '__main__':
    try: build()
    except BuildError as e:
        print('build failed:', e, file=sys.stderr); sys.exit(1)
