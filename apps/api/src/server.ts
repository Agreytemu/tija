import cors from "@fastify/cors";
import Fastify, { LogController } from "fastify";
import { createReadableLogStream, writeStartupBanner } from "./plugins/readableLogger.js";
import authPlugin from "./plugins/auth.js";
import databasePlugin from "./plugins/database.js";
import { databaseStatus } from "./plugins/databaseRetry.js";
import { env } from "./config/env.js";
import { authRoutes } from "./modules/auth/routes.js";
import { businessRoutes } from "./modules/businesses/routes.js";
import { productRoutes } from "./modules/products/routes.js";
import { saleRoutes } from "./modules/sales/routes.js";
import { customerRoutes, debtRoutes } from "./modules/customers/routes.js";
import { supplierRoutes, purchaseRoutes } from "./modules/suppliers/routes.js";
import { expenseRoutes } from "./modules/expenses/routes.js";
import { reportRoutes } from "./modules/reports/routes.js";

declare module "node:http" {
  interface IncomingMessage {
    __tijaStartedAt?: bigint;
  }
}

const app = Fastify({
  logController: new LogController({ disableRequestLogging: true }),
  bodyLimit: 12 * 1024 * 1024,
  logger: {
    level: env.LOG_LEVEL,
    stream: createReadableLogStream(),
    redact: ["req.headers.authorization", "req.headers.cookie"],
  },
});

const databaseConnectionCodes = new Set(["P1001", "P1002", "P1008", "P1017", "DATABASE_CONNECTION_FAILED"]);

function prismaErrorCode(error: unknown) {
  if (typeof error !== "object" || error === null) return undefined;
  const record = error as { code?: unknown; errorCode?: unknown; message?: unknown };
  if (typeof record.errorCode === "string") return record.errorCode;
  if (typeof record.code === "string") return record.code;
  if (
    typeof record.message === "string" &&
    /can't reach database server|can't connect to database server|connection refused|connection timed out/i.test(record.message)
  ) {
    return "DATABASE_CONNECTION_FAILED";
  }
  return undefined;
}

function databaseTarget() {
  if (!env.DATABASE_URL) return "DATABASE_URL";
  try {
    const url = new URL(env.DATABASE_URL);
    return `${url.hostname}:${url.port || "5432"}`;
  } catch {
    return "configured DATABASE_URL";
  }
}

app.addHook("onRequest", async (request) => {
  request.raw.__tijaStartedAt = process.hrtime.bigint();
});

app.addHook("onResponse", async (request, reply) => {
  const startedAt = request.raw.__tijaStartedAt;
  const durationMs = startedAt
    ? Number(process.hrtime.bigint() - startedAt) / 1_000_000
    : 0;
  const logData = {
    method: request.method,
    path: request.routeOptions.url ?? request.url,
    status: reply.statusCode,
    duration: `${durationMs.toFixed(1)}ms`,
  };
  if (reply.statusCode >= 500) app.log.error(logData, "request failed");
  else if (reply.statusCode >= 400) app.log.warn(logData, "request rejected");
  else app.log.info(logData, "request completed");
});

app.setErrorHandler((error, request, reply) => {
  const err = error as Error & { statusCode?: number };
  const code = prismaErrorCode(error);
  if (code && databaseConnectionCodes.has(code)) {
    const message = "TIJA could not connect to the database after retries. Wait a few seconds and try again, or check the database status and DATABASE_URL.";
    app.log.error(
      {
        method: request.method,
        path: request.routeOptions.url ?? request.url,
        status: 503,
        databaseErrorCode: code,
        database: databaseTarget(),
      },
      "database unavailable",
    );
    reply.code(503).send({
      success: false,
      error: { code: "DATABASE_UNAVAILABLE", message },
    });
    return;
  }
  app.log.error(
    {
      method: request.method,
      path: request.routeOptions.url ?? request.url,
      status: err.statusCode ?? 500,
      error: err.message,
    },
    "request failed",
  );
  reply.code(err.statusCode ?? 500).send({
    statusCode: err.statusCode ?? 500,
    error: err.name,
    message: err.message,
  });
});

await app.register(cors, {
  origin: env.WEB_ORIGIN,
});
await app.register(authPlugin);
await app.register(databasePlugin);
await authRoutes(app);
await businessRoutes(app);
await productRoutes(app);
await saleRoutes(app);
await customerRoutes(app);
await debtRoutes(app);
await supplierRoutes(app);
await purchaseRoutes(app);
await expenseRoutes(app);
await reportRoutes(app);

app.get("/api/v1/health", async () => ({
  success: true,
  data: {
    status: databaseStatus.connected ? "ok" : "degraded",
    service: "TIJA API",
    database: databaseStatus.connected ? "connected" : "unavailable",
  },
}));

app.get("/api/v1/auth/status", {
  onRequest: [app.authenticate],
}, async (request) => ({
  success: true,
  data: {
    authenticated: true,
    user: request.user,
  },
}));

const port = env.PORT;

try {
  await app.prisma.$queryRaw`SELECT 1`;
  app.log.info({ database: databaseTarget() }, "PostgreSQL connection ready");
} catch (error) {
  const code = prismaErrorCode(error);
  if (!code || !databaseConnectionCodes.has(code)) throw error;
  app.log.warn({ database: databaseTarget(), databaseErrorCode: code }, "Database is unavailable after retries; API will start in degraded mode");
}

try {
  await app.listen({ port, host: "0.0.0.0" });
  writeStartupBanner(port, databaseStatus.connected, databaseTarget());
  app.log.info({ port, databaseReady: databaseStatus.connected }, "TIJA API is ready");
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
