# Seba Foundation

Seba Foundation is a single Next.js full-stack application. The App Router serves the public site and admin pages. Route Handlers under `src/app/api/` expose the API, and Prisma connects server services to MongoDB.

## Setup

Requirements: Node.js 20.9 or later, npm 10 or later, and MongoDB. Donation verification and refunds need MongoDB transactions, so MongoDB must run as a replica set.

```bash
npm install
Copy-Item .env.example .env
npm run db:generate
```

Set `DATABASE_URL`, replace `JWT_SECRET` with a private random value of at least 32 characters, and configure `NEXT_PUBLIC_APP_URL`. Configure `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for email, and all three `CLOUDINARY_*` values for image uploads. These integrations remain disabled when their credentials are blank. Never commit `.env`.

## Run

```bash
npm run dev
```

This starts the complete app at http://localhost:3000. For production run `npm run build` and `npm run start`.

## Architecture

```text
src/app/               App Router pages and API Route Handlers
src/components/        Shared React UI
src/lib/               Prisma client and same-origin API helper
src/server/
  middleware/          Session verification
  services/            Business logic for accounts and NGO features
  utils/               Authorization, rate limits, and API errors
  validations/         Reusable Zod schemas
src/types/             Shared account types
prisma/                MongoDB schema
public/                Static assets
scripts/               Admin bootstrap and legacy user mapping
```

One root `package.json`, lockfile, and `.env` configuration are used. There is no Express server or separate frontend/backend workspace.

## Authentication and permissions

Registration creates `USER` accounts. Roles are `USER`, `VOLUNTEER`, `MODERATOR`, `ADMIN`, and `SUPER_ADMIN`; legacy `STAFF` maps to `MODERATOR`. Admin API permissions are checked on the server. Content and program/event administration is Admin+; notice create/update and volunteer/contact review is Moderator+; deleting notices and managing donations is Admin+.

Sessions use bcrypt password hashes with 12 salt rounds and signed JWTs in HttpOnly, SameSite cookies. `Secure` is enabled in production. Writes check same-origin requests and sensitive endpoints have per-process IP limits. Password reset tokens are stored hashed and expire after one hour.

Create a new initial `SUPER_ADMIN` account after configuring MongoDB:

```powershell
$env:ADMIN_NAME = "Foundation Administrator"
$env:ADMIN_EMAIL = "admin@example.org"
$env:ADMIN_PASSWORD = "use-a-unique-password-of-12-or-more-characters"
npm run admin:create
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

The command only creates a new account and refuses to modify an existing one. Existing legacy user records can be mapped with `npm run db:users:migrate`; the script does not delete users.

## Core NGO features

- Programs and events support drafts and publication, search, pagination, program categories, upcoming/past event views, and admin CRUD. Only published records are public.
- Notices are shown publicly only while published and before expiry. Moderator+ can create/update; Admin+ can delete.
- Donations support manual records and optional SSLCommerz checkout. New donations remain pending until an admin verifies a manual transaction reference or the server validates the SSLCommerz payment. Gateway checkout defaults to sandbox mode; set `SSLCOMMERZ_IS_LIVE=true` only when production credentials and live payment processing are intended. Verification/refund and program raised-total updates occur in one MongoDB transaction. Duplicate transaction references are rejected; refunds cannot decrement raised totals below zero.
- Volunteer applications support guests and signed-in users. Users can view their own application history; Moderator+ can review and update statuses.
- Contact messages are stored with a honeypot field and request rate limits. Moderator+ can review and reply.
- Configured Resend sends password-reset mail, receipts after verified donations, and volunteer/contact notifications. Configured Cloudinary uploads images server-side with signed credentials; JPEG, PNG, WebP and GIF are accepted up to 5 MB.

## Frontend routes

- Public: `/`, `/about`, `/programs`, `/programs/[slug]`, `/events`, `/events/[slug]`, `/donate`, `/donate/success`, `/donate/track`, `/volunteer`, `/volunteer/success`, `/profile/volunteering`, `/contact`, `/notices`, `/notices/[slug]`
- Account: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/profile`, `/profile/donations`, `/profile/volunteering` (`/account` remains available)
- Admin: `/admin`, `/admin/users`, `/admin/programs`, `/admin/events`, `/admin/donations`, `/admin/volunteers`, `/admin/notices`, `/admin/messages`; editor and detail routes are linked from each list.

## API routes

- Authentication and users: `/api/auth/*`, `/api/users/*`
- Programs and events: `/api/programs`, `/api/programs/:id`, `/api/events`, `/api/events/:id`
- Donations: `POST /api/donations`, admin list `GET /api/donations`, `GET/PATCH /api/donations/:id`, `POST /api/donations/track`, authenticated `GET /api/donations/mine`
- Volunteers: `GET/POST /api/volunteers`, `GET /api/volunteers/mine`, `GET/PATCH /api/volunteers/:id`
- Notices: `/api/notices`, `/api/notices/:id`
- Contact: `POST /api/contact`, Moderator+ `/api/contact/messages`, `/api/contact/messages/:id`
- Upload: Admin `POST /api/uploads/image` with multipart form field `file`

All request bodies use shared Zod validation. List APIs support bounded pagination and relevant search/filter parameters. API responses do not expose password hashes.

## Environment variables

All values belong in the root `.env`:

- `DATABASE_URL`: MongoDB connection string.
- `JWT_SECRET`: private signing secret, at least 32 characters.
- `JWT_EXPIRES`: session lifetime, for example `7d`.
- `NODE_ENV`: runtime mode.
- `NEXT_PUBLIC_APP_URL`: canonical app origin.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`: optional email delivery.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: optional image upload credentials. The API secret is server-only.
- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`: optional SSLCommerz credentials; checkout is unavailable if either is blank.
- `SSLCOMMERZ_IS_LIVE`: `false` (default) selects the sandbox endpoint; `true` selects the live gateway and must be used only with production payment credentials.

## Verification

```bash
npm run db:validate
npm run db:generate
npm run typecheck
npm run lint
npm test
npm run build
```
"# new-seba-fundation" 
