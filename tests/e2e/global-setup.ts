import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prepareTestRuntime } from '../support/runtime';

export default async function globalSetup(): Promise<void> {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  execFileSync(process.execPath, ['scripts/build.mjs'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' },
  });
  await prepareTestRuntime();
}
