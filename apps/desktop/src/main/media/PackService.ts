import { createReadStream } from 'node:fs';
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rename,
  stat,
  writeFile,
} from 'node:fs/promises';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { packManifestSchema } from '@nihon/audio';
import type { AnalysisCache, AudioAnalysis, PackManifest } from '@nihon/audio';
import type { LoadedPack, PackFileInfo, PackSummary } from '../../shared/packs';

const AUDIO = new Set(['.mp3', '.ogg', '.wav', '.flac', '.m4a']);
const WALL = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm']);
const MIMES: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.m4a': 'audio/mp4',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export function safeRelativePath(value: string): boolean {
  return (
    value.length > 0 &&
    value.length < 1024 &&
    !isAbsolute(value) &&
    !value.includes('\\') &&
    !value.includes(':') &&
    !value.includes('\0') &&
    !value.split('/').some((part) => !part || part === '.' || part === '..')
  );
}

export function isWithin(root: string, target: string): boolean {
  const inside = relative(resolve(root), resolve(target));
  return inside !== '' && inside !== '..' && !inside.startsWith(`..${sep}`) && !isAbsolute(inside);
}

export function mediaUrl(id: string, path: string): string {
  return `nihon-pack://local/${encodeURIComponent(id)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function readJson(path: string): Promise<unknown> {
  const info = await lstat(path);
  if (!info.isFile() || info.isSymbolicLink() || info.nlink > 1)
    throw new Error('Pack JSON files cannot be symbolic or hard links.');
  if (info.size > 1_048_576) throw new Error('A pack JSON file exceeds the 1 MiB limit.');
  return JSON.parse(await readFile(path, 'utf8')) as unknown;
}

interface CachedAnalysis {
  version: 1;
  files: Record<string, { bytes: number; modifiedMs: number; analysis: AudioAnalysis }>;
}

function isAnalysis(value: unknown): value is AudioAnalysis {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    record.version === 1 &&
    ['rms', 'peak', 'gain', 'offsetSeconds', 'duration'].every(
      (key) => typeof record[key] === 'number' && Number.isFinite(record[key]) && record[key] >= 0,
    ) &&
    Number(record.gain) <= 10
  );
}

/** Privileged pack I/O. Every runtime path is constrained to this userData packs root. */
export class PackService {
  readonly root: string;
  readonly #writes = new Map<string, Promise<void>>();

  constructor(userDataDir: string) {
    this.root = resolve(userDataDir, 'packs');
  }

  async #ensureRoot(): Promise<void> {
    try {
      if ((await lstat(this.root)).isSymbolicLink())
        throw new Error('The packs folder cannot be a symbolic link or junction.');
    } catch (error: unknown) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
    }
    await mkdir(this.root, { recursive: true });
    if ((await lstat(this.root)).isSymbolicLink())
      throw new Error('The packs folder cannot be a symbolic link or junction.');
  }

  async #packDirectory(id: string): Promise<string> {
    if (!/^[\p{L}\p{N} _.-]{1,80}$/u.test(id) || id === '.' || id === '..' || id === 'default') {
      throw new Error('Invalid pack identifier.');
    }
    await this.#ensureRoot();
    const directory = resolve(this.root, id);
    if (!isWithin(this.root, directory) || (await lstat(directory)).isSymbolicLink())
      throw new Error('Pack links outside the packs folder are not allowed.');
    const canonical = await realpath(directory);
    if (!isWithin(await realpath(this.root), canonical))
      throw new Error('This pack is outside Nihon’s private packs folder.');
    return canonical;
  }

  async list(): Promise<PackSummary[]> {
    await this.#ensureRoot();
    const packs: PackSummary[] = [{ id: 'default', name: 'Nihon Original', valid: true }];
    for (const entry of (await readdir(this.root, { withFileTypes: true })).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      if (!entry.isDirectory() || entry.isSymbolicLink() || entry.name.startsWith('.')) continue;
      try {
        const loaded = await this.load(entry.name);
        packs.push({ id: entry.name, name: loaded.manifest.name, valid: true });
      } catch (error: unknown) {
        packs.push({ id: entry.name, name: entry.name, valid: false, error: describe(error) });
      }
    }
    return packs;
  }

  async #inventory(id: string, directory: string, manifest: PackManifest): Promise<PackFileInfo[]> {
    const files: PackFileInfo[] = [];
    const declared = new Map(manifest.files?.map((file) => [file.path, file]) ?? []);
    const walk = async (folder: string, prefix: string, depth: number): Promise<void> => {
      if (depth > 8) throw new Error('A pack exceeds the supported folder depth (8).');
      const canonical = await realpath(folder);
      if (canonical !== directory && !isWithin(directory, canonical)) return;
      for (const entry of (await readdir(folder, { withFileTypes: true })).sort((a, b) =>
        a.name.localeCompare(b.name),
      )) {
        if (entry.isSymbolicLink() || entry.name.startsWith('.')) continue;
        const path = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (!safeRelativePath(path)) continue;
        if (entry.isDirectory()) {
          await walk(join(folder, entry.name), path, depth + 1);
          continue;
        }
        if (!entry.isFile()) continue;
        const extension = extname(path).toLowerCase();
        if (!AUDIO.has(extension) && !WALL.has(extension)) continue;
        const info = await stat(join(folder, entry.name));
        if (info.nlink > 1) continue;
        const metadata = declared.get(path);
        files.push({
          path,
          kind: WALL.has(extension)
            ? 'wall'
            : path.toLowerCase().startsWith('music/')
              ? 'music'
              : metadata?.kind === 'music'
                ? 'music'
                : 'sfx',
          bytes: info.size,
          modifiedMs: info.mtimeMs,
          url: mediaUrl(id, path),
          ...(metadata?.duration !== undefined ? { duration: metadata.duration } : {}),
        });
        if (files.length > 2000)
          throw new Error('A pack may contain at most 2000 supported media files.');
      }
    };
    await walk(directory, '', 0);
    return files;
  }

  #referencedFiles(manifest: PackManifest): string[] {
    return [
      ...Object.values(manifest.sfx),
      ...Object.values(manifest.music).flat(),
      ...Object.values(manifest.wallpapers),
    ].filter((path): path is string => typeof path === 'string');
  }

  async load(id: string): Promise<LoadedPack> {
    if (id === 'default')
      return {
        id,
        manifest: packManifestSchema.parse({
          schemaVersion: 1,
          name: 'Nihon Original',
          music: {},
          sfx: {},
          wallpapers: {},
        }),
        files: [],
        analysis: {},
        warnings: [],
      };
    const directory = await this.#packDirectory(id);
    const parsed = packManifestSchema.safeParse(await readJson(join(directory, 'manifest.json')));
    if (!parsed.success)
      throw new Error(
        `Invalid manifest: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`,
      );
    const manifest = parsed.data;
    const files = await this.#inventory(id, directory, manifest);
    const known = new Set(files.map((file) => file.path));
    const warnings = this.#referencedFiles(manifest)
      .filter((path) => !known.has(path))
      .map((path) => `Missing or unsupported media: ${path}`);
    const analysis: AnalysisCache = {};
    try {
      const saved = (await readJson(join(directory, '.analysis.json'))) as CachedAnalysis;
      if (saved.version === 1 && saved.files && typeof saved.files === 'object') {
        for (const file of files) {
          const cached = saved.files[file.path];
          if (
            cached &&
            cached.bytes === file.bytes &&
            cached.modifiedMs === file.modifiedMs &&
            isAnalysis(cached.analysis)
          )
            analysis[file.path] = cached.analysis;
        }
      }
    } catch {
      /* Optional cache; fresh analysis never changes the media files. */
    }
    return { id, manifest, files, warnings, analysis };
  }

  async #atomicJson(directory: string, name: string, value: unknown): Promise<void> {
    const key = join(directory, name);
    const prior = this.#writes.get(key) ?? Promise.resolve();
    const pending = prior
      .catch(() => undefined)
      .then(async () => {
        const temporary = join(directory, `.${name}.${randomUUID()}.tmp`);
        try {
          await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, {
            mode: 0o600,
            flag: 'wx',
          });
          await rename(temporary, key);
        } finally {
          await unlink(temporary).catch(() => undefined);
        }
      });
    this.#writes.set(key, pending);
    try {
      await pending;
    } finally {
      if (this.#writes.get(key) === pending) this.#writes.delete(key);
    }
  }

  async saveManifest(id: string, value: unknown): Promise<LoadedPack> {
    const directory = await this.#packDirectory(id);
    const manifest = packManifestSchema.parse(value);
    const files = await this.#inventory(id, directory, manifest);
    const known = new Map(files.map((file) => [file.path, file]));
    for (const path of this.#referencedFiles(manifest)) {
      if (!safeRelativePath(path) || !known.has(path))
        throw new Error(`Cannot assign missing or unsupported file: ${path}`);
    }
    for (const path of Object.values(manifest.sfx))
      if (path && !AUDIO.has(extname(path).toLowerCase()))
        throw new Error('SFX assignments must reference audio files.');
    for (const path of Object.values(manifest.music).flat())
      if (!AUDIO.has(extname(path).toLowerCase()))
        throw new Error('Music assignments must reference audio files.');
    for (const path of Object.values(manifest.wallpapers))
      if (path && !WALL.has(extname(path).toLowerCase()))
        throw new Error('Wallpaper assignments must reference image or video files.');
    await this.#atomicJson(directory, 'manifest.json', manifest);
    return this.load(id);
  }

  async saveAnalysis(id: string, value: unknown): Promise<void> {
    if (id === 'default') return;
    const directory = await this.#packDirectory(id);
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      JSON.stringify(value).length > 1_048_576
    )
      throw new Error('Invalid audio analysis cache.');
    const loaded = await this.load(id);
    const saved: CachedAnalysis = { version: 1, files: {} };
    for (const file of loaded.files) {
      const analysis = (value as Record<string, unknown>)[file.path];
      if (isAnalysis(analysis))
        saved.files[file.path] = { bytes: file.bytes, modifiedMs: file.modifiedMs, analysis };
    }
    await this.#atomicJson(directory, '.analysis.json', saved);
  }

  async mediaResponse(request: Request): Promise<Response> {
    try {
      const url = new URL(request.url);
      if (
        url.hostname !== 'local' ||
        url.search ||
        url.hash ||
        !['GET', 'HEAD', 'OPTIONS'].includes(request.method)
      )
        return new Response(null, { status: 403 });
      if (request.method === 'OPTIONS')
        return new Response(null, {
          status: 204,
          headers: {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': 'Range',
            'access-control-allow-methods': 'GET, HEAD, OPTIONS',
          },
        });
      const pieces = url.pathname.slice(1).split('/').map(decodeURIComponent);
      const id = pieces.shift();
      const path = pieces.join('/');
      if (
        !id ||
        !safeRelativePath(path) ||
        (!AUDIO.has(extname(path).toLowerCase()) && !WALL.has(extname(path).toLowerCase()))
      )
        return new Response(null, { status: 403 });
      const directory = await this.#packDirectory(id);
      const file = await realpath(resolve(directory, ...pieces));
      if (!isWithin(directory, file)) return new Response(null, { status: 403 });
      const details = await stat(file);
      if (!details.isFile() || details.nlink > 1) return new Response(null, { status: 404 });
      const headers = new Headers({
        'content-type': MIMES[extname(file).toLowerCase()] ?? 'application/octet-stream',
        'access-control-allow-origin': '*',
        'accept-ranges': 'bytes',
        'cache-control': 'no-cache',
      });
      let start = 0;
      let end = details.size - 1;
      let status = 200;
      const range = request.headers.get('range');
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416 });
        if (!match[1]) start = Math.max(0, details.size - Number(match[2]));
        else {
          start = Number(match[1]);
          if (match[2]) end = Math.min(end, Number(match[2]));
        }
        if (
          start > end ||
          start >= details.size ||
          !Number.isSafeInteger(start) ||
          !Number.isSafeInteger(end)
        )
          return new Response(null, {
            status: 416,
            headers: { 'content-range': `bytes */${details.size}` },
          });
        status = 206;
        headers.set('content-range', `bytes ${start}-${end}/${details.size}`);
      }
      headers.set('content-length', String(Math.max(0, end - start + 1)));
      if (request.method === 'HEAD' || details.size === 0)
        return new Response(null, { status, headers });
      return new Response(
        Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>,
        { status, headers },
      );
    } catch {
      return new Response(null, { status: 404 });
    }
  }
}
