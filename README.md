# Little Ledger

Your baby's money plan: every money step from pregnancy to 18, in order, with dates.
Live at https://wealthrxai.github.io/little-ledger/ (moves to https://littleledger.wealthrx.ai once that DNS record exists; change every URL together). Made by WealthRx AI LLC. Education, not advice.

Static site + installable app (PWA) in `public/`, no build step. `.github/workflows/pages.yml` tests and publishes `public/` to GitHub Pages on every push to `main`; `vercel.json` serves the same folder on Vercel.

- `public/index.html`, `styles.css`, `app.js`: the app (answers and plan stay on the visitor's device)
- `calc.js`: tax and money calculations (2026 rules)
- `content.js`: guides and plan rules
- `facts.js`: dated facts with official sources, refreshed weekly
- `codes.js`: hashed Setup codes (the codes themselves are not in this repo)
- `manifest.webmanifest`, `sw.js`, `icons/`: install and offline support
