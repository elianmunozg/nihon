import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import electron from 'electron';
import { buildDesktop } from './build.mjs';
import { electronEnvironment, root, viteConfig } from './paths.mjs';

await buildDesktop();
const server = await createServer({ configFile: viteConfig });
await server.listen();
const rendererUrl = server.resolvedUrls?.local[0];
if (!rendererUrl) {
  await server.close();
  throw new Error('Vite did not expose a local renderer address.');
}
server.printUrls();
console.info('Renderer hot reload is active. Restart npm run dev after main/preload changes.');

const child = spawn(electron, [root], {
  cwd: root,
  env: { ...electronEnvironment(), VITE_DEV_SERVER_URL: rendererUrl },
  stdio: 'inherit',
});
let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  if (child.exitCode === null) child.kill();
  await server.close();
  process.exitCode = code;
}
child.once('exit', (code) => void stop(code ?? 1));
child.once('error', (error) => {
  console.error(error);
  void stop(1);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void stop());
