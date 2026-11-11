import { expect, it } from 'vitest';
import { FrameHealth } from './frame-health';
it('requires sustained foreground slowness and ignores hidden pauses and occasional spikes', () => {
  const health = new FrameHealth();
  let triggered = false;
  for (let now = 1; now < 16000; now += 16) triggered ||= health.sample(now, true);
  expect(triggered).toBe(false);
  health.sample(20000, false);
  health.sample(60000, false);
  for (let now = 60001; now < 64100; now += 50) expect(health.sample(now, true)).toBe(false);
  for (let now = 64101; now < 69000; now += 50) triggered ||= health.sample(now, true);
  expect(triggered).toBe(true);
  health.reset();
  expect(health.sample(90000, true)).toBe(false);
});
