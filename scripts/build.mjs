import { build as buildElectron } from 'esbuild';
import { build as buildRenderer } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { cp, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { root, viteConfig } from './paths.mjs';
import { generateLicenses } from './licenses.mjs';

export async function buildDesktop() {
  await generateLicenses();
  await buildElectron({
    absWorkingDir: root,
    entryPoints: {
      main: 'apps/desktop/src/main/index.ts',
      preload: 'apps/desktop/src/preload/index.ts',
      guardian: 'apps/desktop/src/main/suwayomi/guardian.ts',
    },
    outdir: 'apps/desktop/dist-electron',
    outExtension: { '.js': '.cjs' },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: ['electron', '@electron-internal/extract-zip'],
    sourcemap: process.env.NIHON_PRODUCTION_RELEASE !== '1',
    logLevel: 'info',
  });
  const bootstrapRoot = resolve(root, 'apps/desktop/src/main/suwayomi/bootstrap');
  const manifest = JSON.parse(await readFile(resolve(bootstrapRoot, 'compiled.json'), 'utf8'));
  const source = await readFile(resolve(bootstrapRoot, 'NihonSidecarBootstrap.java'));
  if (createHash('sha256').update(source).digest('hex') !== manifest.sourceSha256) {
    throw new Error('Java bootstrap source changed. Run npm run build:bootstrap before building.');
  }
  for (const [name, expected] of Object.entries(manifest.classes)) {
    const bytes = await readFile(resolve(bootstrapRoot, 'classes', name));
    if (createHash('sha256').update(bytes).digest('hex') !== expected) {
      throw new Error(`Java bootstrap class checksum mismatch: ${name}`);
    }
  }
  await cp(
    resolve(bootstrapRoot, 'classes'),
    resolve(root, 'apps/desktop/dist-electron/bootstrap'),
    { recursive: true },
  );
  await cp(
    resolve(root, 'apps/desktop/src/main/notices'),
    resolve(root, 'apps/desktop/dist-electron/notices'),
    { recursive: true },
  );
}

export async function buildAll() {
  await buildDesktop();
  await buildRenderer({ configFile: viteConfig });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildAll();
}
