# PIXORA security review — live foundation scope

Review date: 2026-12-28.

## Current implementation and boundaries

PIXORA now has a Supabase project in Mumbai (ap-south-1) and one million numbered inventory rows. The public website reads live inventory for the first 10,000 tiles and supports individual availability lookups across the full range. Email/password account creation and sign-in are wired to Supabase Auth.

The database contains reservation, payment-order, payment-event and advert-submission tables. Row-level security policies restrict user records, and the payment finalisation routine is service-role-only. The reservation RPC is authenticated-only and now refuses reservations while checkout is disabled.

**Checkout remains disabled.** No payment provider order creation, signed webhook endpoint, live reservation purchase journey, advert upload flow, owner dashboard or moderation dashboard is deployed. Do not advertise spaces as purchasable, accept money or promise ownership yet. Database tables alone do not make a production marketplace.

## Browser and database protections

- Content Security Policy restricts scripts to the same origin and the pinned Supabase JS CDN; API connections are limited to the PIXORA Supabase project.
- The browser uses only a Supabase publishable key. No service-role or payment secrets are included in the site.
- Public inventory reads are limited to space number, status and ad display fields; RLS governs row access.
- Reservation and account data are not publicly readable.
- Reservations are blocked unless the server-side checkout flag is enabled.
- Payment confirmation is exposed only to the service role and must only be called after provider webhook signature verification.
- Destination links must be HTTP(S); this browser-side validation is not a substitute for server-side checks.

## Required before commercial launch

Payment processing needs server-created provider orders, fixed server-side amount/currency checks, raw-body signature verification for webhooks, replay protection, idempotency and a reconciled payment-to-space ownership ledger. Never store card numbers or CVVs.

Configure and test Supabase Auth's site URL, allowed redirect URLs and production email delivery. Build secure owner and moderator roles, account recovery protections, rate limits, audit logs and abuse detection. Uploads need strict type/size limits, safe image processing and access controls. Add moderation, reporting, takedown procedures, refunds/disputes, owner support, privacy notices, data minimisation, retention rules, backups and incident response.

The current account interface is an initial email/password flow, not a complete account-management system. The browser grid shows live records for the first 10,000 spaces; number entry queries any of the one million records.

## Automated test scope

The Playwright suite covers 100 independent offline-preview selections, invalid and preview-claimed IDs, keyboard navigation, canvas boundary selection, modal focus restoration, label associations, an XSS-style text payload, unsafe URL schemes, responsive overflow, browser errors and inline-script blocking by CSP. The CI tests do not yet exercise live Supabase authentication or payment flows.

Automated checks do not prove the product is bug-free, fully accessible or secure against all attacks. Manual keyboard/screen-reader review, independent security review and production penetration testing remain necessary.

## Hosting-header limitation

The CSP is delivered as a meta policy, not an HTTP response header. GitHub Pages cannot set all security headers for this repository. In particular, frame-ancestors must be delivered as an HTTP header, not a meta tag. Before commercial launch, use hosting/edge infrastructure that can set a full header policy and verify HTTPS/HSTS behavior.
