import { randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import {
  DEFAULT_APP_SETTINGS,
  parseAppSettings,
  validateSettingsPatch,
} from '../../shared/app-settings';
import type { AppSettings } from '../../shared/app-settings';

export class AppSettingsStore {
  private value: AppSettings = { ...DEFAULT_APP_SETTINGS };
  private writes = Promise.resolve();
  constructor(private readonly root: string) {}
  async load(): Promise<AppSettings> {
    try {
      const file = join(this.root, 'app-settings.json'),
        info = await lstat(file);
      if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 16384)
        throw new Error('Invalid app settings file.');
      this.value = parseAppSettings(JSON.parse(await readFile(file, 'utf8')));
      if (this.value.dataDirectory && !isAbsolute(this.value.dataDirectory))
        this.value.dataDirectory = null;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT')
        console.error('App settings could not be loaded; using validated defaults.', String(error));
    }
    return this.get();
  }
  get(): AppSettings {
    return { ...this.value };
  }
  async save(input: unknown): Promise<AppSettings> {
    const patch = validateSettingsPatch(input);
    return this.write(() => ({ ...this.value, ...patch }));
  }
  async setDataDirectory(path: string): Promise<AppSettings> {
    if (!isAbsolute(path)) throw new Error('Data location must be absolute.');
    return this.write(() => ({ ...this.value, dataDirectory: path }));
  }
  private async write(next: () => AppSettings): Promise<AppSettings> {
    const operation = this.writes.then(async () => {
      const value = next();
      await mkdir(this.root, { recursive: true });
      const file = join(this.root, 'app-settings.json');
      try {
        const info = await lstat(file);
        if (info.isSymbolicLink() || info.nlink !== 1)
          throw new Error('Linked settings files are not supported.');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
      const temporary = join(this.root, `app-settings-${randomUUID()}.tmp`);
      try {
        await writeFile(temporary, JSON.stringify(value), { flag: 'wx', mode: 0o600 });
        await rename(temporary, file);
        this.value = value;
      } finally {
        await unlink(temporary).catch(() => {});
      }
    });
    this.writes = operation.catch(() => {});
    await operation;
    return this.get();
  }
}
