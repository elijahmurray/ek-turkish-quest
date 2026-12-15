"""The build library behind build.py and build_standalone.py: one engine (engine/) plus one game pack (games/<id>/).

engine/manifest.json lists the engine's files in load order, with {"slot": "pack.x"} placeholders; the pack's
games/<id>/game.json fills each slot with its own files (paths relative to the pack). The page is
engine/ui/template.html <- the pack's language engine (game.json lang.core, at /*__CORE__*/) and engine/ui/app.js
(at /*__APP__*/); inside app.js, /*__GAME__*/ is replaced by the game files, in order. Each file gets a banner line
`/* @@file x.js */` (tools/where.py maps an index.html line back to file:line with them). `const PACK = {…}` (the
pack's id, storage prefix, start, branding and language) is the first statement of the app script.

Which pack: build(game) > $EK_GAME > games/DEFAULT. The default pack's page goes to index.html at the root (the
artifact workflow and the tests read it there); any other pack's to out/<id>/index.html.

Checks (the build fails on any of them):
- a file listed in the manifest or a slot is missing, or a slot is unknown / not filled;
- a .js file under engine/core, engine/activities, engine/ui, engine/runtime or the pack (outside its tests/) is not listed;
- the same top-level name (`function X`, `const/let/var X`) is declared in two files of the shared block
  scope (app.js + game files), unless the manifest's "dup_allow" lists it;
- a top-level function (app.js + game files) is reassigned anywhere (`fn = function…`, `fn = (…) =>`, `fn = x =>`), the old
  way of wrapping it: use the hooks, dialog() and action() registries in hooks.js instead. The manifest's
  "reassign_allow" lists exceptions (empty);
- `node --check` fails on the game block wrapped in a function.
"""
import datetime, html, json, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# engine folders whose .js files must all be listed (engine/server and engine/tests are not part of the page)
SCAN = ['engine/core', 'engine/activities', 'engine/ui', 'engine/runtime']
BANNER = '/* @@file {} */'
# what PACK (the page's view of game.json) carries
PACK_KEYS = ['id', 'version', 'storage', 'start', 'branding', 'lang', 'chapters', 'areas', 'integrations']


class BuildError(Exception):
    pass


def _git(*a):
    try: return subprocess.run(['git', *a], capture_output=True, text=True, cwd=ROOT).stdout.strip()
    except Exception: return ''


def _read(name):
    p = os.path.join(ROOT, name)
    if not os.path.isfile(p): raise BuildError(f'the manifest lists {name}, but it does not exist')
    with open(p, encoding='utf-8') as f: return f.read()


def banner(name, text):
    return BANNER.format(name) + '\n' + text


def default_game():
    """$EK_GAME, else games/DEFAULT."""
    g = os.environ.get('EK_GAME', '').strip()
    if g: return g
    with open(os.path.join(ROOT, 'games', 'DEFAULT'), encoding='utf-8') as f: return f.read().strip()


def games():
    """Every pack id (a folder under games/ with a game.json; _fixture and the like included)."""
    d = os.path.join(ROOT, 'games')
    return sorted(x for x in os.listdir(d) if os.path.isfile(os.path.join(d, x, 'game.json')))


def load_game(game=None):
    game = game or default_game()
    p = os.path.join(ROOT, 'games', game, 'game.json')
    if not os.path.isfile(p): raise BuildError(f'unknown game {game!r}: games/{game}/game.json does not exist (packs: {", ".join(games())})')
    with open(p, encoding='utf-8') as f: g = json.load(f)
    if g.get('id') != game: raise BuildError(f'games/{game}/game.json has id {g.get("id")!r}; it must match its folder')
    return g


def pack_dir(g):
    return f"games/{g['id']}"


def out_dir(g):
    """Where a pack's pages go: the root (index.html, dist/) for the default pack, out/<id>/ for the others."""
    return '' if g['id'] == default_game() else os.path.join('out', g['id'])


def load_manifest(g=None):
    """engine/manifest.json with the pack's slots filled in: a flat file list, as the checks and the build use it."""
    g = g or load_game()
    with open(os.path.join(ROOT, 'engine', 'manifest.json'), encoding='utf-8') as f: m = json.load(f)
    P, slots, used = pack_dir(g), g.get('slots', {}), set()

    def fill(x):
        if isinstance(x, str): return [x]
        s = x['slot']
        if s == 'lang.core': return [f"{P}/{g['lang']['core']}"]
        if s not in slots: raise BuildError(f'engine/manifest.json has slot {s}, which games/{g["id"]}/game.json does not fill (an empty list is fine)')
        used.add(s)
        return [f'{P}/{f}' for f in slots[s]]
    out = dict(m)
    out['core'] = fill(m['core'])[0]
    out['game'] = [f for x in m['game'] for f in fill(x)]
    extra = sorted(set(slots) - used)
    if extra: raise BuildError(f'games/{g["id"]}/game.json fills slots the engine does not have: {", ".join(extra)}')
    return out


