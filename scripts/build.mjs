import { build as buildElectron } from 'esbuild';
import { build as buildRenderer } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { root, viteConfig } from './paths.mjs';

export async function buildDesktop() {
  await buildElectron({
    absWorkingDir: root,
    entryPoints: {
      main: 'apps/desktop/src/main/index.ts',
      preload: 'apps/desktop/src/preload/index.ts',
    },
    outdir: 'apps/desktop/dist-electron',
    outExtension: { '.js': '.cjs' },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: ['electron'],
    sourcemap: true,
    logLevel: 'info',
  });
}

export async function buildAll() {
  await buildDesktop();
  await buildRenderer({ configFile: viteConfig });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildAll();
}
