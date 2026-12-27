# PIXORA

**One internet. One million spaces.**

PIXORA is a digital advertising wall with one million numbered spaces. The proposed price is a one-time **$1 per space**, with no recurring rent for the original allocation while PIXORA continues operating.

## Live foundation

- Public website deployed on GitHub Pages.
- Supabase project in Mumbai (ap-south-1).
- One million numbered inventory rows, currently all marked available.
- Live inventory reads for the first 10,000 grid tiles and individual lookups across all one million numbers.
- Email/password account creation and sign-in through Supabase Auth.
- Database reservation, payment-order and payment-event tables with row-level access controls.
- Three deployed Edge Functions: create-payment-order, verify-payment and razorpay-webhook.
- Payment finalisation is restricted to the Supabase service role and uses provider signature/status checks.
- Checkout is deliberately disabled. No reservation, sale or payment can currently be completed.

## Required owner setup before checkout can be enabled

1. In Supabase Authentication URL Configuration, set the Site URL and add this Redirect URL: https://kaneantonycutiepie.github.io/pixora/
2. Complete Razorpay merchant onboarding and obtain test keys first.
3. In Supabase Dashboard > Edge Functions > Secrets, add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET. Never put secrets in GitHub or browser code.
4. In Razorpay, configure a webhook to this URL: https://yjyxsvaaegachmiddtqx.supabase.co/functions/v1/razorpay-webhook and subscribe to payment.captured.
5. Test order creation, successful payment, failed payment, duplicate webhook, expired reservation and reconciliation in Razorpay test mode before any live activation.
6. Only after those tests and merchant approval should checkout_enabled be enabled in the private PIXORA configuration.

The payment functions are deployed, but without merchant secrets they return a safe configuration error. The database checkout switch is still false.

## Still required before commercial launch

- Owner dashboard, advert upload/storage, ad moderation queue and admin controls.
- Operational support, refund and dispute procedures, privacy documentation and final legal terms.
- Backups, monitoring, abuse reporting and independent security testing.
- Move to hosting that can set complete HTTP security headers before commercial launch.

The public browser key is a Supabase publishable key; it is intended to be visible in client code. Never put a service-role key, payment secret or webhook secret in this repository.

“Permanent” is the proposed business model: no recurring rent or expiry while PIXORA continues operating. Final customer terms must clearly explain service closure, transfers, content moderation, inactive links and owner rights.

## Run checks locally

Install the dependencies in requirements-dev.txt, install Chromium through Playwright, then run pytest -q.

The browser suite includes 100 distinct offline-preview selections plus invalid/claimed values, keyboard navigation, canvas edges, modal focus, XSS-style text, URL scheme validation, CSP enforcement and responsive layout checks.

See SECURITY.md and DEPLOYMENT.md for deployment and security notes.
