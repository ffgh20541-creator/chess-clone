import { PrismaClient } from '@prisma/client';

/** Единый экземпляр Prisma Client для всего сервера. */
export const prisma = new PrismaClient();
