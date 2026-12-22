# TIJA
## Master MVP Product Requirements Document (PRD)

**Product:** TIJA – Business Management System (BMS)  
**Tagline:** Biashara yako. Udhibiti wako.  
**Initial Market:** Mbeya, Tanzania  
**Target Customers:** Retail shops, wholesale shops, mini supermarkets and general merchandise shops.  
**Document Version:** 1.0  
**Status:** MVP Development Specification

---

# 1. PRODUCT VISION

TIJA ni mfumo wa kidigitali wa kusimamia shughuli za kila siku za biashara katika sehemu moja.

Mfumo utamsaidia mfanyabiashara kusimamia:

- Bidhaa na bei.
- Mauzo na malipo.
- Stock na bidhaa zinazoisha.
- Wateja.
- Madeni na marejesho.
- Suppliers.
- Manunuzi.
- Matumizi ya biashara.
- Watumishi na ruhusa zao.
- Faida na ripoti za biashara.

TIJA si POS pekee. Ni Business Management System inayounganisha shughuli za biashara katika mfumo mmoja.

## 1.1 Product Objectives

1. Kupunguza makosa ya kihasibu na kiutendaji.
2. Kuwezesha mfanyabiashara kujua biashara inaingiza kiasi gani.
3. Kufuatilia stock kwa wakati halisi.
4. Kudhibiti mauzo ya mkopo na madeni.
5. Kutambua faida na matumizi.
6. Kuzuia matumizi yasiyoidhinishwa.
7. Kutoa taarifa sahihi zinazoweza kutumika kufanya maamuzi.

## 1.2 Product Principles

- Real business data, no production mock data.
- Security by design.
- Simple Kiswahili-first experience.
- Mobile-first responsive interface.
- Reliable financial calculations.
- Complete audit trail.
- Multi-business architecture.
- Consistent and transactional database operations.

---

# 2. TARGET USERS

## 2.1 Initial Customer Segments

- Maduka ya rejareja.
- Maduka ya jumla.
- Mini supermarkets.
- General merchandise shops.
- Maduka ya vipodozi.
- Maduka ya vifaa vya simu.
- Maduka ya nguo.
- Maduka ya vifaa vya ujenzi.

Specialized regulated industries, including pharmacy workflows, are outside the first MVP.

## 2.2 User Roles

### Owner
- Full business access.
- Register and manage business.
- Manage employees.
- Assign roles.
- View all reports.
- Manage business settings.
- Approve sensitive operations.
- View audit logs.

### Manager
- Manage daily operations.
- View sales and reports.
- Manage products and stock.
- Manage customers and suppliers.
- Supervise cashiers.
- Perform authorized adjustments.

### Cashier
- Create sales.
- Receive payments.
- Print or share receipts.
- Register customers where permitted.
- View permitted sales history.
- Cannot access restricted financial settings.

### Stock Manager
- Register products.
- Receive purchases.
- Manage stock.
- Perform authorized stock adjustments.
- View inventory reports.

### Accountant
- View financial transactions.
- Manage expenses.
- Record supplier payments.
- Manage debt repayments.
- View financial reports.

Permissions must be enforced by the backend, not only hidden in the frontend.

---

# 3. MVP MODULES

## MODULE 01: AUTHENTICATION AND ACCOUNT MANAGEMENT

### Features

- User registration.
- Login using email or phone, according to the selected registration policy.
- Secure password storage.
- JWT access tokens.
- Refresh token rotation.
- Logout.
- Forgot password.
- Password reset.
- Session management.
- Account verification.
- Rate limiting.
- Login activity.

### Security Requirements

- Argon2id password hashing.
- Short-lived access tokens.
- Refresh token rotation and revocation.
- Secure token storage.
- Never store plaintext passwords.
- Never expose JWT secrets to frontend code.
- Validate every authenticated request.
- Prevent brute-force attacks.

### Acceptance Criteria

