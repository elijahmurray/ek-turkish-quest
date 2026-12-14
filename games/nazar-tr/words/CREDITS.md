# Credits: Nazar's everyday-word list

`freq_gloss.txt` and `freq.js` in this folder rank Nazar's everyday words using:

- **FrequencyWords** by Hermit Dave: https://github.com/hermitdave/FrequencyWords
  Turkish list `content/2018/tr/tr_50k.txt` (the 50,000 most frequent words), taken from commit `525f9b5`.
- It is built from the **OpenSubtitles 2018** corpus (http://www.opensubtitles.org, via OPUS: http://opus.nlpl.eu/OpenSubtitles2018.php;
  P. Lison and J. Tiedemann, "OpenSubtitles2016: Extracting Large Parallel Corpora from Movie and TV Subtitles", LREC 2016).

FrequencyWords' content is licensed **CC-BY-SA 4.0** (https://creativecommons.org/licenses/by-sa/4.0/); its code is MIT.

What we changed: we did not ship the raw list. We reviewed base words by hand and added English glosses, plurals,
Turkish softening and vowel-drop flags, and topics. We dropped names, profanity, crime and violence words, English
noise, numbers and one-letter tokens. Then we ranked each word by the summed counts of all its inflected forms in the list
(`tools/freq_build.py`). These two derived files (`freq_gloss.txt`, `freq.js`) are shared under the same licence,
**CC-BY-SA 4.0**. The rest of Nazar is not covered by it.

The game credits the list under Ayarlar › Kayıt › Emeği geçenler (`game.json` `branding.credits`).
