# PIXORA deployment

GitHub Actions runs regression tests before each deployment to GitHub Pages.

1. The test job creates an isolated Python environment.
2. Playwright tests Chromium against the actual local HTTP-served site.
3. Static security checks and browser regression tests run, including 100 distinct offline-preview selections.
4. Only index.html, assets/app.js and assets/styles.css are copied into _site for publication. Tests, workflow files and repository documentation are not published.
5. The site loads the pinned Supabase JavaScript SDK from jsDelivr and connects to the PIXORA Supabase project using its publishable key.
6. The deploy job uses minimal GitHub token permissions and SHA-pinned official Actions.

Expected URL: https://kaneantonycutiepie.github.io/pixora/

The Supabase project is hosted in Mumbai (ap-south-1). The public wall reads inventory from its database. Checkout remains disabled.

GitHub Pages does not provide arbitrary response headers for this repository. The site uses a restrictive CSP meta policy, but production hosting should add HTTP response headers (including frame-ancestors, X-Content-Type-Options and an appropriate Permissions-Policy) through an edge or hosting service that supports them.
