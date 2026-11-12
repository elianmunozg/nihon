import { join, resolve } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  Menu,
  nativeTheme,
  protocol,
  screen,
  shell,
} from 'electron';
import { strToU8, zipSync } from 'fflate';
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
import { AppSettingsStore } from './settings/AppSettingsStore';
import { guardianLocation, packagedTestProfile, removeOwnProfile } from './release-paths';
import {
  atomicSettingsFile,
  copyDataToEmptyDirectory,
  readWindowState,
  redactDiagnostics,
} from './settings/native-settings';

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
app.setAppUserModelId('app.nihon.desktop');
const packagedProfile = app.isPackaged ? packagedTestProfile(process.argv, process.env) : undefined;
const removingProfile =
  app.isPackaged &&
  process.argv.includes('--nihon-remove-user-data') &&
  process.argv.includes('--nihon-confirm-remove-user-data');
if (
  removingProfile &&
  !packagedProfile &&
  (process.env.NIHON_PACKAGED_TEST ||
    process.env.NIHON_USER_DATA_DIR ||
    process.argv.includes('--nihon-packaged-test'))
) {
  console.error('Refusing data removal with an incomplete packaged-test context.');
  app.exit(1);
}
if (packagedProfile) {
  if (process.env.APPDATA) app.setPath('appData', resolve(process.env.APPDATA));
  app.setPath('userData', packagedProfile);
}

// Test launches use an isolated profile; the normal desktop profile is never touched.
if (!app.isPackaged && process.env.NIHON_E2E === '1' && process.env.NIHON_USER_DATA_DIR) {
  app.setPath('userData', resolve(process.env.NIHON_USER_DATA_DIR));
}

const hasLock =
  (!app.isPackaged && process.env.NIHON_E2E === '1') || app.requestSingleInstanceLock();
