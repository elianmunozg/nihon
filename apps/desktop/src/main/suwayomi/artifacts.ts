import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import {
  access,
  copyFile,
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { extract as extractZip } from '@electron-internal/extract-zip';
import { x as extractTar } from 'tar';
import {
  getAssetUrl,
  getSuwayomiAsset,
  SUWAYOMI_JAR_SHA256,
  SUWAYOMI_BUNDLED_JAR_SHA256,
  SUWAYOMI_VERSION,
} from './config';
import type { SuwayomiAsset } from './config';
import type { Distribution, ProvisionContext } from './types';

const MANIFEST = '.nihon-runtime.json';

export async function sha256File(path: string): Promise<string> {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(path)) digest.update(chunk as Buffer);
  return digest.digest('hex');
}

export function isSafeArchiveEntry(name: string): boolean {
  const path = name.replaceAll('\\', '/');
  return (
    !isAbsolute(name) &&
    !path.startsWith('/') &&
    !path.includes(':') &&
    !path.split('/').includes('..') &&
    !path.includes('\0')
  );
}

async function removeWithin(path: string, root: string): Promise<void> {
  const target = resolve(path);
  const inside = relative(resolve(root), target);
  if (!inside || inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) {
    throw new Error('Refusing to remove a path outside the Suwayomi runtime cache.');
  }
  await rm(target, { recursive: true, force: true });
}

async function exists(path: string): Promise<boolean> {
  return access(path)
    .then(() => true)
    .catch(() => false);
}

async function findDistribution(
  directory: string,
  platform: NodeJS.Platform,
): Promise<Distribution | null> {
  if (!(await exists(directory))) return null;
  const javaName = platform === 'win32' ? 'java.exe' : 'java';
  const queue: Array<{ directory: string; depth: number }> = [{ directory, depth: 0 }];
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (!current) continue;
    for (const home of [
      'jre',
      'jre/Contents/Home',
      'Contents/runtime/Contents/Home',
      'Contents/Home',
    ]) {
      const javaPath = join(current.directory, home, 'bin', javaName);
      const jarPath = join(current.directory, 'bin', 'Suwayomi-Server.jar');
      if ((await exists(javaPath)) && (await exists(jarPath)))
        return { directory: current.directory, javaPath, jarPath };
    }
    if (current.depth >= 4 || queue.length > 500) continue;
    const entries = await readdir(current.directory, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (entry.isDirectory() && !['lib', 'legal', 'include', 'conf'].includes(entry.name)) {
        queue.push({ directory: join(current.directory, entry.name), depth: current.depth + 1 });
      }
    }
  }
  return null;
}

async function validateDistribution(
  directory: string,
  context: ProvisionContext,
  requireManifest: boolean,
): Promise<Distribution | null> {
  const found = await findDistribution(directory, context.platform);
  if (!found) return null;
  const jarHash = await sha256File(found.jarPath);
  if (
    jarHash !== SUWAYOMI_JAR_SHA256 &&
    (requireManifest || jarHash !== SUWAYOMI_BUNDLED_JAR_SHA256)
  ) {
    context.onLine(
      `Ignoring damaged Suwayomi JAR at ${directory}; it will be restored from the verified archive.`,
    );
    return null;
  }
  if (requireManifest) {
    const manifest: unknown = await readFile(join(directory, MANIFEST), 'utf8')
      .then((value) => JSON.parse(value) as unknown)
      .catch(() => null);
    const asset = getSuwayomiAsset(context.platform, context.arch);
    if (
      !manifest ||
      typeof manifest !== 'object' ||
      !('version' in manifest) ||
      manifest.version !== SUWAYOMI_VERSION ||
      !('assetSha256' in manifest) ||
      manifest.assetSha256 !== asset.sha256 ||
      !('javaSha256' in manifest) ||
      manifest.javaSha256 !== (await sha256File(found.javaPath))
    )
      return null;
  }
  return found;
}

export async function verifyArchive(path: string, asset: SuwayomiAsset): Promise<boolean> {
  const details = await stat(path).catch(() => null);
  return details?.size === asset.bytes && (await sha256File(path)) === asset.sha256;
}

export async function downloadArchive(
  asset: SuwayomiAsset,
  path: string,
  context: ProvisionContext,
): Promise<void> {
  const response = await fetch(getAssetUrl(asset), {
    signal: AbortSignal.any([context.signal, AbortSignal.timeout(10 * 60_000)]),
    headers: { 'user-agent': 'Nihon desktop sidecar manager', accept: 'application/octet-stream' },
  });
  if (!response.ok || !response.body)
    throw new Error(
      `GitHub download failed (HTTP ${response.status}). Check your internet connection and retry.`,
    );
  const advertised = Number(response.headers.get('content-length'));
  if (advertised && advertised !== asset.bytes)
    throw new Error(
      `GitHub returned an unexpected release size (${advertised} bytes). Retry the verified release download.`,
    );
  const file = await open(path, 'w');
  let receivedBytes = 0;
  let lastUpdate = 0;
  const report = () =>
    context.onStatus({
      state: 'downloading',
      message: 'Downloading the verified Suwayomi server and Java runtime.',
      progress: {
        receivedBytes,
        totalBytes: asset.bytes,
        percent: Math.min(100, (receivedBytes / asset.bytes) * 100),
      },
    });
  try {
    report();
    for await (const chunk of response.body) {
      context.signal.throwIfAborted();
      receivedBytes += chunk.byteLength;
      if (receivedBytes > asset.bytes)
        throw new Error('The downloaded release exceeds its pinned size.');
      await file.write(chunk);
      if (Date.now() - lastUpdate > 150) {
        report();
        lastUpdate = Date.now();
      }
    }
    report();
  } finally {
    await file.close();
  }
}

