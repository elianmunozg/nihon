/** Verified against the official release API and Checksums.sha256; never resolves latest. */
export const SUWAYOMI_VERSION = 'v2.4.2366';
export const SUWAYOMI_JAR_SHA256 =
  'af9feb20af9d7ebe9e30769e6c6ebc7fc7ab1c447388d42e0280b1da5fe07bfd';
// Bundled releases omit only res/raw/fallbackring.ogg; all other compressed entries are preserved.
export const SUWAYOMI_BUNDLED_JAR_SHA256 =
  '1523d5daf440dc5941cb9587b9ada070689fd63db81f55c41a96df71c3baecac';

export interface SuwayomiAsset {
  name: string;
  bytes: number;
  sha256: string;
  format: 'zip' | 'tar.gz';
}

const assets: Readonly<Record<string, SuwayomiAsset>> = {
  'win32-x64': {
    name: `Suwayomi-Server-${SUWAYOMI_VERSION}-windows-x64.zip`,
    bytes: 343_828_201,
    sha256: 'b955f374a8d94b8d1c2750ae28fa7eb2066b479957561b5ba9cf8ac993c8fc13',
    format: 'zip',
  },
  'linux-x64': {
    name: `Suwayomi-Server-${SUWAYOMI_VERSION}-linux-x64.tar.gz`,
    bytes: 337_841_487,
    sha256: '7a469f8c820e65305f795d61f1776c783919884531497b587bdff898a7e0fa73',
    format: 'tar.gz',
  },
  'darwin-arm64': {
    name: `Suwayomi-Server-${SUWAYOMI_VERSION}-macOS-arm64.tar.gz`,
    bytes: 329_964_641,
    sha256: '3b269855928070253a4d9f7c4a57d9ff99d0272102410233c459b02a732e87e7',
    format: 'tar.gz',
  },
  'darwin-x64': {
    name: `Suwayomi-Server-${SUWAYOMI_VERSION}-macOS-x64.tar.gz`,
    bytes: 336_352_325,
    sha256: '18768b2e3b7fb25bf3eff9e4b4b14b6235b2dfea320701ab172ea7f902eeb97e',
    format: 'tar.gz',
  },
};

export function getSuwayomiAsset(
  platform: NodeJS.Platform = process.platform,
  arch: string = process.arch,
): SuwayomiAsset {
  const asset = assets[`${platform}-${arch}`];
  if (!asset) {
    throw new Error(
      `Suwayomi ${SUWAYOMI_VERSION} has no verified bundled-JRE build for ${platform}/${arch}. Supported targets: Windows x64, Linux x64, macOS x64 and arm64.`,
    );
  }
  return asset;
}

export function getAssetUrl(asset: SuwayomiAsset): string {
  return `https://github.com/Suwayomi/Suwayomi-Server/releases/download/${SUWAYOMI_VERSION}/${asset.name}`;
}
