import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { BackupApi } from '@nihon/api-client';
import type { BackupTask, ValidatedBackup } from '../../shared/backups';
import { backupFlags, parseBackupOptions } from '../../shared/backups';
import { MAX_BACKUP_BYTES, summarizeBackup } from './summary';

interface NativeFiles {
  chooseImport(): Promise<string | null>;
  chooseExport(): Promise<string | null>;
}
export class BackupService {
  private task: BackupTask = { state: 'idle', message: '' };
  private selected: {
    value: ValidatedBackup;
    bytes: Buffer;
    expires: number;
    originalPath: string;
  } | null = null;
  private selectionTimer: ReturnType<typeof setTimeout> | undefined;
  private selecting = false;
  private ioDone: Promise<void> | null = null;
  private finishIO: (() => void) | null = null;
  private pending: Promise<void> | null = null;
  private abort: AbortController | null = null;
  constructor(
    private readonly userData: string,
    private readonly endpoint: () => string | undefined,
    private readonly files: NativeFiles,
    private readonly request?: typeof fetch,
  ) {}
  getStatus(): BackupTask {
    return structuredClone(this.task);
  }
  private api() {
    const endpoint = this.endpoint();
    if (!endpoint) throw new Error('The local service is not ready.');
    return new BackupApi(endpoint, this.request);
  }
  private available() {
    if (
      this.pending ||
      this.selecting ||
      this.ioDone ||
      ['creating', 'validating', 'safety', 'restoring'].includes(this.task.state)
    )
      throw new Error('Another backup task is running.');
  }
  private clearSelection() {
    clearTimeout(this.selectionTimer);
    this.selectionTimer = undefined;
    this.selected = null;
  }
  private beginIO() {
    this.ioDone = new Promise<void>((done) => {
      this.finishIO = done;
    });
  }
  private endIO() {
    this.finishIO?.();
    this.finishIO = null;
    this.ioDone = null;
  }
  private fail(cause: unknown) {
    this.task = {
      ...this.task,
      state: 'error',
      message: cause instanceof Error ? cause.message : String(cause),
    };
  }
  async export(input: unknown): Promise<{ filename: string } | null> {
    this.available();
    const options = parseBackupOptions(input);
    this.selecting = true;
    let target: string | null;
    try {
      target = await this.files.chooseExport();
    } finally {
      this.selecting = false;
    }
    if (!target) return null;
    this.beginIO();
    this.task = { state: 'creating', message: 'Creating backup…' };
    this.abort = new AbortController();
    try {
      const bytes = await this.api().create(options, this.abort.signal);
      summarizeBackup(bytes);
      // Native save dialog authorizes this one destination. Reject linked files before replacement.
      const info = await lstat(target).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });
      if (info && (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1))
        throw new Error('The backup destination must be a regular unlinked file.');
      const temporary = join(dirname(target), `.nihon-export-${randomUUID()}.tmp`);
      try {
        const handle = await open(temporary, 'wx', 0o600);
        try {
          await handle.writeFile(bytes);
          await handle.sync();
        } finally {
          await handle.close();
        }
        this.abort.signal.throwIfAborted();
        await rename(temporary, target);
      } finally {
        await unlink(temporary).catch(() => {});
      }
      this.task = { state: 'success', message: 'Backup saved.' };
      return { filename: basename(target) };
    } catch (cause) {
      this.fail(cause);
      throw cause;
    } finally {
      this.abort = null;
      this.endIO();
    }
  }
  async pickAndValidate(): Promise<ValidatedBackup | null> {
    this.available();
    this.selecting = true;
    let path: string | null;
    try {
      path = await this.files.chooseImport();
    } finally {
      this.selecting = false;
    }
    if (!path) return null;
    this.beginIO();
    this.task = { state: 'validating', message: 'Validating backup…' };
    this.abort = new AbortController();
    this.clearSelection();
    try {
      if (!/\.(tachibk|proto\.gz)$/i.test(path))
        throw new Error('Choose a .tachibk or .proto.gz backup.');
      const info = await lstat(path);
      if (!info.isFile() || info.isSymbolicLink() || info.size > MAX_BACKUP_BYTES)
        throw new Error('Choose a regular backup file no larger than 64 MiB.');
      const bytes = await readFile(path);
      const summary = summarizeBackup(bytes);
      const validation = await this.api().validate(bytes, this.abort.signal);
      const value: ValidatedBackup = {
        token: randomUUID(),
        filename: basename(path),
        sha256: createHash('sha256').update(bytes).digest('hex'),
        bytes: bytes.length,
        summary,
        validation,
      };
      this.selected = {
        value,
        bytes,
        expires: Date.now() + 15 * 60_000,
        originalPath: resolve(path),
      };
      this.selectionTimer = setTimeout(() => this.clearSelection(), 15 * 60_000);
      this.selectionTimer.unref();
      this.task = { state: 'idle', message: 'Backup validated. Review it before restoring.' };
      return value;
    } catch (cause) {
      this.fail(cause);
      throw cause;
    } finally {
      this.abort = null;
      this.endIO();
    }
  }
  cancel(): void {
    if (this.task.state === 'restoring' || this.task.state === 'safety')
      throw new Error(
        'Suwayomi cannot cancel a restore once it starts. Keep the app open until it finishes.',
      );
    this.abort?.abort();
    this.clearSelection();
    if (!this.abort) this.task = { state: 'idle', message: 'Backup selection cancelled.' };
  }
  restore(token: unknown, input: unknown): BackupTask {
    this.available();
    const options = parseBackupOptions(input);
    if (
      typeof token !== 'string' ||
      !this.selected ||
      this.selected.value.token !== token ||
      this.selected.expires < Date.now()
    )
      throw new Error('Select and validate the backup again.');
    const selected = this.selected;
    this.clearSelection();
    this.task = { state: 'safety', message: 'Saving a safety backup before restoring…' };
    this.pending = this.performRestore(selected, options)
      .catch((cause) => this.fail(cause))
      .finally(() => {
        this.pending = null;
      });
    return this.getStatus();
  }
  private async performRestore(
    selected: NonNullable<BackupService['selected']>,
    options: ReturnType<typeof parseBackupOptions>,
  ) {
    const api = this.api(),
      root = join(this.userData, 'safety-backups');
    await mkdir(root, { recursive: true });
    const info = await lstat(root);
    if (!info.isDirectory() || info.isSymbolicLink())
      throw new Error('Safety backup folder must be a regular directory.');
    const safety = await api.create(backupFlags);
    summarizeBackup(safety);
    const name = `nihon-safety-${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID()}.tachibk`;
    await writeFile(join(root, name), safety, { flag: 'wx', mode: 0o600 });
    this.task = {
      state: 'restoring',
      message: 'Restoring backup. Do not close the app.',
      safetyBackup: name,
    };
    const restore = await api.restore(selected.bytes, options);
    this.task = {
      ...this.task,
      restoreId: restore.id,
      ...(restore.status ? { progress: restore.status } : {}),
    };
    const deadline = Date.now() + 30 * 60_000;
    let status = restore.status;
    while (status?.state !== 'SUCCESS' && status?.state !== 'FAILURE') {
      if (Date.now() > deadline)
        throw new Error(
          'The server is still restoring after 30 minutes. Check diagnostics before restarting it.',
        );
      await new Promise<void>((done) => setTimeout(done, 750));
      status = await api.status(restore.id);
      if (!status)
        throw new Error(
          'The server no longer has this restore status. Check diagnostic logs; do not retry until its state is known.',
        );
      this.task = { ...this.task, progress: status };
    }
    if (status.state === 'FAILURE')
      throw new Error(
        'The server could not complete this restore. The safety backup was preserved; export diagnostics for its error details.',
      );
    this.task = {
      ...this.task,
      state: 'success',
      message: 'The server finished restoring.',
      report: {
        mangaInFile: selected.value.summary.manga,
        missingSources: selected.value.validation.missingSources.map((source) => source.name),
        detail:
          'Suwayomi does not expose per-title restored/skipped/failed totals. Missing-source entries can be imported, but need their extensions before fetching pages. Inspect diagnostics for title-specific failures.',
      },
    };
    // Retain the newest five private safety backups. User exports and originals are never removed.
    const retained = (await readdir(root))
      .filter((file) => /^nihon-safety-[\w-]+\.tachibk$/.test(file))
      .sort()
      .reverse();
    for (const file of retained.slice(5)) {
      const path = join(root, file),
        info = await lstat(path);
      const key = (path: string) =>
        process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path);
      if (key(path) === key(selected.originalPath)) continue;
      if (info.isFile() && !info.isSymbolicLink() && info.nlink === 1) await unlink(path);
    }
  }
  async flush(): Promise<void> {
    await this.ioDone;
    await this.pending;
  }
}
