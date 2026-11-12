# Nihon

An original navy, cyan and gold desktop manga reader. Electron hosts the React interface; a private, pinned **Suwayomi-Server v2.4.2366** supplies the extension backend. Windows x64 is the tested release target.

[Español](README.es.md) · [Release and build guide](docs/RELEASE.md) · [Known issues](docs/KNOWN_ISSUES.md) · [Architecture](docs/ARCHITECTURE.md)

## Features

- Source browsing, dynamic filters, manga details, categories and a persistent library.
- Four reader styles, saved progress, keyboard/gamepad controls and optional WebGPU/WebGL shader enhancement.
- Updates, history, download queues and reading saved chapters offline.
- Reviewed backup/restore, settings, onboarding, diagnostics and English/Spanish interface catalogs.
- Personal audio and wallpaper packs, a Sound Mapper and original procedural menu sounds. No music is distributed.
- Verified sidecar downloads, loopback-only binding, a bundled JRE and process-tree cleanup.

Screenshot placeholders: main menu; categorized library; reader with generated/original test pages; Settings and Sound Mapper. No third-party manga screenshots are included.

## Install and first run

Use 64-bit Windows with an interactive desktop and a writable per-user profile. No administrator account, Node.js or separately installed Java is required for packaged builds. GPU enhancement is optional; Vulkan/AI sidecars are unavailable. Linux/macOS configuration exists but has not been built or tested.

Choose an artifact from `release/online` or `release/offline` after building, or obtain one from a release you trust:

| Build   | Installer                           | Portable                               | First startup                                               |
| ------- | ----------------------------------- | -------------------------------------- | ----------------------------------------------------------- |
| Online  | `Nihon-1.0.0-online-setup-x64.exe`  | `Nihon-1.0.0-online-portable-x64.exe`  | Downloads and verifies the pinned 344 MB server/JRE archive |
| Offline | `Nihon-1.0.0-offline-setup-x64.exe` | `Nihon-1.0.0-offline-portable-x64.exe` | Uses the included verified server/JRE                       |

Run the installer, choose your per-user installation folder, then open Nihon. The portable executable needs no installation and extracts its application files temporarily on each launch. **Both keep persistent data in `%APPDATA%\Nihon`**, rather than beside the executable. Offline packaging removes one unused upstream ringtone resource; code and all remaining compressed JAR entries are preserved. See [the derivation and hashes](docs/RELEASE.md).

The loading screen shows actual service states/download bytes, diagnostics and Retry. Setup lets you choose a sound pack, optionally add a repository and choose content visibility. It can be skipped and rerun from Settings → About. A fresh profile has **no extension repositories**, no manga and no bundled content. Suwayomi's built-in Local source is expected.

Open **Extensions → Manage repositories**, enter an index URL from a repository you trust, and choose Add repository. Nihon validates it and explains extension trust before the first installation. Install an extension, open **Browse**, select an enabled source, then open a title. Add it to a library category or open a chapter. Neither the application nor this documentation supplies a repository by default.

Closing Nihon stops its private Java server. Uninstall removes application files and defaults to keeping settings, library, downloads and packs. Interactive uninstall offers a separate deletion confirmation. Silent uninstall keeps data unless `/DELETEUSERDATA` is explicitly supplied; files outside Nihon's own user-data folder are retained.

## Personal audio and wallpapers

Open **Settings → Audio → Open packs folder**. Create `packs/<pack-name>/manifest.json` in that user-data folder and put your own files in its `music`, `sfx` and `wall` directories. Follow [AUDIO_PACKS.md](docs/AUDIO_PACKS.md), reload packs and select yours. Sound Mapper previews files and saves event assignments. Missing music stays silent; absent wallpaper uses the original animated starfield. Audio unlocks after your first interaction.

Supported audio: MP3, Ogg, WAV, FLAC and M4A. Wallpapers: JPG, PNG, WebP, GIF, MP4 and WebM. Configure per-screen backgrounds, fit/dim/blur, video/static mode and music levels in Settings. The copy-only importer is available from a source checkout:

```powershell
npm run pack:import -- "C:\path with spaces\My Sounds" --name "My Pack"
```

Original files are never moved or modified. The app reads only its own packs directory at runtime. Personal media must never be committed or bundled. Empty music/wallpaper sections are valid.

## Controls

