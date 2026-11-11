// @vitest-environment node
import { expect, it } from 'vitest';
import { assertAssetAllowed, ORIGINAL_IMAGE_SHA256 } from '../../scripts/asset-policy';
it('rejects personal media, aliases, fixtures and unreviewed wallpapers, including inside vendors', () => {
  for (const path of [
    'audio/original.wav',
    'Packs/anything/manifest.json',
    'KHS/file.txt',
    'Voicy_ Item Get.mp3',
    '8941343-game-balance-in-kingdom-hearts-ii-89351553.JPG',
    'image/wall.png',
    'tests/fixture.json',
    'main.cjs.map',
    '../escape',
  ])
    expect(() => assertAssetAllowed(path)).toThrow();
  expect(() => assertAssetAllowed('res/raw/fallbackring.ogg', undefined, true)).toThrow(
    'audio/video',
  );
  expect(() => assertAssetAllowed('res/drawable/vendor.png', undefined, true)).not.toThrow();
  expect(() =>
    assertAssetAllowed('resources/app-icon.png', ORIGINAL_IMAGE_SHA256[0]),
  ).not.toThrow();
});
