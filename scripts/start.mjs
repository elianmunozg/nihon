import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import electron from 'electron';
import { electronEnvironment, mainEntry, root } from './paths.mjs';

try {
  await access(mainEntry);
} catch {
  console.error('Build Nihon first: npm run build');
  process.exit(1);
}

const child = spawn(electron, [root], { cwd: root, env: electronEnvironment(), stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => child.kill());
child.once('error', (error) => {
  console.error(error);
  process.exitCode = 1;
});
child.once('exit', (code) => {
  process.exitCode = code ?? 1;
});
