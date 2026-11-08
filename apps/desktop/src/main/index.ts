import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme } from 'electron';
import type { IpcMainInvokeEvent } from 'electron';
import { IPC_CHANNELS } from '../shared/bridge';
import type { AppInfo } from '../shared/bridge';
import { isTrustedRenderer, validateDevServerUrl } from './security';

app.setName('Nihon');

// Test launches use an isolated profile; the normal desktop profile is never touched.
if (!app.isPackaged && process.env.NIHON_E2E === '1' && process.env.NIHON_USER_DATA_DIR) {
  app.setPath('userData', resolve(process.env.NIHON_USER_DATA_DIR));
}

const hasLock = process.env.NIHON_E2E === '1' || app.requestSingleInstanceLock();
let mainWindow: BrowserWindow | null = null;

function trustedWindow(event: IpcMainInvokeEvent, rendererUrl: string): BrowserWindow {
  const senderWindow = BrowserWindow.fromWebContents(event.sender);
  if (
    !mainWindow ||
    senderWindow !== mainWindow ||
    event.senderFrame !== mainWindow.webContents.mainFrame ||
    !isTrustedRenderer(event.senderFrame.url, rendererUrl)
  ) {
    throw new Error('Untrusted renderer request.');
  }
  return mainWindow;
}

function installBridge(rendererUrl: string): void {
  ipcMain.handle(IPC_CHANNELS.appInfo, (event): AppInfo => {
    trustedWindow(event, rendererUrl);
    return {
      name: app.getName(),
      version: app.getVersion(),
      platform: process.platform,
      milestone: 'M0',
    };
  });
  ipcMain.handle(IPC_CHANNELS.minimize, (event) => {
    trustedWindow(event, rendererUrl).minimize();
  });
  ipcMain.handle(IPC_CHANNELS.toggleMaximize, (event) => {
    const window = trustedWindow(event, rendererUrl);
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
  });
  ipcMain.handle(IPC_CHANNELS.close, (event) => {
    trustedWindow(event, rendererUrl).close();
  });
}

async function createMainWindow(): Promise<void> {
  const devUrl = !app.isPackaged ? process.env.VITE_DEV_SERVER_URL : undefined;
  const rendererFile = resolve(__dirname, '../dist/index.html');
  const rendererUrl = devUrl ? validateDevServerUrl(devUrl) : pathToFileURL(rendererFile).href;

  const window = new BrowserWindow({
    title: 'Nihon',
    width: 1440,
    height: 960,
    minWidth: 1024,
    minHeight: 720,
    show: false,
    backgroundColor: '#071126',
    autoHideMenuBar: true,
    webPreferences: {
      preload: resolve(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      spellcheck: false,
    },
  });
  mainWindow = window;
  installBridge(rendererUrl);

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRenderer(url, rendererUrl)) event.preventDefault();
  });
  window.webContents.on('will-attach-webview', (event) => event.preventDefault());
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => {
    callback(false);
  });
  window.webContents.session.setPermissionCheckHandler(() => false);
  window.once('ready-to-show', () => window.show());
  window.on('closed', () => {
    mainWindow = null;
    for (const channel of Object.values(IPC_CHANNELS)) ipcMain.removeHandler(channel);
  });

  if (devUrl) await window.loadURL(rendererUrl);
  else await window.loadFile(rendererFile);
}

if (!hasLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow?.isMinimized()) mainWindow.restore();
    mainWindow?.focus();
  });
  app
    .whenReady()
    .then(async () => {
      nativeTheme.themeSource = 'dark';
      Menu.setApplicationMenu(null);
      try {
        await createMainWindow();
      } catch (error: unknown) {
        dialog.showErrorBox(
          'Nihon could not start',
          error instanceof Error ? error.message : String(error),
        );
        app.quit();
      }
      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          void createMainWindow().catch((error: unknown) => {
            dialog.showErrorBox('Nihon could not open', String(error));
            app.quit();
          });
        }
      });
    })
    .catch((error: unknown) => {
      console.error('Nihon failed to initialize:', error);
      app.exit(1);
    });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
