import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, protocol, shell } from 'electron';
import type { IpcMainInvokeEvent } from 'electron';
import { IPC_CHANNELS } from '../shared/bridge';
import type { AppInfo } from '../shared/bridge';
import { isTrustedRenderer, validateDevServerUrl } from './security';
import { SuwayomiManager } from './suwayomi/SuwayomiManager';
import { PackService } from './media/PackService';
import { inspectRepository } from './repositories/inspect';
import { LibraryCache } from './library/LibraryCache';
import { ActivityApi, createNihonApi, ReaderApi } from '@nihon/api-client';
import { DownloadStorage } from './downloads/DownloadStorage';
import { ProgressQueue } from '../shared/reader-progress';
import { BackupService } from './backups/BackupService';

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'nihon-cover',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
  },
  {
    scheme: 'nihon-pack',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
    },
  },
]);

app.setName('Nihon');

// Test launches use an isolated profile; the normal desktop profile is never touched.
if (!app.isPackaged && process.env.NIHON_E2E === '1' && process.env.NIHON_USER_DATA_DIR) {
  app.setPath('userData', resolve(process.env.NIHON_USER_DATA_DIR));
}

const hasLock = process.env.NIHON_E2E === '1' || app.requestSingleInstanceLock();
let mainWindow: BrowserWindow | null = null;
let manager: SuwayomiManager | null = null;
let packs: PackService | null = null;
let library: LibraryCache | null = null;
let downloads: DownloadStorage | null = null;
let backups: BackupService | null = null;
let quitAllowed = false;
let shutdown: Promise<void> | null = null;
const readingProgress = new ProgressQueue(async (value) => {
  const api = await createNihonApi(
    { getStatus: async () => manager?.getStatus() ?? { state: 'stopped' } },
    { requestTimeoutMs: 5_000 },
  );
  const chapter = await new ReaderApi(api).progress(value.chapterId, {
    lastPageRead: value.lastPageRead,
    ...(value.isRead ? { isRead: true } : {}),
  });
  if (value.isRead && chapter.isDownloaded && (await downloads?.policy())?.deleteAfterRead) {
    await new ActivityApi(api).deleteDownloads([value.chapterId]);
  }
  return chapter;
});

