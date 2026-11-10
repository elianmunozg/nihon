// @vitest-environment node
import { mkdtemp, readFile, readdir, rm, writeFile, link } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bluePng } from '../../../../../tests/support/media';
import { snapshotFixture } from '../../../../../tests/support/catalog-fixtures';
import { LibraryCache } from './LibraryCache';
const profiles: string[] = [];
async function profile() {
  const value = await mkdtemp(join(tmpdir(), 'nihon-library-cache-'));
  profiles.push(value);
  return value;
}
afterEach(async () => {
  for (const path of profiles.splice(0)) {
    const target = resolve(path);
    if (
      dirname(target) !== resolve(tmpdir()) ||
      !basename(target).startsWith('nihon-library-cache-')
    )
      throw new Error('Unsafe cleanup target.');
    await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 30 });
  }
});
const endpoint = () => 'http://127.0.0.1:54321/api/graphql';
describe('private library and cover cache', () => {
  it('persists snapshots atomically, rejects corruption and never writes through linked JSON', async () => {
    const root = await profile();
    const cache = new LibraryCache(root, endpoint);
    await cache.save(snapshotFixture());
    expect(await cache.load()).toEqual(snapshotFixture());
    await writeFile(join(cache.root, 'snapshot.json'), 'broken');
    expect(await cache.load()).toBeNull();
    await rm(join(cache.root, 'snapshot.json'));
    const original = join(root, 'original.json');
    await writeFile(original, 'original');
    await link(original, join(cache.root, 'snapshot.json'));
    await expect(cache.save(snapshotFixture())).rejects.toThrow('Linked');
    expect(await readFile(original, 'utf8')).toBe('original');
  });
  it('deduplicates cover loads, reuses memory and disk offline, and invalidates by version', async () => {
    const root = await profile();
    const request = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => new Response(new Uint8Array(bluePng())));
    const cache = new LibraryCache(root, endpoint, request);
    const url = 'nihon-cover://local/101?v=1';
    const results = await Promise.all([
      cache.response(new Request(url)),
      cache.response(new Request(url)),
    ]);
    expect(results.map((value) => value.status)).toEqual([200, 200]);
    expect(request).toHaveBeenCalledTimes(1);
    expect((await cache.response(new Request(url))).status).toBe(200);
    expect(request).toHaveBeenCalledTimes(1);
    const offline = new LibraryCache(root, () => undefined);
    expect((await offline.response(new Request(url))).status).toBe(200);
    await cache.response(new Request('nihon-cover://local/101?v=2'));
    expect(request).toHaveBeenCalledTimes(2);
    expect(String(request.mock.calls[0]?.[0])).toBe(
      'http://127.0.0.1:54321/api/v1/manga/101/thumbnail',
    );
  });
  it('evicts old cover versions from both bounded caches', async () => {
    const root = await profile();
    const png = bluePng();
    const request = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => new Response(new Uint8Array(png)));
    const cache = new LibraryCache(root, endpoint, request, {
      memoryBytes: png.length,
      diskBytes: png.length,
    });
    for (const version of [1, 2, 3])
      await cache.response(new Request(`nihon-cover://local/101?v=${version}`));
    await vi.waitFor(async () =>
      expect((await readdir(cache.root)).filter((name) => name.endsWith('.cover'))).toHaveLength(1),
    );
    await cache.response(new Request('nihon-cover://local/101?v=1'));
    expect(request).toHaveBeenCalledTimes(4);
  });
  it('rejects unsafe protocol paths and non-image responses', async () => {
    const root = await profile();
    const request = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => new Response('<html>not an image</html>'));
    const cache = new LibraryCache(root, endpoint, request);
    for (const url of [
      'nihon-cover://evil/101',
      'nihon-cover://local/not-an-id',
      'nihon-cover://local/0',
    ])
      expect((await cache.response(new Request(url))).status).toBe(400);
    expect(request).not.toHaveBeenCalled();
    expect((await cache.response(new Request('nihon-cover://local/101'))).status).toBe(502);
    expect((await readdir(cache.root)).some((name) => name.endsWith('.cover'))).toBe(false);
  });
});
