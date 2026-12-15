# Whimia Town → Nazar (prototype boundary)

Whimia Town's live portal (`agent-office` / `town.js`) opens Nazar as a plain external link with **no query parameters** today. This pack adds the **Nazar-side** half of a minimal, reversible prototype contract: remember that the player arrived from Whimia (session only) and offer an **optional** return link when Whimia supplies one that passes an allowlist.

## What Nazar does

- On load, if the URL has `from=whimia`:
  - Optionally reads `return=<url-encoded HTTPS URL>` and stores it in `sessionStorage` (`ek.whimia.return`) only after validation.
  - Sets `ek.whimia.from = 1` (session only; **not** written to `ek.v1` or the cloud save).
  - Strips `from` and `return` from the address bar with `history.replaceState` so bookmarks and screenshots stay clean.
- **Ayarlar › Kayıt** gains:
  - A note row: you came from Whimia; Nazar's save stays on this device.
  - A **Whimia Town'a dön** row only when a validated return URL exists (`g-whimia-return` navigates there in this tab).
- Direct Nazar entry (no `from=whimia`) is unchanged. No Whimia identity, passport, or shared player id is read or sent.

## Return URL allowlist (Nazar)

Nazar **does not** trust arbitrary `return` values. Stored return URLs are normalized: **query and fragment are stripped** so tokens never ride on the link Nazar keeps.

| Rule | Allowed |
| --- | --- |
| Scheme | `https:` only on `whimia.vandraventures.com` (see `WHIMIA_RETURN_HOSTS`); `http:` only for `localhost` / `127.0.0.1` dev |
| Path | `/town.html` (Town prototype) or `/` (Home on the same Whimia server) |
| Query / hash | Ignored (cleared before store); Whimia must not put passcodes on `return` |

Reject everything else (other hosts, `javascript:`, deep paths, third-party sites).

## Whimia-side link contract (Game Designer / `town.js`)

Enter Nazar (new tab), no identity payload:

```text
https://nazar.elijahmurray.com/?from=whimia&return=<encodeURIComponent(location.origin + '/town.html')>
```

Do **not** append `location.search` or fragments to `return` (Home passcodes and other private query params must not be sent to Nazar). Players return to Town without a token in the URL; they re-authenticate to Home if needed. Hosted return uses `https://whimia.vandraventures.com/town.html` only.

## Out of scope (protocol-spec / passport.md)

Pairwise ids, presentations, grants, avatar restyling, and "Come in as your Whimia character" remain design-only. This increment does not implement them.

## Code

- `games/nazar-tr/integrations/whimia.js` — parsing, allowlist, UI hook, action.
- `engine/core/settings.js` — `settingsSaveRows` filter hook at the end of `saveRows`.

Tests: `games/nazar-tr/tests/shoot57.py`.