- A user can register.
- A user can log in.
- Invalid credentials are rejected.
- Expired tokens cannot access protected endpoints.
- Revoked refresh tokens cannot generate new sessions.
- Password reset uses a verified process.

---

## MODULE 02: BUSINESS REGISTRATION AND MANAGEMENT

### Business Registration

Required fields:

- Business name.
- Business type.
- Owner name.
- Phone number.
- Email, if available.
- Region.
- District.
- Ward.
- Physical address.
- Business description, optional.

### Business Profile

- Business logo.
- Business name.
- Contact information.
- Address.
- Currency.
- Time zone.
- Receipt settings.
- Tax settings, where applicable.
- Business status.

### Multi-Tenant Architecture

A user may belong to one or multiple businesses.

Every business-owned record must be scoped to its business.

Examples:

- Products.
- Sales.
- Purchases.
- Expenses.
- Customers.
- Suppliers.
- Inventory.
- Reports.

Never trust a business_id sent by the frontend without verifying membership and permission on the backend.

### Acceptance Criteria

- User can register a business.
- Business data is isolated.
- A user cannot access another business's records.
- Owner can invite or register employees.
- Business membership can be suspended or revoked.

---

## MODULE 03: USERS, ROLES AND PERMISSIONS

### Features

- Add employees.
- Invite employees.
- Assign roles.
- Change roles.
- Suspend users.
- Remove memberships.
- View staff activity.
- Permission management.

### Permission Categories

- Sales.
- Products.
- Inventory.
- Purchases.
- Customers.
- Debts.
- Expenses.
- Reports.
- Staff.
- Business settings.
- Financial adjustments.

### Sensitive Operations

Require appropriate permission for:

- Changing product prices.
- Selling below permitted price.
- Cancelling sales.
- Refunding customers.
- Adjusting stock.
- Deleting or deactivating products.
- Recording expenses.
- Changing user permissions.

Maintain an audit log for sensitive actions.

---

## MODULE 04: PRODUCTS AND CATEGORIES

### Product Registration

Fields:

- Product name.
- SKU.
- Barcode, optional.
- Description.
- Category.
- Brand, optional.
- Unit.
- Cost price.
- Retail price.
- Wholesale price.
- Current stock.
- Minimum stock level.
- Product image, optional.
- Product status.

### Product Categories

Examples:

- Vyakula.
- Vinywaji.
- Vipodozi.
- Vifaa vya simu.
- Nguo.
- Vifaa vya nyumbani.
- Vifaa vya ujenzi.

Features:

- Create category.
- Edit category.
- Archive category.
- View products by category.

### Product Pricing

Each product should support:

- Cost price.
- Retail selling price.
- Wholesale selling price.
- Optional authorized custom selling price.

Record price snapshots in every sale item.

Historical transactions must never change when the current product price changes.

### Units

Support:

- Piece.
- Packet.
- Kilogram.
- Gram.
- Litre.
- Millilitre.
- Bottle.
- Box.
- Carton.
- Dozen.
- Other configurable units.

### Unit Conversion

Example:

One carton = 12 bottles.

If a cashier sells 2 cartons:

Stock reduction = 24 bottles.

Conversion rules must be explicit and validated.

Do not allow arbitrary conversion changes to rewrite historical stock movements.

### Acceptance Criteria

- Product can be registered and edited.
- Retail and wholesale prices can differ.
- Product can be searched.
- Product can be filtered by category.
- Product units work correctly.
- Unit conversion calculates stock accurately.

---

## MODULE 05: INVENTORY AND STOCK MANAGEMENT

### Features

- Opening stock.
- Stock receiving.
- Stock reduction through sales.
- Stock adjustment.
- Stock transfer, future phase.
- Stock movement history.
- Low-stock alerts.
- Stock valuation.
- Damaged stock recording.
- Expired stock recording, where applicable.

### Inventory Movement Types

