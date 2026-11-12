import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/packaged',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 1_800_000,
  expect: { timeout: 15_000 },
  outputDir: 'packaged-test-results',
  reporter: [
    ['list'],
    ['json', { outputFile: 'release/packaged-tests.json' }],
    ['html', { outputFolder: 'packaged-report', open: 'never' }],
  ],
});
