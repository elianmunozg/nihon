import { basename } from 'node:path';
export const USER_PACK_FILENAMES = [
  'Voicy_ Item Get.mp3',
  'Voicy_Cancel.mp3',
  'Voicy_Cursor Move.mp3',
  'Voicy_Error Select.mp3',
  'Voicy_Save_Load.mp3',
  'Voicy_Select.mp3',
  '8941343-game-balance-in-kingdom-hearts-ii-89351553.jpg',
] as const;
// Default sounds are synthesized. No recorded audio/video files are approved for distribution.
export const ORIGINAL_MEDIA_SHA256: readonly string[] = [];
export const ORIGINAL_IMAGE_SHA256 = [
  '4dab377cb95ff7e614f0a91f7af2ceb64ba970b7908da5a057922546be42bb5f',
  '5ea94a1a06eb470e94a2ee2b2a9812971e6816296f58cd60e38d0f73e6cd7981',
];
export const isMedia = (name: string) =>
  /\.(mp3|ogg|wav|flac|m4a|aac|opus|wma|aif|aiff|au|amr|mid|midi|mp4|webm|mov|avi|mkv|mpg|mpeg|wmv)$/i.test(
    name,
  );
export const isImage = (name: string) => /\.(png|jpe?g|webp|gif|avif|svg|ico|bmp)$/i.test(name);
const normalized = (name: string) =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .trim();
export function assertAssetAllowed(name: string, hash?: string, vendorArchive = false): void {
  const path = name.replaceAll('\\', '/').replace(/^\/+/, '');
  if (path.split('/').some((part) => part === '..') || path.includes('\0') || path.includes(':'))
    throw new Error(`Unsafe artifact path: ${name}`);
  if (
    USER_PACK_FILENAMES.some((file) => normalized(file) === normalized(basename(path))) ||
    /(^|\/)(packs|KHS)(\/|$)/i.test(path)
  )
    throw new Error(`Personal pack material is forbidden: ${name}`);
  if (isMedia(path) && (!hash || !ORIGINAL_MEDIA_SHA256.includes(hash)))
    throw new Error(`Unapproved audio/video: ${name}`);
  if (vendorArchive) return; // Pinned upstream JARs contain licensed Android/JRE UI resources.
  if (isImage(path) && (!hash || !ORIGINAL_IMAGE_SHA256.includes(hash)))
    throw new Error(`Unreviewed image/wallpaper: ${name}`);
  if (/\.map$/i.test(path) || /(^|\/)(tests?|fixtures?|__tests__)(\/|$)/i.test(path))
    throw new Error(`Development material in the application: ${name}`);
}
