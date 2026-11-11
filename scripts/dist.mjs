import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import { resolve, join, relative, sep, dirname, isAbsolute } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { build as bundle } from 'esbuild';
import { build, Platform, Arch } from 'electron-builder';
import { root } from './paths.mjs';
import { buildAll } from './build.mjs';
import {
  SUWAYOMI_VERSION,
  SUWAYOMI_JAR_SHA256,
  SUWAYOMI_BUNDLED_JAR_SHA256,
  getSuwayomiAsset,
} from '../apps/desktop/src/main/suwayomi/config.ts';
import { stripZipEntry } from './strip-zip-entry.ts';
import { auditRelease } from './audit-assets.mjs';

const require = createRequire(import.meta.url);
const input =
  process.argv.find((arg) => arg.startsWith('--variant='))?.slice(10) ??
  process.env.NIHON_BUILD_VARIANT ??
  'online';
if (!['online', 'offline', 'all'].includes(input))
  throw new Error('Use --variant=online, --variant=offline or --variant=all.');
const variants = input === 'all' ? ['online', 'offline'] : [input];
const stage = resolve(root, 'work/release-app');
const sidecar = resolve(root, 'work/release-sidecar');
async function removeWork(path) {
  const target = resolve(path),
    inside = relative(resolve(root, 'work'), target);
  if (!inside || inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside))
    throw new Error('Unsafe release staging path.');
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
await mkdir(resolve(root, 'work'), { recursive: true });
const icon = spawnSync(process.execPath, ['scripts/icons.mjs'], {
  cwd: root,
  stdio: 'inherit',
  windowsHide: true,
});
if (icon.status !== 0) throw new Error('Original icon generation failed.');
process.env.NIHON_PRODUCTION_RELEASE = '1';
await buildAll();
await removeWork(stage);
await mkdir(stage, { recursive: true });
for (const name of ['dist', 'dist-electron'])
  await cp(join(root, 'apps/desktop', name), join(stage, 'apps/desktop', name), {
    recursive: true,
    filter: (source) => !source.endsWith('.map'),
  });
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const desktop = JSON.parse(await readFile(join(root, 'apps/desktop/package.json'), 'utf8'));
await writeFile(
  join(stage, 'package.json'),
  JSON.stringify(
    {
      name: 'nihon',
      productName: 'Nihon',
      version: pkg.version,
      description: pkg.description,
      author: 'Nihon contributors',
      license: 'UNLICENSED',
      private: true,
      main: pkg.main,
      type: 'module',
      dependencies: {
        '@electron-internal/extract-zip': desktop.dependencies['@electron-internal/extract-zip'],
      },
    },
    null,
    2,
  ),
);
const nativeRoot = join(root, 'node_modules/@electron-internal/extract-zip');
const nativeTarget = join(stage, 'node_modules/@electron-internal/extract-zip');
await mkdir(nativeTarget, { recursive: true });
for (const name of await readdir(nativeRoot)) {
  if (
    name.endsWith('.node') &&
    !(process.platform === 'win32'
      ? name === `index.win32-${process.arch}-msvc.node`
      : process.platform === 'darwin'
        ? name === 'index.darwin-universal.node'
        : name.startsWith(`index.linux-${process.arch}-`))
  )
    continue;
  if (
    /^(?:index|binding)\.(?:js|d\.ts)$|^package\.json$|^(?:license|notice|copying)/i.test(name) ||
    name.endsWith('.node')
  )
    await cp(join(nativeRoot, name), join(nativeTarget, name));
}
for (const variant of variants) {
  process.env.NIHON_BUILD_VARIANT = variant;
  if (variant === 'offline') {
    await bundle({
      entryPoints: [join(root, 'apps/desktop/src/main/suwayomi/artifacts.ts')],
      outfile: join(root, 'work/release-tools/artifacts.cjs'),
      bundle: true,
      platform: 'node',
      format: 'cjs',
      target: 'node22',
      external: ['@electron-internal/extract-zip'],
      logLevel: 'warning',
    });
    const { provisionDistribution } = require(join(root, 'work/release-tools/artifacts.cjs'));
    const asset = getSuwayomiAsset(process.platform, process.arch);
    const seed = join(tmpdir(), 'nihon-suwayomi-test-cache/suwayomi/downloads', asset.name);
    const distribution = await provisionDistribution({
      userDataDir: join(root, 'work/release-cache'),
      ...((await exists(seed)) ? { archivePath: seed } : {}),
      platform: process.platform,
      arch: process.arch,
      signal: AbortSignal.timeout(600000),
      onStatus: (status) =>
        console.info(
          `[release] ${status.state} ${status.progress ? Math.floor(status.progress.percent) + '%' : ''}`,
        ),
      onLine: (line) => console.info(`[release] ${line}`),
    });
    await removeWork(sidecar);
    await mkdir(sidecar, { recursive: true });
    const destination = join(sidecar, SUWAYOMI_VERSION, `${process.platform}-${process.arch}`);
    await mkdir(destination, { recursive: true });
    // Only the headless server/JRE are needed; omit upstream launchers and its unused Electron UI.
    const javaRoot = resolve(dirname(distribution.javaPath), '..');
    for (const source of [distribution.jarPath, javaRoot]) {
      const name = relative(distribution.directory, source);
      if (!name || name.startsWith('..') || name.includes(':'))
        throw new Error('Unexpected runtime member path.');
      const target = join(destination, name);
      await mkdir(dirname(target), { recursive: true });
      await cp(source, target, { recursive: true });
      if (source === distribution.jarPath) {
        const original = await readFile(target);
        if (createHash('sha256').update(original).digest('hex') !== SUWAYOMI_JAR_SHA256)
          throw new Error('Bundled input JAR is not the pinned original.');
        const sanitized = stripZipEntry(original, 'res/raw/fallbackring.ogg');
        if (createHash('sha256').update(sanitized).digest('hex') !== SUWAYOMI_BUNDLED_JAR_SHA256)
          throw new Error('Derived bundled JAR checksum changed.');
        await writeFile(target, sanitized);
        await writeFile(
          join(destination, 'derivation.json'),
          JSON.stringify(
            {
              upstream: SUWAYOMI_VERSION,
              originalSha256: SUWAYOMI_JAR_SHA256,
              bundledSha256: SUWAYOMI_BUNDLED_JAR_SHA256,
              removedResources: ['res/raw/fallbackring.ogg'],
              otherCompressedEntriesUnchanged: true,
            },
            null,
            2,
          ) + '\n',
        );
      }
    }
  }
  const configPath = join(root, 'electron-builder.config.cjs');
  delete require.cache[require.resolve(configPath)];
  const config = require(configPath);
  const platform =
    process.platform === 'win32'
      ? Platform.WINDOWS
      : process.platform === 'darwin'
        ? Platform.MAC
        : Platform.LINUX;
  const arch = process.arch === 'arm64' ? Arch.arm64 : Arch.x64;
  const artifacts = await build({
    projectDir: root,
    config,
    targets: platform.createTarget(undefined, arch),
    publish: 'never',
  });
  await writeFile(
    join(root, 'release', variant, 'build-manifest.json'),
    JSON.stringify(
      {
        version: pkg.version,
        variant,
        platform: process.platform,
        arch: process.arch,
        suwayomi: SUWAYOMI_VERSION,
        autoUpdateEnabled: false,
        artifacts: artifacts.map((path) => relative(root, path).replaceAll(sep, '/')),
      },
      null,
      2,
    ) + '\n',
  );
  console.info(`Built ${variant}: ${artifacts.join(', ')}`);
  await auditRelease(variant);
}
