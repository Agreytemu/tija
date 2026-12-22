import { describe, expect, it } from "vitest";
import { can, permissionsForRole, toMoney } from "./common.js";

describe("role permissions", () => {
  it("lets owners do everything", () => {
    expect(can("OWNER", "sales.write")).toBe(true);
  });

  it("limits cashiers to sales and customer operations", () => {
    expect(can("CASHIER", "sales.write")).toBe(true);
    expect(can("CASHIER", "purchases.write")).toBe(false);
    expect(can("CASHIER", "products.write")).toBe(false);
  });

  it("limits sales staff to sales and customer work", () => {
    expect(can("SALES_STAFF", "sales.read")).toBe(true);
    expect(can("SALES_STAFF", "sales.write")).toBe(true);
    expect(can("SALES_STAFF", "products.read")).toBe(true);
    expect(can("SALES_STAFF", "purchases.read")).toBe(false);
    expect(can("SALES_STAFF", "expenses.read")).toBe(false);
  });

  it("gives stock managers inventory access but no sales write access", () => {
    expect(can("STOCK_MANAGER", "stock.write")).toBe(true);
    expect(can("STOCK_MANAGER", "products.write")).toBe(true);
    expect(can("STOCK_MANAGER", "sales.read")).toBe(true);
    expect(can("STOCK_MANAGER", "sales.write")).toBe(false);
  });

  it("does not grant staff management to managers", () => {
    expect(can("MANAGER", "members.read")).toBe(true);
    expect(can("MANAGER", "members.write")).toBe(false);
  });

  it("uses the same role access list for the staff role selector", () => {
    expect(permissionsForRole("SALES_STAFF")).toContain("sales.write");
    expect(permissionsForRole("SALES_STAFF")).not.toContain("expenses.read");
    expect(permissionsForRole("OWNER")).toEqual(["*"]);
    expect(permissionsForRole("UNRECOGNIZED")).toEqual([]);
  });

  it("does not allow unknown roles", () => {
    expect(can("UNKNOWN", "reports.read")).toBe(false);
  });
});

describe("money rounding", () => {
  it("rounds to two decimals", () => {
    expect(toMoney(10.1 + 0.2)).toBe(10.3);
    expect(toMoney(1.005)).toBe(1.01);
  });
});

describe("expense type permissions", () => {
  it("allows owners to configure expense types", () => {
    expect(can("OWNER", "expenses.types.write")).toBe(true);
  });

  it("does not allow staff roles to configure expense types", () => {
    expect(can("MANAGER", "expenses.types.write")).toBe(false);
    expect(can("ACCOUNTANT", "expenses.types.write")).toBe(false);
  });
});
