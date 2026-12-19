# Final Deployment Readiness Report

**Project:** `C:\bdcalling\new-seba-fundation`  
**Audit date:** 2026-12-19  
**Decision: NOT READY**

Production and staging isolation could not be confirmed, the local environment points at an unidentified remote MongoDB database, production Vercel variables are not accessible from this workspace, and the canonical build still fails at Prisma Client generation. No production write, payment, or email was performed.

## Environment target and separation

The local `.env` was parsed without printing credential values. Its database target is:

- **Provider/host:** MongoDB Atlas, `cluster0.7uanodo.mongodb.net`
- **Database name:** `new-seva-fundation`
- **Classification:** remote, environment unclassified. The hostname/database name do not identify it as staging or production.
- **Local settings:** `NODE_ENV=development`, `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
- Only `.env` and `.env.example` are present; there are no local production/staging env files. `.env` is ignored by `.gitignore`.
- No `.vercel` project link or `vercel.json` is present. This workspace cannot inspect Vercel dashboard environment scopes, so production/preview DB separation is **unverified**.

The `.env.example` uses local MongoDB. The active `.env` instead uses the remote Atlas database above. Treat the Atlas database as potentially production until its owner confirms otherwise. The previous direct Next build ran while `sitemap.ts` was statically generated and attempted read-only Prisma queries during sitemap generation; it may have read from this Atlas database. It performed no writes, and this report cannot establish which records were returned.

## Sitemap database behavior

`src/app/sitemap.ts` now exports `dynamic = "force-dynamic"`. This prevents sitemap data from being fetched and snapshotted during `next build`; published program, event, and notice slugs are looked up when the sitemap is requested. The route therefore uses the database configured in that deployment's runtime environment. This code change passed typecheck and lint, but a post-change production build did not run because Prisma generation failed first.

This does not itself establish environment separation. Configure distinct `DATABASE_URL` values for Vercel Preview/staging and Production, and verify the configured target in each Vercel environment before deployment. Vercel supports separate values for Production, Preview and custom environments ([Vercel environments](https://vercel.com/docs/deployments/environments), [environment variables](https://vercel.com/docs/environment-variables)). Next.js metadata routes such as sitemap are static by default unless dynamic config opts out; the current route now opts out explicitly ([sitemap convention](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap), [route segment config](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config)).

## Configuration review

Presence checks only; secret values were not printed. A configured value is not proof that a credential is valid.

| Setting / integration | Local `.env` observation | Deployment requirement |
|---|---|---|
| `DATABASE_URL` | Remote Atlas host/database above | Separate staging and production databases/credentials. MongoDB Atlas must support replica-set transactions for donation verification/refunds. |
| `NODE_ENV` | `development` locally | Set/allow `production` in the production deployment; do not deploy the local `.env`. |
| `JWT_SECRET` | Present, at least 32 characters, not equal to the example placeholder | Set a unique, private production secret of at least 32 characters. Never share it between staging and production. |
| `JWT_EXPIRES` | Valid duration format | Optional; application default is `7d`. |
| `NEXT_PUBLIC_APP_URL` | Localhost | Set the canonical HTTPS origin separately for preview/staging and production. This value is used for metadata and payment/reset callback URLs. |
| SSLCommerz | Store ID/password absent locally; live flag is false/default | Local online checkout is unavailable. For preview, configure sandbox credentials and `SSLCOMMERZ_IS_LIVE=false`. Set production credentials and `true` only when intentionally enabling live payment. Production Vercel values were not inspectable. |
| Resend | API key is present, sender address absent; email integration evaluates disabled | Configure a verified sender and the correct environment-scoped API key to enable mail. Do not use live recipient delivery for a staging test. |
| Cloudinary | Cloud name, API key and API secret are present locally | Credentials were not tested against Cloudinary. Set separate environment-scoped values if staging and production use different accounts. |

The production environment must provide `DATABASE_URL`, a private `JWT_SECRET`, and the canonical `NEXT_PUBLIC_APP_URL`. Optional integrations require complete pairs/groups: `RESEND_API_KEY` plus `RESEND_FROM_EMAIL`; all three `CLOUDINARY_*` values; and `SSLCOMMERZ_STORE_ID` plus `SSLCOMMERZ_STORE_PASSWORD` with an explicit `SSLCOMMERZ_IS_LIVE` mode. `.env.example` documents these names and defaults.

## Payments and email safety

- No payment gateway request or real payment was initiated. Existing tests use a mocked gateway.
- Local checkout currently has no SSLCommerz store credentials, and live mode is off. Production gateway settings could not be verified without Vercel environment access.
- No email was sent. Local Resend is disabled because the sender address is missing. Production email settings could not be verified.
- Before launch, have the payment owner explicitly approve whether production checkout is live. Keep preview on sandbox credentials and verify callbacks against the preview origin.

## Vercel compatibility

- The project is a Next.js App Router application with a `build` script. Vercel supports Next.js and detects the package build command automatically ([Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs), [build configuration](https://vercel.com/docs/builds/configure-a-build)).
- No Vercel-specific config or linked project is present. Framework-level compatibility is plausible, but a Vercel deployment has not been run.
- `npm run build` executes `prisma generate && next build`; the Prisma generate failure prevents Vercel from reaching Next compilation in the current Windows workspace.
- Use Vercel's separate Preview/staging and Production variable scopes. Do not upload/copy the local `.env` wholesale; review each variable's environment scope.
- The app relies on MongoDB replica-set transactions for donation verification/refunds. Confirm the selected Atlas deployment supports transactions and allowlists the production runtime as needed.

## Prisma EPERM investigation

The requested full build was rerun outside the sandbox:

```text
EPERM: operation not permitted, rename
...query_engine-windows.dll.node.tmp9388
-> ...query_engine-windows.dll.node
```

Safe process inspection found `node.exe` **PID 21500** with `query_engine-windows.dll.node` loaded. This is the likely file-lock owner. Windows denied `tasklist /m` and process command-line inspection was not available, so its exact command/owner could not be established. No process was terminated, and no important/generated files were deleted. Retrying with elevated execution produced the same error.

To resolve safely:

1. Identify PID 21500 in Task Manager/Resource Monitor or the IDE/service that started it.
2. If it is the project dev server or another known project process, stop it gracefully from its owning terminal/IDE. Do not force-kill it if its owner is unclear.
3. If ownership remains unclear, arrange a maintenance window and restart the machine rather than terminating an unknown process.
4. Reopen the project with no process holding the Prisma engine, then run `npm run build` again.

## Checks performed in this verification

- `npm.cmd test` — **PASS**, 70 passed, 0 failed (in-memory/mocked dependencies).
- `npm.cmd run typecheck` — **PASS**.
- `npm.cmd run lint` — **PASS**.
- `npm.cmd run db:validate` — **PASS**, schema valid.
- `npm.cmd run build` — **FAIL/BLOCKED** before Next compilation, Prisma DLL rename `EPERM` above.
- Previous report recorded `next build` passing with the then-existing generated Prisma client. That result predates the dynamic sitemap change and is not a build verification of the current working tree.
- Browser, Vercel deployment, staging database, live image service, production email and sandbox callback cycle were not run.

## Blockers and exact pre-deployment steps

1. **Confirm database ownership/separation.** Have the database owner identify whether `new-seva-fundation` is staging or production. Configure distinct Vercel Preview/staging and Production `DATABASE_URL`s with separate database credentials; verify the host/database for each environment without exposing credentials. Because an earlier static sitemap build may have read from the current remote target, review database audit/access logs if that distinction matters.
2. **Resolve Prisma DLL lock.** Gracefully stop the known owner of PID 21500 after identifying it. Rerun the complete `npm run build` and require Prisma generation plus Next build to pass.
3. **Configure deployment secrets per environment.** Set the production JWT secret and canonical HTTPS app URL. Keep preview JWT and app URL separate. Do not deploy the local `.env`.
4. **Choose and verify integrations.** Preview: sandbox SSLCommerz credentials, live flag false, isolated/stubbed mail. Production: verified Resend sender if email is required; Cloudinary credentials if media uploads are required; live SSLCommerz only after explicit business approval.
5. **Verify database capabilities.** Confirm production Atlas supports replica-set transactions and the Vercel runtime can connect. No migrations or database writes were run in this audit.
6. **Deploy a Preview and perform manual browser QA.** Validate routes, mobile viewports, forms, gallery images, contact/volunteer persistence, admin permissions, sandbox callbacks, and email stubbing against staging only. Then inspect deployment logs and confirm the sitemap lists only that environment's published content.
7. **Promote only after Preview passes.** Confirm Production environment scopes and custom domain, rerun checks on the release commit, and keep a rollback deployment available.

## Final decision

**NOT READY for production deployment.** The app's framework is compatible with Vercel in principle, but the canonical build is blocked, the configured remote database's environment is unclassified, Vercel Production/Preview settings cannot be inspected here, and no Preview/browser verification has been performed. Resolve blockers 1–6 before promotion.
