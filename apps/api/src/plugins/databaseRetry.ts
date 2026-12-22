const retryDelaysMs = [500, 1500];
const retryableCodes = new Set(["P1001", "P1002"]);
const unavailableCodes = new Set(["P1001", "P1002", "P1008", "P1017"]);

type Delay = (milliseconds: number) => Promise<void>;
type RetryNotice = (attempt: number, delayMs: number) => void;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export const databaseStatus = { connected: false };

export function isDatabaseWakeError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const record = error as { code?: unknown; errorCode?: unknown; message?: unknown };
  const code = typeof record.errorCode === "string" ? record.errorCode : record.code;
  if (typeof code === "string" && retryableCodes.has(code)) return true;
  return typeof record.message === "string" &&
    /can't reach database server|can't connect to database server|connection timed out/i.test(record.message);
}

export function isDatabaseUnavailableError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const record = error as { code?: unknown; errorCode?: unknown; message?: unknown };
  const code = typeof record.errorCode === "string" ? record.errorCode : record.code;
  if (typeof code === "string" && unavailableCodes.has(code)) return true;
  return typeof record.message === "string" &&
    /can't reach database server|can't connect to database server|connection timed out|server has closed the connection/i.test(record.message);
}

export async function withDatabaseRetry<T>(
  operation: () => Promise<T>,
  delay: Delay = wait,
  onRetry?: RetryNotice,
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= retryDelaysMs.length || !isDatabaseWakeError(error)) throw error;
      onRetry?.(attempt + 1, retryDelaysMs[attempt]);
      await delay(retryDelaysMs[attempt]);
    }
  }
}

export function configureNeonDatabaseUrl(databaseUrl?: string): string | undefined {
  if (!databaseUrl) return undefined;
  const url = new URL(databaseUrl);
  if (!url.hostname.toLowerCase().endsWith(".neon.tech")) return databaseUrl;

  const defaults: Record<string, string> = {
    connect_timeout: "10",
    pool_timeout: "15",
    connection_limit: "5",
    sslmode: "require",
  };
  for (const [parameter, value] of Object.entries(defaults)) {
    if (!url.searchParams.has(parameter)) url.searchParams.set(parameter, value);
  }
  if (url.hostname.toLowerCase().includes("-pooler.") && !url.searchParams.has("pgbouncer")) {
    url.searchParams.set("pgbouncer", "true");
  }
  return url.toString();
}
