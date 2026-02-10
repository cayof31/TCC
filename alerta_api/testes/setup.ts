import { prisma } from '../Lib/prisma';

// Limpa o banco antes de cada teste
beforeEach(async () => {
  await prisma.report.deleteMany();
  await prisma.user.deleteMany();
});

// Fecha conexão após todos os testes
afterAll(async () => {
  await prisma.$disconnect();
});