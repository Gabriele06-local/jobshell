# jobshell.dev website

Static site on Cloudflare Pages (project `jobshell`) plus two Pages Functions for the waitlist.

| URL | What |
| --- | --- |
| `/` | Platform validation landing: counter, waitlist form, FAQ (IT default, EN, ES) |
| `/app/` | The previous home: app downloads, features, version status, changelog link |
| `/install-macos.html` | macOS install guide (unchanged, now links back to `/app/`) |
| `POST /api/waitlist` | Sign-up |
| `GET /api/waitlist/stats` | Public counter: total, per role, latest 5 as initials + role + city |

## Run locally (demo mode, no services, no keys)

```sh
node scripts/dev-website.mjs        # builds, then serves http://localhost:8788
node --test "scripts/tests/*.test.mjs"
```

Without a D1 binding the API keeps sign-ups in memory: nothing is persisted and the counter shows a
"demo mode" notice. Restarting the server resets it to zero.

## How sign-ups and the counter work

- `functions/_lib/waitlist.js` holds validation, storage and stats; the two route files are thin wrappers.
- Validation runs in the browser and again on the server (name, email, role, GDPR consent required; city and interests optional).
- Duplicate email returns `409` (shown as "sei già dei nostri"); invalid input `400` with the failing fields.
- Honeypot: a hidden `website` field. Bots get a normal-looking success and nothing is stored.
- Cross-origin POSTs are refused (`403`). A best-effort per-isolate limiter allows 5 sign-ups per hour per IP (`429`).
- The stats endpoint never returns an email; the public list shows initials, role and city only.
- Only real sign-ups are counted: an empty table shows "Sii il primo ad aderire".

## Going online

1. Create the database and apply the schema:
   `wrangler d1 create jobshell-waitlist`, then `wrangler d1 execute jobshell-waitlist --remote --file migrations/0001_waitlist.sql`.
2. In the Pages project `jobshell` → Settings → Bindings, add a D1 binding named `DB` (production and preview).
3. Privacy contact: set `JOBSHELL_CONTACT_EMAIL` in the deploy environment. Without it the "delete my data" link points to the GitHub issues page, which is not a good place for personal data.
4. Add a Cloudflare rate-limiting rule on `POST /api/waitlist` (the in-code limiter is per isolate, not global).
5. Deploy as usual (`scripts/deploy-website.sh` or the `site` workflow). `wrangler pages deploy` run from the repo root picks up `functions/` automatically.
6. Have the privacy text reviewed (controller identity, retention, legal basis) before collecting real data.

The CSP in `website/_headers` already allows what the landing needs (same-origin scripts, styles and `fetch`).
