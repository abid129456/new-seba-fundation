# Seba Foundation — Comprehensive Project QA Report

**Project:** `C:\bdcalling\new-seba-fundation`  
**Audit date:** 2026-12-19  
**Method:** source inspection, mocked/in-memory automated tests, static checks and production compilation. No database writes, live payments, or email sends were performed. The direct Next build generated `/sitemap.xml`; its generator attempts read-only Prisma queries. The configured database target was not inspected, so whether those build-time reads reached production is unknown.

## Executive result

The audit covered **43 page routes** (including admin and account routes), **42 API route files**, **20 admin pages**, **12 source test files**, the shared public/admin components, authentication and authorization services, NGO/payment/email handlers, validation, Prisma models/indexes, environment handling, and SEO configuration.

The final automated test run passed **70/70 tests**. Typecheck, lint, Prisma schema validation, and direct Next.js production compilation passed. The requested `npm run build` did not complete because `prisma generate` repeatedly received Windows `EPERM` renaming the Prisma query engine DLL. No unknown process was stopped and no generated/important files were deleted. Production compilation was verified separately using the already generated client.

Three application issues and one documentation mismatch were fixed:

1. Contact replies previously appeared delivered and changed to `REPLIED` even when Resend was disabled or delivery failed. Replies are now saved without claiming delivery; the UI reports that email was not sent, and `REPLIED` is set only after a successful send.
2. The Donation checkout was labeled “sandbox” while server configuration can select the live SSLCommerz host. The label now accurately says online SSLCommerz payment and does not mislead about the configured mode.
3. Garbled punctuation in AdminOperations strings was replaced with readable Unicode punctuation.
4. README incorrectly said no gateway was connected. It now documents optional SSLCommerz configuration, sandbox default, and the live-mode flag.

## Coverage and outcomes

| Area | Coverage | Outcome |
|---|---|---|
| Public website | Homepage, About, Programs, Events, Gallery, Volunteer, Donation, Contact; source paths, links, form states, API calls, validation, persistence services and image rendering | Source and mock-test review passed. Browser rendering, external assets, live API/DB and mobile interactions remain unverified. |
| Authentication | Registration, login, logout, password hashing/reset, sessions, session revocation, validation, error responses and rate limits | Existing handler/service tests passed. No live account or mail operation was performed. |
| Authorization/security | Admin and moderator boundaries, user role/status changes, public vs draft content, same-origin checks, upload validation, response sanitization and headers | Existing tests and source review passed. Production proxy/rate-limit behavior still needs deployment verification. |
| Volunteers | Input schema, submission, persistence failure response, admin listing/detail/status review, rate limits | Isolated in-memory tests passed. Duplicate applications are allowed; the rate limit is the current abuse control. No live record was created. |
| Donations/payments | Manual donation validation, transaction references, pending/verified/refund transitions, totals in Mongo transactions, SSLCommerz initiation/validation/failure/replay paths | Mocked gateway and in-memory persistence tests passed. No gateway request or live donation occurred. |
| Contact | Form validation, honeypot, persisted message, admin list/detail/status/reply path, email delivery state | Regression test confirms reply is not marked delivered when Resend is unavailable. No email was sent and no configured DB was modified. |
| Admin dashboard/modules | Dashboard aggregates and recent records; donations, programs, events, volunteers, users, notices, messages, gallery, reports, settings and responsive shell | Source/API/test review completed. Actual CRUD against a staging database and visual admin interaction remain unverified. |
| Database/API | Prisma MongoDB schema, object ID fields, unique constraints/indexes, pagination/query services, API route mapping, validation and transaction use | `prisma validate` passed. Tests used in-memory adapters. Next static sitemap generation attempts read-only Prisma queries; its target is unknown because `.env` was not inspected. No database write or migration was run. |
| UI/SEO/performance | Responsive CSS breakpoints, reduced motion, IntersectionObserver animation, navigation, metadata, sitemap, robots, image use and bundle output | Static review only. Lighthouse, browser console/hydration checks, screenshots and external image/font loading could not be run because browser automation is unavailable. |

## Test and build results

