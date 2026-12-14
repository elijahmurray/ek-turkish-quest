#!/usr/bin/env python3
"""Step 1 of the frequency word list (games/<pack>/words/freq.js): group a raw frequency list's inflected forms under
their base word and print the base words by total count, for a person to review and gloss.

    python3 tools/freq_candidates.py tr_50k.txt --top 3500 > candidates.tsv

Input: Hermit Dave's FrequencyWords (github.com/hermitdave/FrequencyWords, content/2018/tr/tr_50k.txt, built from
OpenSubtitles 2018; content CC-BY-SA 4.0), one "word count" per line.
Cleaning: tokens with digits, one letter, apostrophes or letters Turkish doesn't use (q, w, x) are dropped. Grouping is a
plain suffix stripper (no analyzer): a form joins a shorter form when that shorter form is in the list itself and is
used at least 30% as often (so "kitabı" joins "kitap", "geliyorum" joins "gel", but "zaman" stays "zaman" rather than
"zam"). It errs both ways; names, profanity, English noise and wrong groupings are removed in the reviewed gloss file
(tools/freq_build.py reads that file, not this output)."""
import re
import sys
import argparse

TR = re.compile(r"^[a-zçğıöşüâîû]+$")
FRONT = set("eiöü")
SUFFIXES = sorted(set("""
lar ler ları leri ların lerin lara lere larda lerde lardan lerden larla lerle
ım im um üm ın in un ün ı i u ü yı yi yu yü sı si su sü
ımız imiz umuz ümüz ınız iniz unuz ünüz
da de ta te dan den tan ten a e ya ye
nın nin nun nün ın in un ün la le yla yle ca ce ça çe ki
dır dir dur dür tır tir tur tür
yor ıyor iyor uyor üyor yorum ıyorum iyorum uyorum üyorum yorsun ıyorsun iyorsun uyorsun üyorsun
yoruz ıyoruz iyoruz uyoruz üyoruz yorlar ıyorlar iyorlar uyorlar üyorlar yorsunuz ıyorsunuz iyorsunuz uyorsunuz üyorsunuz
mıyor miyor muyor müyor mıyorum miyorum muyorum müyorum mıyorsun miyorsun muyorsun müyorsun
dı di du dü tı ti tu tü dım dim dum düm tım tim tum tüm dın din dun dün tın tin tun tün dık dik duk dük tık tik tuk tük
dınız diniz dunuz dünüz tınız tiniz tunuz tünüz dılar diler dular düler tılar tiler tular tüler
mış miş muş müş mışım mişim muşum müşüm mışsın mişsin muşsun müşsün
acak ecek yacak yecek acağım eceğim yacağım yeceğim acaksın eceksin yacaksın yeceksin acağız eceğiz yacağız yeceğiz
ar er ır ir ur ür arım erim arsın ersin ırım irim urum ürüm
ma me mak mek mayı meyi maya meye malı meli malıyım meliyim malısın melisin
abil ebil yabil yebil abilir ebilir yabilir yebilir abilirim ebilirim yabilirim yebilirim
sa se sam sem san sen sak sek
ın in un ün yın yin yun yün ınız iniz unuz ünüz yın yin
alım elim yalım yelim
an en yan yen dık dik duk dük tık tik tuk tük dığı diği duğu düğü tığı tiği tuğu tüğü
arak erek yarak yerek ınca ince unca ünce yınca yince
""".split()), key=len, reverse=True)
UNSOFT = {"b": "p", "c": "ç", "d": "t", "ğ": "k", "g": "k"}


def stems(t):
    """every shorter form reachable by removing up to four suffixes (with consonant unsoftening and a dropped stem vowel)"""
    out, todo = set(), [(t, 0)]
    while todo:
        w, d = todo.pop()
        if d >= 4:
            continue
        for s in SUFFIXES:
            if w.endswith(s) and len(w) - len(s) >= 2:
                b = w[: -len(s)]
                vs = {b}
                if b[-1] in UNSOFT:
                    vs.add(b[:-1] + UNSOFT[b[-1]])
                if "yor" in s and b[-1] not in "aeıioöuü":  # bekl+iyor ← bekle: only -iyor narrows a stem vowel
                    vs.add(b + ("e" if (set(b) & FRONT and not set(b[-2:]) & set("aıou")) else "a"))
                for v in vs:
                    if v not in out:
                        out.add(v)
                        todo.append((v, d + 1))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("--top", type=int, default=3500)
    a = ap.parse_args()
    cnt = {}
    for line in open(a.src, encoding="utf-8"):
        p = line.split()
        if len(p) != 2:
            continue
        w, c = p[0].lower(), int(p[1])
        if len(w) < 2 or not TR.match(w):
            continue
        cnt[w] = cnt.get(w, 0) + c
    base = {}
    for w in sorted(cnt, key=lambda x: -cnt[x]):
        cands = [s for s in stems(w) if s in cnt and cnt[s] >= 0.3 * cnt[w]]
        # the shortest confirmed stem, then follow it to its own base
        b = min(cands, key=lambda s: (len(s), -cnt[s])) if cands else w
        while base.get(b, b) != b:
            b = base[b]
        base[w] = b
    tot, forms = {}, {}
    for w, b in base.items():
        tot[b] = tot.get(b, 0) + cnt[w]
        forms.setdefault(b, []).append(w)
    order = sorted(tot, key=lambda b: -tot[b])[: a.top]
    for i, b in enumerate(order, 1):
        fs = sorted(forms[b], key=lambda x: -cnt[x])
        print(f"{i}\t{b}\t{tot[b]}\t{' '.join(fs[:6])}")


if __name__ == "__main__":
    sys.exit(main())
