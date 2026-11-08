// @vitest-environment node
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  classifyDuration,
  classifyFilename,
  classifyMusicContext,
  importPack,
  inspectFolder,
} from './index.ts';
import { KHS_FIXTURE_FILENAMES, sineWaveWav, writeKhsFixtures } from './test-fixtures.ts';
import { validateManifest } from '../manifest.ts';

const profiles: string[] = [];
async function temporary(): Promise<string> {
  const path = await mkdtemp(join(tmpdir(), 'nihon-importer-'));
  profiles.push(path);
  return path;
}

afterEach(async () => {
  for (const path of profiles.splice(0)) {
    const target = resolve(path);
    if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('nihon-importer-')) {
      throw new Error('Refusing to delete a directory outside the importer test profiles.');
    }
    await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

describe('filename and duration classification', () => {
  it('applies Error Select first and tolerates paths, case, underscores and the odd item filename', () => {
    expect(classifyFilename('C:\\Personal Audio\\Voicy_ERROR_SELECT.MP3')).toEqual(['error']);
    expect(classifyFilename('Voicy_Select.mp3')).toEqual(['confirm', 'menuOpen']);
    expect(classifyFilename('Voicy_ Item Get.mp3')).toEqual([
      'addToLibrary',
      'success',
      'updatesFound',
    ]);
    expect(classifyFilename('SAVE LOAD.wav')).toEqual(['downloadComplete', 'chapterComplete']);
    expect(classifyFilename('save_load.wav')).toEqual(['downloadComplete', 'chapterComplete']);
    expect(classifyFilename('CursorMove.wav')).toEqual(['cursorMove', 'tabSwitch']);
    expect(classifyMusicContext('C:\\music\\MENU.FLAC')).toBe('mainMenu');
  });

  it('uses separate short/long thresholds and leaves ambiguous recordings for manual mapping', () => {
    expect(classifyDuration(0.3)).toBe('sfx');
    expect(classifyDuration(2.99)).toBe('sfx');
    expect(classifyDuration(3)).toBe('unknown');
    expect(classifyDuration(30)).toBe('unknown');
    expect(classifyDuration(30.01)).toBe('music');
    expect(classifyDuration(undefined)).toBe('unknown');
    expect(classifyDuration(Number.NaN)).toBe('unknown');
  });
});

describe('personal pack import', () => {
  it('generates the exact six-file KHS preset without modifying or moving source media', async () => {
    const directory = await temporary();
    const source = join(directory, 'Input KHS');
    await writeKhsFixtures(source);
    const before = new Map(
      await Promise.all(
        KHS_FIXTURE_FILENAMES.map(
          async (name) =>
            [
              name,
              createHash('sha256')
                .update(await readFile(join(source, name)))
                .digest('hex'),
            ] as const,
        ),
      ),
    );
    const report = await importPack({
      sourceDir: source,
      packsDir: join(directory, 'packs'),
      name: 'KHS',
    });
    const manifest = validateManifest(
      JSON.parse(await readFile(join(report.packDir, 'manifest.json'), 'utf8')) as unknown,
    );
    expect(manifest.sfx).toEqual({
      cursorMove: 'sfx/Voicy_Cursor Move.mp3',
      tabSwitch: 'sfx/Voicy_Cursor Move.mp3',
      confirm: 'sfx/Voicy_Select.mp3',
      menuOpen: 'sfx/Voicy_Select.mp3',
      cancel: 'sfx/Voicy_Cancel.mp3',
      menuClose: 'sfx/Voicy_Cancel.mp3',
      error: 'sfx/Voicy_Error Select.mp3',
      addToLibrary: 'sfx/Voicy_ Item Get.mp3',
      success: 'sfx/Voicy_ Item Get.mp3',
      updatesFound: 'sfx/Voicy_ Item Get.mp3',
      downloadComplete: 'sfx/Voicy_Save_Load.mp3',
      chapterComplete: 'sfx/Voicy_Save_Load.mp3',
    });
    expect(manifest.sfx.pageTurn).toBeUndefined();
    expect(manifest.music).toEqual({});
    expect(manifest.wallpapers).toEqual({});
    expect(report.unmapped).toEqual([]);
    expect(report.conflicts).toEqual([]);
    expect(report.copied).toHaveLength(6);
    expect(manifest.files).toHaveLength(6);
    expect(manifest.files?.every((file) => file.duration === 0.12)).toBe(true);
    expect((await readdir(source)).sort()).toEqual([...KHS_FIXTURE_FILENAMES].sort());
    for (const [name, digest] of before)
      expect(
        createHash('sha256')
          .update(await readFile(join(source, name)))
          .digest('hex'),
      ).toBe(digest);
  });

  it('discovers later music/wall files and preserves every existing SFX assignment, including removals', async () => {
    const directory = await temporary();
    const source = join(directory, 'source');
    const packsDir = join(directory, 'packs');
    await writeKhsFixtures(source);
    const first = await importPack({ sourceDir: source, packsDir, name: 'KHS' });
    const changed = first.manifest;
    changed.sfx.confirm = changed.sfx.cancel!;
    delete changed.sfx.menuOpen;
    await writeFile(join(first.packDir, 'manifest.json'), JSON.stringify(changed));
    await mkdir(join(source, 'music'));
    await mkdir(join(source, 'wall'));
    await writeFile(join(source, 'music', 'menu.wav'), sineWaveWav());
    await writeFile(join(source, 'music', 'reader.wav'), sineWaveWav());
    await writeFile(
      join(source, 'wall', 'reader.png'),
      Buffer.from('original test image placeholder'),
    );
    const second = await importPack({ sourceDir: source, packsDir, name: 'KHS' });
    expect(second.manifest.sfx).toEqual(changed.sfx);
    expect(second.manifest.music).toEqual({
      mainMenu: ['music/menu.wav'],
      reader: ['music/reader.wav'],
    });
    expect(second.manifest.wallpapers).toEqual({ reader: 'wall/reader.png' });
    expect(second.manifest.files).toHaveLength(9);
  });

  it('preserves duplicate basenames in subfolders, reports conflicts and skips unsupported files', async () => {
    const directory = await temporary();
    const source = join(directory, 'source');
    await mkdir(join(source, 'a'), { recursive: true });
    await mkdir(join(source, 'b'));
    await writeFile(join(source, 'a', 'Select.wav'), sineWaveWav());
    await writeFile(join(source, 'b', 'Select.wav'), sineWaveWav(0.2));
    await writeFile(join(source, 'notes.txt'), 'Unmapped test note');
    const report = await importPack({
      sourceDir: source,
      packsDir: join(directory, 'packs'),
      name: 'Test',
    });
    expect(report.copied).toEqual(['sfx/a/Select.wav', 'sfx/b/Select.wav']);
    expect(
      report.conflicts.find((conflict) => conflict.assignment === 'sfx.confirm')?.candidates,
    ).toHaveLength(2);
    expect(report.unmapped).toEqual(['b/Select.wav', 'notes.txt']);
    expect(
      report.warnings.some((warning) => warning.includes('Unsupported file skipped: notes.txt')),
    ).toBe(true);
  });

  it('supports a read-only preview and refuses overlapping source/destination folders', async () => {
    const directory = await temporary();
    const source = join(directory, 'source');
    await writeKhsFixtures(source);
    const report = await importPack({
      sourceDir: source,
      packsDir: join(directory, 'packs'),
      name: 'KHS',
      dryRun: true,
    });
    expect(report.copied).toEqual([]);
    await expect(readFile(join(report.packDir, 'manifest.json'))).rejects.toThrow();
    await expect(importPack({ sourceDir: source, packsDir: source, name: 'KHS' })).rejects.toThrow(
      'separate',
    );
  });

  it('uses media duration rather than a generic library keyword for long music', async () => {
    const directory = await temporary();
    await writeFile(join(directory, 'library.wav'), sineWaveWav(31));
    const scan = await inspectFolder(directory);
    expect(scan.files[0]?.kind).toBe('music');
    expect(scan.files[0]?.musicContext).toBe('library');
  });
});
