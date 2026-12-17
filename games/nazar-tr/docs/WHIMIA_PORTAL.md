# Whimsia → Nazar portal

Whimsia (`agent-office` / `town.js`, at https://whimsia.vandraventures.com since 2026-12-16; the old
https://whimia.vandraventures.com 301-redirects there) sends players to Nazar in the **same tab** with exactly two
parameters. No token, id or name is sent.

```text
https://nazar.elijahmurray.com/?from=whimsia&return=<encodeURIComponent('https://whimsia.vandraventures.com/town.html')>
```

Whimsia's Town portal sends `from=whimsia`; `from=whimia` (older links) is accepted too. Player-facing text says **Whimsia**.

## Full-screen frame

```html
<iframe src="https://nazar.elijahmurray.com/?from=whimsia&amp;embed=whimsia&amp;return=https://whimsia.vandraventures.com/town.html"
        allow="autoplay; microphone; fullscreen"></iframe>
```

The server sends `frame-ancestors 'self' https://whimsia.vandraventures.com`. Local development with
`NODE_ENV=development` outside Railway also allows `http://localhost:*`. The old alias can receive a return
link but cannot frame the game. No X-Frame-Options header overrides this policy.

Only a framed page with `embed=whimsia` hides the Back buttons on arrival, title, bag and settings.
Town draws its own Back button. Nazar posts `{type: 'nazar:ready'}` once at the title and
`{type: 'nazar:exit'}` on return (B on arrival, title or bag). Both go only to
`https://whimsia.vandraventures.com`. Town should check both `event.origin === 'https://nazar.elijahmurray.com'`
and `event.source === iframe.contentWindow`. Neither message contains identity or game data.
The same URL opened at the top level keeps the same-tab flow.

### Anonymous saves inside the frame

The first arrival offers **Kodum var**. Bring a permanent recovery code or an unexpired one-use
transfer code from the original Nazar session. Paste it inside Nazar. Whimsia never handles it.
A save cannot be identified from a Town visit. The frame cannot see a Safari-only game automatically.

The frame sends `X-EK-Session: new` on first use and omits cookies. `POST /api/session` (fresh guest)
and `POST /api/restore` (valid code) can issue a new token. Subsequent requests to Nazar's own
account, speech and conversation endpoints send that token as `X-EK-Session`. The API ignores
cookies when this header is present. First-party players still use their HttpOnly cookie.
No session credential belongs in URLs, logs, parent messages or game backups.

The browser keeps the frame token separately in `ek.frame.session` and the game in `ek.frame.v1`.
If local storage is unavailable, session storage can carry the token. If both are blocked, the account
syncs from memory for this visit. Keep the permanent code to return. Sign-out clears the frame
credential. Rotation signs out other sessions. The same cloud revision rules apply across devices.

## The one setting

`games/nazar-tr/game.json`:

```json
"integrations": { "whimia": { "origin": "https://whimsia.vandraventures.com", "alsoAllow": ["https://whimia.vandraventures.com"],
  "home": "/town.html", "from": ["whimia", "whimsia"] } }
```

`origin` is Whimsia's home (the fallback Back goes to `<origin>/town.html`); `alsoAllow` lists older origins whose return
URLs are still accepted, so old links keep working. If the domain is renamed again, change `origin`, move the old one into
`alsoAllow`, and rebuild.

## What Nazar does

- **On load** with `from=whimia` (or `whimsia`): sets `ek.whimia.from` in `sessionStorage`, keeps `return` only if its
  origin equals `origin` or one in `alsoAllow` exactly (scheme, host and port), with the query and fragment dropped; otherwise nothing is kept and
  "Back" goes to `<origin>/town.html`. A later entry with a bad or missing `return` clears an older good one.
  `from` and `return` are removed from the address bar (`history.replaceState`).
- **Local testing:** `http(s)://localhost` and `127.0.0.1` returns are accepted only when Nazar itself runs locally
  (`file:`, `localhost`, `127.0.0.1`), never on the live site.
- **Arrival card**, once per tab session (`ek.whimia.seen`): the title opens with "Kapıdan geçtin! · Through the portal",
  Nermin's nazar bead glowing. Its button is the title's own: **Başla** (new players → Nermin's letter) or **Devam et**
  (returning players → straight into their save). Same-tab arrivals have a **Whimsia'ya dön** button. ×, a tap outside the card or
  Esc closes it to the title (which has the Back button too), so a phone with no keyboard is never stuck.
- **"Whimsia'ya dön · Back to Whimsia"** (key **B**, tap, `select` sound) on the title screen and at the top level of the
  bag, and the row in Ayarlar › Kayıt. Navigates in the same tab.
- The welcome teaches “Hoş geldin!” and its reply, “Hoş bulduk!” Leaving shows “Görüşürüz!” while pending save changes flush. The next explicit crossing welcomes the player back with “Yine hoş geldin!” Reloading the title itself skips the card.
- **Saves:** no portal state is written to `ek.v1` or the cloud save. entry does not reset a save. Portal flags live in
  `sessionStorage` (`ek.whimia.from`, `ek.whimia.return`, `ek.whimia.seen`).
- Direct entry (no `from`) is unchanged.

A portal entry always shows the title screen, even in automated (Playwright/webdriver) runs that otherwise skip it
(`titleWanted` hook), so the card and the Back button are there for every arrival. Both Back buttons carry
`data-act="g-whimia-return"`.

**Seeding a save in a test:** `ek.v1` is `{ cards, settings: { …, game }, log }`, not the game object. Inside the page's
scope (the test harness's `__ek` hook) use `const g = game(); …; persistGame();`; from an outside script (Playwright
`page.evaluate`, where only `game()` is global) write
`localStorage.setItem('ek.v1', JSON.stringify({ cards: {}, log: {}, settings: { v: 2, game: g } }))` and reload. Writing `game()` straight into `ek.v1` makes a blob with no `cards`, which Nazar
ignores, so it starts a new game (Başla).

## Out of scope

Shared identity, passports, progress sharing and account information carried back to Whimsia.

## Code

- `games/nazar-tr/integrations/whimia.js`: parsing, the origin check, the button, the arrival card, storybook states.
- Engine hook points: `outLinks` (title + bag buttons), `titleArrive` (the title's opening card), `settingsSaveRows`.
- `engine/server/server.js` sends the page brotli- or gzip-compressed when the browser accepts it.

Tests: `games/nazar-tr/tests/shoot57.py` (screenshots in `shots/whimia-*` and `shots/sbk-whimia-*`), `engine/tests/hooks_check.py`, `engine/tests/server_accounts.js` and `engine/tests/standalone_accounts.py`.
