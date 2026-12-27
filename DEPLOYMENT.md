# PIXORA deployment

GitHub Actions runs regression tests before each deployment to GitHub Pages.

1. The test job creates an isolated Python environment.
2. Playwright tests Chromium against the actual local HTTP-served site.
3. Static security checks and browser regression tests run, including 100 distinct offline-preview selections.
4. Only index.html, assets/app.js and assets/styles.css are copied into _site for publication. Tests, workflow files and repository documentation are not published.
5. The site loads the Supabase JavaScript SDK and Razorpay Checkout SDK, then connects to the PIXORA Supabase project with its publishable key.
6. The deploy job uses minimal GitHub token permissions and SHA-pinned official Actions.

Expected URL: https://kaneantonycutiepie.github.io/pixora/

The Supabase project is hosted in Mumbai (ap-south-1). The public wall reads live inventory. Email/password account flows are wired to Supabase Auth. Checkout is intentionally disabled.

## Deployed payment functions

- https://yjyxsvaaegachmiddtqx.supabase.co/functions/v1/create-payment-order — signed-in users only.
- https://yjyxsvaaegachmiddtqx.supabase.co/functions/v1/verify-payment — signed-in users only.
- https://yjyxsvaaegachmiddtqx.supabase.co/functions/v1/razorpay-webhook — public transport endpoint; verifies Razorpay's raw-body HMAC signature and event ID itself.

Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET in Supabase Edge Function Secrets. Configure the Razorpay webhook to call the webhook URL and subscribe to payment.captured. The checkout_enabled flag is private and must remain false until test transactions and merchant approval are complete.

## Supabase Auth

Set the Supabase Site URL and Allowed Redirect URL to:
https://kaneantonycutiepie.github.io/pixora/

## Hosting security headers

GitHub Pages does not provide arbitrary response headers for this repository. The site uses a restrictive CSP meta policy, but production hosting should add HTTP response headers (including frame-ancestors, X-Content-Type-Options and an appropriate Permissions-Policy) through an edge or hosting service that supports them.
