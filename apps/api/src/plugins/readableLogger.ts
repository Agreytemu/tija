import { Writable } from "node:stream";
import { formatCliLogo } from "./tija-cli-logo.js";

const levelNames: Record<number, string> = {
  10: "TRACE",
  20: "DEBUG",
  30: "INFO",
  40: "WARN",
  50: "ERROR",
  60: "FATAL",
};

const levelStyles: Record<string, { color: string; marker: string }> = {
  TRACE: { color: "90", marker: "·" },
  DEBUG: { color: "36", marker: "›" },
  INFO: { color: "32", marker: "✓" },
  WARN: { color: "38;5;208", marker: "⚠" },
  ERROR: { color: "31", marker: "✖" },
  FATAL: { color: "1;31", marker: "‼" },
};

function supportsColor() {
  if (process.env.NO_COLOR !== undefined) return false;
  if (process.env.FORCE_COLOR && process.env.FORCE_COLOR !== "0") return true;
  return Boolean(process.stdout.isTTY);
}

function formatTimestamp(timestamp: unknown): string {
  if (typeof timestamp !== "number") return new Date().toISOString();
  return new Date(timestamp).toISOString();
}

function formatValue(value: unknown): string {
  if (typeof value === "string") return value.includes(" ") ? JSON.stringify(value) : value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return "-";
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.message === "string") return record.message;
  }
  return JSON.stringify(value);
}

export function formatReadableLog(record: Record<string, unknown>, color = supportsColor()) {
  const level = levelNames[Number(record.level)] ?? "LOG";
  const timestamp = formatTimestamp(record.time);
  const message = typeof record.msg === "string" ? record.msg : "log";
  const ignored = new Set(["level", "time", "pid", "hostname", "msg", "v"]);
  const fields = Object.entries(record)
    .filter(([key, value]) => !ignored.has(key) && value !== undefined)
    .slice(0, 8)
    .map(([key, value]) => `${key}=${formatValue(value)}`)
    .join(" ");
  const style = levelStyles[level] ?? { color: "37", marker: "·" };
  const line = `[${timestamp}] ${style.marker} ${level.padEnd(5)} ${message}${fields ? ` ${fields}` : ""}`;
  return color ? `\u001b[${style.color}m${line}\u001b[0m` : line;
}

export function formatStartupBanner(
  port: number,
  databaseReady: boolean,
  databaseTarget: string,
  color = supportsColor(),
) {
  const paint = (value: string, code: string) => color ? `\u001b[${code}m${value}\u001b[0m` : value;
  const logo = formatCliLogo({ trailingNewline: false });
  const databaseLine = databaseReady
    ? paint("Database: connected", "32")
    : paint(`Database: unavailable at ${databaseTarget}`, "38;5;208");
  return `\n${logo}\n${paint("  TIJA  |  BIASHARA YAKO. UDHIBITI WAKO.", "1;32")}\n` +
    `${paint(`  API: http://localhost:${port}/api/v1/health`, "32")}\n  ${databaseLine}\n\n`;
}

export function writeStartupBanner(port: number, databaseReady: boolean, databaseTarget: string) {
  process.stdout.write(formatStartupBanner(port, databaseReady, databaseTarget, false));
}

export function createReadableLogStream() {
  return new Writable({
    write(chunk, _encoding, callback) {
      const line = chunk.toString().trim();
      if (!line) {
        callback();
        return;
      }

      try {
        const record = JSON.parse(line) as Record<string, unknown>;
        process.stdout.write(`${formatReadableLog(record)}\n`);
      } catch {
        process.stdout.write(`${line}\n`);
      }
      callback();
    },
  });
}
