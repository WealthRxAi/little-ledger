# Little Ledger

Your baby's money plan: every money step from pregnancy to 18, in order, with dates.
Live at https://littleledger.wealthrx.ai. Made by WealthRx AI LLC. Education, not advice.

Static site + installable app (PWA). No build step: Vercel serves the folder as is.

- `index.html`, `styles.css`, `app.js`: the app (answers and plan stay on the visitor's device)
- `calc.js`: tax and money calculations (2026 rules)
- `content.js`: guides and plan rules
- `facts.js`: dated facts with official sources, refreshed weekly
- `codes.js`: hashed Setup codes (the codes themselves are not in this repo)
- `manifest.webmanifest`, `sw.js`, `icons/`: install and offline support
