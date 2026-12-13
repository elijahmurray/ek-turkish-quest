# Ek — a Turkish quest

A cozy pixel-art game for learning Turkish by talking. Land in Çamlıköy with your grandmother Nermin's nazar, gather the scattered words of her book, tame them at the tea garden, and talk your way to Istanbul.

**Play:** open `index.html` (GitHub Pages serves it as is). Progress saves in your browser.

## AI conversations
Villagers can talk freely, judge what you say and remember you. That needs Claude:

- **Bring your own key** — in the game: ☰ → Ayarlar → paste an Anthropic API key. It stays in your browser and goes only to Anthropic.
- **Host it with your key** — deploy this repo to Railway (or any Node 18+ host), set `ANTHROPIC_API_KEY`, and `npm start`. The server proxies AI calls with a per-IP hourly limit (`EK_CALLS_PER_HOUR`, default 120) and a total cap across all players (`EK_CALLS_PER_DAY`, default 1500, rolling 24h). Model: `EK_MODEL` (default `claude-haiku-5-5`).

Without either, the game still works with scripted lines and multiple choice.

## Developing

Source lives in the repo root and builds into one HTML file. Start with `CLAUDE.md`, then `docs/ARCHITECTURE.md`. `docs/AUDIT.md` lists known issues and a suggested cleanup order.

```bash
python3 build.py               # index.html (artifact build)
python3 build_standalone.py    # dist/ (GitHub Pages / Railway)
python3 tests/run_all.py       # engine + browser regressions
```
