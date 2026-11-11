import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/bridge';
import type { AppInfo, NihonBridge } from '../shared/bridge';
import type { SuwayomiStatus } from '../shared/suwayomi';
import type { LoadedPack, PackSummary } from '../shared/packs';
import type { RepositoryHealth } from '../shared/repositories';
import type { LibrarySnapshot } from '@nihon/api-client';

// Expose named capabilities; never expose ipcRenderer, Node, or arbitrary channels.
const bridge: NihonBridge = {
  backups: {
    export: (options) => ipcRenderer.invoke(IPC_CHANNELS.backupExport, options),
    pickAndValidate: () => ipcRenderer.invoke(IPC_CHANNELS.backupValidate),
    restore: (token, options) => ipcRenderer.invoke(IPC_CHANNELS.backupRestore, token, options),
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.backupStatus),
    cancel: () => ipcRenderer.invoke(IPC_CHANNELS.backupCancel),
  },
  downloads: {
    getPolicy: () => ipcRenderer.invoke(IPC_CHANNELS.downloadPolicy),
    setPolicy: (policy) => ipcRenderer.invoke(IPC_CHANNELS.downloadSetPolicy, policy),
    storage: () => ipcRenderer.invoke(IPC_CHANNELS.downloadStorage),
    chooseLocation: () => ipcRenderer.invoke(IPC_CHANNELS.downloadChoose),
  },
  app: {
    getInfo: (): Promise<AppInfo> => ipcRenderer.invoke(IPC_CHANNELS.appInfo),
    getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.appSettings),
    setSettings: (patch) => ipcRenderer.invoke(IPC_CHANNELS.appSetSettings, patch),
    chooseDataDirectory: () => ipcRenderer.invoke(IPC_CHANNELS.appDataDirectory),
    clearCaches: () => ipcRenderer.invoke(IPC_CHANNELS.appClearCaches),
    exportDiagnostics: () => ipcRenderer.invoke(IPC_CHANNELS.appExportDiagnostics),
    copyDiagnostics: () => ipcRenderer.invoke(IPC_CHANNELS.appCopyDiagnostics),
    reportError: (message) => ipcRenderer.invoke(IPC_CHANNELS.appReportError, message),
    getLicenses: () => ipcRenderer.invoke(IPC_CHANNELS.appLicenses),
    openDocs: () => ipcRenderer.invoke(IPC_CHANNELS.appDocs),
    restart: () => ipcRenderer.invoke(IPC_CHANNELS.appRestart),
    toggleFullscreen: () => ipcRenderer.invoke(IPC_CHANNELS.appFullscreen),
    confirmClose: (confirmed) => ipcRenderer.invoke(IPC_CHANNELS.appConfirmClose, confirmed),
    onCloseRequested: (listener) => {
      const handler = () => listener();
      ipcRenderer.on(IPC_CHANNELS.appCloseRequested, handler);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.appCloseRequested, handler);
    },
  },
  repositories: {
    inspect: (url): Promise<RepositoryHealth> =>
      ipcRenderer.invoke(IPC_CHANNELS.repositoryInspect, url),
  },
  library: {
    load: (): Promise<LibrarySnapshot | null> => ipcRenderer.invoke(IPC_CHANNELS.libraryLoad),
    save: (snapshot): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.librarySave, snapshot),
  },
  reader: {
    progress: (value): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.readerProgress, value),
    flush: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.readerFlush),
  },
  window: {
    setFullscreen: (value): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.fullscreen, value),
    minimize: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.minimize),
    toggleMaximize: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.toggleMaximize),
    close: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.close),
  },
  suwayomi: {
    getStatus: (): Promise<SuwayomiStatus> => ipcRenderer.invoke(IPC_CHANNELS.sidecarStatus),
    getLogs: (): Promise<string[]> => ipcRenderer.invoke(IPC_CHANNELS.sidecarLogs),
    restart: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.sidecarRestart),
    onStatusChange: (listener) => {
      const handler = (_event: Electron.IpcRendererEvent, status: SuwayomiStatus) =>
        listener(status);
      ipcRenderer.on(IPC_CHANNELS.sidecarStatusChanged, handler);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.sidecarStatusChanged, handler);
    },
  },
  packs: {
    list: (): Promise<PackSummary[]> => ipcRenderer.invoke(IPC_CHANNELS.packList),
    load: (id): Promise<LoadedPack> => ipcRenderer.invoke(IPC_CHANNELS.packLoad, id),
    saveManifest: (id, manifest): Promise<LoadedPack> =>
      ipcRenderer.invoke(IPC_CHANNELS.packSave, id, manifest),
    saveAnalysis: (id, analysis): Promise<void> =>
      ipcRenderer.invoke(IPC_CHANNELS.packAnalysis, id, analysis),
    openFolder: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.packOpen),
  },
};

contextBridge.exposeInMainWorld('nihon', bridge);
