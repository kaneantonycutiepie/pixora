# PIXORA security review — live foundation scope

Review date: 2026-12-28.

## Current implementation and boundaries

PIXORA has a Supabase project in Mumbai (ap-south-1) and one million numbered inventory rows. The public website reads live inventory for the first 10,000 tiles and supports individual availability lookups across the full range. Email/password account creation and sign-in are wired to Supabase Auth.

The database contains reservation, payment-order, payment-event and advert-submission tables. Row-level security policies restrict user records. Payment finalisation is service-role-only. A reservation hold is transactionally allocated and expires after 15 minutes. The reservation function cleans up stale holds for the account and the selected space. The reservation function refuses to create holds while checkout is disabled.

Three Edge Functions are deployed:
- create-payment-order — JWT-protected, validates the user, allocates a temporary reservation, and creates a server-side Razorpay order.
- verify-payment — JWT-protected, validates the checkout HMAC, retrieves the payment from Razorpay, checks captured status and amount/currency, then finalises allocation.
- razorpay-webhook — public endpoint with JWT verification disabled, but it verifies the raw-body Razorpay HMAC signature and event ID before processing captured payments.

**Checkout remains disabled.** The functions require Razorpay merchant secrets, and the private database checkout flag remains false. No reservation, sale or payment can currently be completed. Do not advertise spaces as purchasable, accept money or promise ownership yet.

## Browser and database protections

- Content Security Policy allows only the PIXORA site, Supabase API and the Razorpay checkout resources required by the payment UI.
- The browser uses only a Supabase publishable key. No service-role or payment secrets are included in the site.
- Public inventory reads are limited to space number, status and ad display fields.
- Reservation and payment records are not publicly readable.
- Payment order creation and verification require a signed-in user JWT.
- Payment confirmation is exposed only through service-role functions after provider verification.
- Webhook handling uses the original request body for HMAC verification and idempotent provider event IDs.
- Captured amount and currency are compared with the order record before the ownership finalisation routine is called.
- Destination links must be HTTP(S); server-side URL validation remains mandatory.

## Owner configuration required

Configure Supabase Authentication URL Configuration:
- Site URL: https://kaneantonycutiepie.github.io/pixora/
- Allowed Redirect URL: https://kaneantonycutiepie.github.io/pixora/

Add these secrets in Supabase Dashboard > Edge Functions > Secrets:
- RAZORPAY_KEY_ID
- RAZORPAY_KEY_SECRET
- RAZORPAY_WEBHOOK_SECRET

Configure Razorpay webhook URL:
https://yjyxsvaaegachmiddtqx.supabase.co/functions/v1/razorpay-webhook

Subscribe to payment.captured. Run all test-mode scenarios before checkout is enabled. Never send secret values over chat or commit them to GitHub.

## Required before commercial launch

Razorpay onboarding and eligibility must be confirmed. For international payments from India, activation is subject to merchant type, KYC and provider approval. Payment processing needs server-created provider orders, amount/currency checks, raw-body signature verification for webhooks, replay protection, idempotency and a reconciled payment-to-space ownership ledger. Never store card numbers or CVVs.

Build secure owner and moderator roles, account recovery protections, rate limits, audit logs and abuse detection. Uploads need strict type/size limits, safe image processing and access controls. Add moderation, reporting, takedown procedures, refunds/disputes, owner support, privacy notices, data minimisation, retention rules, backups and incident response.

The current account interface is an initial email/password flow, not a complete account-management system. The browser grid shows live records for the first 10,000 spaces; number entry queries any of the one million records.

## Automated test scope

The Playwright suite covers 100 independent offline-preview selections, invalid and preview-claimed IDs, keyboard navigation, canvas boundary selection, modal focus restoration, label associations, an XSS-style text payload, unsafe URL schemes, responsive overflow, browser errors and inline-script blocking by CSP. The CI tests do not yet exercise live Supabase authentication or payment flows.

Automated checks do not prove the product is bug-free, fully accessible or secure against all attacks. Manual keyboard/screen-reader review, independent security review and production penetration testing remain necessary.

## Hosting-header limitation

The CSP is delivered as a meta policy, not an HTTP response header. GitHub Pages cannot set all security headers for this repository. In particular, frame-ancestors must be delivered as an HTTP header, not a meta tag. Before commercial launch, use hosting/edge infrastructure that can set a full header policy and verify HTTPS/HSTS behavior.
