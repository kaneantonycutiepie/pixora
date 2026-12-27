# PIXORA

**One internet. One million spaces.**

PIXORA is an early static-site prototype for a shared digital advertising canvas. The proposed concept is one million numbered spaces at a one-time price of **$1 per space**, with no recurring rent for the original allocation while PIXORA continues operating.

## Included in this prototype

- Responsive landing page.
- Interactive 100 × 100 (10,000-tile) sample grid with pointer, keyboard and number-entry selection.
- Demo-only request form. It sends and stores no personal information and creates no reservation.
- Accessible labels, keyboard focus, modal focus management, Escape-to-close and live status announcements.
- Same-origin external CSS and JavaScript with a restrictive Content Security Policy meta policy.
- Browser regression and security checks run before GitHub Pages deployment.

## Not a live marketplace

The coloured sample tiles are illustrative, not actual inventory or sales. There are currently no customer accounts, real reservations, payments, moderation tools, ownership records or production database. Do not advertise or sell spaces until these systems, legal terms, support and operating procedures are implemented.

“Permanent” is the proposed business model: no recurring rent or expiry while PIXORA continues operating. Final customer terms must clearly explain service closure, transfers, content moderation, inactive links and owner rights.

## Run checks locally

```bash
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python -m pytest -q
```

The browser suite includes 100 distinct available-tile selections plus invalid/claimed values, keyboard navigation, canvas edges, modal focus, XSS-style text, URL scheme validation, CSP enforcement and responsive layout checks.

See [SECURITY.md](SECURITY.md) and [DEPLOYMENT.md](DEPLOYMENT.md) for the audit scope and production requirements.
