"""Registry check: loads a fresh page and runs the data checks the game defines.
storyCheck() (story data), worldCheck() (areas, links, spawns, edges, doors, reachability: world.js) and
chapterCheck() (chapters: areas, greeters, trainers, finales, quest prefixes, cards: chapters.js) and
activityCheck() (activities: areas, fields, dialogs, actions, storybook states, resource words; area resource tables: activities.js).
Run build.py first. Prints each problem, then "REGISTRY OK" / "REGISTRY PROBLEMS n" and "ERRORS [...]"."""
import os, sys, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from harness import E, make_page, open_page

CHECKS = ['storyCheck', 'worldCheck', 'chapterCheck', 'activityCheck']  # global functions returning a list of problem strings


async def main():
    make_page(); total = 0
    async with open_page() as (pg, errs):
        for name in CHECKS:
            probs = await pg.evaluate(E(f'typeof {name} === "function" ? {name}() : ["{name} is not defined"]'))
            print(f'{name}:', 'ok' if not probs else f'{len(probs)} problem(s)')
            for x in probs: print('  -', x)
            total += len(probs)
    print('REGISTRY OK' if not total and not errs else f'REGISTRY PROBLEMS {total + len(errs)}')
    print('ERRORS', errs)
    return 1 if total or errs else 0

sys.exit(asyncio.run(main()))
