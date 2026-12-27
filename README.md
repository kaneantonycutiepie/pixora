# PIXORA

**One internet. One million spaces.**

PIXORA is a digital advertising wall with one million numbered spaces. The proposed price is a one-time **$1 per space**, with no recurring rent for the original allocation while PIXORA continues operating.

## Live foundation

- Public website deployed on GitHub Pages.
- Supabase project in Mumbai (ap-south-1).
- One million numbered inventory rows, currently all marked available.
- Live inventory reads for the first 10,000 grid tiles and individual lookups across all one million numbers.
- Email/password account creation and sign-in through Supabase Auth.
- Database reservation and payment records, with owner-only access policies.
- Payment finalisation is restricted to the Supabase service role.
- Checkout is deliberately disabled. No reservation, sale or payment can currently be completed.

## Still required before launch

- Configure and verify the production email redirect URL and email delivery settings in Supabase Auth.
- Connect a payment provider account; implement server-created checkout orders and signed, idempotent webhooks.
- Deploy and test the payment Edge Functions with secrets stored in Supabase, never in GitHub or browser code.
- Build the owner dashboard, advert upload/storage, moderation queue and admin controls.
- Add operational support, refund and dispute processes, privacy documentation and final legal terms.
- Move to hosting that can set complete HTTP security headers before commercial launch.

The public browser key is a Supabase publishable key; it is intended to be visible in client code. Never put a service-role key, payment secret or webhook secret in this repository.

“Permanent” is the proposed business model: no recurring rent or expiry while PIXORA continues operating. Final customer terms must clearly explain service closure, transfers, content moderation, inactive links and owner rights.

## Run checks locally

Install the dependencies in requirements-dev.txt, install Chromium through Playwright, then run pytest -q.

The browser suite includes 100 distinct offline-preview selections plus invalid/claimed values, keyboard navigation, canvas edges, modal focus, XSS-style text, URL scheme validation, CSP enforcement and responsive layout checks.

See SECURITY.md and DEPLOYMENT.md for deployment and security notes.
