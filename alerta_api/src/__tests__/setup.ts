import { beforeEach, afterAll, vi } from 'vitest';
import { prisma } from './__mocks__/prisma';

// Mock do módulo Prisma globalmente
vi.mock('../Lib/prisma.ts', () => ({
  prisma,
}));

vi.mock('../../Lib/prisma.js', () => ({
  prisma,
}));

// Limpa os mocks antes de cada teste
beforeEach(() => {
  vi.clearAllMocks();
});

// Fecha conexão após todos os testes
afterAll(async () => {
  await prisma.$disconnect();
});

export { prisma };