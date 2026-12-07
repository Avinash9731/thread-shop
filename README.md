# THREAD shop on Cloudflare

Static site (`public/`) plus the API as one Cloudflare Worker (`src/worker.mjs`, `api/`, `lib/`). Database is Cloudflare D1 (`thread-shop`, bound as `DB` in `wrangler.jsonc`); tables are created on first request.

## Variables (Cloudflare > Workers & Pages > thread-shop > Settings > Variables and secrets)


| Name | Type |
|---|---|
| SESSION_SECRET | Secret |
| ADMIN_PASSWORD | Secret |
| ADMIN_USER | Text (default `admin`) |
| RAZORPAY_KEY_ID | Text |
| RAZORPAY_KEY_SECRET | Secret |
| TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID | optional order alerts |
| WHATSAPP_PHONE, CALLMEBOT_KEY | optional order alerts |

## Pages not in the repo yet
`scripts/pull.mjs` runs before each deploy and downloads the pages and images still missing from `public/` from the old site.
Once, from this folder, run `npm install && npm run pull`, then commit `public/`. After that the old site is not needed.

## Admin API
`api/admin.js` is a placeholder. Copy the real one from the old site over it.

## Photos uploaded in the admin
Stored in D1 (table `images`). Photos uploaded before the move are copied over from the old site the first time they are viewed.
