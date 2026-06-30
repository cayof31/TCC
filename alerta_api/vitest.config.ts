import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      // Considera o código de aplicação. cloudinary é um wrapper de SDK externo
      // (integração), testado via mocks de upload, fora da meta de cobertura unitária.
      include: [
        'src/presentation/**',
        'src/middlewares/**',
        'src/utils/**',
      ],
      // Qualidade (TCC): cobertura mínima de 70%
      thresholds: {
        statements: 70,
        lines: 70,
      },
    },
  },
});