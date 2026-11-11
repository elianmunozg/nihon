import { spawnSync } from 'node:child_process';
import electron from 'electron';
import { root } from './paths.mjs';
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const result = spawnSync(electron, ['scripts/generate-icons.cjs'], {
  cwd: root,
  env,
  stdio: 'inherit',
  windowsHide: true,
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
