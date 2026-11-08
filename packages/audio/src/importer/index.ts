import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import {
  copyFile,
  lstat,
  mkdir,
  open,
  readFile,
  readdir,
  realpath,
  rename,
  stat,
  writeFile,
} from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseFile, parseStream } from 'music-metadata';
import { validateManifest } from '../manifest.ts';
import type { PackFile, PackManifest } from '../manifest.ts';
import {
  AUDIO_EXTENSIONS,
  WALLPAPER_EXTENSIONS,
  classifyDuration,
  classifyFilename,
  classifyMusicContext,
  classifyWallpaperSlot,
} from './classifier.ts';
import type { ImportEvent, ImportMusicContext, ImportWallpaperSlot } from './classifier.ts';

export * from './classifier.ts';

export interface ScannedMedia {
  sourcePath: string;
  relativePath: string;
  bytes: number;
  extension: string;
  kind: PackFile['kind'];
  duration?: number;
  events: ImportEvent[];
  musicContext?: ImportMusicContext;
  wallpaperSlot?: ImportWallpaperSlot;
}

export interface ImportReport {
  packDir: string;
  manifest: PackManifest;
  mapped: Array<{ source: string; path: string; assignments: string[] }>;
  unmapped: string[];
  conflicts: Array<{ assignment: string; candidates: string[] }>;
  warnings: string[];
  copied: string[];
  dryRun: boolean;
}

export interface ImportOptions {
  sourceDir: string;
  packsDir: string;
  name: string;
  dryRun?: boolean;
}

