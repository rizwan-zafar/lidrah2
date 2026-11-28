import { PrismaClient } from '@prisma/client';
import { createAdapter } from './db-adapter.cjs';

const g = globalThis;
export const prisma = g.__prisma || new PrismaClient({ adapter: createAdapter() });
if (process.env.NODE_ENV !== 'production') g.__prisma = prisma;