| Action         | Keyboard            | Standard gamepad         |
| -------------- | ------------------- | ------------------------ |
| Move focus     | Arrows              | D-pad / left stick       |
| Confirm / open | Enter               | A                        |
| Back / cancel  | Esc                 | B                        |
| Switch tabs    | Page Up / Page Down | Bumpers                  |
| Library action | X                   | X                        |
| Filters        | Y                   | Y                        |
| Fullscreen     | F11                 | Settings / mapped action |

Prompts follow the last input device. Settings → Controls supports rebinding, conflicts and deadzones. Physical controller hardware remains unverified; automated checks simulate a standard gamepad. See [READER.md](docs/READER.md) for reader-specific controls, [SETTINGS.md](docs/SETTINGS.md) for defaults and [THEMING.md](docs/THEMING.md) for accessibility, Simple mode and UI scale.

## Build and test

Use Node.js **24 LTS** (minimum 22.18.0) and npm 10+. Run from the repository root:

```powershell
npm ci
npm run dev
npm run check
npm run test:integration
npm run dist -- --variant=all
npm run audit:assets
npm run test:packaged
```

`dist` defaults to online; `--variant=offline` includes the JRE/server. `--variant=all` builds both installers and portable executables and audits their actual contents. Production output has no source maps, test fixtures, user packs or development dependencies. Packaged tests run silent per-user installation, the real portable launcher, first boot, failed-download recovery, settings/packs, normal shutdown and both data-removal policies in temporary profiles. They refuse to run over an existing Nihon installation.

`npm run codegen` introspects the running pinned server through its connection marker and regenerates committed schema/types. `npm run build:bootstrap` is needed only after changing the original Java lifecycle adapter. See [AGENTS.md](AGENTS.md) for all contributor commands, [PERF.md](docs/PERF.md) for measured startup/memory and [RELEASE.md](docs/RELEASE.md) for signing, CI and the partially completed clean-machine checklist. Auto-update is disabled.

## FAQ and troubleshooting

**Server will not start?** Open Show diagnostics, read the message and Retry. Online first boot needs GitHub access and sufficient disk space for the archive and extracted JRE. Cached/offline startup does not need that download. Export redacted diagnostics from Advanced settings if the failure persists.

**Port already in use?** Default startup chooses a free loopback port. Remove an explicit Advanced port override or choose a free one, then restart the service. Do not expose the server on an external interface.

**SmartScreen or antivirus warning?** These local builds are unsigned. Verify the artifact SHA-256 against `asset-audit.json` from a trusted source and inspect the signature. Check quarantine for a missing Java/runtime file, then Retry after resolving it. Do not disable antivirus protection. Signing and behavior on a truly clean PC remain unverified.

**No audio?** Interact once, check master/music/SFX mute and volumes, reload/select the pack and try Sound Mapper preview. The default pack has no music. Unsupported or broken manifests show a readable error. Page-turn sound is silent by default and can reuse the cursor sound at 15% volume.

**Gamepad not detected?** Focus the window, connect a standard controller before trying it, and check Controls mapping/deadzone. Native dropdowns remain keyboard editable. Hardware-specific mappings need a real-device check.

**Vulkan enhancement unavailable?** External waifu2x/Real-ESRGAN downloaders and models were not implemented in M6 and are not added by packaging. Use Off, Fast or Quality shader modes. WebGL/smoothing handles unavailable WebGPU; a challenged source may still require unsupported WebView behavior.

**Can I restore a Mihon/Tachiyomi backup?** Settings → Backup validates supported `.tachibk`/`.proto.gz` data and creates a safety backup before confirmed restore. The pinned server has limited restore cancellation/reporting. A populated personal backup has not been supplied for the final manual verification; see [BACKUPS.md](docs/BACKUPS.md).

**Is this a clean-machine certification?** No. Local tests use isolated environment folders without admin rights or Windows Sandbox. Defender/SmartScreen, missing system components and machine-wide installation are not covered. [KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) keeps the real-PC/VM test pending.

## Licenses and responsibility

Settings → About shows generated npm and bundled-binary notices. Electron/Chromium, the Suwayomi MPL-2.0 notice, JRE component licenses and shader MIT notices accompany the app. [CREDITS.md](docs/CREDITS.md) records provenance and optional components. This repository does not grant rights to third-party media or user-selected extensions.

Third-party extensions and content are **not provided or endorsed** by this project. You are responsible for the repositories, code and content you install or read. Nihon is not affiliated with **Square Enix, Disney, Tachiyomi/Mihon or Suwayomi**. Its name, icon, menu art and procedural sounds are original; no game logos, fonts, character art, copied textures or soundtrack are included.
