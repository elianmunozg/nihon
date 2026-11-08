import type { AudioEvent } from './manifest';

const notes: Record<AudioEvent, readonly number[]> = {
  cursorMove: [1046],
  confirm: [659, 988],
  cancel: [523, 349],
  menuOpen: [523, 784],
  menuClose: [440, 330],
  tabSwitch: [880],
  pageTurn: [1046],
  error: [196, 155],
  success: [659, 831, 988],
  addToLibrary: [523, 659, 784],
  chapterComplete: [587, 784, 1174],
  downloadComplete: [659, 880],
  updatesFound: [784, 1046],
  extensionInstalled: [523, 784, 1046],
};

/** Original mathematical tones, generated in memory; no recorded/game audio. */
export function synthesize(context: AudioContext, event: AudioEvent): AudioBuffer {
  const frequencies = notes[event];
  const duration =
    event === 'cursorMove' || event === 'tabSwitch'
      ? 0.055
      : event === 'error'
        ? 0.18
        : 0.07 * frequencies.length;
  const buffer = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * duration),
    context.sampleRate,
  );
  const channel = buffer.getChannelData(0);
  const segment = duration / frequencies.length;
  for (let index = 0; index < channel.length; index += 1) {
    const time = index / context.sampleRate;
    const noteIndex = Math.min(frequencies.length - 1, Math.floor(time / segment));
    const local = time - noteIndex * segment;
    const frequency = frequencies[noteIndex] ?? 659;
    const envelope = Math.min(1, local / 0.002) * Math.exp((-5 * local) / segment);
    channel[index] =
      envelope *
      0.22 *
      (Math.sin(2 * Math.PI * frequency * local) +
        0.17 * Math.sin(4 * Math.PI * frequency * local));
  }
  return buffer;
}