function shutdownAndQuit(): void {
  if (shutdown) return;
  shutdown = Promise.resolve()
    .then(() => backups?.flush())
    .then(() => readingProgress.flush())
    .then(() => manager?.stop())
    .catch((error: unknown) => {
      console.error('Suwayomi shutdown failed:', error);
    })
    .finally(() => {
      quitAllowed = true;
      app.quit();
    });
}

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
  ipcMain.handle(IPC_CHANNELS.backupExport, (event, options: unknown) => {
    trustedWindow(event, rendererUrl);
    return backups!.export(options);
  });
  ipcMain.handle(IPC_CHANNELS.backupValidate, (event) => {
    trustedWindow(event, rendererUrl);
    return backups!.pickAndValidate();
  });
  ipcMain.handle(IPC_CHANNELS.backupRestore, async (event, token: unknown, options: unknown) => {
    trustedWindow(event, rendererUrl);
    await readingProgress.flush();
    return backups!.restore(token, options);
  });
  ipcMain.handle(IPC_CHANNELS.backupStatus, (event) => {
    trustedWindow(event, rendererUrl);
    return backups!.getStatus();
  });
  ipcMain.handle(IPC_CHANNELS.backupCancel, (event) => {
    trustedWindow(event, rendererUrl);
    backups!.cancel();
  });
  const downloadApi = () =>
    createNihonApi({ getStatus: async () => manager?.getStatus() ?? { state: 'stopped' } });
  ipcMain.handle(IPC_CHANNELS.downloadPolicy, (event) => {
    trustedWindow(event, rendererUrl);
    return downloads!.policy();
  });
  ipcMain.handle(IPC_CHANNELS.downloadSetPolicy, (event, value: unknown) => {
    trustedWindow(event, rendererUrl);
    return downloads!.savePolicy(value);
  });
  ipcMain.handle(IPC_CHANNELS.downloadStorage, async (event) => {
    trustedWindow(event, rendererUrl);
    const api = await downloadApi();
    return downloads!.inspect((await api.getSettings()).downloadsPath);
  });
  ipcMain.handle(IPC_CHANNELS.downloadChoose, async (event) => {
    const window = trustedWindow(event, rendererUrl);
    const chosen = await dialog.showOpenDialog(window, {
      title: 'Choose download location',
      properties: ['openDirectory', 'createDirectory'],
    });
    if (chosen.canceled || !chosen.filePaths[0]) return null;
    const api = await downloadApi();
    await api.setSettings({ downloadsPath: chosen.filePaths[0] });
    return chosen.filePaths[0];
  });
  ipcMain.handle(IPC_CHANNELS.appInfo, (event): AppInfo => {
    trustedWindow(event, rendererUrl);
    return {
      name: app.getName(),
      version: app.getVersion(),
      platform: process.platform,
      milestone: 'M7',
    };
  });
  ipcMain.handle(IPC_CHANNELS.repositoryInspect, (event, url: unknown) => {
    trustedWindow(event, rendererUrl);
    return inspectRepository(url);
  });
  ipcMain.handle(IPC_CHANNELS.libraryLoad, (event) => {
    trustedWindow(event, rendererUrl);
    return library?.load() ?? null;
  });
  ipcMain.handle(IPC_CHANNELS.readerProgress, (event, value: unknown) => {
    trustedWindow(event, rendererUrl);
    return readingProgress.queue(value);
  });
  ipcMain.handle(IPC_CHANNELS.readerFlush, (event) => {
    trustedWindow(event, rendererUrl);
    return readingProgress.flush();
  });
  ipcMain.handle(IPC_CHANNELS.fullscreen, (event, value: unknown) => {
    const window = trustedWindow(event, rendererUrl);
    if (typeof value !== 'boolean') throw new Error('Invalid fullscreen state.');
    window.setFullScreen(value);
  });
  ipcMain.handle(IPC_CHANNELS.librarySave, (event, value: unknown) => {
    trustedWindow(event, rendererUrl);
    if (!library) throw new Error('Library cache is unavailable.');
    return library.save(value);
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
  ipcMain.handle(IPC_CHANNELS.sidecarStatus, (event) => {
    trustedWindow(event, rendererUrl);
    if (!manager) throw new Error('The local service manager is not initialized.');
    return manager.getStatus();
  });
  ipcMain.handle(IPC_CHANNELS.sidecarLogs, (event) => {
    trustedWindow(event, rendererUrl);
    return manager?.getLogs() ?? [];
  });
  ipcMain.handle(IPC_CHANNELS.sidecarRestart, (event) => {
    trustedWindow(event, rendererUrl);
    if (!manager || shutdown) throw new Error('The application is shutting down.');
    void manager
      .restart()
      .catch((error: unknown) => console.error('Suwayomi retry failed:', error));
  });
  const requirePacks = (event: IpcMainInvokeEvent): PackService => {
    trustedWindow(event, rendererUrl);
    if (!packs) throw new Error('Pack storage is not initialized.');
    return packs;
  };
  const requireId = (id: unknown): string => {
    if (typeof id !== 'string') throw new Error('A pack identifier is required.');
    return id;
  };
  ipcMain.handle(IPC_CHANNELS.packList, (event) => requirePacks(event).list());
  ipcMain.handle(IPC_CHANNELS.packLoad, (event, id: unknown) =>
    requirePacks(event).load(requireId(id)),
  );
  ipcMain.handle(IPC_CHANNELS.packSave, (event, id: unknown, manifest: unknown) =>
    requirePacks(event).saveManifest(requireId(id), manifest),
  );
  ipcMain.handle(IPC_CHANNELS.packAnalysis, (event, id: unknown, analysis: unknown) =>
    requirePacks(event).saveAnalysis(requireId(id), analysis),
  );
  ipcMain.handle(IPC_CHANNELS.packOpen, async (event) => {
    const service = requirePacks(event);
    await service.list();
    const error = await shell.openPath(service.root);
    if (error) throw new Error(`Cannot open the packs folder: ${error}`);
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
  window.on('close', (event) => {
    if (!quitAllowed && manager) {
      event.preventDefault();
      shutdownAndQuit();
    }
  });
  window.on('query-session-end', () => shutdownAndQuit());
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
        packs = new PackService(app.getPath('userData'));
        downloads = new DownloadStorage(app.getPath('userData'));
        backups = new BackupService(app.getPath('userData'), () => manager?.getStatus().endpoint, {
          chooseImport: async () => {
            const result = await dialog.showOpenDialog(mainWindow!, {
              title: 'Choose a Tachiyomi / Mihon backup',
              properties: ['openFile'],
              filters: [{ name: 'Manga backups', extensions: ['tachibk', 'gz'] }],
            });
            return result.canceled ? null : (result.filePaths[0] ?? null);
          },
          chooseExport: async () => {
            const result = await dialog.showSaveDialog(mainWindow!, {
              title: 'Save manga backup',
              defaultPath: `nihon-${new Date().toISOString().slice(0, 10)}.tachibk`,
              filters: [{ name: 'Manga backup', extensions: ['tachibk'] }],
            });
            return result.canceled ? null : (result.filePath ?? null);
          },
        });
        protocol.handle('nihon-pack', (request) => packs!.mediaResponse(request));
        manager = new SuwayomiManager({
          userDataDir: app.getPath('userData'),
          resourcesDir:
            !app.isPackaged && process.env.NIHON_E2E === '1' && process.env.NIHON_TEST_RESOURCES_DIR
              ? resolve(process.env.NIHON_TEST_RESOURCES_DIR)
              : process.resourcesPath,
          guardianPath: resolve(__dirname, 'guardian.cjs'),
          ...(!app.isPackaged && process.env.NIHON_E2E === '1' && process.env.NIHON_TEST_ARCHIVE
            ? { archivePath: resolve(process.env.NIHON_TEST_ARCHIVE) }
            : {}),
        });
        manager.onStatusChange((status) => {
          if (mainWindow && !mainWindow.webContents.isDestroyed()) {
            mainWindow.webContents.send(IPC_CHANNELS.sidecarStatusChanged, status);
          }
        });
        library = new LibraryCache(app.getPath('userData'), () => manager?.getStatus().endpoint);
        protocol.handle('nihon-cover', (request) => library!.response(request));
        await createMainWindow();
        void manager
          .start()
          .catch((error: unknown) => console.error('Suwayomi startup failed:', error));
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
    app.quit();
  });
  app.on('before-quit', (event) => {
    if (!quitAllowed && manager) {
      event.preventDefault();
      shutdownAndQuit();
    }
  });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
    process.on(signal, () => shutdownAndQuit());
  }
}
