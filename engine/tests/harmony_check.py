"""Harmony check (Turkish packs): the question particle mı/mi/mu/mü must agree with the last vowel of the word before it.
Scans the pack's and the engine's .js files for scripted Turkish like "Londra'dan mi?" (should be mı) or "Su mi?" (mu),
and for a hard-coded particle right after a template value ("${abl} mi geldin?"): build those with E.mI(word).
Skips packs whose lang.target isn't "tr". Prints each offender, then "HARMONY OK" / "HARMONY PROBLEMS n" and "ERRORS [...]".
    python3 engine/tests/harmony_check.py           # the default pack ($EK_GAME, else games/DEFAULT)"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'engine', 'build'))
from ekbuild import default_game, load_game  # noqa: E402

VOW = 'aeıioöuü'
PART = {'a': 'ı', 'ı': 'ı', 'e': 'i', 'i': 'i', 'o': 'u', 'u': 'u', 'ö': 'ü', 'ü': 'ü'}
# words whose particle is intentionally "irregular" (loanwords that take front harmony), lower-case
ALLOW = {'saat', 'harf', 'kalp', 'hal', 'meal', 'rol', 'gol', 'alkol', 'petrol', 'futbol', 'kontrol', 'normal', 'ideal', 'dikkat', 'hakikat', 'seyahat', 'saniye'}
# a word, a space, then the particle (with its person ending) and a ? or a following word
PAT = re.compile(r"([A-Za-zÇĞİÖŞÜçğıöşüâîû’']+) (m[ıiuü])(sın|sin|sun|sün|yım|yim|yum|yüm|yız|yiz|yuz|yüz|sınız|siniz|sunuz|sünüz|dır|dir|dur|dür)?(?=[?!.,…”\" ]|$)")
VAR = re.compile(r"(\$\{[^}]*\}|\{[a-z]+\})['’]?[a-zçğıöşü]* m[ıiuü](?=[?!., ])")
TR = str.maketrans('Iİ', 'ıi')


def last_vowel(w):
    w = w.translate(TR).lower()
    for c in reversed(w):
        if c in VOW: return c
        if c in 'âû': return {'â': 'a', 'û': 'u'}[c]
        if c == 'î': return 'i'
    return ''


def files(gid):
    out = []
    for base in (os.path.join(ROOT, 'engine', 'core'), os.path.join(ROOT, 'engine', 'activities'), os.path.join(ROOT, 'engine', 'ui'), os.path.join(ROOT, 'games', gid)):
        for d, _, fs in os.walk(base):
            if os.sep + 'tests' in d or os.sep + 'lang' in d: continue  # the drill bank has deliberate wrong answers
            out += [os.path.join(d, f) for f in fs if f.endswith('.js')]
    return sorted(out)


def check(gid):
    probs = []
    for p in files(gid):
        rel = os.path.relpath(p, ROOT)
        with open(p, encoding='utf-8') as f:
            for n, line in enumerate(f, 1):
                for m in VAR.finditer(line):
                    probs.append(f'{rel}:{n}: particle after a value: “{m.group(0)}” (use E.mI(word))')
                for m in PAT.finditer(line):
                    w, part = m.group(1).strip("’'"), m.group(2)
                    if not w or not re.search('[a-zçğıöşü]', w) or w.lower().translate(TR) in ALLOW: continue
                    v = last_vowel(w)
                    if not v or not re.search('[çğıöşüÇĞİÖŞÜ]|[a-z]', w): continue
                    want = 'm' + PART[v]
                    if part != want: probs.append(f'{rel}:{n}: “{w} {part}{m.group(3) or ""}” should be “{w} {want}…”')
    return probs


def main():
    gid = os.environ.get('EK_GAME') or default_game()
    if (load_game(gid).get('lang') or {}).get('target') != 'tr':
        print('HARMONY OK (not a Turkish pack)'); print('ERRORS []'); return 0
    probs = check(gid)
    for x in probs: print('  -', x)
    print('HARMONY OK' if not probs else f'HARMONY PROBLEMS {len(probs)}')
    print('ERRORS', [] if not probs else ['harmony'])
    return 1 if probs else 0


if __name__ == '__main__':
    sys.exit(main())
