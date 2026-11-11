import { createHash, randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
  utimes,
} from 'node:fs/promises';
import { join } from 'node:path';
import { parseLibrarySnapshot } from '@nihon/api-client';
import type { LibrarySnapshot } from '@nihon/api-client';

const COVER_LIMIT = 16 * 1024 * 1024;
const DISK_LIMIT = 256 * 1024 * 1024;
const MEMORY_LIMIT = 32 * 1024 * 1024;
function imageMime(bytes: Buffer): string | null {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    return 'image/png';
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if (/^GIF8[79]a$/.test(bytes.subarray(0, 6).toString('ascii'))) return 'image/gif';
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP')
    return 'image/webp';
  return null;
}
export class LibraryCache {
  readonly root: string;
  private writes = Promise.resolve();
  private memory = new Map<string, Buffer>();
  private pending = new Map<string, Promise<Buffer>>();
  private active = 0;
  private waiting: Array<() => void> = [];
  private maintenance = Promise.resolve();
  constructor(
    userData: string,
    private readonly endpoint: () => string | undefined,
    private readonly request?: typeof fetch,
    private readonly limits: { memoryBytes?: number; diskBytes?: number } = {},
  ) {
    this.root = join(userData, 'library-cache');
  }
  private async limitedCover(key: string, id: number): Promise<Buffer> {
    if (this.active < 4) this.active += 1;
    else await new Promise<void>((resolve) => this.waiting.push(resolve));
    try {
      return await this.cover(key, id);
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active -= 1;
    }
  }
  private async prepare() {
    await mkdir(this.root, { recursive: true });
    const info = await lstat(this.root);
    if (!info.isDirectory() || info.isSymbolicLink())
      throw new Error('Library cache must be a regular directory.');
  }
  async clear(): Promise<void> {
    await this.writes;
    await this.maintenance;
    await this.prepare();
    this.memory.clear();
    for (const name of await readdir(this.root)) {
      const path = join(this.root, name),
        info = await lstat(path);
      if (info.isFile() && !info.isSymbolicLink() && info.nlink === 1) await unlink(path);
    }
  }
  private async read(name: string, limit: number): Promise<Buffer> {
    const path = join(this.root, name);
    const info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > limit)
      throw new Error('Invalid library cache file.');
    return readFile(path);
  }
  async load(): Promise<LibrarySnapshot | null> {
    try {
      await this.prepare();
      return parseLibrarySnapshot(
        JSON.parse((await this.read('snapshot.json', 16 * 1024 * 1024)).toString()),
      );
    } catch {
      return null;
    }
  }
  async save(input: unknown): Promise<void> {
    const snapshot = parseLibrarySnapshot(input);
    if (!snapshot) throw new Error('The library snapshot is invalid.');
    const json = JSON.stringify(snapshot);
    if (Buffer.byteLength(json) > 16 * 1024 * 1024)
      throw new Error('The library snapshot exceeds the 16 MiB cache limit.');
    const operation = async () => {
      await this.prepare();
      const target = join(this.root, 'snapshot.json');
      try {
        const info = await lstat(target);
        if (info.isSymbolicLink() || info.nlink !== 1)
          throw new Error('Linked cache files are not supported.');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
      const temporary = join(this.root, `${randomUUID()}.tmp`);
      try {
        await writeFile(temporary, json, { flag: 'wx' });
        await rename(temporary, target);
      } finally {
        await unlink(temporary).catch(() => {});
      }
    };
    const result = this.writes.then(operation);
    this.writes = result.catch(() => {});
    return result;
  }
  private remember(key: string, bytes: Buffer) {
    this.memory.delete(key);
    this.memory.set(key, bytes);
    let size = [...this.memory.values()].reduce((sum, value) => sum + value.length, 0);
    for (const [old, value] of this.memory) {
      if (size <= (this.limits.memoryBytes ?? MEMORY_LIMIT)) break;
      this.memory.delete(old);
      size -= value.length;
    }
  }
  private async prune() {
    const files = await Promise.all(
      (await readdir(this.root))
        .filter((name) => /^\d+-[a-f0-9]{16}\.cover$/.test(name))
        .map(async (name) => ({ name, info: await lstat(join(this.root, name)) })),
    );
    let size = files.reduce((sum, item) => sum + item.info.size, 0);
    for (const file of files.sort((a, b) => a.info.mtimeMs - b.info.mtimeMs)) {
      if (size <= (this.limits.diskBytes ?? DISK_LIMIT)) break;
      await unlink(join(this.root, file.name));
      size -= file.info.size;
    }
  }
  private async cover(key: string, id: number): Promise<Buffer> {
    await this.prepare();
    try {
      const bytes = await this.read(key, COVER_LIMIT);
      if (imageMime(bytes)) {
        this.remember(key, bytes);
        void utimes(join(this.root, key), new Date(), new Date()).catch(() => {});
        return bytes;
      }
    } catch {
      /* A miss or corrupted cover is fetched again. */
    }
    const endpoint = this.endpoint();
    if (!endpoint) throw new Error('The local service is not ready.');
    const url = new URL(`/api/v1/manga/${id}/thumbnail`, endpoint);
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port)
      throw new Error('Invalid cover service endpoint.');
    const response = await (this.request ?? fetch)(url, {
      signal: AbortSignal.timeout(20_000),
      redirect: 'error',
    });
    if (!response.ok) throw new Error(`Cover request failed (HTTP ${response.status}).`);
    if (Number(response.headers.get('content-length')) > COVER_LIMIT || !response.body)
      throw new Error('Cover exceeds the size limit.');
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > COVER_LIMIT) throw new Error('Cover exceeds the size limit.');
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    const bytes = Buffer.concat(chunks);
    if (!imageMime(bytes)) throw new Error('The source did not return a supported cover image.');
    const temporary = join(this.root, `${randomUUID()}.tmp`);
    try {
      await writeFile(temporary, bytes, { flag: 'wx' });
      await rename(temporary, join(this.root, key));
    } finally {
      await unlink(temporary).catch(() => {});
    }
    this.remember(key, bytes);
    this.maintenance = this.maintenance.then(() => this.prune()).catch(() => {});
    return bytes;
  }
  async response(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const id = Number(url.pathname.slice(1));
    if (
      url.protocol !== 'nihon-cover:' ||
      url.host !== 'local' ||
      !/^\/[1-9]\d*$/.test(url.pathname) ||
      !Number.isSafeInteger(id) ||
      (url.searchParams.get('v')?.length ?? 0) > 128 ||
      !['GET', 'HEAD'].includes(request.method)
    )
      return new Response('Invalid cover request.', { status: 400 });
    const key = `${id}-${createHash('sha256')
      .update(url.searchParams.get('v') ?? '')
      .digest('hex')
      .slice(0, 16)}.cover`;
    try {
      let bytes = this.memory.get(key);
      if (!bytes) {
        let promise = this.pending.get(key);
        if (!promise) {
          promise = this.limitedCover(key, id);
          this.pending.set(key, promise);
        }
        try {
          bytes = await promise;
        } finally {
          this.pending.delete(key);
        }
      } else this.remember(key, bytes);
      return new Response(request.method === 'HEAD' ? null : new Uint8Array(bytes), {
        headers: {
          'Content-Type': imageMime(bytes)!,
          'Content-Length': String(bytes.length),
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'private, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch {
      return new Response('Cover unavailable.', { status: 502 });
    }
  }
}
