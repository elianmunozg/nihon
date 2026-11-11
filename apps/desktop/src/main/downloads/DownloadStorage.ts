import { randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  rename,
  statfs,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import type { DownloadPolicy, DownloadStorageInfo } from '../../shared/downloads';

export class DownloadStorage {
  private readonly file: string;
  private writing = Promise.resolve();
  constructor(
    private readonly userData: string,
    private readonly dataDirectory?: () => string | undefined,
  ) {
    this.file = join(userData, 'download-policy.json');
  }
  async policy(): Promise<DownloadPolicy> {
    try {
      const info = await lstat(this.file);
      if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 1024)
        throw new Error('Invalid download policy file.');
      const value: unknown = JSON.parse(await readFile(this.file, 'utf8'));
      return {
        deleteAfterRead:
          !!value &&
          typeof value === 'object' &&
          'deleteAfterRead' in value &&
          value.deleteAfterRead === true,
      };
    } catch {
      return { deleteAfterRead: false };
    }
  }
  async savePolicy(input: unknown): Promise<DownloadPolicy> {
    if (
      !input ||
      typeof input !== 'object' ||
      !('deleteAfterRead' in input) ||
      typeof input.deleteAfterRead !== 'boolean'
    )
      throw new Error('Invalid download policy.');
    const policy: DownloadPolicy = { deleteAfterRead: input.deleteAfterRead };
    const write = async () => {
      await mkdir(this.userData, { recursive: true });
      try {
        const info = await lstat(this.file);
        if (info.isSymbolicLink() || info.nlink !== 1)
          throw new Error('Linked policy files are not supported.');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
      const temporary = join(this.userData, `download-policy-${randomUUID()}.tmp`);
      try {
        await writeFile(temporary, JSON.stringify(policy), { flag: 'wx' });
        await rename(temporary, this.file);
      } finally {
        await unlink(temporary).catch(() => {});
      }
    };
    const task = this.writing.then(write);
    this.writing = task.catch(() => {});
    await task;
    return policy;
  }
  async inspect(configured: string): Promise<DownloadStorageInfo> {
    const root = configured
      ? configured
      : join(this.dataDirectory?.() ?? join(this.userData, 'suwayomi', 'data'), 'downloads');
    if (!isAbsolute(root))
      throw new Error('The server download location must be an absolute path.');
    const result: DownloadStorageInfo = {
      path: resolve(root),
      bytes: 0,
      freeBytes: null,
      partial: false,
    };
    try {
      const info = await lstat(root);
      if (info.isSymbolicLink() || !info.isDirectory())
        throw new Error('Linked download roots are not supported for disk inspection.');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return result;
      throw error;
    }
    const volume = await statfs(root).catch(() => null);
    if (volume) result.freeBytes = volume.bavail * volume.bsize;
    const pending = [root];
    const deadline = Date.now() + 5_000;
    let visited = 0;
    while (pending.length && !result.partial) {
      if (Date.now() > deadline || visited > 100_000) {
        result.partial = true;
        break;
      }
      const directory = pending.pop()!;
      const info = await lstat(directory).catch(() => null);
      if (!info || info.isSymbolicLink() || !info.isDirectory()) continue;
      const entries = await readdir(directory, { withFileTypes: true }).catch(() => {
        result.partial = true;
        return [];
      });
      for (const entry of entries) {
        if (++visited > 100_000 || Date.now() > deadline) {
          result.partial = true;
          break;
        }
        if (entry.isSymbolicLink()) continue;
        const path = join(directory, entry.name);
        if (entry.isDirectory()) pending.push(path);
        else if (entry.isFile()) {
          const file = await lstat(path).catch(() => null);
          if (file?.isFile() && !file.isSymbolicLink()) result.bytes += file.size;
        }
      }
    }
    return result;
  }
}
