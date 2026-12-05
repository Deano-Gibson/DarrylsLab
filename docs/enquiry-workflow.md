# Enquiry launch

The public in-person page saves an enquiry before attempting email. Signup is disabled in Neon Auth. Availability and booking require a verified account with an active row in `client_access`; no existing account is approved automatically. Enquiry status does not itself grant booking access.

Run `node scripts/setup-enquiries.js` to install storage and disable public signup. Run `node scripts/list-enquiries.js` to review saved enquiries while notifications are off. This prints personal details: use a private terminal, not shared logs. Darryl can also receive enquiries directly at the Gmail link on the page.

Email is optional. Without `GMAIL_APP_PASSWORD`, messages remain pending and the page truthfully says email confirmations are unavailable. `GMAIL_USER` defaults to `GOOGLE_OWNER_EMAIL`. A future Resend adapter can replace the transport without changing enquiry capture. Never expose mail credentials in browser code.

The mail outbox prevents concurrent sends. SMTP errors with uncertain delivery remain `uncertain`; do not blindly resend those messages. Pending messages are not automatically drained: choose an email provider and review old enquiries before activating a retry worker.

Workflow statuses: new, contacted, call_arranged, approved, closed. A coach inbox/status editor and secure client invitation flow remain a later phase. Until that exists, review enquiries through the private script and arrange calls manually. Do not promise automatic notifications are active.

## Coaching documents — 6 December 2026

New customer confirmations include the original 3 December price list and matching
6 December terms PDFs from `server/documents/`. The `documentSet` in each new
customer outbox payload pins the files to `coaching-2026-12-06-original-style`; coach notifications and legacy payloads without this
marker remain attachment-free. Keep these versioned files when adding later
versions. Do not rewrite older queued payloads or resend historical messages.

Files are loaded as buffers from a fixed allowlist before SMTP sending; Nodemailer
file/URL access stays disabled. Unknown versions or missing files fail before SMTP
and leave the email in `failed`; uncertain SMTP delivery remains `uncertain` and
requires review. Enquiry storage still succeeds when delivery fails.

New enquiries record website terms version `coaching-2026-12-06` in the existing intake
JSON. No database migration or automatic changes to packages/bookings are needed.
The PDF terms describe coach-managed expiry and cancellations; this release does
not add automatic enforcement or change legacy payment fulfillment.

Queued `coaching-2026-11-27` messages still load the original November PDFs.
Queued `coaching-2026-12-03` messages retain the December price list and November
terms they were created with. Queued `coaching-2026-12-06` messages retain the
first revised PDF; new confirmations use the revision matching Darryl's original
three-page format.
The new free first
training session lasts 45 minutes. Only that free session has a specified duration
in the new PDF; paid-session duration and the existing one-hour booking slots are
not changed by this release. Complete package validity and monthly billing,
cancellation and validity conditions must be agreed directly with Darryl.

Run `python scripts/build-coaching-terms.py` with ReportLab and PyMuPDF installed,
then render and inspect all three pages before publishing. The generator follows
the original black Times typography, numbered headings and compact striped price
table. Only page 1 is rebuilt, using prices and validity wording from `terms.html`;
pages 2 and 3 are copied from the original PDF. It checks the current prices and
asserts that the retained pages render identically to the original. Website-only
enquiry and privacy information remains on the website. Keep prior PDF files and
document-set mappings immutable.

## Confirmation email presentation

New customer confirmations store both HTML and plain-text bodies in the outbox.
The HTML uses a responsive table layout with inline styling: branded header,
escaped personal greeting, free-session summary, document list, next steps,
signature and business contact footer. It uses system fonts and no remote images.
Coach notifications remain plain text. Previously queued messages retain their
stored bodies; delivery does not retrofit a template onto older payloads.

`tests/enquiry-mail.test.js` checks name escaping, multipart plain-text/HTML output,
both PDF attachments and unchanged legacy messages. The transactional database
check verifies that the HTML body survives JSONB storage without modification.
