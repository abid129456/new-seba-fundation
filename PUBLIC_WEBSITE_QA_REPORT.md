# Public Website Functional QA Audit

**Project:** Seba Foundation  
**Audit date:** 2026-12-19  
**Scope:** Homepage, About, Programs, Events, Gallery, Volunteer, Donation, Contact  
**Safety:** Read-only source review and isolated automated tests. No production payment, live email, or configured database write was performed. No existing data was changed or deleted.

## Executive summary

The eight requested routes and their shared UI, API handlers, validation, service persistence paths, and existing tests were reviewed. Automated tests passed **69/69**, typecheck passed, lint passed, and direct Next.js production compilation passed. No live browser/device session or real database was available, so visual rendering, actual network responses, image availability, and end-to-end persistence remain unverified.

One confirmed UX/configuration mismatch was found in Donation: the online option and notice said “sandbox,” although the server selects the SSLCommerz host using `SSLCOMMERZ_IS_LIVE`. This could mislead a donor if the site is configured for live payments. The payment flow was not triggered. The displayed label and notice were changed to describe online SSLCommerz checkout without claiming sandbox mode.

## Route results

| Page | Source and test review | Result / limits |
|---|---|---|
| Homepage `/` | Loads public brand, queries up to three published programs, catches program query failure, and renders an empty state when no programs are available. Main anchor and public route links were inspected. | Source review passed. Browser loading, content from the configured DB, image URLs and mobile layout were not exercised. |
| About `/about` | Loads public brand and renders shared information page with Programs CTA. | Source review passed; browser navigation/layout not exercised. |
| Programs `/programs` | Fetches paginated/searchable API list; has loading, empty, request-error and pagination states, category filter and detail links. | Source and API/service tests reviewed; live API/network and button interaction not exercised. |
| Events `/events` | Fetches paginated/searchable API list; has loading, empty, request-error and pagination states, upcoming/past filter and detail links. | Source and API/service tests reviewed; live API/network and button interaction not exercised. |
| Gallery `/gallery` | Queries assets, renders unavailable and empty states, and maps image URL, alt fallback, title and caption with lazy loading. | Source review passed. Stored image responses, broken-image behavior, and visual crop/aspect ratio were not checked in a browser. |
| Volunteer `/volunteer` | Required fields and email input use browser validation; handler validates again, stores via service and reports persistence failures; successful submit navigates to success page. Test suite covers NGO service/validation and isolated persistence behavior. | Automated/source review passed. No application was submitted to the configured DB, and no real notification email was sent. Runtime persistence is unverified. |
| Donation `/donate` | Manual and SSLCommerz flows, required fields, amount bounds, program selection, error handling and success navigation were reviewed. Tests cover validation, manual donation behavior, mocked gateway initiation/callback validation, replay and failure cases. | Automated/source review passed. No gateway request or donation DB write was performed. Sandbox/live credentials and real redirect are unverified. UI wording mismatch fixed as described above. |
| Contact `/contact` | Required fields, email/message length, honeypot, API validation and persisted-message path reviewed. Tests cover contact validation and isolated service persistence. | Automated/source review passed. No message was submitted to configured DB, and no email was sent. Runtime persistence is unverified. |

## Shared behavior

- Loading, empty and error states are implemented in the public lists and gallery; form errors and submit-busy states are present in shared form components.
- Shared navigation, anchor links, external contact/social links, public motion and responsive style rules were inspected in source. Browser animation, keyboard/menu interaction and mobile viewport behavior could not be verified here.
- Existing integration-style service and handler tests use in-memory/fake dependencies; they do not establish the health of the configured MongoDB instance.
- The project configures SSLCommerz live/sandbox host selection server-side. The automated payment tests inject sandbox configuration; this audit did not call the gateway.

## Verification

- `npm.cmd test` — **PASS**, 69 passed, 0 failed.
- `npm.cmd run typecheck` — **PASS**.
- `npm.cmd run lint` — **PASS**.
- `npm.cmd run build` — **BLOCKED** at `prisma generate`: Windows returned `EPERM` while renaming the generated Prisma query engine DLL, likely because it is held by another process. No process was terminated.
- `npm.cmd exec next build` — **PASS** after using the already generated client. Optimized build compiled and generated all 44 static pages. Build output warned that the Next.js ESLint plugin was not detected in the ESLint configuration.

The full build script therefore did not pass end-to-end, although Next.js production compilation did pass. Re-run `npm run build` when the Prisma DLL is not locked to verify the full generate-plus-build command.

## Remaining runtime QA

To complete end-to-end verification, run the site against an isolated staging database with sandbox payment credentials and email delivery disabled or stubbed. Then check all routes at desktop/mobile viewports, exercise navigation/forms and empty/error conditions, inspect browser console/network output, verify gallery asset responses, and confirm volunteer/contact/donation persistence in that isolated database.