const removalTarget = { userData: app.getPath('userData'), appData: app.getPath('appData') };
if (removingProfile && hasLock) {
  app.disableHardwareAcceleration();
  // Windows Chromium may hold session files open. Acquire the target's instance lock first,
  // then run the headless remover from a separate disposable session, outside that target.
  const session = mkdtempSync(join(tmpdir(), 'nihon-uninstall-session-'));
  app.setPath('userData', session);
  app.setPath('sessionData', session);
  app.setPath('appData', session);
  app.setPath('logs', join(session, 'logs'));
  app.setPath('crashDumps', join(session, 'crash-dumps'));
}
let mainWindow: BrowserWindow | null = null;
let manager: SuwayomiManager | null = null;
let packs: PackService | null = null;
let library: LibraryCache | null = null;
let downloads: DownloadStorage | null = null;
let backups: BackupService | null = null;
const preferences = new AppSettingsStore(app.getPath('userData'));
let restarting: Promise<void> | null = null;
let closeRequested = false;
let closeConfirmed = false;
const rendererErrors: string[] = [];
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
    .then(() => restarting)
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
function requestQuit(): void {
  if (
    preferences.get().confirmOnExit &&
    !closeConfirmed &&
    mainWindow &&
    !mainWindow.webContents.isDestroyed()
  ) {
    if (!closeRequested) {
      closeRequested = true;
      mainWindow.webContents.send(IPC_CHANNELS.appCloseRequested);
    }
    return;
  }
  shutdownAndQuit();
}
function createManager(): SuwayomiManager {
  const settings = preferences.get();
  const service = new SuwayomiManager({
    userDataDir: app.getPath('userData'),
    ...(settings.dataDirectory ? { dataDirectory: settings.dataDirectory } : {}),
    ...(settings.portOverride ? { portOverride: settings.portOverride } : {}),
    resourcesDir:
      !app.isPackaged && process.env.NIHON_E2E === '1' && process.env.NIHON_TEST_RESOURCES_DIR
        ? resolve(process.env.NIHON_TEST_RESOURCES_DIR)
        : process.resourcesPath,
    guardianPath: guardianLocation(app.isPackaged, process.resourcesPath, __dirname),
    ...(!app.isPackaged && process.env.NIHON_E2E === '1' && process.env.NIHON_TEST_ARCHIVE
      ? { archivePath: resolve(process.env.NIHON_TEST_ARCHIVE) }
      : {}),
  });
  service.onStatusChange((status) => {
    if (mainWindow && !mainWindow.webContents.isDestroyed())
      mainWindow.webContents.send(IPC_CHANNELS.sidecarStatusChanged, status);
  });
  return service;
}
function restartManager(): Promise<void> {
  if (restarting) return restarting;
  restarting = Promise.resolve()
    .then(() => backups?.flush())
    .then(() => readingProgress.flush())
    .then(() => manager?.stop())
    .then(async () => {
      manager = createManager();
      await manager.start();
    })
    .finally(() => {
      restarting = null;
    });
  return restarting;
}
function diagnostics(): string {
  return JSON.stringify(
    {
      app: app.getVersion(),
      platform: process.platform,
      service: manager?.getStatus(),
      backup: backups?.getStatus(),
      logs: manager?.getLogs(),
      rendererErrors,
    },
    (_key, value: unknown) =>
      typeof value === 'string' ? redactDiagnostics(value, app.getPath('userData')) : value,
    2,
  );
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
  ipcMain.handle(IPC_CHANNELS.appReportError, (event, value: unknown) => {
    trustedWindow(event, rendererUrl);
    if (typeof value !== 'string' || value.length > 8192)
      throw new Error('Invalid diagnostic message.');
    rendererErrors.push(redactDiagnostics(value, app.getPath('userData')));
    if (rendererErrors.length > 20) rendererErrors.shift();
  });
  ipcMain.handle(IPC_CHANNELS.appSettings, (event) => {
    trustedWindow(event, rendererUrl);
    return preferences.get();
  });
  ipcMain.handle(IPC_CHANNELS.appSetSettings, (event, patch: unknown) => {
    trustedWindow(event, rendererUrl);
    return preferences.save(patch);
  });
  ipcMain.handle(IPC_CHANNELS.appConfirmClose, (event, value: unknown) => {
    trustedWindow(event, rendererUrl);
    if (typeof value !== 'boolean') throw new Error('Invalid close confirmation.');
    closeRequested = false;
    if (value) {
      closeConfirmed = true;
      shutdownAndQuit();
    }
  });
  ipcMain.handle(IPC_CHANNELS.appFullscreen, (event) => {
    const window = trustedWindow(event, rendererUrl);
    window.setFullScreen(!window.isFullScreen());
  });
  ipcMain.handle(IPC_CHANNELS.appCopyDiagnostics, (event) => {
    trustedWindow(event, rendererUrl);
    clipboard.writeText(diagnostics());
  });
  ipcMain.handle(IPC_CHANNELS.appExportDiagnostics, async (event) => {
    const window = trustedWindow(event, rendererUrl),
      selected = await dialog.showSaveDialog(window, {
        title: 'Export diagnostic logs',
        defaultPath: 'nihon-diagnostics.zip',
        filters: [{ name: 'ZIP archive', extensions: ['zip'] }],
      });
    if (selected.canceled || !selected.filePath) return false;
    await writeFile(selected.filePath, zipSync({ 'diagnostics.json': strToU8(diagnostics()) }), {
      mode: 0o600,
    });
    return true;
  });
  ipcMain.handle(IPC_CHANNELS.appLicenses, async (event) => {
    trustedWindow(event, rendererUrl);
    return readFile(resolve(__dirname, 'notices/THIRD_PARTY_LICENSES.txt'), 'utf8');
  });
  ipcMain.handle(IPC_CHANNELS.appDocs, async (event) => {
    trustedWindow(event, rendererUrl);
    const error = await shell.openPath(
      app.isPackaged ? join(process.resourcesPath, 'docs') : resolve(app.getAppPath(), 'docs'),
    );
    if (error) throw new Error(error);
  });
  ipcMain.handle(IPC_CHANNELS.appRestart, (event) => {
    trustedWindow(event, rendererUrl);
    closeConfirmed = true;
    app.relaunch();
    shutdownAndQuit();
  });
  ipcMain.handle(IPC_CHANNELS.appClearCaches, async (event) => {
    trustedWindow(event, rendererUrl);
    await library?.clear();
  });
  ipcMain.handle(IPC_CHANNELS.appDataDirectory, async (event) => {
    const window = trustedWindow(event, rendererUrl);
    if (restarting || shutdown) throw new Error('Wait for the server task to finish.');
    const selected = await dialog.showOpenDialog(window, {
      title: 'Choose parent folder for a dedicated Nihon-data copy',
      properties: ['openDirectory', 'createDirectory'],
    });
    if (selected.canceled || !selected.filePaths[0]) return null;
    const source =
        preferences.get().dataDirectory ?? join(app.getPath('userData'), 'suwayomi', 'data'),
      target = join(selected.filePaths[0], 'Nihon-data');
    restarting = (async () => {
      await backups?.flush();
      await readingProgress.flush();
      await manager?.stop();
      try {
        await copyDataToEmptyDirectory(source, target);
        await preferences.setDataDirectory(target);
      } finally {
        manager = createManager();
        await manager.start();
      }
    })().finally(() => {
      restarting = null;
    });
    await restarting;
    return preferences.get();
  });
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
      milestone: 'M9',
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
    const window = trustedWindow(event, rendererUrl);
    setImmediate(() => {
      if (!window.isDestroyed()) window.close();
    });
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
    void restartManager().catch((error: unknown) => console.error('Suwayomi retry failed:', error));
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

  const saved = await readWindowState(app.getPath('userData'));
  const visible =
    saved.x !== undefined &&
    saved.y !== undefined &&
    screen
      .getAllDisplays()
      .some(
        (display) =>
          saved.x! < display.workArea.x + display.workArea.width &&
          saved.x! + saved.width > display.workArea.x &&
          saved.y! < display.workArea.y + display.workArea.height &&
          saved.y! + saved.height > display.workArea.y,
      );
  const window = new BrowserWindow({
    title: 'Nihon',
    icon: app.isPackaged
      ? join(process.resourcesPath, 'app-icon.png')
      : resolve(app.getAppPath(), 'build/icon.png'),
    width: saved.width,
    height: saved.height,
    ...(visible ? { x: saved.x!, y: saved.y! } : {}),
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
  window.once('ready-to-show', () => {
    if (saved.maximized) window.maximize();
    window.show();
  });
  let windowWrite = Promise.resolve();
  const saveBounds = () => {
    if (window.isDestroyed() || window.isFullScreen()) return;
    const value = { ...window.getNormalBounds(), maximized: window.isMaximized() };
    windowWrite = windowWrite
      .then(() => atomicSettingsFile(app.getPath('userData'), 'window-state.json', value))
      .catch((error) => console.error('Could not remember window bounds:', error));
  };
  window.on('resized', saveBounds);
  window.on('moved', saveBounds);
  window.on('maximize', saveBounds);
  window.on('unmaximize', saveBounds);
  window.on('close', (event) => {
    if (!quitAllowed && manager) {
      event.preventDefault();
      saveBounds();
      requestQuit();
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
  if (removingProfile) app.exit(1);
  else app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow?.isMinimized()) mainWindow.restore();
    mainWindow?.focus();
  });
  app
    .whenReady()
    .then(async () => {
      if (removingProfile) {
        try {
          // The successful acquisition above checked that Nihon was closed. Windows keeps
          // that instance's lockfile open until release; do not try to unlink our own lock.
          app.releaseSingleInstanceLock();
          // Cached upstream launchers contain ASAR files. Delete them as ordinary files,
          // rather than entering Electron's read-only virtual archive filesystem.
          process.noAsar = true;
          await removeOwnProfile(removalTarget.userData, removalTarget.appData, packagedProfile);
          app.exit(0);
        } catch (error) {
          console.error('User data was retained:', error);
          app.exit(1);
        }
        return;
      }
      nativeTheme.themeSource = 'dark';
      Menu.setApplicationMenu(null);
      try {
        await preferences.load();
        packs = new PackService(app.getPath('userData'));
        downloads = new DownloadStorage(
          app.getPath('userData'),
          () => preferences.get().dataDirectory ?? undefined,
        );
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
        manager = createManager();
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
      requestQuit();
    }
  });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
    process.on(signal, () => shutdownAndQuit());
  }
}
