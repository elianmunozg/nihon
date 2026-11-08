# Audio packs

M0 contains an empty example manifest only. Pack discovery, file playback, procedural SFX, audio settings, crossfades, ducking, and autoplay unlocking will be implemented in M3. Dropping a folder into `audio-packs/` does not play audio in this milestone.

## Planned folder layout

```text
audio-packs/
  my-pack/
    manifest.json
    music/
      evening.ogg
    sfx/
      confirm.wav
```

Only use audio you have permission to use. Do not redistribute game soundtracks or extracted game effects. Supported file formats are planned to be MP3, Ogg, WAV, and FLAC, subject to actual Electron codec validation in M3.

## Proposed version 1 manifest

The checked-in `audio-packs/example/manifest.json` is a silent template with no missing media references. This contract may be refined when the engine is implemented. The following illustrates a user pack after supplying the referenced files:

```json
{
  "schemaVersion": 1,
  "id": "my-pack",
  "name": "My evening pack",
  "author": "Your name",
  "music": {
    "menu": {
      "shuffle": false,
      "tracks": [
        {
          "file": "music/evening.ogg",
          "loopStart": 2,
          "loopEnd": 120
        }
      ]
    }
  },
  "sfx": {
    "confirm": "sfx/confirm.wav"
  }
}
```

Paths are relative to the pack directory. The loader must reject absolute paths, traversal, unsupported formats, missing files, and invalid loop ranges. Loop points are seconds and must satisfy `0 <= loopStart < loopEnd <= duration`. Missing contexts remain silent; missing SFX may use original procedural defaults once implemented.

The vocabulary exported by `packages/audio` defines music contexts as `menu`, `library`, `browse`, `reader`, `settings`, and `downloads`.

The exported SFX events are `cursor-move`, `confirm`, `cancel`, `menu-open`, `menu-close`, `tab-switch`, `error`, `success`, `download-complete`, `page-turn`, `chapter-complete`, `add-to-library`, `new-updates`, and `extension-installed`. These type-level names do not yet trigger playback.

## Engine requirements for M3

- Unlock audio after the first deliberate user interaction.
- Persist master, music, and SFX volumes; allow category mute and pack reload.
- Crossfade context music, support playlist shuffle and loop points, and duck music while SFX play.
- Rate-limit cursor movement effects.
- Offer reader volume reduction/mute and optional pause on window blur.
- Keep the shipped BGM silent unless a licensed track has been verified and documented in `CREDITS.md`.
