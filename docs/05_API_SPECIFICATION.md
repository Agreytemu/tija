# 05 - API Specification

API routes use `/api/v1` and consistent success/error envelopes.

Initial route groups: auth, businesses, products, sales, inventory, customers, purchases, expenses and reports.
Protected routes require authentication plus business membership and role authorization.
List endpoints support pagination and filtering.
