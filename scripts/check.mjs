import { spawnSync } from 'node:child_process';

const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this script through npm run check.');

// E2E builds the app in global setup, so this sequence verifies the build once.
for (const command of ['format:check', 'lint', 'typecheck', 'test', 'test:e2e']) {
  console.info(`\nChecking ${command}`);
  const result = spawnSync(process.execPath, [npm, 'run', command], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
