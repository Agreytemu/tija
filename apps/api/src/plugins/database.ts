import { PrismaClient } from "@prisma/client";
import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { env } from "../config/env.js";
import {
  configureNeonDatabaseUrl,
  databaseStatus,
  isDatabaseUnavailableError,
  withDatabaseRetry,
} from "./databaseRetry.js";

function createPrismaClient(app: FastifyInstance) {
  const databaseUrl = configureNeonDatabaseUrl(env.DATABASE_URL);
  const client = new PrismaClient(
    databaseUrl ? { datasources: { db: { url: databaseUrl } } } : undefined,
  );
  return client.$extends({
    name: "neon-cold-start-retry",
    query: {
      async $allOperations({ args, query }) {
        try {
          const result = await withDatabaseRetry(
            () => Promise.resolve(query(args)),
            undefined,
            (attempt, delayMs) => {
              app.log.warn(
                { attempt, delayMs },
                "Retrying database connection after a transient Neon wake-up failure",
              );
            },
          );
          databaseStatus.connected = true;
          return result;
        } catch (error) {
          if (isDatabaseUnavailableError(error)) databaseStatus.connected = false;
          throw error;
        }
      },
    },
  });
}

type TijaPrismaClient = ReturnType<typeof createPrismaClient>;

declare module "fastify" {
  interface FastifyInstance {
    prisma: TijaPrismaClient;
  }
}

const databasePlugin: FastifyPluginAsync = async (app) => {
  const prisma = createPrismaClient(app);
  app.decorate("prisma", prisma);

  app.addHook("onClose", async () => {
    await prisma.$disconnect();
  });
};

export default fp(databasePlugin);
