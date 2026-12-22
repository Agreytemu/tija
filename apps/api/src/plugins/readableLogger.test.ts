import { describe, expect, it } from "vitest";
import { formatReadableLog, formatStartupBanner } from "./readableLogger.js";
import { formatCliLogo } from "./tija-cli-logo.js";

describe("readable log formatting", () => {
  const timestamp = Date.parse("2026-12-22T16:00:00.000Z");

  it("marks successful info logs green", () => {
    const line = formatReadableLog({ level: 30, time: timestamp, msg: "request completed", status: 200 }, true);
    expect(line).toContain("\u001b[32m");
    expect(line).toContain("✓ INFO");
    expect(line).toContain("status=200");
  });

  it("marks warnings orange and errors red", () => {
    const warning = formatReadableLog({ level: 40, time: timestamp, msg: "request rejected" }, true);
    const error = formatReadableLog({ level: 50, time: timestamp, msg: "database unavailable" }, true);
    expect(warning).toContain("\u001b[38;5;208m");
    expect(warning).toContain("⚠ WARN");
    expect(error).toContain("\u001b[31m");
    expect(error).toContain("✖ ERROR");
  });

  it("omits terminal color codes when color is disabled", () => {
    const line = formatReadableLog({ level: 30, time: timestamp, msg: "ready" }, false);
    expect(line).not.toContain("\u001b[");
    expect(line).toContain("✓ INFO");
  });
});

describe("startup banner", () => {
  it("draws the TIJA mark and shows API and database state", () => {
    const banner = formatStartupBanner(3001, false, "localhost:5432", false);
    const logo = formatCliLogo({ trailingNewline: false });
    expect(banner).toContain(logo);
    expect(banner).toContain("BIASHARA YAKO. UDHIBITI WAKO.");
    expect(banner).toContain("http://localhost:3001/api/v1/health");
    expect(banner).toContain("Database: unavailable at localhost:5432");
    expect(banner).not.toContain("\u001b[");
  });

  it("prints a plain, aligned TIJA banner within 60 columns", () => {
    const logo = formatCliLogo({ trailingNewline: false });
    expect(logo).not.toContain("\u001b[");
    const rows = logo.split("\n");
    expect(rows).toHaveLength(10);
    expect(rows[1]).toContain("TIJA");
    expect(rows.every((row) => row.length === 60)).toBe(true);
    expect(rows.some((row) => row.includes("█████"))).toBe(true);
  });
});
