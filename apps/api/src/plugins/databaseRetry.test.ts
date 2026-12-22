import { describe, expect, it } from "vitest";
import {
  configureNeonDatabaseUrl,
  isDatabaseUnavailableError,
  withDatabaseRetry,
} from "./databaseRetry.js";

describe("Neon connection handling", () => {
  it("retries transient wake-up errors with bounded backoff", async () => {
    let attempts = 0;
    const delays: number[] = [];
    const result = await withDatabaseRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) throw { code: "P1001" };
        return "connected";
      },
      async (milliseconds) => {
        delays.push(milliseconds);
      },
    );

    expect(result).toBe("connected");
    expect(attempts).toBe(3);
    expect(delays).toEqual([500, 1500]);
  });

  it("does not retry application-level database errors", async () => {
    let attempts = 0;
    await expect(withDatabaseRetry(async () => {
      attempts += 1;
      throw { code: "P2002" };
    }, async () => undefined)).rejects.toMatchObject({ code: "P2002" });
    expect(attempts).toBe(1);
  });

  it("adds Neon connection defaults without overriding user settings", () => {
    const configured = configureNeonDatabaseUrl(
      "postgresql://test:test@ep-test.neon.tech/tija?sslmode=verify-full&connection_limit=2",
    );
    const url = new URL(configured!);

    expect(url.searchParams.get("sslmode")).toBe("verify-full");
    expect(url.searchParams.get("connection_limit")).toBe("2");
    expect(url.searchParams.get("connect_timeout")).toBe("10");
    expect(url.searchParams.get("pool_timeout")).toBe("15");
  });

  it("leaves non-Neon database URLs unchanged", () => {
    const localUrl = "postgresql://localhost:5432/tija";
    expect(configureNeonDatabaseUrl(localUrl)).toBe(localUrl);
  });

  it("enables PgBouncer compatibility for Neon pooler URLs", () => {
    const configured = configureNeonDatabaseUrl(
      "postgresql://test:test@ep-test-pooler.c-10.us-east-2.aws.neon.tech/tija?sslmode=require",
    );
    expect(new URL(configured!).searchParams.get("pgbouncer")).toBe("true");
  });

  it("recognizes connection loss for health-state reporting", () => {
    expect(isDatabaseUnavailableError({ code: "P1017" })).toBe(true);
    expect(isDatabaseUnavailableError({ code: "P2002" })).toBe(false);
  });
});
