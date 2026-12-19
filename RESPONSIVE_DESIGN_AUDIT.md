# Responsive Design Audit — Seba Foundation

## Scope and method

Inspected all 37 route page files, public shell/navigation/footer, public forms and galleries, admin shell/dashboard, and responsive rules in `globals.css`, `ngo.css`, and `admin.css`. Viewports requested: 320, 375, 425, 768, 1024, and 1440 px.

No browser automation or installed browser is available in this workspace, so the findings below are based on CSS/layout source inspection rather than screenshots or live DOM measurements. The audit does not access or change the database.

## Initial findings

| Viewport | Initial source-level assessment |
| --- | --- |
| 320 px | Public CSS switches to mobile layout at 620 px. Forms/cards stack. Admin account label is now width-capped on mobile to keep title and language control within the topbar. |
| 375 px | Same mobile layout rules as 320 px; admin account label is constrained. |
| 425 px | Same mobile layout rules as 320 px. |
| 768 px | Tablet breakpoint now uses the existing collapsible mobile navigation, avoiding the overfull desktop nav row. |
| 1024 px | Compact-desktop breakpoint now uses the existing collapsible mobile navigation. |
| 1440 px | Desktop layout and wide-screen max-width padding rules apply. |

Other areas reviewed:

- Public cards/forms/gallery have responsive column rules and image sizing; admin tables use overflow wrappers and the admin sidebar switches to a drawer at 650 px.
- Footer stacks at 700 px; reduced-motion rules remain in place.
- No other definite horizontal overflow, text overlap, or control usability defect could be confirmed without browser rendering.
- Hydration and API behavior are outside this layout-only change and remain untouched.

## Corrections applied

- Extended the existing mobile navigation presentation through 1100 px; desktop navigation remains at larger widths.
- Capped the admin name/role label width on mobile and enabled ellipsis to protect topbar controls.
- Left content layouts, API, menu handlers, and database unchanged.

## Verification

- `npm.cmd run typecheck` — passed.
- `npm.cmd run lint` — passed.
- `npm.cmd run build` — blocked before Next.js compilation: Prisma Client generation could not rename `node_modules/.prisma/client/query_engine-windows.dll.node.tmp…` to `query_engine-windows.dll.node` (`EPERM`).
- `npx.cmd next build` — passed: optimized compilation, type validation, static page generation (44/44), and build tracing completed. Next.js printed a non-fatal warning that the Next ESLint plugin is not detected in the existing ESLint configuration.
- Actual screenshots/DOM overflow measurements at each viewport need a browser session. No browser is installed in this workspace; this responsive assessment is based on source inspection.

The two source-level responsive issues above were corrected without changing API, database, feature behavior, or page content. No other confirmed defect was found in the static audit.
