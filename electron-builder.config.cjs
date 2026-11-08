// Packaging is completed in M9. Personal packs must never enter a distribution.
module.exports = {
  appId: 'app.nihon.desktop',
  productName: 'Nihon',
  files: [
    'apps/desktop/dist/**',
    'apps/desktop/dist-electron/**',
    'package.json',
    '!packs{,/**}',
    '!**/packs{,/**}',
    '!**/KHS{,/**}',
    '!**/work{,/**}',
    '!**/test-results{,/**}',
  ],
  asarUnpack: ['**/guardian.cjs', '**/bootstrap/**', '**/*.node'],
};
