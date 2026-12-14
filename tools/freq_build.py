#!/usr/bin/env python3
"""Step 2 of the frequency word list: rank the reviewed base words (games/<pack>/words/freq_gloss.txt) by how often they
and their inflected forms occur in the raw frequency list, keep the top N, and write games/<pack>/words/freq.js.

    curl -sfLO https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/tr/tr_50k.txt
    python3 tools/freq_build.py tr_50k.txt [--game nazar-tr] [--top 2000]

Each raw token joins the longest reviewed base word it can be reduced to (tools/freq_candidates.py's suffix stripper),
so "kitabı", "kitaplar" and "kitapta" all count for "kitap", while "adamlar" counts for "adam", not "ad". A base word
is ranked by its total. Words with spaces (compounds, set phrases) and words the raw list never uses are left out and
listed on stderr. The output is data only: the engine side is engine/activities/freq.js (defineFreq)."""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from freq_candidates import stems, TR  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOPICS = {"fo": "food", "ho": "home", "fa": "family", "pe": "people", "bo": "body", "an": "animal", "na": "nature",
          "we": "weather", "ti": "time", "se": "sea", "tr": "travel", "to": "town", "wo": "work", "sc": "school",
          "sh": "shop", "he": "health", "fe": "feeling", "ar": "art", "sp": "sport", "th": "thing", "cl": "clothes",
          "id": "idea"}
BACK = set("aıou")
VOWELS = "aeıioöuüâîû"


def plural(en):
    head = en.split(",")[0].strip()
    note = ""
    if " (" in head:
        head, note = head.split(" (", 1)
        note = " (" + note
    w = head
    if re.search(r"(s|x|z|ch|sh)$", w):
        p = w + "es"
    elif re.search(r"[^aeiou]y$", w):
        p = w[:-1] + "ies"
    else:
        p = w + "s"
    return p + note


def infinitive(stem):
    last = [c for c in stem if c in VOWELS][-1:]
    return stem + ("mak" if last and last[0] in BACK | {"â", "û"} else "mek")


def dropped(tr):
    """ağız → ağz: the stem without its last vowel (Wd's `drop`)"""
    i = max(tr.rfind(v) for v in VOWELS)
    return tr[:i] + tr[i + 1:]


PLAIN = str.maketrans("âîû", "aiu")


def plain(w):
    """hikâye and hikaye, kâğıt and kağıt: subtitles drop the circumflex as often as not"""
    return w.translate(PLAIN)