function within(root: string, candidate: string): boolean {
  const path = relative(root, candidate);
  return path === '' || (!isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`));
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

async function readDuration(sourcePath: string, bytes: number): Promise<number | undefined> {
  const options = { duration: true, skipCovers: true };
  const metadata = await parseFile(sourcePath, options);
  if (metadata.format.duration !== undefined) return metadata.format.duration;
  // Some personal files have a misleading extension. Sniff a WAV header without changing the file.
  const handle = await open(sourcePath, 'r');
  const header = Buffer.alloc(12);
  try {
    await handle.read(header, 0, header.length, 0);
  } finally {
    await handle.close();
  }
  if (header.toString('ascii', 0, 4) !== 'RIFF' || header.toString('ascii', 8, 12) !== 'WAVE')
    return undefined;
  const stream = createReadStream(sourcePath);
  try {
    return (await parseStream(stream, { mimeType: 'audio/wav', size: bytes }, options)).format
      .duration;
  } finally {
    stream.destroy();
  }
}

/** Read-only scan. Symbolic links/junctions cannot escape the selected input folder. */
export async function inspectFolder(sourceDir: string): Promise<{
  files: ScannedMedia[];
  unmapped: string[];
  warnings: string[];
}> {
  const root = await realpath(resolve(sourceDir));
  const files: ScannedMedia[] = [];
  const unmapped: string[] = [];
  const warnings: string[] = [];
  async function visit(directory: string): Promise<void> {
    for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const sourcePath = join(directory, entry.name);
      const relativePath = relative(root, sourcePath).split(sep).join('/');
      if (entry.isSymbolicLink()) {
        warnings.push(`Skipped symbolic link: ${relativePath}`);
        unmapped.push(relativePath);
        continue;
      }
      const canonical = await realpath(sourcePath);
      if (!within(root, canonical)) {
        warnings.push(`Skipped a path outside the selected folder: ${relativePath}`);
        unmapped.push(relativePath);
        continue;
      }
      if (entry.isDirectory()) {
        await visit(sourcePath);
        continue;
      }
      if (!entry.isFile()) continue;
      const extension = extname(entry.name).toLowerCase();
      const audio = AUDIO_EXTENSIONS.has(extension);
      const wallpaper = WALLPAPER_EXTENSIONS.has(extension);
      if (!audio && !wallpaper) {
        warnings.push(`Unsupported file skipped: ${relativePath}`);
        unmapped.push(relativePath);
        continue;
      }
      const details = await stat(sourcePath);
      let duration: number | undefined;
      if (audio || extension === '.mp4' || extension === '.webm') {
        try {
          const value = await readDuration(sourcePath, details.size);
          if (value !== undefined && Number.isFinite(value) && value >= 0) duration = value;
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          warnings.push(`Could not read media duration for ${relativePath}: ${message}`);
          if (audio) {
            unmapped.push(relativePath);
            continue;
          }
        }
      }
      const events = audio ? classifyFilename(relativePath) : [];
      const musicContext = audio ? classifyMusicContext(relativePath) : undefined;
      const inMusicFolder = relativePath
        .split('/')
        .slice(0, -1)
        .some((part) => part.toLowerCase() === 'music');
      const kind: PackFile['kind'] = wallpaper
        ? 'wall'
        : inMusicFolder ||
            classifyDuration(duration) === 'music' ||
            (musicContext && events.length === 0)
          ? 'music'
          : events.length
            ? 'sfx'
            : 'sfx';
      if (
        audio &&
        !inMusicFolder &&
        events.length === 0 &&
        !musicContext &&
        classifyDuration(duration) === 'unknown'
      ) {
        warnings.push(`Ambiguous duration; retained for manual mapping: ${relativePath}`);
      }
      files.push({
        sourcePath,
        relativePath,
        bytes: details.size,
        extension,
        kind,
        ...(duration !== undefined ? { duration } : {}),
        events: kind === 'sfx' ? events : [],
        ...(kind === 'music' && musicContext ? { musicContext } : {}),
        ...(kind === 'wall' ? { wallpaperSlot: classifyWallpaperSlot(relativePath) } : {}),
      });
    }
  }
  await visit(root);
  files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  return { files, unmapped, warnings };
}

function outputPath(file: ScannedMedia, used: Set<string>): string {
  const segments = file.relativePath.split('/');
  if (['music', 'sfx', 'wall'].includes(segments[0]?.toLowerCase() ?? '')) segments.shift();
  const clean = segments.map(
    (part) =>
      Array.from(part, (character) => (character.charCodeAt(0) < 32 ? '-' : character))
        .join('')
        .replace(/[<>:"\\|?*]/g, '-')
        .replace(/[. ]+$/, '') || 'file',
  );
  let path = `${file.kind}/${clean.join('/')}`;
  if (used.has(path.toLowerCase())) {
    const extension = extname(path);
    const stem = path.slice(0, -extension.length);
    const hash = createHash('sha256').update(file.relativePath).digest('hex').slice(0, 12);
    path = `${stem}-${hash}${extension}`;
  }
  used.add(path.toLowerCase());
  return path;
}

async function existingManifest(packDir: string): Promise<PackManifest | undefined> {
  try {
    return validateManifest(
      JSON.parse(await readFile(join(packDir, 'manifest.json'), 'utf8')) as unknown,
    );
  } catch (error: unknown) {
    if (isMissing(error)) return undefined;
    throw new Error(
      'The existing manifest is invalid. Fix it before importing so its assignments are not overwritten.',
      { cause: error },
    );
  }
}

async function prospectiveRealPath(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error: unknown) {
    if (!isMissing(error)) throw error;
    const parent = dirname(path);
    if (parent === path) throw error;
    return join(await prospectiveRealPath(parent), basename(path));
  }
}

async function prepareCopyTarget(
  packDir: string,
  destinationRoot: string,
  path: string,
): Promise<string> {
  const segments = path.split('/');
  const filename = segments.pop();
  if (!filename) throw new Error('A media file has no destination name.');
  let parent = packDir;
  for (const segment of segments) {
    const directory = join(parent, segment);
    let entry;
    try {
      entry = await lstat(directory);
    } catch (error: unknown) {
      if (!isMissing(error)) throw error;
    }
    if (entry?.isSymbolicLink()) throw new Error('A destination symbolic link was rejected.');
    if (entry && !entry.isDirectory())
      throw new Error('A destination directory is occupied by a file.');
    if (!entry) await mkdir(directory);
    parent = await realpath(directory);
    if (!within(destinationRoot, parent))
      throw new Error('A destination path escapes the private pack.');
  }
  const target = join(parent, filename);
  const entry = await lstat(target).catch((error: unknown) => {
    if (!isMissing(error)) throw error;
    return undefined;
  });
  if (entry && (entry.isSymbolicLink() || !entry.isFile() || entry.nlink > 1)) {
    throw new Error('A linked or non-file destination was rejected to protect original media.');
  }
  return target;
}

function assignmentCandidates(
  files: Array<{ file: ScannedMedia; path: string }>,
): Map<string, string[]> {
  const candidates = new Map<string, string[]>();
  for (const { file, path } of files) {
    const keys =
      file.kind === 'sfx'
        ? file.events.map((event) => `sfx.${event}`)
        : file.kind === 'music' && file.musicContext
          ? [`music.${file.musicContext}`]
          : file.kind === 'wall' && file.wallpaperSlot
            ? [`wallpapers.${file.wallpaperSlot}`]
            : [];
    for (const key of keys) candidates.set(key, [...(candidates.get(key) ?? []), path]);
  }
  return candidates;
}

function currentAssignments(manifest: PackManifest, path: string): string[] {
  return [
    ...Object.entries(manifest.sfx)
      .filter(([, value]) => value === path)
      .map(([event]) => `sfx.${event}`),
    ...Object.entries(manifest.music)
      .filter(([, values]) => values?.includes(path))
      .map(([context]) => `music.${context}`),
    ...Object.entries(manifest.wallpapers)
      .filter(([, value]) => value === path)
      .map(([slot]) => `wallpapers.${slot}`),
  ];
}

/** Copies personal media only into a private pack. Existing SFX assignments are never reset. */
export async function importPack(options: ImportOptions): Promise<ImportReport> {
  const name = options.name.trim();
  if (!/^[a-z0-9][a-z0-9 _-]{0,79}$/i.test(name)) {
    throw new Error('Choose a pack name of 1–80 letters, numbers, spaces, underscores or hyphens.');
  }
  const sourceDir = await realpath(resolve(options.sourceDir));
  const packsDir = resolve(options.packsDir);
  const packDir = join(packsDir, name);
  const canonicalPackDir = await prospectiveRealPath(packDir);
  if (within(sourceDir, canonicalPackDir) || within(canonicalPackDir, sourceDir)) {
    throw new Error(
      'The source and destination pack folders must be separate. Source media will never be changed.',
    );
  }
  const scan = await inspectFolder(sourceDir);
  const previous = await existingManifest(packDir);
  const used = new Set<string>();
  const imported = scan.files.map((file) => ({ file, path: outputPath(file, used) }));
  const manifest = validateManifest(
    previous
      ? structuredClone(previous)
      : {
          schemaVersion: 1,
          name,
          music: {},
          sfx: {},
          wallpapers: {},
          files: [],
        },
  );
  manifest.name = name;
  const candidates = assignmentCandidates(imported);
  for (const { file, path } of imported) {
    if (file.kind === 'sfx' && !previous) {
      for (const event of file.events) manifest.sfx[event] ??= path;
    } else if (file.kind === 'music' && file.musicContext) {
      const tracks = manifest.music[file.musicContext] ?? [];
      manifest.music[file.musicContext] = [...new Set([...tracks, path])];
    } else if (file.kind === 'wall' && file.wallpaperSlot) {
      manifest.wallpapers[file.wallpaperSlot] ??= path;
    }
  }
  const inventory = new Map((manifest.files ?? []).map((file) => [file.path, file]));
  for (const { file, path } of imported) {
    inventory.set(path, {
      path,
      kind: file.kind,
      bytes: file.bytes,
      ...(file.duration !== undefined ? { duration: file.duration } : {}),
    });
  }
  manifest.files = [...inventory.values()].sort((a, b) => a.path.localeCompare(b.path));
  const validated = validateManifest(manifest);
  const mapped: ImportReport['mapped'] = [];
  const unmapped = [...scan.unmapped];
  for (const { file, path } of imported) {
    const assignments = currentAssignments(validated, path);
    if (assignments.length) mapped.push({ source: file.relativePath, path, assignments });
    else unmapped.push(file.relativePath);
  }
  const warnings = [...scan.warnings];
  if (previous)
    warnings.push(
      'Existing SFX assignments were preserved. Use Sound Mapper to change them or assign newly added SFX.',
    );
  const conflicts = [...candidates]
    .filter(([assignment, paths]) => !assignment.startsWith('music.') && paths.length > 1)
    .map(([assignment, paths]) => ({ assignment, candidates: paths }));
  if (!options.dryRun) {
    await mkdir(packDir, { recursive: true });
    // Resolve the created directory before copying; reject junctions that redirect it to source media.
    const destination = await realpath(packDir);
    if (within(sourceDir, destination) || within(destination, sourceDir)) {
      throw new Error(
        'The destination resolves into the source folder; no personal media was overwritten.',
      );
    }
    for (const { file, path } of imported) {
      const target = await prepareCopyTarget(packDir, destination, path);
      await copyFile(file.sourcePath, target);
    }
    const temporary = join(packDir, 'manifest.json.tmp');
    await writeFile(temporary, `${JSON.stringify(validated, null, 2)}\n`, 'utf8');
    await rename(temporary, join(packDir, 'manifest.json'));
  }
  return {
    packDir,
    manifest: validated,
    mapped,
    unmapped: [...new Set(unmapped)].sort(),
    conflicts,
    warnings,
    copied: options.dryRun ? [] : imported.map(({ path }) => path),
    dryRun: Boolean(options.dryRun),
  };
}

export function formatImportReport(report: ImportReport): string {
  const lines = [
    `${report.dryRun ? 'Import preview' : 'Imported pack'}: ${report.manifest.name}`,
    `Pack folder: ${report.packDir}`,
    'Mapped files:',
  ];
  lines.push(
    ...(report.mapped.length
      ? report.mapped.map((entry) => `  ${entry.source} -> ${entry.assignments.join(', ')}`)
      : ['  (none)']),
  );
  lines.push(
    'Unmapped files:',
    ...(report.unmapped.length ? report.unmapped.map((entry) => `  ${entry}`) : ['  (none)']),
  );
  lines.push(
    'Conflicts:',
    ...(report.conflicts.length
      ? report.conflicts.map((entry) => `  ${entry.assignment}: ${entry.candidates.join(', ')}`)
      : ['  (none)']),
  );
  lines.push(
    'Warnings:',
    ...(report.warnings.length ? report.warnings.map((entry) => `  ${entry}`) : ['  (none)']),
  );
  return lines.join('\n');
}
