// Single Prisma client instance, reused across hot reloads in dev and, in
// production, shared by every bundle in the process: the proxy and the pages
// are bundled apart, and without the global each would open its own pool.
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "production" ? ["error"] : ["error", "warn"],
  });

globalForPrisma.prisma = prisma;