def parse(path):
    pos, out, seen = None, [], set()
    for n, line in enumerate(open(path, encoding="utf-8"), 1):
        line = line.rstrip("\n")
        if not line.strip() or line == "#" or line.startswith("# "):
            continue
        m = re.match(r"^## (\w+)", line)
        if m:
            pos = m.group(1)
            continue
        f = [x.strip() for x in line.split("|")]
        if pos is None or len(f) < 2:
            sys.exit(f"{path}:{n}: bad line: {line!r}")
        e = {"tr": f[0], "en": f[1], "pos": pos, "line": n}
        if pos == "n":
            e["pl"] = f[2] if len(f) > 2 else ""
            flags, topics = set(), []
            for x in f[3:]:
                toks = [t for t in re.split(r"[ ,]+", x) if t]
                if toks and all(t in ("s", "d", "m") for t in toks):
                    flags |= set(toks)
                else:
                    for t in toks:
                        if t not in TOPICS:
                            sys.exit(f"{path}:{n}: unknown topic {t!r}")
                        topics.append(t)
            e["flags"], e["topics"] = flags, topics
        key = (e["tr"], pos)
        if key in seen:
            continue
        seen.add(key)
        out.append(e)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("--game", default=None)
    ap.add_argument("--top", type=int, default=2000)
    a = ap.parse_args()
    game = a.game or open(os.path.join(ROOT, "games", "DEFAULT")).read().strip()
    gdir = os.path.join(ROOT, "games", game, "words")
    words = parse(os.path.join(gdir, "freq_gloss.txt"))

    cnt = {}
    for line in open(a.src, encoding="utf-8"):
        p = line.split()
        if len(p) == 2 and len(p[0]) >= 2 and TR.match(p[0].lower()):
            t = plain(p[0].lower())
            cnt[t] = cnt.get(t, 0) + int(p[1])

    skipped = [w for w in words if " " in w["tr"] or not TR.match(w["tr"]) or len(w["tr"]) < 2]
    words = [w for w in words if w not in skipped]
    # two spellings of one word (hikâye, hikaye): keep the first, which is the reviewed spelling
    one, words = set(), [w for w in words]
    words = [w for w in words if not ((plain(w["tr"]), w["pos"]) in one or one.add((plain(w["tr"]), w["pos"])))]
    bases = {plain(w["tr"]) for w in words}
    tot = dict.fromkeys(bases, 0)
    for t, c in cnt.items():
        hit = [s for s in stems(t) | {t} if s in bases]
        if hit:
            tot[max(hit, key=lambda b: (len(b), cnt.get(b, 0)))] += c  # ties: the base used more on its own
    n_ = lambda w: tot[plain(w["tr"])]
    missing = [w for w in words if n_(w) == 0]
    words = [w for w in words if n_(w) > 0]
    words.sort(key=lambda w: (-n_(w), w["line"]))
    words = words[: a.top]

    nouns, other = [], []
    for rank, w in enumerate(words, 1):
        if w["pos"] == "n":
            fl = w["flags"]
            pl = "" if "m" in fl else (w["pl"] or plural(w["en"]))
            o = {}
            if "s" in fl:
                o["soft"] = 1
            if "d" in fl:
                o["drop"] = dropped(w["tr"])
            nouns.append([w["tr"], w["en"], pl, "M" if "m" in fl else "C", ",".join(TOPICS[t] for t in w["topics"]), rank, o])
        else:
            other.append([w["tr"] if w["pos"] != "v" else infinitive(w["tr"]), w["en"], w["pos"], rank])

    js = ["/* GENERATED by tools/freq_build.py from words/freq_gloss.txt — edit that file, then rebuild (see its header).",
          "   Nazar's everyday words: reviewed base words ranked by Hermit Dave's FrequencyWords Turkish list",
          "   (github.com/hermitdave/FrequencyWords, content/2018/tr/tr_50k.txt, built from OpenSubtitles 2018,",
          "   opensubtitles.org via opus.nlpl.eu). Licensed CC-BY-SA 4.0, like its source; see words/CREDITS.md.",
          "   nouns: [tr, en, English plural, chain C|M, topics, rank, {soft, drop}]; other: [tr, en, part of speech, rank].",
          "   Only nouns become wild words for now (engine/activities/freq.js); the rest waits for their own training. */",
          "defineFreq({",
          "  source: " + json.dumps({"name": "FrequencyWords (OpenSubtitles 2018, Turkish)", "by": "Hermit Dave",
                                       "url": "https://github.com/hermitdave/FrequencyWords", "license": "CC-BY-SA 4.0"},
                                      ensure_ascii=False) + ",",
          "  nouns: ["]
    js += ["    " + json.dumps(n, ensure_ascii=False, separators=(",", ":")) + "," for n in nouns]
    js += ["  ],", "  other: ["]
    js += ["    " + json.dumps(o, ensure_ascii=False, separators=(",", ":")) + "," for o in other]
    js += ["  ],", "});", ""]
    open(os.path.join(gdir, "freq.js"), "w", encoding="utf-8").write("\n".join(js))
    print(f"freq.js: {len(nouns)} nouns, {len(other)} other words (top {a.top} of {len(words) + len(missing)} found)", file=sys.stderr)
    if skipped:
        print("left out (spaces or not plain Turkish letters): " + ", ".join(w["tr"] for w in skipped), file=sys.stderr)
    if missing:
        print("left out (not in the frequency list): " + ", ".join(w["tr"] for w in missing), file=sys.stderr)


if __name__ == "__main__":
    main()