async function ensureArchive(asset: SuwayomiAsset, context: ProvisionContext): Promise<string> {
  const downloads = join(context.userDataDir, 'suwayomi', 'downloads');
  await mkdir(downloads, { recursive: true });
  const archive = join(downloads, asset.name);
  if ((await exists(archive)) && (await verifyArchive(archive, asset))) return archive;
  if (await exists(archive)) {
    context.onLine('The cached archive failed its pinned size/SHA-256 checks. Re-downloading it.');
    await removeWithin(archive, downloads);
  }
  if (context.archivePath) {
    if (!(await verifyArchive(context.archivePath, asset)))
      throw new Error('The supplied Suwayomi archive failed its pinned size/SHA-256 checks.');
    await copyFile(context.archivePath, archive);
    context.onLine('Copied and verified the supplied official release archive.');
    return archive;
  }
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const partial = `${archive}.part`;
    try {
      await downloadArchive(asset, partial, context);
      if (!(await verifyArchive(partial, asset))) {
        context.onLine('Downloaded archive was incomplete or failed SHA-256. Retrying once.');
        if (attempt === 1)
          throw new Error(
            'Suwayomi failed its pinned size/SHA-256 verification twice. Check your connection or antivirus quarantine and retry.',
          );
        continue;
      }
      await rename(partial, archive);
      return archive;
    } catch (error: unknown) {
      context.signal.throwIfAborted();
      if (error instanceof Error && error.message.includes('SHA-256')) throw error;
      throw new Error(
        `Unable to download Suwayomi: ${error instanceof Error ? error.message : String(error)}. A first launch needs internet access; the verified cache works offline afterward.`,
        { cause: error },
      );
    } finally {
      await removeWithin(partial, downloads);
    }
  }
  throw new Error('The Suwayomi download could not be verified.');
}

async function unpack(archive: string, directory: string, asset: SuwayomiAsset): Promise<void> {
  if (asset.format === 'zip') {
    // Electron's maintained extractor rejects paths/symlinks escaping this root.
    await extractZip(archive, { dir: resolve(directory) });
  } else {
    await extractTar({
      file: archive,
      cwd: directory,
      strict: true,
      preservePaths: false,
      filter(path, entry) {
        if (!isSafeArchiveEntry(path))
          throw new Error('The Suwayomi archive contains an unsafe path.');
        if (
          'type' in entry &&
          ['SymbolicLink', 'Link'].includes(entry.type) &&
          'linkpath' in entry &&
          typeof entry.linkpath === 'string'
        ) {
          const base = entry.type === 'SymbolicLink' ? dirname(path) : '';
          const target = relative(resolve(directory), resolve(directory, base, entry.linkpath));
          if (
            isAbsolute(entry.linkpath) ||
            entry.linkpath.includes(':') ||
            target === '..' ||
            target.startsWith(`..${sep}`) ||
            isAbsolute(target)
          ) {
            throw new Error(
              'The Suwayomi archive contains a link outside the extraction directory.',
            );
          }
        }
        return true;
      },
    });
  }
}

export async function provisionDistribution(context: ProvisionContext): Promise<Distribution> {
  const asset = getSuwayomiAsset(context.platform, context.arch);
  const platformKey = `${context.platform}-${context.arch}`;
  if (context.resourcesDir) {
    for (const candidate of [
      join(context.resourcesDir, 'suwayomi', SUWAYOMI_VERSION, platformKey),
      join(context.resourcesDir, 'suwayomi'),
      context.resourcesDir,
    ]) {
      const distribution = await validateDistribution(candidate, context, false);
      if (distribution) {
        context.onLine('Using the bundled, verified Suwayomi server.');
        return distribution;
      }
    }
  }
  const runtimeRoot = join(context.userDataDir, 'suwayomi', 'runtime');
  const cache = join(runtimeRoot, SUWAYOMI_VERSION, platformKey);
  const cached = await validateDistribution(cache, context, true);
  if (cached) {
    context.onLine('Using the verified cached Suwayomi server.');
    return cached;
  }
  const archive = await ensureArchive(asset, context);
  context.signal.throwIfAborted();
  context.onStatus({
    state: 'extracting',
    message: 'Extracting the verified server and bundled Java runtime.',
  });
  const staging = `${cache}.extracting`;
  await removeWithin(staging, runtimeRoot);
  await mkdir(staging, { recursive: true });
  try {
    await unpack(archive, staging, asset);
    context.signal.throwIfAborted();
    const extracted = await validateDistribution(staging, context, false);
    if (!extracted)
      throw new Error(
        'The extracted server or Java runtime is missing or damaged. Antivirus may have quarantined a file; restore it or allow Nihon and retry.',
      );
    await writeFile(
      join(staging, MANIFEST),
      JSON.stringify({
        version: SUWAYOMI_VERSION,
        asset: basename(archive),
        assetSha256: asset.sha256,
        javaSha256: await sha256File(extracted.javaPath),
      }),
      'utf8',
    );
    await removeWithin(cache, runtimeRoot);
    await rename(staging, cache);
    const installed = await findDistribution(cache, context.platform);
    if (!installed)
      throw new Error(
        'Suwayomi disappeared after extraction. Check antivirus quarantine and retry.',
      );
    return installed;
  } finally {
    await removeWithin(staging, runtimeRoot);
  }
}