- OPENING_BALANCE.
- PURCHASE_RECEIVED.
- SALE.
- SALE_RETURN.
- PURCHASE_RETURN.
- STOCK_ADJUSTMENT_IN.
- STOCK_ADJUSTMENT_OUT.
- DAMAGE.
- EXPIRY.
- REVERSAL.

### Stock Rules

1. Every stock change must create an inventory movement.
2. Do not silently update stock quantity.
3. Record who performed the operation.
4. Record the source transaction.
5. Prevent negative stock unless the business explicitly enables an authorized policy.
6. Maintain a reliable stock balance.
7. Stock adjustments require reasons.
8. Completed historical movements must not be hard-deleted.

### Stock Valuation

Calculate stock value using a consistent costing policy.

Recommended initial policy: weighted average cost.

The chosen costing policy must be documented and consistently applied.

### Acceptance Criteria

- Stock increases after receiving purchases.
- Stock decreases after completed sales.
- Returns create appropriate reverse movements.
- Low-stock products are identifiable.
- Stock movement history is available.

---

## MODULE 06: SALES AND POINT OF SALE (POS)

This is one of the most important TIJA modules.

### POS Interface

The cashier should be able to:

- Search products.
- Browse categories.
- Add products to cart.
- Increase or decrease quantities.
- Remove cart items.
- Select retail or wholesale pricing.
- Apply authorized discounts.
- Select customer.
- Choose payment method.
- Complete sale.
- Generate receipt.

### Sale Information

- Sale number.
- Business.
- Cashier.
- Customer, optional.
- Date and time.
- Items.
- Quantities.
- Unit prices.
- Discounts.
- Subtotal.
- Total.
- Amount paid.
- Outstanding amount.
- Payment status.
- Sale status.

### Payment Methods

- Cash.
- Mobile money received outside TIJA.
- Bank transfer.
- Credit.
- Mixed payment.

MVP payment recording does not automatically mean direct integration with mobile money providers.

### Mixed Payments

Example:

Total sale: TSh 100,000.

- Cash: TSh 40,000.
- Mobile money: TSh 30,000.
- Credit: TSh 30,000.

The system must record each payment separately and calculate the remaining balance accurately.

### Sale Transaction Integrity

Sale completion must be atomic.

The backend must:

1. Validate product availability.
2. Validate prices and permissions.
3. Create the sale.
4. Create sale items.
5. Save price and cost snapshots.
6. Reduce stock.
7. Create inventory movements.
8. Record payments.
9. Create outstanding debt if applicable.
10. Write an audit event.

If any required operation fails, the entire database transaction must roll back.

Use idempotency protection to prevent duplicate sales when a client retries a request.

### Sale Cancellation and Returns

Never hard-delete completed sales.

Support:

- Full cancellation through reversal.
- Partial returns.
- Full returns.
- Refund recording.
- Reason for reversal.
- Authorized approval where required.

Every reversal must preserve the original transaction.

### Receipts

Receipt should contain:

- Business name.
- Business contact.
- Sale number.
- Date.
- Cashier.
- Product names.
- Quantities.
- Unit prices.
- Total.
- Payment details.
- Outstanding balance.
- Thank-you message.

Support printable receipts and digital receipt sharing.

---

## MODULE 07: CUSTOMERS

### Features

- Register customer.
- Edit customer.
- Search customer.
- Customer phone.
- Customer address, optional.
- Customer purchase history.
- Customer debt balance.
- Customer payment history.
- Customer activity.

### Customer Profile

Show:

- Total purchases.
- Total payments.
- Outstanding debt.
- Recent transactions.
- Credit history.

Customer information must remain isolated by business.

---

## MODULE 08: DEBTS AND CREDIT MANAGEMENT

### Features

- Credit sales.
- Customer debt records.
- Partial repayment.
- Full repayment.
- Due dates.
- Debt history.
- Overdue debts.
- Debt reports.
- Payment receipt.

### Example

Customer purchases goods worth TSh 200,000.

