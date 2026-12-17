# Ek — a Turkish quest

A cozy pixel-art game for learning Turkish by talking. Land in Çamlıköy with your grandmother Nermin's nazar, gather the scattered words of her book, tame them at the tea garden, and talk your way to Istanbul.

**Play:** open `index.html` (GitHub Pages serves it as is). Progress saves in your browser.

## AI conversations
Villagers can talk freely, judge what you say and remember you. That needs Claude:

- **Bring your own key** — in the game: ☰ → Ayarlar → paste an Anthropic API key. It stays in your browser and goes only to Anthropic.
- **Host it with your key** — deploy this repo to Railway (or any Node 18+ host), set `ANTHROPIC_API_KEY`, and `npm start`. The server proxies AI calls with a per-IP hourly limit (`EK_CALLS_PER_HOUR`, default 120) and a total spend cap across all players (`EK_DAILY_BUDGET_USD`, default 10, per UTC day; over it the server answers 429). Cost is worked out from the token usage Anthropic reports, at `EK_PRICE_IN_PER_MTOK` / `EK_PRICE_OUT_PER_MTOK` (defaults 0.10 / 0.50, Claude Haiku 5.5 list prices; set them if you change the model). Check spend at `GET /api/budget`. The counter is in memory and resets on redeploy or restart, so keep a spend limit in the Anthropic console as the hard backstop. Optional neural voice: set `GOOGLE_TTS_API_KEY` (an API key restricted to Cloud Text-to-Speech) or `GOOGLE_TTS_CREDENTIALS` (a service-account JSON key) and the game speaks with Google's Chirp 3 HD voices (`EK_TTS_VOICE_TR`, default `tr-TR-Chirp3-HD-Aoede`). Speech is charged to the same daily budget at `EK_TTS_PRICE_PER_MCHARS` (default 30); repeated lines are cached (in memory, or, for published text, on disk with `EK_TTS_CACHE_DIR`). Without it, or when the budget runs out, the game uses the browser's voice. Model: `EK_MODEL` (default `claude-haiku-5-5`).
- **Accounts and credits (optional, Postgres)** — add a Postgres database and set `DATABASE_URL` (on Railway: add the Postgres plugin and reference its URL). The schema is created on startup. Then anyone can play with no sign-up: each browser gets an anonymous player through an httpOnly cookie (`ek_p`, a random token; only its SHA-256 is stored), the game's cloud sync saves to the server, and each player gets a free daily AI + voice allowance (`EK_FREE_USD_PER_DAY`, default 0.50 for Nazar, resets at midnight UTC), then any paid balance (scaffold only, no payments yet). Free spend per IP per day is capped at `EK_FREE_IP_MULT` × the allowance (default 3). `EK_DAILY_BUDGET_USD` stays the hard cap for everyone and is kept in the database, so redeploys don't reset it. A player can ask for a **save code** (6 words) to carry their progress to another browser. Endpoints: `GET /api/me` → `{saved, creditsLeft}` (0..1 of today's allowance), `POST /api/save-code` (returns the code once; `?rotate=1` makes a new one and signs out other browsers), `POST /api/restore {code}` (about 10 tries per IP per hour), `GET /api/save`, `PATCH /api/save?player=<id>&rev=<n>` (JSON, 2 MB per player, 409 on a stale revision or switched account), `PUT /api/save {rev, docs}` (409 on a stale `rev`). When a player's credits run out, AI and uncached voice calls answer `429 {"error":"credits"}` and the game says the credits come back tomorrow; training still works. Optional: `EK_PG_POOL` (connections, default 10). Without `DATABASE_URL` the server works exactly as described above.

Without either, the game still works with scripted lines and multiple choice.

## Developing

Source lives in the repo root and builds into one HTML file. Start with `CLAUDE.md`, then `docs/ARCHITECTURE.md`. `docs/AUDIT.md` lists known issues and a suggested cleanup order.

```bash
python3 build.py               # index.html (artifact build)
python3 build_standalone.py    # dist/ (GitHub Pages / Railway)
python3 tests/run_all.py       # engine + browser regressions
```

## Feedback

Players can send feedback from the bag (Geri bildirim). Each message is logged as a `[feedback] {json}` line in the server logs, and posted to `EK_FEEDBACK_WEBHOOK` (a Slack or Discord incoming-webhook URL) when that variable is set.

## Credits

Nazar's everyday words are ranked with Hermit Dave's [FrequencyWords](https://github.com/hermitdave/FrequencyWords) Turkish list, built from OpenSubtitles 2018 (opensubtitles.org via opus.nlpl.eu) and licensed CC-BY-SA 4.0. The derived word list (`games/nazar-tr/words/freq_gloss.txt`, `freq.js`) is CC-BY-SA 4.0 too; see `games/nazar-tr/words/CREDITS.md`. About 60 culture words that are too rare in subtitles (simit, ayran, vapur, baklava, imece…) were chosen and glossed by hand for Nazar (`games/nazar-tr/words/culture.js`).
