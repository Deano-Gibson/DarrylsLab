# DL Coaching

A Vite multi-page site for DL Coaching. The public pages are `index.html`, `about.html`, `in-person.html`, `terms.html`, `account.html`, `online.html`, and `connect-calendar.html`; Vercel functions under `api/` handle accounts, Google Calendar availability, and booking. **Online payments are paused:** signed-in customers book without buying or spending credits and arrange payment directly with Darryl. Checkout is disabled; the signed Stripe webhook remains available for any legacy payments. Complete the configuration and checks in [the deployment runbook](docs/deployment.md) before launch.

## Project layout

```text
api/                  Vercel HTTP entrypoints only
server/               Server-only Neon, Stripe, and Calendar logic
src/pages/            Browser scripts for live pages
src/styles/           Shared CSS foundation and page styles
public/assets/        Static images and favicon
database/             Reviewed SQL setup (not an applied migration)
scripts/              One-time Google Calendar authorization helper
tests/                Automated tests
docs/                 Architecture and deployment guidance
archive/prototypes/   Preserved, non-deployed browser-only demos
```

The HTML files remain at the root because Vite uses them as explicit page entrypoints. The archived booking, dashboard, and original online-intake prototypes are not included in the production build. The public `online.html` now explains the service without pretending to submit a lead.

## Local checks

### Website and enquiry updates

`about.html` uses Darryl's supplied biography and optimised photos. Navigation links
to the new page; the existing homepage `#about` section and all earlier page URLs
remain available. The new page is included in the Vite build and sitemap.

Displayed in-person prices now match the supplied price list: £30 for one session,
£110 for four, £210 for eight, £290 for twelve, and the monthly offer at £229.
The monthly offer includes two in-person PT sessions a week, a custom workout plan,
a nutrition plan, weekly check-ins and full-time support.
Payment is still arranged directly with Darryl. Server-side payment amounts and
legacy Stripe fulfillment are unchanged; checkout remains disabled. Do not change
legacy fulfillment amounts to match these display prices when enabling future offers.

This phase requires no database migrations, service credentials, or hosting changes.
`npm run dev` previews the website; it does not serve the Vercel API routes. Use it
to review `/about.html`, `/#about`, navigation, and the package information on
`/account.html`. Live sign-in, enquiry delivery, and booking need their existing
services and are outside the local visual check.

The training terms retain Darryl's 27 November conditions, including
package expiry and the 24-hour cancellation policy. The free offer starts with a
free 45-minute first training session, as specified in the 3 December price list. Existing
agreements are not changed retrospectively.

New enquiry confirmations attach the original 3 December price list and matching
6 December terms in Darryl's original format from `server/documents/`. Run
`python scripts/build-coaching-terms.py` (requires ReportLab and PyMuPDF) to rebuild
the first page using current website prices and validity wording. Pages 2 and 3
are retained exactly from his original PDF, including their formatting.
Darryl must confirm validity for the new 12-session package and conditions for the
monthly offer before purchase.
Their version is stored in the existing outbox payload; legacy queued emails retain
their original content. No schema migration is required. Vercel explicitly bundles
the PDFs with `api/enquiries.js`. No PDFs or credentials are exposed by Vite.
Deployment and actual inbox receipt must be checked separately from local tests.

### Commands

```sh
npm ci
npm test
npm run build
npm run dev
```

Configure the Neon and service variables in `.env.example`, then run `npm run db:setup` for the chosen Neon branch. Use `vercel dev` for `/api/*`; Vite alone does not run those endpoints. Never put server secrets in `VITE_` variables.

For Google Calendar, configure the server variables in `.env.example` and add
`https://YOUR_DOMAIN/api/google-calendar-callback` as an authorized redirect URI
in the Google OAuth client. Send Darryl `https://YOUR_DOMAIN/connect-calendar.html`.
He signs into Google on his own device and approves calendar access. Only the
configured `GOOGLE_OWNER_EMAIL` is accepted. The refresh token is encrypted in
Neon; it never needs to be copied from his device or placed in browser storage.
See [the hosted connection setup](docs/calendar-connection.md).

`npm run calendar:connect` remains a local development helper. Hosted deployments
use the encrypted database connection. Published `training_slots` are still required.

See [architecture](docs/architecture.md) for boundaries and booking invariants, and [deployment](docs/deployment.md) for the service configuration and launch checklist.
