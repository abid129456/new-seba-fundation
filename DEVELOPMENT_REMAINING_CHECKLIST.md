# Seba Foundation Remaining Development Checklist

Audit snapshot: 2026-12-17. Existing Next.js App Router, Prisma/MongoDB, authentication, admin and CRUD modules are retained.

## Existing implementation verified by source inspection

- [x] Authentication, role hierarchy, session handling, account and admin user management.
- [x] Programs/events, volunteer applications, contact messages, notices, and admin workflows.
- [x] Donation lifecycle, manual verification and SSLCommerz sandbox initiation/callback/IPN validation.
- [x] Admin donation status visibility and reports with verified-only revenue and CSV export.
- [x] Cloudinary gallery/settings endpoints, program/event image upload and image-size/MIME checks.
- [x] Resend wrapper for password resets and optional operation notifications.
- [x] Base security headers, request validation, same-origin helpers and API rate limiting in NGO handlers.

## Remaining-task status

- [~] English/Bangla selector persists through a tested local-storage adapter. Public homepage/navigation/forms, account profile, authentication, admin navigation, dashboard, reports, user management, and the main management/settings screens use translations. Some smaller admin labels, server validation errors, and secondary public messages may still fall back to English; database content is never translated.
- [x] Static page metadata, public detail metadata, canonical URLs, Open Graph/Twitter tags, dynamic sitemap entries and robots rules.
- [x] Hardened media mutations with same-origin/rate-limit checks, MIME+magic-byte/size validation and Cloudinary account URL checks.
- [x] Added volunteer acknowledgement and once-only verified-payment receipt attempts; delivery errors are isolated.
- [x] Public settings are read server-side with defaults and rendered in the public navbar, footer, about page, contact footer, and homepage (name, logo, description, mission, contact and social links).
- [x] Public Foundation links require HTTPS and credential-free URLs; unsafe legacy stored links are suppressed at render time without modifying records.
- [~] Focused coverage includes language persistence, settings fallback/rendering and unauthenticated settings access, upload validation, payment validation/replay/failure, email failure isolation, reports/CSV and auth roles. Settings access is tested unauthenticated; a real USER session is not tested against the DB-backed handler.
- [x] Prisma validate, typecheck, lint and automated tests pass (54 tests). Prisma CLI and Client are both 6.19.3. Prisma generate/build remain blocked because two identified `next dev` trees (PIDs 25840 and 32760; children 33600 and 14948) have the Prisma DLL loaded. Neither tree was stopped.
- [ ] Browser-test responsive layouts, accessibility and external sandbox callbacks when credentials/URL are available.
- [ ] Complete translation coverage for the remaining admin labels, server validation errors and secondary public messages; browser-check selector accessibility and language continuity.
- [ ] Re-run Prisma generate and production build after the identified development server trees are closed; then reassess deployment readiness.

## Database safety

- No reset, force push, destructive seed or record deletion is authorized.
- Existing optional SSLCommerz metadata fields are additive; no database write is needed for this audit checklist.
- Keep `.env` and `DATABASE_URL` unchanged.
