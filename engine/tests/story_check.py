"""Story data check: builds nothing; loads index_t.html (run build.py + shoot12/13 first, or pass a page path) and runs storyCheck().
Prints each problem and 'STORY OK' / 'STORY PROBLEMS n'. Usage: python engine/tests/story_check.py [path/to/page_t.html]"""
import os, sys, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from harness import MOCK, PAGE as TPAGE  # noqa: E402
PAGE = sys.argv[1] if len(sys.argv) > 1 else TPAGE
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
