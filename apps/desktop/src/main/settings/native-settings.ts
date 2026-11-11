import { cp, lstat, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { isAbsolute, join, relative, resolve } from 'node:path';

export async function copyDataToEmptyDirectory(source: string, destination: string): Promise<void> {
  const from = resolve(source),
    to = resolve(destination),
    relation = relative(from, to);
  if (
    !isAbsolute(destination) ||
    !relation ||
    (!relation.startsWith('..') && !isAbsolute(relation))
  )
    throw new Error('Choose a location outside the current data folder.');
  await mkdir(to, { recursive: true });
  const target = await lstat(to);
  if (!target.isDirectory() || target.isSymbolicLink() || (await readdir(to)).length)
    throw new Error('Choose an empty Nihon-data folder. Existing files will not be overwritten.');
  // Validate the whole tree before copying; never follow a user-created link into unrelated data.
  const pending = [from];
  while (pending.length) {
    const directory = pending.pop()!;
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = join(directory, entry.name),
        info = await lstat(file);
      if (info.isSymbolicLink() || (!info.isDirectory() && !info.isFile()))
        throw new Error('Data migration cannot copy linked or special files.');
      if (info.isDirectory()) pending.push(file);
    }
  }
  for (const entry of await readdir(from))
    await cp(join(from, entry), join(to, entry), {
      recursive: true,
      force: false,
      errorOnExist: true,
      filter: async (path) => {
        const info = await lstat(path);
        if (info.isSymbolicLink()) throw new Error('Data changed to a linked file while copying.');
        return true;
      },
    });
}
export async function atomicSettingsFile(
  root: string,
  name: string,
  value: unknown,
): Promise<void> {
  const path = join(root, name);
  await mkdir(root, { recursive: true });
  try {
    const info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1)
      throw new Error('Invalid settings file.');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const temporary = join(root, `settings-${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, JSON.stringify(value), { flag: 'wx', mode: 0o600 });
    await rename(temporary, path);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}
export interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
  maximized: boolean;
}
export async function readWindowState(root: string): Promise<WindowState> {
  const defaults = { width: 1440, height: 960, maximized: false };
  try {
    const path = join(root, 'window-state.json'),
      info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink() || info.size > 4096) return defaults;
    const value = JSON.parse(await readFile(path, 'utf8')) as Partial<WindowState>;
    return {
      ...(Number.isFinite(value.x) && Number.isFinite(value.y)
        ? { x: Math.round(value.x!), y: Math.round(value.y!) }
        : {}),
      width:
        typeof value.width === 'number' && Number.isFinite(value.width)
          ? Math.max(1024, Math.min(7680, value.width))
          : 1440,
      height:
        typeof value.height === 'number' && Number.isFinite(value.height)
          ? Math.max(720, Math.min(4320, value.height))
          : 960,
      maximized: value.maximized === true,
    };
  } catch {
    return defaults;
  }
}
export function redactDiagnostics(text: string, userData: string): string {
  return text
    .split(userData)
    .join('<userData>')
    .replace(/\b(authorization|cookie|set-cookie)\s*[:=]\s*[^\r\n]*/gi, '$1: <redacted>')
    .replace(
      /(password|(?:access[_-]?)?token|secret)([\s"':=]+)("[^"]*"|[^\s,;]+)/gi,
      '$1$2<redacted>',
    )
    .slice(-4 * 1024 * 1024);
}
