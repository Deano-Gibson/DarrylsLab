# Deployment runbook

The account stack is Neon Postgres + Neon Auth, Google Calendar, and Vercel Functions. Online payments are paused. Customers book without credits and arrange payment directly with Darryl. Complete the checks below before opening bookings.

## Environment

Set the Neon and Google values in [`.env.example`](../.env.example) in Vercel Production, Preview, and local development as appropriate. `DATABASE_URL`, Stripe keys, and Google credentials are server-only. `VITE_NEON_AUTH_URL` is public and must match `NEON_AUTH_URL`; the JWKS URL is the Auth URL plus `/.well-known/jwks.json`. Use the endpoint URLs supplied by Neon for the same database branch as `DATABASE_URL`.

The ignored local `.env` is now in `KEY=value` form. Do not commit it. Add the same values to Vercel; local files do not reach production automatically. Redeploy after adding variables. Stripe keys are optional and only needed to fulfill legacy payments.

## Initial setup

1. In Neon, enable Auth for the database branch, add the production domain and local development origin as trusted origins, and configure email delivery. The current account page uses email/password signup. Enable email verification and password-reset emails before launch; review Neon Auth's password and rate-limit settings. Test signup, sign-in, sign-out, and a second user's isolation. The current branch's Auth config does **not** require email verification yet.
2. Run `npm run db:setup` against the intended Neon branch. This applies [`database/schema.sql`](../database/schema.sql) in a transaction and verifies the account table. It is safe to rerun for this schema version. Do not run it against a database with an unrelated existing `session_*` schema without reviewing the SQL.
3. Checkout is disabled at `/api/checkout`, even if Stripe keys are present. No Stripe setup is required for booking. Keep the signed webhook configured only if legacy checkouts still need fulfillment.
4. Follow [hosted Google Calendar setup](calendar-connection.md). Configure the exact HTTPS `PUBLIC_SITE_URL`, `GOOGLE_OWNER_EMAIL`, OAuth client ID/secret, and `CALENDAR_TOKEN_ENCRYPTION_KEY` in the server environment. Add `${PUBLIC_SITE_URL}/api/google-calendar-callback` to Google's authorized redirect URIs. Darryl then opens `/connect-calendar.html` on his own device and authorizes access; the refresh token is stored encrypted in Neon. The local helper is no longer required.
5. Darryl's confirmed schedule is every day 06:00–18:00 Europe/London, except Tuesday 13:00–18:00 and Thursday 08:00–13:00. The last session starts at 17:00. `npm run slots:publish` seeds the next 60 days; authenticated availability requests extend that rolling window automatically. Existing closed/booked rows are never reopened by publication. Both availability and booking enforce the weekly rules, and Google Calendar removes busy periods. An owner interface for closing days or individual slots remains future work.

## Launch checks

The displayed in-person catalogue is £30 for one session, Starter £110 for four,
Transformation £210 for eight, Complete £290 for twelve, and the monthly offer at £229.
The first training session is free and lasts 45 minutes.
Server-side legacy payment fulfillment amounts are unchanged.
Package prices are informational; no purchase buttons or credit requirements are shown.
Run `npm run db:setup` before deploying the booking change. It removes the credit
requirement and records whether an older booking spent a credit, so conflict
rollback cannot accidentally create credits for new bookings.

On 25 September 2026, the confirmed training schedule was published. Neon Auth's
trusted origins now include `https://darryls-lab.vercel.app`, fixing `INVALID_ORIGIN`
on signup. The browser reads the SDK session JWT and the server verifies the Auth
host as issuer and audience (without the `/neondb/auth` API path). Signup, sign-in,
sign-out, and account access are tested with temporary accounts that are removed
after verification. Darryl's calendar authorization is still required to accept bookings.
The owner allowlist, encryption key, Google client credentials, and Neon settings
are configured in Vercel Production for DKDigital / darryls-lab. The deployment
was promoted to `https://darryls-lab.vercel.app` and verified publicly. Calendar
status reports ready but not connected; checkout returns 403, unauthenticated
booking returns 401, and invalid calendar callbacks redirect safely. Darryl must
register the callback and corrected test-user email (`darryllabuschagne14@gmail.com`)
in his Google Cloud project. See the hosted setup guide for the exact address.

