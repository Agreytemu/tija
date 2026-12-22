import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env.local");
let contents;

try {
  contents = readFileSync(envPath, "utf8");
} catch (error) {
  if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
    console.error("Missing apps/api/.env.local. Copy the root .env.example there first.");
    process.exit(1);
  }
  throw error;
}

for (const line of contents.split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!match) continue;
  const value = match[2].replace(/^["']|["']$/g, "");
  process.env[match[1]] = value;
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing from apps/api/.env.local.");
  process.exit(1);
}

let databaseUrl;
try {
  databaseUrl = new URL(process.env.DATABASE_URL);
} catch {
  console.error("DATABASE_URL in apps/api/.env.local is not a valid URL.");
  process.exit(1);
}

if (!["localhost", "127.0.0.1", "::1"].includes(databaseUrl.hostname)) {
  console.error("Refusing to run local migrations: DATABASE_URL must point to localhost.");
  process.exit(1);
}

const command = process.platform === "win32" ? "prisma.cmd" : "prisma";
const result = spawnSync(command, ["migrate", "deploy", "--schema", "prisma/schema.prisma"], {
  cwd: process.cwd(),
  env: process.env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (result.error) {
  throw result.error;
}
process.exit(result.status ?? 1);
