"""Shared bits for the non-shoot checks (world_snapshot, registry_check): the test page and the window.claude mock.
make_page() writes index_t.html from index.html (run build.py first), same as tests/shoot12.py does.
open_page() is an async context manager yielding (page, errors)."""
import os, json, contextlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
MOCK = open(os.path.join(ROOT, 'tests/shoot3.py'), encoding='utf-8').read().split('MOCK = r"""')[1].split('"""')[0]
PAGE = os.path.join(ROOT, 'index_t.html')


def make_page():
    with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as f: h = f.read()
    i = h.rindex('initCloud();')
    with open(PAGE, 'w', encoding='utf-8') as f: f.write(h[:i] + 'window.__ek=s=>eval(s);' + h[i:])
    return PAGE


def E(s): return "__ek(%s)" % json.dumps(s)


@contextlib.asynccontextmanager
async def open_page(wait=1200, viewport=(390, 844)):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': viewport[0], 'height': viewport[1]}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://' + PAGE); await pg.wait_for_timeout(wait)
        try: yield pg, errs
        finally: await b.close()
