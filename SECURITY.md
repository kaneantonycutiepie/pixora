# PIXORA security review — prototype scope

Review date: 2026-12-27.

## Scope and current status

This repository contains a static concept site only. It has no authentication, backend API, database, payment integration, live inventory, reservation mechanism or owner-account system. The request form is deliberately demo-only and does not send or store personal information. A passing deployment workflow is not a production security certification.

## Issues found and fixes made

| Finding in the first draft | Potential impact | Change in this revision |
|---|---|---|
| No Content Security Policy | Increased impact if an injection flaw is introduced | Added a restrictive CSP meta policy and same-origin external CSS/JS only |
| Inline app code and styles | Difficult to enforce strict script/style policy | Split JavaScript and CSS into external files; removed inline event handlers and style attributes |
| Canvas was mouse-only | Keyboard users could not choose a tile | Added focusable canvas, arrow-key navigation, Enter/Space and number lookup |
| Canvas edge selection could calculate an out-of-range cell | Last row/column boundary could select an invalid index | Clamp coordinates to the final valid row and column |
| Modal had weak keyboard and accessibility support | Focus could be lost; keyboard users could not reliably close it | Added dialog semantics, focus trapping/restoration and Escape-to-close |
| Form labels and feedback needed improvement | Screen-reader users lacked reliable labels and status | Added associated labels, required fields and live status messages |
| Destination URL scheme was unrestricted | A future link feature could accept unsafe schemes | Demo validation allows only http/https; server-side validation remains mandatory |
| Toast could intercept pointer input | Notification could block a tile click | Set toast pointer events to none |
| Deployment published repository root | Tests/docs could become public site assets | Workflow packages only the three public site files |
| Deployment had no test gate and mutable Action tags | Changes could deploy without regression checks; Action refs could drift | Added test-before-deploy workflow and pinned official Actions by commit SHA |

## Automated checks

The Playwright suite covers 100 independent available-tile selection scenarios, invalid and sample-claimed IDs, keyboard navigation, canvas boundary selection, modal focus restoration, label associations, an XSS-style text payload, unsafe URL schemes, responsive overflow, browser errors and inline-script blocking by CSP.

Automated checks only cover the paths encoded in the suite. They do not prove the product is bug-free, fully accessible or secure against all attacks. Manual keyboard/screen-reader review, independent security review and production penetration testing remain necessary before launch.

## Production blockers — do not sell spaces yet

Before accepting money, PIXORA needs a trusted backend and database. The backend must enforce unique allocations with database constraints and transactions; never trust the browser's selected-space state or price. Payment processing needs provider-hosted checkout, signed webhook verification, idempotency keys, server-side amount/currency checks and an auditable payment-to-allocation ledger. Never store card numbers or CVVs.

Accounts require secure authentication, server-side authorisation, separated admin/moderator roles, rate limits, abuse detection and account recovery protections. Uploads need strict type/size limits, malware scanning and safe image processing. Destination URLs require server-side http/https validation, canonicalisation and abuse review. The platform also needs moderation, reporting, owner support, takedown procedures, privacy notices, data minimisation, retention rules, backups and incident response.

GitHub Pages is static hosting. It cannot safely implement those server-side trust decisions. A backend/serverless API and managed database are required.

## Hosting-header limitation

The CSP is delivered as a meta policy, not an HTTP response header. GitHub Pages cannot set all security headers for this repository. In particular, `frame-ancestors` must be delivered as an HTTP header, not a meta tag. Before commercial launch, use hosting/edge infrastructure that can set a full header policy and verify HTTPS/HSTS behavior.
