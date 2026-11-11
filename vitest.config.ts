import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@nihon/ui': fileURLToPath(new URL('./packages/ui/src/index.ts', import.meta.url)),
      '@nihon/api-client': fileURLToPath(
        new URL('./packages/api-client/src/index.ts', import.meta.url),
      ),
      '@nihon/audio': fileURLToPath(new URL('./packages/audio/src/index.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: [
      'apps/**/*.test.{ts,tsx}',
      'packages/**/*.test.{ts,tsx}',
      'tests/packaging/**/*.test.ts',
    ],
    clearMocks: true,
    restoreMocks: true,
  },
});
