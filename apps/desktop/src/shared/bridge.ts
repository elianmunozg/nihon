import type { SuwayomiStatus } from './suwayomi';
import type { LoadedPack, PackSummary } from './packs';
import type { AnalysisCache, PackManifest } from '@nihon/audio';
import type { RepositoryHealth } from './repositories';
import type { LibrarySnapshot } from '@nihon/api-client';

export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  milestone: string;
}

export interface NihonBridge {
  app: { getInfo(): Promise<AppInfo> };
  repositories: {
    inspect(url: string): Promise<RepositoryHealth>;
  };
  library: {
    load(): Promise<LibrarySnapshot | null>;
    save(snapshot: LibrarySnapshot): Promise<void>;
  };
  window: {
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
  appInfo: 'nihon:app-info',
  repositoryInspect: 'nihon:repositories:inspect',
  libraryLoad: 'nihon:library:load',
  librarySave: 'nihon:library:save',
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
