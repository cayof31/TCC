import "dotenv/config";
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'

const connectionString = `${process.env.DATABASE_URL}`
const GlobalForPrisma = global as unknown as { prisma: PrismaClient };
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

if (process.env.NODE_ENV !== "production") {
  GlobalForPrisma.prisma = prisma
}

export { prisma }