Pays TSh 80,000.

Outstanding debt:

TSh 120,000.

Later pays TSh 50,000.

Outstanding debt:

TSh 70,000.

### Rules

- A debt must reference its source sale.
- A repayment must reference the debt.
- Never allow repayment greater than outstanding balance without an explicit overpayment policy.
- Record payment date and method.
- Maintain immutable transaction history.
- Update outstanding balance transactionally.

---

## MODULE 09: SUPPLIERS

### Features

- Register supplier.
- Supplier name.
- Phone.
- Address.
- Contact person.
- Supplier purchase history.
- Supplier payment history.
- Outstanding payable balance.

### Supplier Profile

Display:

- Total purchases.
- Total payments.
- Outstanding balance.
- Purchase history.

---

## MODULE 10: PURCHASES

### Features

- Create purchase.
- Select supplier.
- Add products.
- Record quantities.
- Record cost prices.
- Calculate total.
- Record supplier payments.
- Support partial payments.
- Receive stock.
- View purchase history.

### Purchase Status

- DRAFT.
- RECEIVED.
- PARTIALLY_PAID.
- PAID.
- CANCELLED.

Use clear separation between stock receipt and financial settlement.

### Example

Purchase goods worth TSh 500,000.

Pay supplier TSh 300,000.

Outstanding payable = TSh 200,000.

### Rules

- Stock increases only when goods are received.
- Every received purchase creates inventory movements.
- Supplier payment is recorded separately.
- Historical purchase cost must not change when current product cost changes.
- Cancellation requires a controlled reversal process.

---

## MODULE 11: EXPENSES

### Features

- Record expense.
- Expense category.
- Amount.
- Date.
- Description.
- Payment method.
- Recorded by.
- Optional attachment.

### Expense Categories

- Rent.
- Electricity.
- Water.
- Transport.
- Salaries.
- Internet.
- Maintenance.
- Other.

### Rules

- Expenses must be business-scoped.
- Record who created the expense.
- Corrections must preserve audit history.
- Reports must distinguish expenses from stock purchases and other cash movements.

---

## MODULE 12: DASHBOARD

The dashboard must show real information from the database.

### Main Metrics

- Today's sales.
- Today's collected payments.
- Outstanding customer debts.
- Total expenses.
- Estimated gross profit.
- Estimated net profit.
- Total products.
- Low-stock products.
- Recent transactions.

### Dashboard Sections

1. Business overview.
2. Sales summary.
3. Revenue collection.
4. Inventory overview.
5. Debt overview.
6. Expense summary.
7. Recent activity.
8. Quick actions.

### Important Financial Distinction

Do not display total sales as profit.

The dashboard must distinguish:

- Gross sales.
- Collected payments.
- Cost of goods sold.
- Gross profit.
- Operating expenses.
- Estimated net profit.

---

## MODULE 13: REPORTS

### Sales Reports

- Daily sales.
- Weekly sales.
- Monthly sales.
- Sales by cashier.
- Sales by product.
- Sales by category.
- Payment method breakdown.

### Inventory Reports

- Current stock.
- Low stock.
- Stock movement history.
- Stock valuation.
- Damaged stock.
- Stock adjustments.

### Financial Reports

- Gross sales.
- Collected payments.
- Outstanding debts.
- Customer repayments.
- Purchases.
- Supplier payables.
- Expenses.
- Gross profit.
- Estimated net profit.

### Report Filters

- Today.
- Yesterday.
- This week.
- This month.
- Custom date range.

### Exports

- PDF.
- CSV.

Reports must be generated from actual authorized business data.

---

## MODULE 14: NOTIFICATIONS

### MVP Notifications

- Low stock.
- New employee added.
- New sale.
- Credit sale.
- Debt repayment.
- Overdue debt.
- Purchase received.
- Important account activity.

### Channels

- In-app notifications first.
- Email or SMS integration can follow as separate phases.

