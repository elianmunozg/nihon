// @vitest-environment node
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSafeArchiveEntry, provisionDistribution } from './artifacts';
import type { ProvisionContext } from './types';

vi.mock('./config', async () => {
  const { createHash } = await import('node:crypto');
  return {
    SUWAYOMI_VERSION: 'test-pinned',
    SUWAYOMI_JAR_SHA256: createHash('sha256').update('test-jar').digest('hex'),
    getSuwayomiAsset: () => ({
      name: 'verified-test.zip',
      bytes: 8,
      sha256: createHash('sha256').update('test-zip').digest('hex'),
      format: 'zip',
    }),
    getAssetUrl: () =>
      'https://github.com/Suwayomi/Suwayomi-Server/releases/download/test-pinned/verified-test.zip',
  };
});

vi.mock('@electron-internal/extract-zip', () => ({
  extract: async (_archive: string, options: { dir: string }) => {
    const { mkdir, writeFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    await mkdir(join(options.dir, 'server', 'jre', 'bin'), { recursive: true });
    await mkdir(join(options.dir, 'server', 'bin'), { recursive: true });
    await writeFile(join(options.dir, 'server', 'jre', 'bin', 'java.exe'), 'test-java');
    await writeFile(join(options.dir, 'server', 'bin', 'Suwayomi-Server.jar'), 'test-jar');
  },
}));

const profiles: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  for (const profile of profiles.splice(0)) {
    const path = resolve(profile);
    if (dirname(path) !== resolve(tmpdir()) || !basename(path).startsWith('nihon-artifact-unit-'))
      throw new Error('Unsafe test cleanup path.');
    await rm(path, { recursive: true, force: true, maxRetries: 3 });
  }
});

async function context(): Promise<ProvisionContext> {
  const userDataDir = await mkdtemp(join(tmpdir(), 'nihon-artifact-unit-'));
  profiles.push(userDataDir);
  return {
    userDataDir,
    platform: 'win32',
    arch: 'x64',
    signal: new AbortController().signal,
    onLine: vi.fn(),
    onStatus: vi.fn(),
  };
}

describe('verified server provisioning', () => {
  it('re-downloads a corrupt archive, emits real bytes, and uses the extracted cache offline afterward', async () => {
    const setup = await context();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response('bad-zip!', { headers: { 'content-length': '8' } }))
      .mockResolvedValueOnce(new Response('test-zip', { headers: { 'content-length': '8' } }));
    vi.stubGlobal('fetch', fetcher);
    const installed = await provisionDistribution(setup);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(await readFile(installed.jarPath, 'utf8')).toBe('test-jar');
    expect(setup.onStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        state: 'downloading',
        progress: { receivedBytes: 8, totalBytes: 8, percent: 100 },
      }),
    );
    fetcher.mockRejectedValue(new Error('offline'));
    const cached = await provisionDistribution(setup);
    expect(cached).toEqual(installed);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('repairs a missing or quarantined cached executable from the verified archive', async () => {
    const setup = await context();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response('test-zip', { headers: { 'content-length': '8' } }));
    vi.stubGlobal('fetch', fetcher);
    const installed = await provisionDistribution(setup);
    await writeFile(installed.javaPath, 'damaged-java');
    const restored = await provisionDistribution(setup);
    expect(await readFile(restored.javaPath, 'utf8')).toBe('test-java');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('prefers the verified bundled JRE distribution over network access', async () => {
    const setup = await context();
    const resourcesDir = join(setup.userDataDir, 'bundled');
    await mkdir(join(resourcesDir, 'jre', 'bin'), { recursive: true });
    await mkdir(join(resourcesDir, 'bin'), { recursive: true });
    await writeFile(join(resourcesDir, 'jre', 'bin', 'java.exe'), 'bundled-java');
    await writeFile(join(resourcesDir, 'bin', 'Suwayomi-Server.jar'), 'test-jar');
    const fetcher = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetcher);
    const distribution = await provisionDistribution({ ...setup, resourcesDir });
    expect(distribution.directory).toBe(resourcesDir);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('reports first-run offline failure without leaving a partial archive', async () => {
    const setup = await context();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network unavailable')));
    await expect(provisionDistribution(setup)).rejects.toThrow('first launch needs internet');
    const partial = join(setup.userDataDir, 'suwayomi', 'downloads', 'verified-test.zip.part');
    await expect(readFile(partial)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('checks archive paths before tar extraction', () => {
    for (const unsafe of [
      '../escape',
      '/absolute',
      'C:/escape',
      'safe/../../escape',
      'safe\\..\\escape',
    ])
      expect(isSafeArchiveEntry(unsafe)).toBe(false);
    expect(isSafeArchiveEntry('server/jre/bin/java')).toBe(true);
  });

  it('rejects a corrupt cached archive and replaces it from the pinned release', async () => {
    const setup = await context();
    const downloads = join(setup.userDataDir, 'suwayomi', 'downloads');
    await mkdir(downloads, { recursive: true });
    await writeFile(join(downloads, 'verified-test.zip'), 'bad-zip!');
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response('test-zip', { headers: { 'content-length': '8' } }));
    vi.stubGlobal('fetch', fetcher);
    await provisionDistribution(setup);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const data = await readFile(join(downloads, 'verified-test.zip'));
    expect(createHash('sha256').update(data).digest('hex')).toBe(
      createHash('sha256').update('test-zip').digest('hex'),
    );
  });
});
