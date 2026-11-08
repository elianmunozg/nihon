export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  milestone: string;
}

export interface NihonBridge {
  app: { getInfo(): Promise<AppInfo> };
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
}

export const IPC_CHANNELS = {
  appInfo: 'nihon:app-info',
  minimize: 'nihon:window:minimize',
  toggleMaximize: 'nihon:window:toggle-maximize',
  close: 'nihon:window:close',
  sidecarStatus: 'nihon:suwayomi:status',
  sidecarStatusChanged: 'nihon:suwayomi:status-changed',
  sidecarLogs: 'nihon:suwayomi:logs',
  sidecarRestart: 'nihon:suwayomi:restart',
} as const;
import type { SuwayomiStatus } from './suwayomi';