Notifications must not expose sensitive financial data to unauthorized users.

---

## MODULE 15: AUDIT LOGS

Track sensitive operations.

### Audit Information

- User ID.
- Business ID.
- Action.
- Entity type.
- Entity ID.
- Timestamp.
- Previous values where appropriate.
- New values where appropriate.
- Reason.
- Request or correlation ID.

### Events

- Login.
- Logout.
- Product creation.
- Price change.
- Sale completion.
- Sale reversal.
- Stock adjustment.
- Expense creation.
- Employee role change.
- Business setting change.

Audit logs must be protected against unauthorized modification.

---

# 4. DATABASE ARCHITECTURE

Use PostgreSQL.

## 4.1 Core Entities

### Identity and Business

- users
- businesses
- business_members
- roles
- permissions
- role_permissions
- refresh_tokens
- invitations

### Product and Inventory

- products
- categories
- units
- product_unit_conversions
- inventory_balances
- inventory_movements

### Sales

- sales
- sale_items
- payments
- sale_returns
- sale_return_items
- refunds

### Customers and Debts

- customers
- debts
- debt_repayments

### Suppliers and Purchases

- suppliers
- purchases
- purchase_items
- supplier_payments

### Expenses

- expense_categories
- expenses

### Platform

- notifications
- audit_logs
- business_settings
- idempotency_records

## 4.2 Database Rules

- Use UUID primary keys where appropriate.
- Use NUMERIC/DECIMAL for money.
- Never use floating-point arithmetic for financial values.
- Use foreign keys.
- Use unique constraints.
- Add indexes to frequently queried fields.
- Add business_id to business-owned tables.
- Use database transactions for financial and inventory operations.
- Use soft deletion or archival where appropriate.
- Never hard-delete financial history.
- Use UTC timestamps.
- Display local time using Africa/Dar_es_Salaam.
- Add appropriate check constraints.

## 4.3 Financial Precision

Example:

`NUMERIC(18,2)`

Store Tanzanian shilling amounts consistently.

Do not silently round amounts during calculations.

---

# 5. API ARCHITECTURE

Use REST API with versioning.

Base URL:

`/api/v1`

## Authentication

- POST /auth/register
- POST /auth/login
- POST /auth/refresh
- POST /auth/logout
- POST /auth/forgot-password
- POST /auth/reset-password
- GET /auth/me

## Business

- POST /businesses
- GET /businesses/current
- PATCH /businesses/current
- GET /businesses/current/members
- POST /businesses/current/invitations

## Products

- GET /products
- POST /products
- GET /products/:id
- PATCH /products/:id
- DELETE /products/:id

Deletion should be archival where historical transactions reference the product.

## Categories

- GET /categories
- POST /categories
- PATCH /categories/:id

## Inventory

- GET /inventory
- GET /inventory/movements
- POST /inventory/adjustments
- GET /inventory/low-stock

## Sales

- GET /sales
- POST /sales
- GET /sales/:id
- POST /sales/:id/returns
- POST /sales/:id/reverse

## Customers

- GET /customers
- POST /customers
- GET /customers/:id
- PATCH /customers/:id

## Debts

- GET /debts
- GET /debts/:id
- POST /debts/:id/repayments

## Suppliers

- GET /suppliers
- POST /suppliers
- GET /suppliers/:id

## Purchases

- GET /purchases
- POST /purchases
- GET /purchases/:id
- POST /purchases/:id/receive
- POST /purchases/:id/payments

## Expenses

- GET /expenses
- POST /expenses
- PATCH /expenses/:id

## Dashboard and Reports

- GET /dashboard/overview
- GET /reports/sales
- GET /reports/inventory
- GET /reports/debts
- GET /reports/purchases
- GET /reports/expenses
- GET /reports/profit

Every endpoint must implement:

- Authentication.
- Business membership validation.
- Permission checks.
- Input validation.
- Business data isolation.
- Pagination where necessary.
- Consistent response structures.
- Appropriate error handling.

