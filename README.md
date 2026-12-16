# The Solian Wolves website

Static site in `public/`, quote form API in `functions/api/quote.js`, requests saved in Cloudflare D1 (`solian-wolves-website-db`) and emailed through Resend.

## How deployment works
This repository is connected to a Cloudflare Pages project named `solian-wolves-site`.
Pushing to the `main` branch publishes the site automatically. No build step is needed.

## Editing the site
- Page content and design: `public/index.html`
- Quote form logic: `functions/api/quote.js`
- Database table: `schema.sql` (already applied to the live database)

## Settings that live in Cloudflare, not in this repo
- `RESEND_API_KEY` secret: Pages project > Settings > Variables and Secrets (Production)
- hello@solianwolves.com forwarding: Cloudflare Email Routing

## Test the form after a deploy
`curl -X POST https://solian-wolves-site.pages.dev/api/quote -H "content-type: application/json" -d '{"name":"Test","email":"test@example.com","details":"Testing the quote form"}'`
Expect `{"ok":true}`, a new row in D1 and an email at hello@solianwolves.com.
# The-Solian-Wolves-Software-Company-Website
