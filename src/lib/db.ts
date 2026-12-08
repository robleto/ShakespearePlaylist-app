import { PrismaClient } from '@prisma/client'

// One client per server process, made on first use: Prisma reads
// DATABASE_URL when the client is constructed, so building it at import
// time would freeze whatever the env held then. Dev hot reload keeps it
// on globalThis rather than opening a new pool on every edit.
const globalForPrisma = globalThis as unknown as { passportDb?: PrismaClient }

export function getDb(): PrismaClient {
  globalForPrisma.passportDb ??= new PrismaClient()
  return globalForPrisma.passportDb
}

export function dbEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL)
}
