"""Map a line of the built page back to its source file:line, using the /* @@file x.js */ banners.
Usage: python3 tools/where.py <line> [page]   (page defaults to index.html; dist/index.html works too)"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from build import where

if __name__ == '__main__':
    if len(sys.argv) < 2 or not sys.argv[1].isdigit(): sys.exit(__doc__)
    line, page = int(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'index.html')
    with open(page, encoding='utf-8') as f: text = f.read()
    try: hit = where(text, line)
    except ValueError as e: sys.exit(f'{page}: {e}')
    if not hit: print(f'{page}:{line} is in the template (template.html), before any source file'); sys.exit(0)
    f, n = hit
    src = os.path.join(ROOT, f)
    if n is not None and os.path.isfile(src):
        with open(src, encoding='utf-8') as fh: count = fh.read().count('\n') + 1
        if n > count: print(f'{page}:{line} is in the template (template.html), after {f}'); sys.exit(0)
    print(f'{f} (banner line)' if n is None else f'{f}:{n}')
