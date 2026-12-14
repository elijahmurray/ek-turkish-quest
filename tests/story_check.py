"""Story data check: builds nothing; loads index_t.html (run build.py + shoot12/13 first, or pass a page path) and runs storyCheck().
Prints each problem and 'STORY OK' / 'STORY PROBLEMS n'. Usage: python tests/story_check.py [path/to/page_t.html]"""
import os, sys, asyncio
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'index_t.html')
MOCK = open(os.path.join(ROOT, 'tests/shoot3.py')).read().split('MOCK = r"""')[1].split('"""')[0]
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None); pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); await pg.add_init_script(MOCK)
        await pg.goto('file://' + os.path.abspath(PAGE)); await pg.wait_for_timeout(1200)
        probs = await pg.evaluate("__ek('storyCheck()')")
        for x in probs: print(' -', x)
        print('PAGE ERRORS', errs); print('STORY OK' if not probs and not errs else f'STORY PROBLEMS {len(probs) + len(errs)}'); await b.close()
asyncio.run(main())
