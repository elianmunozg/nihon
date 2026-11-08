import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
export const mainEntry = resolve(root, 'apps/desktop/dist-electron/main.cjs');
export const viteConfig = resolve(root, 'vite.config.ts');

export function electronEnvironment(extra = {}) {
  const env = { ...process.env, ...extra };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  return env;
}