---

# 6. TECHNOLOGY STACK

Recommended MVP architecture: Modular Monolith.

Avoid premature microservices.

## Frontend

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- React Router.
- TanStack Query.
- React Hook Form.
- Zod.
- Recharts.

## Backend

- Node.js.
- TypeScript.
- Fastify.
- REST API.
- Prisma ORM.
- Zod validation.
- JWT authentication.
- Argon2id.

## Database

- PostgreSQL.
- Neon PostgreSQL can be used as the hosted database.

## Testing

- Vitest.
- API integration tests.
- Playwright.
- Database transaction tests.

## Infrastructure

- Docker.
- Environment-based configuration.
- Database migrations.
- Automated backups.
- Production monitoring.
- Structured logging.

Final stack choices should be aligned with the repository's existing implementation before introducing replacements.

---

# 7. RECOMMENDED REPOSITORY STRUCTURE

```text
tija/
├── apps/
│   ├── web/
│   │   └── src/
│   │       ├── app/
│   │       ├── components/
│   │       ├── layouts/
│   │       ├── modules/
│   │       │   ├── auth/
│   │       │   ├── dashboard/
│   │       │   ├── products/
│   │       │   ├── inventory/
│   │       │   ├── sales/
│   │       │   ├── customers/
│   │       │   ├── debts/
│   │       │   ├── suppliers/
│   │       │   ├── purchases/
│   │       │   ├── expenses/
│   │       │   ├── reports/
│   │       │   └── settings/
│   │       ├── services/
│   │       └── hooks/
│   │
│   └── api/
│       ├── prisma/
│       └── src/
│           ├── modules/
│           │   ├── auth/
│           │   ├── businesses/
│           │   ├── users/
│           │   ├── products/
│           │   ├── inventory/
│           │   ├── sales/
│           │   ├── customers/
│           │   ├── debts/
│           │   ├── suppliers/
│           │   ├── purchases/
│           │   ├── expenses/
│           │   └── reports/
│           ├── middleware/
│           ├── plugins/
│           ├── database/
│           └── server.ts
│
├── packages/
│   ├── shared/
│   └── validation/
│
├── infrastructure/
├── docs/
├── docker-compose.yml
├── package.json
└── README.md
```

---

# 8. UI/UX REQUIREMENTS

## Design Direction

TIJA must look like a professional commercial software product.

Avoid generic AI-generated dashboard aesthetics.

### Brand Direction

- Deep forest green.
- Emerald green.
- Warm off-white.
- Charcoal.
- Restrained accent colors.

### Desktop Layout

- Sidebar navigation.
- Top navigation bar.
- Business switcher.
- Notification center.
- User profile.
- Main workspace.

### Mobile Layout

Bottom navigation:

1. Mwanzo.
2. Mauzo.
3. Bidhaa.
4. Zaidi.

Use a prominent quick-sale action.

### Main Navigation

- Muhtasari.
- Mauzo.
- Bidhaa.
- Stock.
- Manunuzi.
- Wateja.
- Madeni.
- Suppliers.
- Matumizi.
- Ripoti.
- Timu.
- Mipangilio.

### UI Requirements

- Responsive on mobile, tablet and desktop.
- Loading states.
- Empty states.
- Error states.
- Form validation.
- Confirmation for sensitive operations.
- Search and filtering.
- Accessible controls.
- Consistent typography.
- Clear financial numbers.
- No fake charts or fake statistics.

---

# 9. BUSINESS LOGIC AND FINANCIAL INTEGRITY

This section is mandatory.

## 9.1 Sale Calculation

Example:

Product quantity: 5.

Unit price: TSh 10,000.

Subtotal:

TSh 50,000.

Discount:

TSh 5,000.

Final total:

TSh 45,000.

If customer pays TSh 30,000:

Outstanding balance = TSh 15,000.

## 9.2 Profit Calculation

Gross profit:

