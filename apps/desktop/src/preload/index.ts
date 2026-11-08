import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/bridge';
import type { AppInfo, NihonBridge } from '../shared/bridge';

// Expose named capabilities; never expose ipcRenderer, Node, or arbitrary channels.
const bridge: NihonBridge = {
  app: { getInfo: (): Promise<AppInfo> => ipcRenderer.invoke(IPC_CHANNELS.appInfo) },
  window: {
    minimize: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.minimize),
    toggleMaximize: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.toggleMaximize),
    close: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.close),
  },
};

contextBridge.exposeInMainWorld('nihon', bridge);