def check_unlisted(m, g):
    listed = set(m['game']) | {m['core'], m['app']} | set(m.get('shims', []))
    found = set()
    P = pack_dir(g)
    for d in SCAN + [P]:
        for dp, dn, fn in os.walk(os.path.join(ROOT, d)):
            dn[:] = [x for x in dn if x not in ('node_modules', '__pycache__', 'tests')]
            found |= {os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/') for f in fn if f.endswith('.js')}
    extra = sorted(found - listed)
    if extra: raise BuildError('.js file not in engine/manifest.json or a slot in game.json (add it in the right place): ' + ', '.join(extra))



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


def pack_const(g):
    """The PACK constant: the parts of game.json the page reads."""
    return 'const PACK = ' + json.dumps({k: g[k] for k in PACK_KEYS if k in g}, ensure_ascii=False) + ';\n'


def fill_template(t, g):
    """{{title}} and {{search}} from the pack's branding."""
    b = g.get('branding', {})
    for k, v in (('title', b.get('title', b.get('name', g['id']))), ('search', b.get('search', b.get('description', '')))):
        t = t.replace('{{' + k + '}}', html.escape(v, quote=True))
    if '{{' in t and re.search(r'\{\{\w+\}\}', t): raise BuildError('template has an unknown {{…}}: ' + re.search(r'\{\{\w+\}\}', t).group(0))
    return t


def build(game=None, stamp=True, out=True):
    """Build a pack's artifact page and return the HTML. `game`: a pack id (default: default_game()).
    `out`: True = the pack's usual place (index.html at the root for the default pack, out/<id>/index.html for the
    others), a path (relative to the repo root) to write there, or None/False to not write.
    `stamp=False` leaves out the EK_BUILD stamp (Ayarlar then shows "dev")."""
    g = load_game(game)
    m = load_manifest(g)
    check_unlisted(m, g)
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
        dirty = _git('status', '--porcelain', '--', 'engine', pack_dir(g))
        BUILD = f"{datetime.datetime.now(datetime.timezone.utc):%Y-%m-%d %H:%M} · {_git('rev-parse', '--short', 'HEAD') or 'nogit'}{'*' if dirty else ''}"
        app = 'const EK_BUILD = ' + repr(BUILD) + ';\n' + app
    app = pack_const(g) + app
    t = fill_template(texts[m['template']], g)
    h = t.replace('/*__CORE__*/', banner(m['core'], texts[m['core']])).replace('/*__APP__*/', app)
    if out:
        p = os.path.join(ROOT, out_dir(g), 'index.html') if out is True else os.path.join(ROOT, out)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f: f.write(h)
    return h


def shims(game=None):
    """The standalone shims, in manifest order, with banners (tts-shim and account-shim wrap the shim's window.claude).
    The pack's storage prefix comes first (window.EK_STORAGE), for the shims' own localStorage keys."""
    g = load_game(game)
    m = load_manifest(g)
    return f'window.EK_STORAGE = {json.dumps(g.get("storage", g["id"]))};\n' + '\n'.join(banner(n, _read(n)) for n in m['shims'])


def share_meta(g):
    """The share card, icons and PWA tags for the standalone page, from the pack's branding.
    __ORIGIN__ is filled per request by the server (link previews need absolute URLs)."""
    b = g['branding']; a = lambda k: html.escape(b[k], quote=True)
    return (f'<meta name="description" content="{a("description")}">'
      f'<meta property="og:type" content="website"><meta property="og:site_name" content="{a("name")}">'
      f'<meta property="og:title" content="{a("shareTitle")}">'
      f'<meta property="og:description" content="{a("description")}">'
      '<meta property="og:url" content="__ORIGIN__/"><meta property="og:image" content="__ORIGIN__/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
      f'<meta property="og:image:alt" content="{a("ogAlt")}">'
      f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{a("shareTitle")}">'
      f'<meta name="twitter:description" content="{a("shortDescription")}"><meta name="twitter:image" content="__ORIGIN__/og.png">'
      '<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">'
      f'<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="{a("themeColor")}"><meta name="apple-mobile-web-app-title" content="{a("name")}">')


def build_standalone(game=None):
    """The standalone (GitHub Pages / Railway) folder for a pack: dist/ for the default pack, out/<id>/dist/ for the
    others. index.html (shims + share meta), game.json, server/ (engine/server) and public/ (the pack's). Also
    builds the artifact page. Returns the output folder (relative to the repo root)."""
    g = load_game(game)
    h = build(g['id'])
    i = h.index('<script>')
    h = h[:i] + '<script>\n' + shims(g['id']) + '\n</script>\n' + h[i:]
    h = h.replace('<title>', share_meta(g) + '<title>', 1)
    h = h.replace('<title>', '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><title>', 1)
    d = os.path.join(out_dir(g), 'dist')
    D = os.path.join(ROOT, d)
    os.makedirs(D, exist_ok=True)
    with open(os.path.join(D, 'index.html'), 'w', encoding='utf-8') as f: f.write(h)
    with open(os.path.join(ROOT, pack_dir(g), 'game.json'), encoding='utf-8') as f: gj = f.read()
    with open(os.path.join(D, 'game.json'), 'w', encoding='utf-8') as f: f.write(gj)
    pub = os.path.join(ROOT, pack_dir(g), g.get('branding', {}).get('public', 'public/'))
    for src, dst in ((os.path.join(ROOT, 'engine', 'server'), os.path.join(D, 'server')), (pub, os.path.join(D, 'public'))):
        if os.path.isdir(dst): shutil.rmtree(dst)
        if os.path.isdir(src): shutil.copytree(src, dst)
    return d, len(h)


def cli(argv, standalone=False):
    import argparse
    ap = argparse.ArgumentParser(description='Build a game pack: ' + ('the standalone folder (dist/)' if standalone else 'the artifact page (index.html)'))
    ap.add_argument('--game', help='pack id under games/ (default: $EK_GAME, else games/DEFAULT)')
    a = ap.parse_args(argv)
    try:
        if standalone:
            d, n = build_standalone(a.game); print(os.path.join(d, 'index.html'), n)
        else: build(a.game)
    except BuildError as e:
        print('build failed:', e, file=sys.stderr); sys.exit(1)
