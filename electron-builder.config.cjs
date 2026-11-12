const variant = process.env.NIHON_BUILD_VARIANT ?? 'online';
if (!['online', 'offline'].includes(variant))
  throw new Error('NIHON_BUILD_VARIANT must be online or offline.');
if (process.env.NIHON_ENABLE_AUTO_UPDATE === '1')
  throw new Error(
    'Automatic updates are disabled until a signed update feed is configured and tested.',
  );
module.exports = {
  appId: 'app.nihon.desktop',
  productName: 'Nihon',
  directories: { app: 'work/release-app', output: `release/${variant}`, buildResources: 'build' },
  asar: true,
  files: [
    'apps/desktop/dist/**',
    'apps/desktop/dist-electron/**',
    'node_modules/@electron-internal/extract-zip/**',
    'package.json',
    '!**/*.map',
    '!**/packs{,/**}',
    '!**/KHS{,/**}',
    '!**/test*{,/**}',
    '!**/work{,/**}',
    '!**/*.{mp3,ogg,wav,flac,m4a,aac,opus,mp4,webm,mov,avi,mkv,gif,jpg,jpeg,webp}',
  ],
  asarUnpack: [
    'apps/desktop/dist-electron/guardian.cjs',
    'apps/desktop/dist-electron/bootstrap/**',
    '**/*.node',
  ],
  extraResources: [
    { from: 'build/icon.png', to: 'app-icon.png' },
    { from: 'docs', to: 'docs/docs', filter: ['**/*.md', '!PACK_IMPORT_NOTES.md', '!BRIEF.md'] },
    { from: '.', to: 'docs', filter: ['README.md', 'README.es.md', 'CHANGELOG.md'] },
    ...(variant === 'offline' ? [{ from: 'work/release-sidecar', to: 'suwayomi' }] : []),
  ],
  electronVersion: require('./package.json').devDependencies.electron,
  npmRebuild: false,
  nodeGypRebuild: false,
  buildDependenciesFromSource: false,
  forceCodeSigning: false,
  publish: null,
  win: {
    target: ['nsis', 'portable'],
    icon: 'build/icon.ico',
    executableName: 'Nihon',
    requestedExecutionLevel: 'asInvoker',
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    selectPerMachineByDefault: false,
    allowElevation: false,
    packElevateHelper: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'Nihon',
    runAfterFinish: false,
    deleteAppDataOnUninstall: false,
    include: 'build/installer.nsh',
    artifactName: `Nihon-\${version}-${variant}-setup-\${arch}.\${ext}`,
  },
  portable: {
    artifactName: `Nihon-\${version}-${variant}-portable-\${arch}.\${ext}`,
    requestExecutionLevel: 'user',
  },
  mac: { target: ['dmg'], icon: 'build/icon.png', category: 'public.app-category.books' },
  linux: { target: ['AppImage'], icon: 'build/icon.png', category: 'Viewer' },
};
