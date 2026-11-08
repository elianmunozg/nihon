import { z } from 'zod';

export const AUDIO_EVENTS = [
  'cursorMove',
  'confirm',
  'cancel',
  'menuOpen',
  'menuClose',
  'tabSwitch',
  'pageTurn',
  'error',
  'success',
  'addToLibrary',
  'chapterComplete',
  'downloadComplete',
  'updatesFound',
  'extensionInstalled',
] as const;
export const MUSIC_CONTEXTS = [
  'mainMenu',
  'library',
  'browse',
  'reader',
  'settings',
  'downloads',
] as const;
export const WALLPAPER_SLOTS = [
  'global',
  'mainMenu',
  'library',
  'browse',
  'reader',
  'settings',
  'downloads',
] as const;
export const AUDIO_EXTENSIONS = ['.mp3', '.ogg', '.wav', '.flac', '.m4a'] as const;
export const WALLPAPER_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
] as const;
export type AudioEvent = (typeof AUDIO_EVENTS)[number];
export type MusicContext = (typeof MUSIC_CONTEXTS)[number];
export type AudioContextName = MusicContext;
export type WallpaperSlot = (typeof WALLPAPER_SLOTS)[number];

export function isSafePackPath(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 500 &&
    !value.includes('\\') &&
    !value.includes('\0') &&
    !value.includes(':') &&
    !value.startsWith('/') &&
    !value.split('/').some((part) => !part || part === '.' || part === '..')
  );
}

const relativePath = z
  .string()
  .refine(isSafePackPath, 'Use a relative pack path without traversal or backslashes.');
const audioPath = relativePath.refine(
  (value) => AUDIO_EXTENSIONS.some((extension) => value.toLowerCase().endsWith(extension)),
  'Unsupported audio extension.',
);
const wallpaperPath = relativePath.refine(
  (value) => WALLPAPER_EXTENSIONS.some((extension) => value.toLowerCase().endsWith(extension)),
  'Unsupported wallpaper extension.',
);

export const packManifestSchema = z
  .object({
    schemaVersion: z.literal(1).default(1),
    name: z.string().trim().min(1).max(80),
    music: z.partialRecord(z.enum(MUSIC_CONTEXTS), z.array(audioPath).max(100)).default({}),
    sfx: z.partialRecord(z.enum(AUDIO_EVENTS), audioPath).default({}),
    wallpapers: z.partialRecord(z.enum(WALLPAPER_SLOTS), wallpaperPath).default({}),
    files: z
      .array(
        z
          .object({
            path: relativePath,
            kind: z.enum(['sfx', 'music', 'wall']),
            duration: z.number().finite().nonnegative().optional(),
            bytes: z.number().int().nonnegative().optional(),
          })
          .strict(),
      )
      .max(2000)
      .optional(),
    shuffle: z.partialRecord(z.enum(MUSIC_CONTEXTS), z.boolean()).optional(),
    loopPoints: z
      .record(
        relativePath,
        z
          .object({
            start: z.number().finite().nonnegative(),
            end: z.number().finite().positive(),
          })
          .strict()
          .refine((value) => value.end > value.start, 'Loop end must follow loop start.'),
      )
      .optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const paths = value.files?.map((file) => file.path) ?? [];
    if (new Set(paths).size !== paths.length)
      context.addIssue({
        code: 'custom',
        path: ['files'],
        message: 'File inventory paths must be unique.',
      });
  });

export type PackManifest = z.infer<typeof packManifestSchema>;
export type PackFile = NonNullable<PackManifest['files']>[number];

export function validateManifest(value: unknown): PackManifest {
  return packManifestSchema.parse(value);
}

export const DEFAULT_PACK: PackManifest = {
  schemaVersion: 1,
  name: 'Starlight Synth',
  music: {},
  sfx: {},
  wallpapers: {},
  files: [],
};