Run `npm test`, `npm run build`, `npm run test:db`, and `npm run test:schedule-db`, then exercise a full test
signup → availability → booking → Google event/invitation once Calendar is connected
and candidate slots are published. Verify two users racing for one slot, booking
with no credit balance, UK daylight-saving display, Calendar outages, and pending
booking reconciliation. Test calendar connection denial, wrong-account rejection, reconnect, and an expired callback. Confirm `/api/checkout` returns 403. Add privacy/terms/
cancellation and verified contact details, and confirm the domain in the sitemap
and robots file.

The site does not yet have an owner admin interface, self-service cancellations/refunds, or a working online-coaching application. Those remain launch decisions, not implemented features.

## Local development

Use `npm ci`, then `vercel dev` for the account and `/api/*` routes. `npm run dev` serves Vite pages but not the API. The `.env` connection string is not a browser value. Keep credentials out of `VITE_` variables except the public Neon Auth URL.

## Website and PDF release — December 2026

This release needs no database migration or new environment variables. Do not run
initial setup or republish slots for this content/email change. Confirm the intended
Vercel project, production Gmail configuration, and existing enquiry storage first.
`vercel.json` includes `server/documents/*.pdf` in the enquiry function; verify both
PDFs are present in the built function before promotion. Run `npm test` (including
MIME attachment and legacy outbox checks), `npm run build`, and formatting checks.
Stage and inspect the deployment before promotion. Verify receipt of both PDFs in
a controlled enquiry confirmation; do not drain or resend historical outbox rows.

## Pricing handoff — 6 December 2026

- Current state: the previous update was already live in production deployment
  `dpl_Hbc8tJ3XeswHCcnpHV8P1dSaeWu4`, despite its source changes being uncommitted.
  Public pages and deployed email source confirm the About page/photos, November
  prices/terms, and both November PDF attachments promised in the 1 December email.
  This release updates prices and new enquiry attachments to Darryl's original
  3 December price list. The public in-person page shows all offers before the
  enquiry form. Local tests (29), production build, whole-repository formatting,
  transactional database checks and desktop/mobile browser review passed.
  Temporary scripts are excluded from formatting, as they are from deployment.
  Website code and assets were committed and pushed to `main` as `eb4c7b9`.
  Production deployment `dpl_o9XH59xJ3ZGxdDQpNnNcMFs7zKYR`
  (`https://darryls-ga31mh1dv-dkdigital.vercel.app`) was staged, checked and promoted
  to `https://www.darrylslab.com/`; the apex domain redirects there successfully.
  All five public content pages show the current release. Both public About photos
  and the deployed source PDFs/email module match local file hashes. The live
  training page renders without browser console errors.
  A customer confirmation sent through the current server mail module reached
  Dean's inbox with the 83,230-byte December price list and 71,599-byte terms PDF.
  The staged enquiry API rejected an empty form with HTTP 400; the database test
  rolled back all records. A complete new production enquiry was not submitted.
- Last decision: the December PDF is the standard. The first training session is
  free and lasts 45 minutes. The 12-session package costs £290; the monthly offer
  costs £229 and includes the five benefits listed in the PDF. November queued
  confirmations retain the original November documents.
- Next action: the user authorised committing and pushing the earlier website
  work together with the December pricing update on 6 December. Release completed.
  Confirm the 12-session validity and monthly conditions directly with Darryl
  before selling those offers. The repository handoff is current; no existing
  Darryls Lab page was found in Brain and no client project page was added there.
- How to verify: run `npm test`, `npm run build`, and `npm run format:check`;
  review `/in-person.html`, `/account.html`, and `/terms.html` on desktop and
  mobile. Confirm a new enquiry records `coaching-2026-12-03` and receives the
  December price list plus November terms, without retrying historical messages.

## Matching terms PDF — 6 December 2026

