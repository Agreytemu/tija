CREATE TABLE "ExpenseCategory" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExpenseCategory_pkey" PRIMARY KEY ("id")
);

INSERT INTO "ExpenseCategory" ("id", "businessId", "name", "createdAt")
SELECT
    'legacy_' || md5(expense."businessId" || ':' || expense."category"),
    expense."businessId",
    expense."category",
    CURRENT_TIMESTAMP
FROM "Expense" AS expense
GROUP BY expense."businessId", expense."category";

ALTER TABLE "Expense"
ADD COLUMN "expenseCategoryId" TEXT;

UPDATE "Expense" AS expense
SET "expenseCategoryId" = category."id"
FROM "ExpenseCategory" AS category
WHERE category."businessId" = expense."businessId"
  AND category."name" = expense."category";

ALTER TABLE "Expense"
ALTER COLUMN "expenseCategoryId" SET NOT NULL;

ALTER TABLE "Expense"
DROP COLUMN "category";

CREATE UNIQUE INDEX "ExpenseCategory_businessId_name_key" ON "ExpenseCategory"("businessId", "name");
CREATE INDEX "ExpenseCategory_businessId_idx" ON "ExpenseCategory"("businessId");

ALTER TABLE "ExpenseCategory"
ADD CONSTRAINT "ExpenseCategory_businessId_fkey"
FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Expense"
ADD CONSTRAINT "Expense_expenseCategoryId_fkey"
FOREIGN KEY ("expenseCategoryId") REFERENCES "ExpenseCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