Net sales minus cost of goods sold.

Estimated net profit:

Gross profit minus operating expenses.

Do not calculate profit using collected payments alone.

## 9.3 Inventory Integrity

All stock changes must have traceable inventory movements.

## 9.4 Concurrency

Prevent two cashiers from selling the same last available stock simultaneously.

Use appropriate database transactions and row locking or atomic stock updates.

## 9.5 Historical Integrity

Do not rewrite historical transactions when:

- Product price changes.
- Product cost changes.
- Customer details change.
- Supplier details change.
- Business settings change.

Save the necessary historical snapshots.

## 9.6 Idempotency

Financial transaction endpoints must prevent accidental duplicate submissions.

## 9.7 Reconciliation

Provide a way to compare:

- Recorded payments.
- Sales totals.
- Debt balances.
- Supplier payments.
- Stock movement totals.

---

# 10. SECURITY REQUIREMENTS

- HTTPS in production.
- Secure password hashing.
- JWT secret separation.
- Refresh token rotation.
- Secure cookie policy where cookie-based authentication is used.
- Input validation.
- SQL injection protection through parameterized ORM operations.
- Rate limiting.
- CORS restrictions.
- CSRF protection where applicable.
- Business-level authorization.
- Role-based authorization.
- Audit logs.
- Secrets stored in environment variables.
- No production secrets committed to GitHub.
- Database backups.
- Dependency security checks.
- No sensitive information in application logs.

Multi-tenant isolation must be tested explicitly.

---

# 11. TESTING REQUIREMENTS

## Authentication Tests

- Registration.
- Login.
- Wrong password.
- Expired token.
- Refresh token rotation.
- Logout.
- Password reset.

## Business Tests

- Create business.
- Add member.
- Change role.
- Unauthorized access.
- Cross-business data isolation.

## Product Tests

- Create product.
- Edit product.
- Different selling prices.
- Unit conversions.
- Invalid pricing.

## Inventory Tests

- Opening stock.
- Purchase receipt.
- Sale deduction.
- Stock adjustment.
- Insufficient stock.
- Concurrent stock updates.

## Sales Tests

- Cash sale.
- Mobile money payment recording.
- Credit sale.
- Mixed payment.
- Discount.
- Duplicate submission.
- Sale reversal.
- Partial return.

## Debt Tests

- Create debt.
- Partial repayment.
- Full repayment.
- Overpayment rejection.
- Outstanding balance calculation.

## Reports Tests

- Sales total.
- Payment collection.
- Gross profit.
- Expenses.
- Estimated net profit.
- Date filters.
- Business isolation.

---

# 12. SEVEN-DAY DEVELOPMENT PLAN

## DAY 1: PROJECT FOUNDATION

Deliverables:

- Repository setup.
- Frontend foundation.
- Backend foundation.
- PostgreSQL connection.
- Database migration setup.
- Environment configuration.
- API structure.
- Shared validation.
- Error handling.
- Logging.
- Initial automated tests.

## DAY 2: AUTHENTICATION AND BUSINESS MANAGEMENT

Deliverables:

- Registration.
- Login.
- JWT access and refresh tokens.
- Password hashing.
- User profile.
- Business registration.
- Business membership.
- User roles.
- Permissions.
- Business data isolation.
- Protected frontend routes.

## DAY 3: PRODUCTS AND INVENTORY

Deliverables:

- Categories.
- Products.
- Product units.
- Retail and wholesale pricing.
- Unit conversions.
- Opening stock.
- Stock adjustments.
- Inventory movements.
- Low-stock alerts.
- Inventory history.

## DAY 4: SALES AND POS

Deliverables:

- POS interface.
- Product search.
- Shopping cart.
- Pricing rules.
- Discounts.
- Checkout.
- Payment recording.
- Credit sale.
- Receipt generation.
- Atomic stock deduction.

## DAY 5: CUSTOMERS, DEBTS, SUPPLIERS AND PURCHASES