- Current state: revised terms are generated from `terms.html` as
  `server/documents/dl-coaching-terms-2026-12-06.pdf`. All three pages were rendered
  and visually checked. New enquiries use `coaching-2026-12-06`; earlier queued
  document sets keep their original attachments. Local tests (29), build and
  formatting and rollback-only database checks passed. Source commit `faf04e9`
  was pushed to `main`; deployment `dpl_6upuqSzTBWaaenyAGLpvSzSRzDjF`
  (`https://darryls-hngsbvj3v-dkdigital.vercel.app`) was staged, verified and
  promoted to the live domains. Public terms show the new version and prices.
  Deployed PDF and mail/intake source hashes match local files. A confirmation
  test to Dean's inbox received the 7,480-byte revised terms and 83,230-byte
  original price list. No full production enquiry was submitted.
- Last decision: the terms PDF must match the December price list. Current prices,
  12-session Complete package, monthly benefits and free 45-minute first session
  appear in both the website and PDF. Existing cancellation and booking conditions
  remain; unspecified Complete validity and monthly conditions need agreement.
- Next action: release complete. Confirm any unspecified package validity and
  monthly conditions with Darryl before purchase. No historical enquiries should
  be resent. The repository handoff is current; Brain was not synced because no
  existing page was found for this client project.
- How to verify: run `python scripts/build-coaching-terms.py`, render every page,
  then `npm test`, `npm run build`, and `npm run format:check`. Check the staged
  terms page/version and exact PDF bytes before promotion.

### Original-format revision — 6 December 2026

- Current state: the user requested Darryl's original format and look. The new
  `dl-coaching-terms-2026-12-06-original-style.pdf` follows the original black Times
  typography, nine numbered sections, compact striped price table and three-page
  layout. Page 1 carries the current offers and validity wording; original pages
  2 and 3 are copied unchanged and verified to render identically. All three pages
  were visually checked. Tests (29), build and formatting pass.
- Last decision: use the original document as the visual and content base;
  retain website-specific enquiry/privacy information on the website. New
  confirmations select `coaching-2026-12-06-original-style`; earlier versions are
  retained for their existing queued messages. The website terms version is
  unchanged because this revision restores the PDF's original presentation.
- Release: source commit `1c39203` was pushed to `main`. Deployment
  `dpl_71kiCDXY9fxLwrj9XBLEYpyWtJ5k`
  (`https://darryls-gzibbe4e0-dkdigital.vercel.app`) was staged and promoted to the
  live domains after exact PDF/mail source hash checks and enquiry API validation.
  Public website availability was confirmed. No new test email or full production
  enquiry was sent for this presentation revision.
- Next action: release complete. Preserve the supplied original and all previous
  document mappings when changing future offers.
- How to verify: rebuild with `python scripts/build-coaching-terms.py`, inspect
  all three pages, and run the local checks. The generator verifies current prices,
  first-page pagination and identical rendering of the two retained pages.
  Repository handoff maintained; Brain was not synced for this client project.

## Branded confirmation email — 6 December 2026

- Current state: new customer confirmations have a clean HTML layout with a
  branded header, personalised greeting, document and next-step sections, signature
  and contact footer. A plain-text alternative and both current PDF attachments
  are included. Tests (30), build, formatting and transactional database checks
  passed. Desktop/mobile browser previews and the received Gmail rendering were
  visually checked. Outlook was not directly tested.
- Last decision: improve the customer email presentation using the site's colours
  and existing mail transport. Escape submitted names. Preserve existing queued
  bodies and the original-format terms PDF; no database migration is needed.
- Release: commit `9032a10` was pushed to `main`. The existing Git integration
  deployed it as `dpl_95Gm4NgDpeCxQos73cdrkcWwVn1N`
  (`https://darryls-gvjqk0rax-dkdigital.vercel.app`). The public domain was verified
  to serve that exact commit, and live enquiry validation passed. The preview is
  in Dean's inbox as “DL Coaching — refreshed confirmation email”, with both
  current PDFs. No notification was sent to Darryl and no full production enquiry
  was submitted.
- Next action: release complete. Preserve stored historical email bodies when
  changing future confirmation templates.
- How to verify: run local tests/build/formatting and
  `node scripts/check-enquiry-database.js` (all records roll back). Confirm the
  deployed mail source matches the commit; inspect the delivered Gmail preview
  and both attachments. Repository handoff updated; Brain was not synced.
