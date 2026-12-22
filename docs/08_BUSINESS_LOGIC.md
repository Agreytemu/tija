# 08 - Business Logic

Gross profit is sales minus cost of goods sold. Net profit is gross profit minus operating expenses.
Outstanding debt is credit sales minus recorded debt payments.

A sale completion must be atomic: sale and items, stock reduction, payment, stock movement and audit event are committed together.
If any required step fails, the complete operation is rolled back.
