# Production Login 403 Investigation

## Finding

The repository contains a concrete login 403 path in `sameOriginFailure()`: it rejects a POST when the browser's `Origin` does not exactly match the origin in `NEXT_PUBLIC_APP_URL`, and rejects requests marked `Sec-Fetch-Site: cross-site`. The login handler runs this check before parsing credentials or querying users. A mismatch returns HTTP 403 with code `CSRF_REJECTED`.

The workspace `.env` uses a localhost app URL, while `.env.example` also defaults to localhost. That would reject a browser login on the production Vercel hostname if the deployed `NEXT_PUBLIC_APP_URL` is missing or set to localhost. This is the leading code-based explanation, but it is **not confirmed as the live production root cause**: Vercel environment settings, production request response body/headers, and runtime logs could not be inspected from this environment. Vercel CLI could not start because of a local process/network restriction, and the live site was inaccessible through the available browser tool. No production login is claimed fixed.

The login service itself returns 401 for an absent user or bad password, and 403 only after a matching password for an inactive or suspended account. The route's origin check therefore precedes both conditions. The safe handler currently logs method/path/status/duration but not an error code; Vercel logs were unavailable.

## Authentication review

- Passwords are hashed and verified with bcrypt (`SALT_ROUNDS = 12`); login uses `bcrypt.compare`.
- Access tokens are signed and verified with `JWT_SECRET`, issuer and audience checks, and configured `JWT_EXPIRES`. Production throws if `JWT_SECRET` is absent.
- The `seba_session` cookie is HttpOnly, `SameSite=Lax`, path `/`, expires with `JWT_EXPIRES`, and receives `Secure` in production. A legacy `/api` cookie is expired on login.
- Session checks compare token session version to the current user. Admin APIs additionally enforce role hierarchy; the admin page redirects non-admins after session lookup.
- `src/middleware.ts` only logs method/path and continues; it does not issue authorization 403s.

HTTP 403 paths located in the application include: origin/fetch-site CSRF rejection; inactive/suspended account after correct password; admin-role checks; role escalation/user-management checks; and separate NGO/payment authorization checks. For the login request specifically, only the first two apply in the login handler/service, and the CSRF check executes first.

## Configuration names

Required or auth-relevant names, values omitted:

- `DATABASE_URL` — MongoDB connection used by Prisma.
- `JWT_SECRET` — required in production and must be at least 32 characters.
- `JWT_EXPIRES` — token and cookie lifetime, default `7d`.
- `NEXT_PUBLIC_APP_URL` — canonical application URL used by origin checks and reset links; production must use the HTTPS Vercel URL.
- `NODE_ENV` — controls the production Secure cookie attribute.

The app does not trust forwarded host headers for the CSRF allowlist; it uses the configured `NEXT_PUBLIC_APP_URL`. The cookie is HTTPS-secure in production. No separate CSRF token is used; the origin and Fetch Metadata checks are the protection.

## Database verification

Prisma is configured for MongoDB. A read-only `groupBy` query was run against the database referenced by this workspace's `.env`; it found one `ADMIN` with `status=ACTIVE` and `isActive=true`. No user identifiers, email addresses, password hashes, or connection values were included here. No records were modified.

This does **not** prove that Vercel's `DATABASE_URL` points to this same database, nor does it identify a particular expected admin account because no admin email was provided. Production database identity and the expected account remain unverified.

## Files changed and fix applied

No application authentication code was changed: the suspected mismatch is a deployment configuration issue and the live Vercel value could not be verified. No safe code change can establish or correct an unknown production environment value while preserving the existing origin protection. This report is the only file added.

## Verification results

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm test` — passed, 70 tests including auth and password/session tests.
- `npm run db:generate` — blocked: Prisma engine rename failed with `EPERM` in `node_modules/.prisma/client`.
- `npm run build` — blocked at its Prisma generation step by the same `EPERM`; Next build did not start.
- Read-only database role/status query — passed against the workspace-configured database.
- Live deployment and Vercel logs — not verified; available access was blocked.

## Manual Vercel steps

1. In the Vercel project settings, check `NEXT_PUBLIC_APP_URL` for the Production environment. Set it to `https://new-seba-fundation.vercel.app` (or the actual canonical production domain used in the browser), then redeploy. This retains the same-origin protection.
2. Confirm `DATABASE_URL` points to the intended production MongoDB database and `JWT_SECRET` is set to the production signing secret. Do not copy local values into production blindly. Keep `JWT_EXPIRES` consistent with the desired session lifetime.
3. Inspect a fresh login attempt's response JSON. `CSRF_REJECTED` confirms origin/fetch-site rejection; `ACCOUNT_INACTIVE` or `ACCOUNT_SUSPENDED` means credentials matched but account state blocks login; `INVALID_CREDENTIALS` is returned as 401. Check Vercel function logs for the corresponding request without logging request bodies or secrets.
4. After deployment, verify login against the live URL. Only then can the production fix be confirmed.
