// @vitest-environment node
import { createHash } from 'node:crypto';
import {
  link,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  symlink,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { AudioAnalysis } from '@nihon/audio';
import { importPack } from '../../../../../packages/audio/src/importer/index.ts';
import {
  sineWaveWav,
  writeKhsFixtures,
} from '../../../../../packages/audio/src/importer/test-fixtures.ts';
import { mediaUrl, PackService } from './PackService';

const profiles: string[] = [];
async function profile(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'nihon-pack-service-'));
  profiles.push(directory);
  return directory;
}

async function importedPack() {
  const directory = await profile();
  const sourceDir = join(directory, 'Downloads', 'KHS');
  const userDataDir = join(directory, 'userdata');
  await writeKhsFixtures(sourceDir);
  const report = await importPack({ sourceDir, packsDir: join(userDataDir, 'packs'), name: 'KHS' });
  return {
    directory,
    sourceDir,
    userDataDir,
    packDir: report.packDir,
    service: new PackService(userDataDir),
  };
}

const digest = async (path: string) =>
  createHash('sha256')
    .update(await readFile(path))
    .digest('hex');

afterEach(async () => {
  for (const directory of profiles.splice(0)) {
    const target = resolve(directory);
    if (
      dirname(target) !== resolve(tmpdir()) ||
      !basename(target).startsWith('nihon-pack-service-')
    ) {
      throw new Error('Refusing to remove a path outside the isolated pack-service profiles.');
    }
    await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

describe('private pack storage', () => {
  it('provides a valid empty procedural default without needing any external media folder', async () => {
    const directory = await profile();
    const service = new PackService(join(directory, 'userdata'));
    const loaded = await service.load('default');
    expect(loaded.id).toBe('default');
    expect(loaded.manifest.music).toEqual({});
    expect(loaded.manifest.sfx).toEqual({});
    expect(loaded.manifest.wallpapers).toEqual({});
    expect(loaded.files).toEqual([]);
    expect(loaded.analysis).toEqual({});
    expect(loaded.warnings).toEqual([]);
    expect(await service.list()).toEqual([
      { id: 'default', name: loaded.manifest.name, valid: true },
    ]);
    await expect(service.saveManifest('default', loaded.manifest)).rejects.toThrow(
      'Invalid pack identifier',
    );
  });

  it('loads the six generated KHS files and saves reassignment only into the private manifest', async () => {
    const { sourceDir, packDir, service } = await importedPack();
    const loaded = await service.load('KHS');
    expect(loaded.files).toHaveLength(6);
    expect(loaded.warnings).toEqual([]);
    expect(loaded.manifest.sfx.error).toBe('sfx/Voicy_Error Select.mp3');
    expect(loaded.files.every((file) => file.url.startsWith('nihon-pack://local/KHS/sfx/'))).toBe(
      true,
    );
    const originals = new Map(
      await Promise.all(
        loaded.files.map(
          async (file) =>
            [basename(file.path), await digest(join(sourceDir, basename(file.path)))] as const,
        ),
      ),
    );
    const copies = new Map(
      await Promise.all(
        loaded.files.map(
          async (file) =>
            [file.path, await digest(join(packDir, ...file.path.split('/')))] as const,
        ),
      ),
    );
    const manifest = structuredClone(loaded.manifest);
    manifest.sfx.confirm = manifest.sfx.cancel!;
    const saved = await service.saveManifest('KHS', manifest);
    expect(saved.manifest.sfx.confirm).toBe('sfx/Voicy_Cancel.mp3');
    const onDisk = JSON.parse(await readFile(join(packDir, 'manifest.json'), 'utf8')) as {
      sfx: { confirm: string };
    };
    expect(onDisk.sfx.confirm).toBe('sfx/Voicy_Cancel.mp3');
    for (const [filename, hash] of originals)
      expect(await digest(join(sourceDir, filename))).toBe(hash);
    for (const [path, hash] of copies)
      expect(await digest(join(packDir, ...path.split('/')))).toBe(hash);
    expect((await service.list()).find((pack) => pack.id === 'KHS')).toMatchObject({
      name: 'KHS',
      valid: true,
    });
  });

  it('persists analysis separately and invalidates cached results when size or modification time changes', async () => {
    const { packDir, service } = await importedPack();
    const loaded = await service.load('KHS');
    const first = loaded.files[0]!;
    const second = loaded.files[1]!;
    const analysis: AudioAnalysis = {
      version: 1,
      rms: 0.1,
      peak: 0.2,
      gain: 1.6,
      offsetSeconds: 0,
      duration: 0.12,
      fingerprint: 'generated-test-audio',
    };
    await service.saveAnalysis('KHS', {
      [first.path]: analysis,
      [second.path]: analysis,
      '../../outside.wav': analysis,
    });
    expect((await service.load('KHS')).analysis).toEqual({
      [first.path]: analysis,
      [second.path]: analysis,
    });
    const cache = JSON.parse(await readFile(join(packDir, '.analysis.json'), 'utf8')) as {
      files: Record<string, unknown>;
    };
    expect(Object.keys(cache.files).sort()).toEqual([first.path, second.path].sort());
    const firstPath = join(packDir, ...first.path.split('/'));
    await utimes(firstPath, new Date(), new Date(first.modifiedMs + 2000));
    const secondPath = join(packDir, ...second.path.split('/'));
    await writeFile(secondPath, Buffer.concat([await readFile(secondPath), Buffer.from([0])]));
    expect((await service.load('KHS')).analysis).toEqual({});
    expect((await stat(firstPath)).size).toBe(first.bytes);
    expect((await stat(secondPath)).size).toBe(second.bytes + 1);
  });

  it('reports invalid manifests clearly and refuses assigning missing or unsupported files', async () => {
    const { service } = await importedPack();
    const invalid = join(service.root, 'Broken');
    await mkdir(invalid);
    await writeFile(
      join(invalid, 'manifest.json'),
      JSON.stringify({ name: 'Broken', sfx: { confirm: '../Downloads/secret.mp3' } }),
    );
    await expect(service.load('Broken')).rejects.toThrow('Invalid manifest');
    expect((await service.list()).find((pack) => pack.id === 'Broken')).toMatchObject({
      valid: false,
      error: expect.stringContaining('Invalid manifest'),
    });
    const loaded = await service.load('KHS');
    loaded.manifest.sfx.confirm = 'sfx/missing.wav';
    await expect(service.saveManifest('KHS', loaded.manifest)).rejects.toThrow(
      'Cannot assign missing or unsupported file',
    );
  });

  it('never follows a pre-existing temporary-file hard link when saving a manifest', async () => {
    const { sourceDir, packDir, service } = await importedPack();
    const original = join(sourceDir, 'Voicy_Select.mp3');
    const before = await digest(original);
    await link(original, join(packDir, 'manifest.json.tmp'));
    const loaded = await service.load('KHS');
    loaded.manifest.sfx.confirm = loaded.manifest.sfx.cancel!;
    await service.saveManifest('KHS', loaded.manifest);
    expect(await digest(original)).toBe(before);
  });

  it('rejects linked manifest JSON and ignores a linked analysis cache outside the private pack', async () => {
    const { directory, packDir, service } = await importedPack();
    const loaded = await service.load('KHS');
    const file = loaded.files[0]!;
    const externalManifest = join(directory, 'Downloads', 'external-manifest.json');
    await writeFile(externalManifest, JSON.stringify(loaded.manifest));
    const alias = join(service.root, 'ManifestAlias');
    await mkdir(alias);
    await link(externalManifest, join(alias, 'manifest.json'));
    await expect(service.load('ManifestAlias')).rejects.toThrow();
    const externalCache = join(directory, 'Downloads', 'external-analysis.json');
    await writeFile(
      externalCache,
      JSON.stringify({
        version: 1,
        files: {
          [file.path]: {
            bytes: file.bytes,
            modifiedMs: file.modifiedMs,
            analysis: {
              version: 1,
              rms: 0.1,
              peak: 0.2,
              gain: 1.6,
              offsetSeconds: 0,
              duration: 0.12,
            },
          },
        },
      }),
    );
    await link(externalCache, join(packDir, '.analysis.json'));
    expect((await service.load('KHS')).analysis).toEqual({});
  });
});

describe('confined media protocol', () => {
  it('serves full and byte-range media, HEAD, CORS preflight and invalid-range responses', async () => {
    const { packDir, service } = await importedPack();
    const bytes = sineWaveWav();
    await writeFile(join(packDir, 'sfx', 'range.wav'), bytes);
    const url = mediaUrl('KHS', 'sfx/range.wav');
    const full = await service.mediaResponse(new Request(url));
    expect(full.status).toBe(200);
    expect(full.headers.get('content-type')).toBe('audio/wav');
    expect(full.headers.get('content-length')).toBe(String(bytes.length));
    expect(full.headers.get('accept-ranges')).toBe('bytes');
    expect(Buffer.from(await full.arrayBuffer())).toEqual(bytes);
    const head = await service.mediaResponse(new Request(url, { method: 'HEAD' }));
    expect(head.status).toBe(200);
    expect(head.headers.get('content-length')).toBe(String(bytes.length));
    expect((await head.arrayBuffer()).byteLength).toBe(0);
    const range = await service.mediaResponse(
      new Request(url, { headers: { Range: 'bytes=2-9' } }),
    );
    expect(range.status).toBe(206);
    expect(range.headers.get('content-range')).toBe(`bytes 2-9/${bytes.length}`);
    expect(Buffer.from(await range.arrayBuffer())).toEqual(bytes.subarray(2, 10));
    const tail = await service.mediaResponse(new Request(url, { headers: { Range: 'bytes=-8' } }));
    expect(tail.status).toBe(206);
    expect(Buffer.from(await tail.arrayBuffer())).toEqual(bytes.subarray(-8));
    const invalid = await service.mediaResponse(
      new Request(url, { headers: { Range: 'bytes=999999-' } }),
    );
    expect(invalid.status).toBe(416);
    expect(invalid.headers.get('content-range')).toBe(`bytes */${bytes.length}`);
    const preflight = await service.mediaResponse(new Request(url, { method: 'OPTIONS' }));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-methods')).toContain('GET');
  });

  it('rejects traversal, Downloads paths, unrelated hosts and junction-escaped media', async () => {
    const { directory, packDir, service } = await importedPack();
    const outside = join(directory, 'Downloads', 'Private');
    await mkdir(outside);
    await writeFile(join(outside, 'secret.wav'), sineWaveWav());
    await symlink(outside, join(packDir, 'escape'), 'junction');
    await symlink(outside, join(service.root, 'Linked'), 'junction');
    const forbidden = [
      'nihon-pack://local/KHS/sfx%2F..%2F..%2FDownloads%2Fsecret.wav',
      'nihon-pack://local/KHS/%5CDownloads%5Csecret.wav',
      'nihon-pack://local/KHS/%2FC%3A%2FDownloads%2Fsecret.wav',
      'nihon-pack://other/KHS/sfx/Voicy_Select.mp3',
      mediaUrl('KHS', 'escape/secret.wav'),
      mediaUrl('Linked', 'secret.wav'),
    ];
    for (const url of forbidden) {
      const response = await service.mediaResponse(new Request(url));
      await response.arrayBuffer();
      expect([403, 404], url).toContain(response.status);
    }
    const loaded = await service.load('KHS');
    expect(loaded.files.some((file) => file.path.startsWith('escape/'))).toBe(false);
    expect((await service.list()).some((pack) => pack.id === 'Linked')).toBe(false);
  });

  it('rejects a packs-root junction instead of reading a Downloads folder at runtime', async () => {
    const directory = await profile();
    const outsidePacks = join(directory, 'Downloads', 'PrivatePacks');
    await mkdir(join(outsidePacks, 'External', 'sfx'), { recursive: true });
    await writeFile(
      join(outsidePacks, 'External', 'manifest.json'),
      JSON.stringify({
        name: 'External',
        music: {},
        sfx: { confirm: 'sfx/secret.wav' },
        wallpapers: {},
      }),
    );
    await writeFile(join(outsidePacks, 'External', 'sfx', 'secret.wav'), sineWaveWav());
    const service = new PackService(join(directory, 'userdata'));
    await mkdir(dirname(service.root), { recursive: true });
    await symlink(outsidePacks, service.root, 'junction');
    await expect(service.load('External')).rejects.toThrow();
    const response = await service.mediaResponse(
      new Request(mediaUrl('External', 'sfx/secret.wav')),
    );
    await response.arrayBuffer();
    expect([403, 404]).toContain(response.status);
  });
});
