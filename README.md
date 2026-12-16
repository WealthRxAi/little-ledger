# Little Ledger

A free money plan for new and expecting parents: the $1,000 child-account checker, a dated task plan from pregnancy to 18, guides and small calculators. Every number on the page comes from `public/content.js`, each with its source and the date it was checked.

This repo is the standalone version of the Little Ledger page that lives on claude.ai, so it can have a public address (for example `littleledger.vercel.app`) that marketing can link to.

## What is in it

| Path | What it does |
| --- | --- |
| `public/index.html`, `public/content.js` | The page. Same code as the claude.ai version; when it runs outside claude.ai it counts through `/api/track`, keeps saved plans in the visitor's own browser (localStorage), and says plainly that Ask and email reminders are not switched on. |
| `api/track.js` | Vercel serverless counter. Accepts `visit`, `checker_start`, `plan_saved`, `reminder_signup`. Writes one JSON line per event to the function log (`{"evt":"ll_track","kind":"visit",...,"bot":false}`). Never logs IP, full user agent or email. |
| `supabase/schema.sql` | Optional tables if you want counts kept in a database. Not applied anywhere. |
| `test/track.test.js` | `npm test` (Node 20+, no packages). |

## Put it online (Salman's one step)

In Vercel: **Add New → Project → Import `WealthRxAi/little-ledger`**, leave every setting at its default, and **Deploy**. The code is on branch `jarvis/little-ledger-site`; either pick that branch as the production branch in the import screen, or first make it the repo's main branch on GitHub. No environment variables are needed, and the Hobby (free) plan is enough.

Then set the project's domain name under **Settings → Domains** (for example `littleledger.vercel.app`).

## Reading the counts

**Without a database (default):** Vercel → the project → **Logs**, filter `ll_track`. Each line has `kind` and `bot`. Hobby keeps runtime logs for a short time only (about an hour), so for counts over days use the optional database below.

**With Supabase (optional):** run `supabase/schema.sql` once in a Supabase project, then add two environment variables to the Vercel project and redeploy:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | the project URL, `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | the project's service-role key (server only; never put it in `public/`) |

Events then land in `public.ll_events` and reminder emails in `public.ll_reminders`; the page tells visitors "Done. Reminders will go to …" only once they really are stored. Daily counts, people only:

```sql
select date_trunc('day', created_at) as day, kind, count(*)
from public.ll_events where not bot group by 1, 2 order by 1 desc, 2;
```

## Develop

```
npm test
npx vercel dev   # optional, serves public/ and api/ locally
```