- `npm.cmd test` — **PASS**, 70 passed, 0 failed. Tests use fake/in-memory repositories and mocked gateway/email paths.
- `npm.cmd run typecheck` — **PASS** (`tsc --noEmit`).
- `npm.cmd run lint` — **PASS** (`eslint src scripts`).
- `npm.cmd run db:validate` — **PASS**, Prisma MongoDB schema valid.
- `npm.cmd run build` — **BLOCKED before Next compilation**. `prisma generate` failed with `EPERM` renaming `node_modules/.prisma/client/query_engine-windows.dll.node.tmp…` to `query_engine-windows.dll.node`. Retrying outside the sandbox produced the same error. The DLL appears locked/inaccessible; process ownership could not be inspected, so no process was stopped.
- `npm.cmd exec next build` — **PASS** using the existing generated client: optimized compile, type validation, all **44/44** static pages generated, and traces collected. It emitted a non-fatal warning that the Next.js ESLint plugin is not detected in the ESLint configuration.

## Findings and remaining risks

### Fixed

- Contact reply feedback now distinguishes stored reply from delivered email. On unsuccessful/unconfigured delivery, the message remains in its current status and the admin UI explains that the email was not sent.
- SSLCommerz checkout copy no longer promises sandbox mode when live mode can be configured.
- README now accurately documents SSLCommerz setup and live/sandbox behavior.

### Security and operational findings

- Session cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production. Passwords use bcrypt; reset tokens are random, hashed at rest, expire, and are consumed conditionally. Role checks are enforced in handlers, not only in the UI. Security headers include frame/content-type/referrer protections and production HSTS.
- Rate limits are stored in process memory. In multi-instance/serverless deployment this is not a shared limit; use a shared store or edge limiter for reliable global enforcement.
- Client address selection trusts `x-real-ip` or the first valid `x-forwarded-for` entry. Confirm that the production proxy overwrites/sanitizes these headers; otherwise clients may influence rate-limit keys.
- No credentials were printed or copied into the report. `.env` values were not displayed. SSLCommerz, Resend and Cloudinary credentials are read server-side.
- `.env` and `.env.*` are ignored by `.gitignore`; the source scan found no sensitive environment variables exposed through `NEXT_PUBLIC_*` names.

### Performance, accessibility and search

- Prisma indexes cover unique emails/slugs/transaction IDs and common status/date/program lookups. Admin free-text `contains` filters over names, emails, titles and content are not backed by dedicated text indexes; at larger data volume those searches may scan collections. No production dataset or query plan was available to measure impact.
- Public and admin images include direct image tags and CSS background images. Lighthouse image optimization/layout-shift measurements were unavailable; large source assets and external URLs should be checked in staging.
- Responsive CSS and reduced-motion behavior were inspected, including the previously recorded navigation breakpoints and admin drawer. No actual measurements were taken at 320, 375, 425, 768, 1024 or 1440 px in this workflow.
- Metadata, canonical URLs, Open Graph/Twitter metadata, sitemap and robots routes are present. Dynamic sitemap entries degrade to the static public route list when DB reads fail.

### Still requires staging/manual verification

- Exercise the full route set in a browser at the requested viewports; verify keyboard focus, mobile menus, horizontal overflow, hydration/console errors and image loading.
- Confirm the database target used during build-time sitemap generation. Use an isolated staging database to submit volunteer, donation and contact records, inspect admin views/status updates, and verify persistence/transactions. Avoid production data for functional test writes.
- Use SSLCommerz sandbox credentials and stub/disable Resend to verify the actual redirect/callback cycle and reply behavior. Confirm production proxy IP header behavior and distributed rate limiting before relying on it.
- Resolve the Prisma DLL lock safely (identify the owning process or reboot when appropriate), then rerun the complete `npm run build` script.

## Deployment readiness

**Not fully verified for production deployment.** Static checks and the direct Next.js production compile pass, but the canonical build script is blocked at Prisma client generation and browser/staging end-to-end checks are outstanding. Before deployment, verify the build on a clean/unlocked environment, stage the database and external integrations, confirm the gateway mode and proxy behavior, and complete the browser checklist above.
