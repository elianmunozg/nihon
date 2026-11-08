import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const KHS_FIXTURE_FILENAMES = [
  'Voicy_ Item Get.mp3',
  'Voicy_Cancel.mp3',
  'Voicy_Cursor Move.mp3',
  'Voicy_Error Select.mp3',
  'Voicy_Save_Load.mp3',
  'Voicy_Select.mp3',
] as const;

/** Tiny original sine-wave PCM fixtures. Content sniffing identifies WAV regardless of test filename. */
export function sineWaveWav(seconds = 0.12, frequency = 440, sampleRate = 8000): Buffer {
  const samples = Math.round(seconds * sampleRate);
  const data = Buffer.alloc(44 + samples * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(data.length - 8, 4);
  data.write('WAVE', 8);
  data.write('fmt ', 12);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(sampleRate, 24);
  data.writeUInt32LE(sampleRate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples * 2, 40);
  for (let index = 0; index < samples; index += 1) {
    data.writeInt16LE(
      Math.round(Math.sin((index / sampleRate) * Math.PI * 2 * frequency) * 3276),
      44 + index * 2,
    );
  }
  return data;
}

export async function writeKhsFixtures(directory: string): Promise<void> {
  await mkdir(directory, { recursive: true });
  for (const [index, name] of KHS_FIXTURE_FILENAMES.entries()) {
    await writeFile(join(directory, name), sineWaveWav(0.12, 330 + index * 50));
  }
}
