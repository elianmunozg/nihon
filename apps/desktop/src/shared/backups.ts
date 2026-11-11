import type {
  PartialBackupFlagsInput,
  NihonRestoreStatusQuery,
  NihonValidateBackupQuery,
} from '@nihon/api-client';

export const backupFlags = {
  includeManga: true,
  includeCategories: true,
  includeChapters: true,
  includeHistory: true,
  includeTracking: true,
  includeClientData: true,
  includeServerSettings: true,
} satisfies Required<PartialBackupFlagsInput>;
export type BackupOptions = { [K in keyof typeof backupFlags]: boolean };
export function parseBackupOptions(value: unknown): BackupOptions {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid backup options.');
  const input = value as Record<string, unknown>;
  if (
    Object.keys(input).some((key) => !(key in backupFlags)) ||
    Object.keys(backupFlags).some((key) => typeof input[key] !== 'boolean')
  )
    throw new Error('Every backup option must be a boolean.');
  const options = { ...input } as BackupOptions;
  if (!Object.values(options).some(Boolean)) throw new Error('Choose at least one backup section.');
  if (
    !options.includeManga &&
    (options.includeChapters || options.includeHistory || options.includeTracking)
  )
    throw new Error('Chapters, history and tracking require the library option.');
  return options;
}
export interface BackupSummary {
  manga: number;
  chapters: number;
  history: number;
  categories: string[];
  sourceCount: number;
  hasServerSettings: boolean;
}
export interface ValidatedBackup {
  token: string;
  filename: string;
  sha256: string;
  bytes: number;
  summary: BackupSummary;
  validation: NihonValidateBackupQuery['validateBackup'];
}
export interface BackupTask {
  state: 'idle' | 'creating' | 'validating' | 'safety' | 'restoring' | 'success' | 'error';
  message: string;
  restoreId?: string;
  progress?: NonNullable<NihonRestoreStatusQuery['restoreStatus']>;
  safetyBackup?: string;
  report?: { mangaInFile: number; missingSources: string[]; detail: string };
}
