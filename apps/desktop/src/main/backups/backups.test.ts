// @vitest-environment node
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { backupFlags, parseBackupOptions } from '../../shared/backups';
import { summarizeBackup } from './summary';
import { BackupService } from './BackupService';

function integer(value: number): Buffer {
  const bytes: number[] = [];
  do {
    bytes.push((value & 127) | (value > 127 ? 128 : 0));
    value >>>= 7;
  } while (value);
  return Buffer.from(bytes);
}
function text(field: number, value: string | Buffer): Buffer {
  const bytes = Buffer.from(value);
  return Buffer.concat([integer(field * 8 + 2), integer(bytes.length), bytes]);
}
const fixture = gzipSync(
  Buffer.concat([
    text(
      1,
      Buffer.concat([
        text(3, 'Original fixture'),
        text(16, text(1, '/chapter')),
        text(104, text(1, '/chapter')),
      ]),
    ),
    text(2, text(1, 'My category')),
  ]),
);
const profiles: string[] = [];
afterEach(async () => {
  for (const profile of profiles.splice(0)) {
    if (
      dirname(resolve(profile)) !== resolve(tmpdir()) ||
      !basename(profile).startsWith('nihon-backup-')
    )
      throw new Error('Unsafe cleanup');
    await rm(profile, { recursive: true, force: true });
  }
});
describe('backup metadata and choices', () => {
  it('counts verified protobuf records without modifying the gzip input', () => {
    const original = Buffer.from(fixture);
    expect(summarizeBackup(fixture)).toMatchObject({
      manga: 1,
      chapters: 1,
      history: 1,
      categories: ['My category'],
    });
    expect(fixture).toEqual(original);
  });
  it('rejects corrupt, truncated and unrecognized files', () => {
    for (const bytes of [
      Buffer.from('wrong'),
      gzipSync(Buffer.from([10, 127, 1])),
      gzipSync(Buffer.from([34, 0])),
    ])
      expect(() => summarizeBackup(bytes)).toThrow(/corrupted/);
  });
  it('rejects dependent flags without manga and unknown or non-boolean options', () => {
    expect(parseBackupOptions(backupFlags)).toEqual(backupFlags);
    expect(() => parseBackupOptions({ ...backupFlags, includeManga: false })).toThrow(/require/);
    expect(() => parseBackupOptions({ ...backupFlags, includeHistory: 'yes' })).toThrow(/boolean/);
    expect(() => parseBackupOptions({ ...backupFlags, anything: true })).toThrow(/boolean/);
  });
  it('requires validation, saves a safety backup, and preserves a selected original during retention', async () => {
    const profile = await mkdtemp(join(tmpdir(), 'nihon-backup-'));
    profiles.push(profile);
    const safetyRoot = join(profile, 'safety-backups');
    await mkdir(safetyRoot);
    const original = join(safetyRoot, 'nihon-safety-2020-original.tachibk');
    await writeFile(original, fixture);
    for (let index = 0; index < 6; index++)
      await writeFile(join(safetyRoot, `nihon-safety-2021-${index}.tachibk`), fixture);
    const calls: string[] = [];
    const request = vi.fn<typeof fetch>(async (_input, init) => {
      const body = init?.body;
      if (!body) return new Response(fixture);
      const query =
        typeof body === 'string'
          ? (JSON.parse(body) as { query: string }).query
          : (JSON.parse(String((body as FormData).get('operations'))).query as string);
      calls.push(query.match(/(?:query|mutation) (\w+)/)?.[1] ?? '');
      if (query.includes('NihonValidateBackup'))
        return Response.json({
          data: {
            validateBackup: {
              missingSources: [{ id: '12', name: 'Missing fixture source' }],
              missingTrackers: [],
            },
          },
        });
      if (query.includes('NihonCreateBackup'))
        return Response.json({
          data: { createBackup: { url: '/api/graphql/files/backup/safety.tachibk' } },
        });
      return Response.json({
        data: {
          restoreBackup: {
            id: 'one',
            status: { state: 'SUCCESS', mangaProgress: 1, totalManga: 1 },
          },
        },
      });
    });
    const service = new BackupService(
      profile,
      () => 'http://127.0.0.1:5678/api/graphql',
      {
        chooseImport: async () => original,
        chooseExport: async () => join(profile, 'export.tachibk'),
      },
      request,
    );
    expect(() => service.restore('bad', backupFlags)).toThrow(/validate/);
    const validated = (await service.pickAndValidate())!;
    expect(validated.summary.manga).toBe(1);
    service.restore(validated.token, backupFlags);
    await service.flush();
    expect(calls).toEqual(['NihonValidateBackup', 'NihonCreateBackup', 'NihonRestoreBackup']);
    expect(service.getStatus()).toMatchObject({
      state: 'success',
      safetyBackup: expect.stringContaining('nihon-safety-'),
      report: { missingSources: ['Missing fixture source'] },
    });
    expect(await readFile(original)).toEqual(fixture);
    expect(await readdir(safetyRoot)).toHaveLength(6); // Five recent safety files plus the protected input.
    expect(() => service.restore(validated.token, backupFlags)).toThrow(/validate/);
  });
  it('never dispatches a restore if the safety export fails', async () => {
    const profile = await mkdtemp(join(tmpdir(), 'nihon-backup-'));
    profiles.push(profile);
    const original = join(profile, 'original.tachibk');
    await writeFile(original, fixture);
    const request = vi.fn<typeof fetch>(async (_input, init) =>
      init?.body instanceof FormData
        ? Response.json({ data: { validateBackup: { missingSources: [], missingTrackers: [] } } })
        : Response.json({ errors: [{ message: 'Disk full' }] }),
    );
    const service = new BackupService(
      profile,
      () => 'http://127.0.0.1:5678/api/graphql',
      { chooseImport: async () => original, chooseExport: async () => null },
      request,
    );
    const validated = (await service.pickAndValidate())!;
    service.restore(validated.token, backupFlags);
    await service.flush();
    expect(service.getStatus()).toMatchObject({ state: 'error', message: 'Disk full' });
    expect(request).toHaveBeenCalledTimes(2);
  });
});
