# UI Testing Report — TIJA

## Automated checks run

| Check | Command | Result |
|---|---|---|
| API tests | `npm test -w @tija/api` | PASS (2 files, 8 tests) |
| Web build/typecheck | `npm run build -w @tija/web` | PASS |
| Full build | `npm run build` | PASS (API + web) |

## Manual/code-level verification

### Routes / auth guard
- Protected routes redirect to `/login` when no `tija.accessToken` is present.
- `/login` and `/register` redirect to `/dashboard` when already authenticated.
- Login stores token, resolves current business, routes to dashboard (or business setup if none).
- Business setup creates business via API and routes to dashboard.

### API-backed UI flows (wired)
- Auth: `/api/v1/auth/register`, `/api/v1/auth/login`
- Business: `/api/v1/businesses/current`, `/api/v1/businesses`, `/api/v1/businesses/:id/members`
- Dashboard/Reports: `/api/v1/reports/dashboard`
- Products/Categories/Units: `/api/v1/products`, `/api/v1/categories`, `/api/v1/units`
- Inventory: `/api/v1/inventory/movements`, `/api/v1/inventory/adjustments`
- Sales: `/api/v1/sales`, `/api/v1/sales/:id/payments`
- Customers/Debts: `/api/v1/customers`, `/api/v1/debts`
- Purchases/Suppliers: `/api/v1/purchases`, `/api/v1/suppliers`
- Expenses: `/api/v1/expenses`

### Responsive checks (code/CSS review)
CSS includes responsive rules for desktop/tablet/mobile breakpoints (1100/900/640px) covering:
- landing nav/hero/grid/footer
- auth shell
- workspace sidebar collapse + mobile bottom nav
- metrics/content grids/forms/table containers
- sales line items and inline forms

## Not executed (environment limitation)
- **Browser screenshots** were not captured in this CLI session (no browser/screenshot automation run here).
- **Live end-to-end browser interaction** against a running API/DB was not executed in this pass.
- **Lint command**: web lint script is TypeScript typecheck (`tsc -b --pretty false`), which passes via build.

## Residual risks / next checks
- Run app with real DB and verify full user journey (register -> setup business -> product -> sale -> debt payment -> report).
- Capture desktop/mobile screenshots for each major route.
- Consider adding Playwright smoke tests for auth guard and main POS flow.
- Validate role-specific UI restrictions against backend permissions for all roles.
