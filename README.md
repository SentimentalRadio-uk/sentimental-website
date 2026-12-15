# Sentimental Radio website

The website for Sentimental Radio (sentimentalradio.co.uk). Built by build.py and published on Netlify.

## Cloudflare Pages (from 7 Dec 2026)
- Branch `cloudflare` builds on Cloudflare Pages (main still builds on Netlify until the move is finished).
- Build: `pip install -r requirements.txt && python3 build.py && cp static/_redirects site/_redirects`, output `site`.
- `functions/` = Pages Functions (now playing with KV bound as `NP`, noindex middleware, catch-up feeds). A scheduled Worker calls `/api/nowplaying?refresh=1` every minute.
- From 9 Dec 2026 `main` and `cloudflare` hold the same code (main had been failing preview builds because it lacked static/_redirects).
- Contact form → the DASHBOARD (https://dashboard.johndash.media/api/siteform/sentimental), emailed to the people set in Admin › People › Website messages. FormSubmit closed down 15 Dec 2026.