Deliverables:

- Customer management.
- Customer purchase history.
- Debt tracking.
- Partial debt repayments.
- Supplier management.
- Purchase registration.
- Stock receiving.
- Supplier payments.
- Expenses.

## DAY 6: DASHBOARD AND REPORTS

Deliverables:

- Business overview.
- Sales reports.
- Inventory reports.
- Debt reports.
- Purchase reports.
- Expense reports.
- Gross profit.
- Estimated net profit.
- PDF/CSV exports.
- Notification center.

## DAY 7: QUALITY ASSURANCE AND DEPLOYMENT

Deliverables:

- Integration tests.
- Security tests.
- Responsive UI review.
- Database integrity tests.
- Cross-business isolation tests.
- Performance checks.
- Production environment.
- Database backups.
- Deployment.
- Final documentation.

---

# 13. DEFINITION OF DONE

A module is not complete simply because its page exists.

Every module must satisfy:

1. Frontend is implemented.
2. Backend endpoint exists.
3. Database schema and migration exist.
4. Validation works.
5. Authorization works.
6. Real database data is used.
7. Loading states work.
8. Error handling works.
9. Tests pass.
10. End-to-end flow is verified.

No production placeholder buttons.

No fake transactions.

No hardcoded dashboard statistics.

No mock API responses in production.

No frontend-only permission enforcement.

No silently ignored errors.

---

# 14. MVP ACCEPTANCE SCENARIO

The MVP must successfully complete this real business workflow:

1. A new user registers.
2. User logs in.
3. User creates a business.
4. User adds a cashier.
5. Owner registers product categories.
6. Owner registers products.
7. Owner sets retail and wholesale prices.
8. Owner records opening stock.
9. Cashier logs in.
10. Cashier sells products.
11. Customer pays part in cash and part through recorded mobile money.
12. A credit balance is created where applicable.
13. Inventory decreases correctly.
14. A receipt is generated.
15. Customer makes a partial debt repayment.
16. Manager receives and records a supplier purchase.
17. Inventory increases.
18. Supplier payment is recorded.
19. Accountant records expenses.
20. Owner opens dashboard.
21. Owner views sales, payments, debts, stock and expenses.
22. Owner views estimated profit.
23. Owner exports reports.
24. Audit history shows important operations.

Every step must use real database records.

---

# 15. FEATURES OUTSIDE THE FIRST MVP

Keep these in the future roadmap:

- Direct mobile money provider integrations.
- Advanced accounting and full double-entry general ledger.
- Payroll.
- Multiple branches.
- Multi-warehouse transfers.
- Supplier marketplace.
- Customer mobile application.
- Loyalty and rewards.
- Advanced barcode hardware integration.
- AI business assistant.
- Automated tax filing.
- Advanced offline transaction synchronization.
- Advanced e-commerce.
- Delivery management.

Do not allow future features to delay the first working MVP.

---

# 16. FUTURE ROADMAP

## Phase 2

- Mobile money integrations.
- Barcode scanning.
- Multiple branches.
- Advanced inventory.
- More detailed accounting.
- Advanced notifications.
- Better customer management.

## Phase 3

- Supplier marketplace.
- Customer ordering.
- E-commerce.
- Business analytics.
- Automated business insights.
- Mobile applications.

## Phase 4

- Advanced financial services.
- Integrations with other business platforms.
- Enterprise business management.
- Advanced automation.

---

# 17. FINAL PRODUCT STANDARD

TIJA must become a dependable business operations platform.

The MVP must prioritize correctness over the number of screens.

The most important operational chain is:

**PRODUCTS → INVENTORY → SALES → PAYMENTS → DEBTS → PURCHASES → EXPENSES → REPORTS**

All these modules must work together.

A successful MVP is not a beautiful dashboard with disconnected pages. It is a real system in which a transaction performed in one module correctly updates every related module.

**TIJA — Biashara yako. Udhibiti wako.**