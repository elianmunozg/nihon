import type { SuwayomiStatus } from './suwayomi';
import type { LoadedPack, PackSummary } from './packs';
import type { AnalysisCache, PackManifest } from '@nihon/audio';
import type { RepositoryHealth } from './repositories';
import type { LibrarySnapshot } from '@nihon/api-client';
import type { ReaderProgress } from './reader-progress';
import type { DownloadPolicy, DownloadStorageInfo } from './downloads';
import type { BackupOptions, BackupTask, ValidatedBackup } from './backups';
import type { AppSettings, AppSettingsPatch } from './app-settings';

export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  milestone: string;
}

export interface NihonBridge {
  backups: {
    export(options: BackupOptions): Promise<{ filename: string } | null>;
    pickAndValidate(): Promise<ValidatedBackup | null>;
    restore(token: string, options: BackupOptions): Promise<BackupTask>;
    getStatus(): Promise<BackupTask>;
    cancel(): Promise<void>;
  };
  downloads: {
    getPolicy(): Promise<DownloadPolicy>;
    setPolicy(policy: DownloadPolicy): Promise<DownloadPolicy>;
    storage(): Promise<DownloadStorageInfo>;
    chooseLocation(): Promise<string | null>;
  };
  app: {
    getInfo(): Promise<AppInfo>;
    getSettings(): Promise<AppSettings>;
    setSettings(patch: AppSettingsPatch): Promise<AppSettings>;
    chooseDataDirectory(): Promise<AppSettings | null>;
    clearCaches(): Promise<void>;
    exportDiagnostics(): Promise<boolean>;
    copyDiagnostics(): Promise<void>;
    reportError(message: string): Promise<void>;
    getLicenses(): Promise<string>;
    openDocs(): Promise<void>;
    restart(): Promise<void>;
    onCloseRequested(listener: () => void): () => void;
    confirmClose(confirmed: boolean): Promise<void>;
    toggleFullscreen(): Promise<void>;
  };
  repositories: {
    inspect(url: string): Promise<RepositoryHealth>;
  };
  library: {
    load(): Promise<LibrarySnapshot | null>;
    save(snapshot: LibrarySnapshot): Promise<void>;
  };
  reader: {
    progress(value: ReaderProgress): Promise<void>;
    flush(): Promise<void>;
  };
  window: {
    setFullscreen(value: boolean): Promise<void>;
    minimize(): Promise<void>;
    toggleMaximize(): Promise<void>;
    close(): Promise<void>;
  };
  suwayomi: {
    getStatus(): Promise<SuwayomiStatus>;
    onStatusChange(listener: (status: SuwayomiStatus) => void): () => void;
    getLogs(): Promise<string[]>;
    restart(): Promise<void>;
  };
  packs: {
    list(): Promise<PackSummary[]>;
    load(id: string): Promise<LoadedPack>;
    saveManifest(id: string, manifest: PackManifest): Promise<LoadedPack>;
    saveAnalysis(id: string, analysis: AnalysisCache): Promise<void>;
    openFolder(): Promise<void>;
  };
}

export const IPC_CHANNELS = {
  backupExport: 'nihon:backups:export',
  backupValidate: 'nihon:backups:validate',
  backupRestore: 'nihon:backups:restore',
  backupStatus: 'nihon:backups:status',
  backupCancel: 'nihon:backups:cancel',
  downloadPolicy: 'nihon:downloads:policy',
  downloadSetPolicy: 'nihon:downloads:set-policy',
  downloadStorage: 'nihon:downloads:storage',
  downloadChoose: 'nihon:downloads:choose',
  appInfo: 'nihon:app-info',
  appSettings: 'nihon:app:settings',
  appSetSettings: 'nihon:app:set-settings',
  appDataDirectory: 'nihon:app:data-directory',
  appClearCaches: 'nihon:app:clear-caches',
  appExportDiagnostics: 'nihon:app:export-diagnostics',
  appCopyDiagnostics: 'nihon:app:copy-diagnostics',
  appReportError: 'nihon:app:report-error',
  appLicenses: 'nihon:app:licenses',
  appDocs: 'nihon:app:docs',
  appRestart: 'nihon:app:restart',
  appCloseRequested: 'nihon:app:close-requested',
  appConfirmClose: 'nihon:app:confirm-close',
  appFullscreen: 'nihon:app:fullscreen',
  repositoryInspect: 'nihon:repositories:inspect',
  libraryLoad: 'nihon:library:load',
  librarySave: 'nihon:library:save',
  readerProgress: 'nihon:reader:progress',
  readerFlush: 'nihon:reader:flush',
  fullscreen: 'nihon:window:fullscreen',
  minimize: 'nihon:window:minimize',
  toggleMaximize: 'nihon:window:toggle-maximize',
  close: 'nihon:window:close',
  sidecarStatus: 'nihon:suwayomi:status',
  sidecarStatusChanged: 'nihon:suwayomi:status-changed',
  sidecarLogs: 'nihon:suwayomi:logs',
  sidecarRestart: 'nihon:suwayomi:restart',
  packList: 'nihon:packs:list',
  packLoad: 'nihon:packs:load',
  packSave: 'nihon:packs:save',
  packAnalysis: 'nihon:packs:analysis',
  packOpen: 'nihon:packs:open',
} as const;
