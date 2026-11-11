// @vitest-environment node
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DownloadStorage } from './DownloadStorage';
async function temporary(run: (path: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), 'nihon-download-storage-'));
  const path = resolve(root);
  if (dirname(path) !== resolve(tmpdir()) || !basename(path).startsWith('nihon-download-storage-'))
    throw new Error('Unsafe cleanup path');
  try {
    await run(root);
  } finally {
    await rm(path, { recursive: true, force: true });
  }
}
describe('download storage bridge', () => {
  it('persists only a validated delete-after-read policy with atomic ordered writes', async () =>
    temporary(async (path) => {
      const store = new DownloadStorage(path);
      expect(await store.policy()).toEqual({ deleteAfterRead: false });
      await expect(store.savePolicy({ deleteAfterRead: 'yes' })).rejects.toThrow('Invalid');
      await Promise.all([
        store.savePolicy({ deleteAfterRead: true }),
        store.savePolicy({ deleteAfterRead: false }),
      ]);
      expect(await new DownloadStorage(path).policy()).toEqual({ deleteAfterRead: false });
      await store.savePolicy({ deleteAfterRead: true });
      expect(await new DownloadStorage(path).policy()).toEqual({ deleteAfterRead: true });
    }));
  it('measures regular saved files while skipping linked descendants', async () =>
    temporary(async (path) => {
      const downloads = join(path, 'suwayomi', 'data', 'downloads');
      await mkdir(downloads, { recursive: true });
      await writeFile(join(downloads, 'original-generated-test.bin'), Buffer.alloc(123));
      const outside = join(path, 'outside');
      await mkdir(outside);
      await writeFile(join(outside, 'not-download.bin'), Buffer.alloc(555));
      await symlink(outside, join(downloads, 'linked'), 'junction');
      const report = await new DownloadStorage(path).inspect('');
      expect(report.bytes).toBe(123);
      expect(report.partial).toBe(false);
      await expect(new DownloadStorage(path).inspect(join(downloads, 'linked'))).rejects.toThrow(
        'Linked',
      );
      await expect(new DownloadStorage(path).inspect('relative')).rejects.toThrow('absolute');
    }));
});
