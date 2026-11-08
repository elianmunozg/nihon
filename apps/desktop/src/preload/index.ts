import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/bridge';
import type { AppInfo, NihonBridge } from '../shared/bridge';
import type { SuwayomiStatus } from '../shared/suwayomi';

// Expose named capabilities; never expose ipcRenderer, Node, or arbitrary channels.
const bridge: NihonBridge = {
  app: { getInfo: (): Promise<AppInfo> => ipcRenderer.invoke(IPC_CHANNELS.appInfo) },
  window: {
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
};

contextBridge.exposeInMainWorld('nihon', bridge);
