# Sentimental Radio website

The website for Sentimental Radio (sentimentalradio.co.uk). Built by build.py and published on Netlify.

## Cloudflare Pages (from 7 Dec 2026)
- Branch `cloudflare` builds on Cloudflare Pages (main still builds on Netlify until the move is finished).
- Build: `pip install -r requirements.txt && python3 build.py && cp static/_redirects site/_redirects`, output `site`.
- `functions/` = Pages Functions (now playing with KV bound as `NP`, noindex middleware, catch-up feeds). A scheduled Worker calls `/api/nowplaying?refresh=1` every minute.
- `/api/xmas` (Sentimental Christmas, until 26 Dec 2026): functions/api/xmas.js + functions/_lib/xmas.js, stored in D1 as sentimental:xmas. Refreshed every minute by the same tick Worker call (`/api/nowplaying?refresh=1` also polls the Christmas feed), replacing Netlify's xmas-poll.
- From 9 Dec 2026 `main` and `cloudflare` hold the same code (main had been failing preview builds because it lacked static/_redirects).
- Contact form → the DASHBOARD (https://dashboard.johndash.media/api/siteform/sentimental), emailed to the people set in Admin › People › Website messages. FormSubmit closed down 15 Dec 2026.
