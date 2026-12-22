# UI Recovery Audit — TIJA

## Scope
Audited frontend (`apps/web`), routes, layouts, auth pages, dashboard, all existing modules, responsive styles, and API integration points. Backend was inspected only for contract/feature truth.

## Problems discovered

### 1. Route protection / navigation
- **Protected pages were accessible without login** (dashboard/products/sales/etc. rendered without auth guard). Root cause: `App.tsx` mapped routes directly with no auth check.
- **Post-login redirect was inconsistent** (`/products` instead of dashboard; business setup did not route to dashboard).
- **Landing did not reflect auth state** (showed login/register even when signed in).

### 2. Visual system / brand quality
- Previous styling drifted into warm beige/brown surfaces and generic card treatment ("millennial" look), weak hierarchy, and inconsistent spacing.
- Mixed styling approaches: custom CSS classes + shadcn component files + Tailwind utility components added without a coherent token system.
- Buttons/cards/inputs had inconsistent radii/shadows and lacked a clear TIJA brand system (deep forest green primary, emerald accent, warm off-white background, charcoal text).

### 3. Layout/shell issues
- Dashboard used a separate hardcoded shell from other pages, causing inconsistent navigation and duplicated layout logic.
- Sidebar/topbar/content had overlap risk on small screens; mobile nav hid important destinations and logout.
- No footer on landing/workspace.

### 4. Module UX gaps
- Pages had minimal loading/empty/error states (some empty states existed, but no loading skeletons and inconsistent feedback).
- Sales (POS) flow worked but was visually cramped and lacked clear hierarchy for cart/payment.
- No Reports/Settings pages exposed in UI despite available backend data (`/api/v1/reports/dashboard`, members/business endpoints).
- Forms/dialog-like sections were inline but lacked consistent section structure.

### 5. Responsive/accessibility
- Tables required horizontal scroll but lacked consistent container treatment.
- Small-screen nav did not expose all primary actions; logout was hidden on mobile before fix.
- Some controls relied on default browser styles.

### 6. Code quality / maintainability
- Duplicated API helper in Products page (shared helper exists now).
- Route list and nav list were duplicated/manually maintained.
- `components/ui` contained mixed generated/local primitives.

## Affected components/routes
- Routes: all (`/`, `/login`, `/register`, `/business/setup`, `/dashboard`, `/sales`, `/products`, `/purchases`, `/customers`, `/debts`, `/expenses`, `/stock`)
- Components: `src/App.tsx`, `src/routing.ts`, `src/components/Workspace.tsx`, `src/components/ui/*`, `src/pages/*`, `src/styles.css`, `src/lib/api.ts`

## Root causes
- No centralized auth/route guard.
- No single application shell used by all workspace pages.
- No enforced design tokens; ad-hoc CSS accumulated.
- UI built feature-first without a shared layout/component contract.

## Proposed corrections (implemented/planned)
1. **Auth/route guard** in `App.tsx` + `routing.ts`; redirect unauthenticated users to `/login`; redirect authed users away from auth pages.
2. **Single workspace shell** (`Workspace.tsx`) for all authenticated modules with consistent sidebar/topbar/footer/content container.
3. **TIJA design tokens** in `styles.css` (forest green, emerald accent, warm off-white, charcoal, neutral borders, controlled radii/shadows).
4. **Restyle auth + landing + workspace** with clear hierarchy, readable forms, responsive behavior.
5. **Add truthful Reports/Settings pages** using existing APIs (dashboard report, business/members).
6. **Improve module states** (status messages, empty states, loading indicators) without fake data.
7. **Preserve backend integrations**; no mock API.

## Implementation priorities
- P0: auth guard, navigation correctness, build stability.
- P1: design system/shell consistency, responsive layout.
- P2: module polish (sales/customers/debts/products/stock/purchases/expenses).
- P3: reports/settings pages, QA reports.
