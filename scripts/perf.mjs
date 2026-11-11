import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const target = resolve(root, 'node_modules/.cache/nihon/perf.mjs');
await mkdir(resolve(root, 'node_modules/.cache/nihon'), { recursive: true });
await build({
  absWorkingDir: root,
  entryPoints: ['tests/perf/measure.ts'],
  outfile: target,
  bundle: true,
  platform: 'node',
  format: 'esm',
  external: ['@playwright/test', 'electron'],
  logLevel: 'warning',
});
const child = spawn(process.execPath, [target, root, ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});
child.once('exit', (code) => {
  process.exitCode = code ?? 1;
});
