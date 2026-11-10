# Nihon

A Windows-first desktop manga reader with an original midnight-blue command-menu interface. Electron hosts the React frontend; a private Suwayomi-Server process supplies the extension-compatible backend. Nihon does not implement an Android extension runtime.

## Current milestone: M4

M1 adds a managed **Suwayomi v2.4.2366** sidecar with its own bundled Java runtime, verified downloads and cache, startup progress, diagnostics, retry, and a typed GraphQL connection. After boot, the connection screen shows the real server version and counts of installed extensions, sources, categories, and repositories. The menu opens automatically once the service is ready; server diagnostics remain available from its footer.

M2 + M3 add original command-menu components, one keyboard/gamepad focus controller, two palettes, the component gallery, private audio packs, a sound mapper, and wallpaper playback. M4 adds repository management, extension install/update/uninstall, filters and source visibility/pins. Manga browsing, the reader, downloads, backup import, and installers remain later milestones. Nihon configures no extension repositories. A fresh server includes Suwayomi's built-in Local source, so one source with zero installed extensions is expected.

## Run locally

Use Node.js 24 LTS and npm 10 or newer. The minimum Node.js version is 22.18.0, required by the pinned GraphQL Code Generator toolchain. Windows x64 is the verified runtime target.

```powershell
npm ci
npm run dev
```

Run commands from the repository root. `dev` starts Vite and Electron, then prepares Suwayomi. First use downloads Electron if needed and the official Suwayomi Windows archive, approximately 344 MB, unless a verified bundled or cached copy exists. The sidecar archive is checked against its pinned byte count and SHA-256 before extraction. Later launches reuse the verified cache and can start offline. No system Java installation or account is required.

Renderer changes hot reload; restart `npm run dev` after changing main, preload, or guardian code. Closing the desktop window stops the sidecar before the development command exits. The loading screen shows download bytes and lifecycle state. Use **Show diagnostics** to inspect recent logs and **Retry** if startup fails.

The server binds only to `127.0.0.1` on a port chosen at runtime. Its data is separate from any existing Suwayomi installation: `%APPDATA%\Nihon\suwayomi\data` on a normal Windows launch. Runtime downloads, extracted files, and diagnostic logs live beside that directory. No port such as 4567 is assumed to be free.

Portable assets are also selected for Linux x64 and macOS x64/arm64, but those platforms have not been run in this milestone. The pinned release has no supported Windows arm64 or Linux arm64 bundled-JRE archive; Nihon reports those combinations clearly.

## Regenerate the API contract

Start Nihon and wait for the connected-server screen. In a second terminal from the same repository, run:

```powershell
npm run codegen
```

The script reads the live connection marker under Nihon's user-data directory, introspects that endpoint, verifies the running release, validates the operation documents, and regenerates the committed schema snapshot and TypeScript output. `NIHON_USER_DATA_DIR` can select an isolated profile; `NIHON_GRAPHQL_ENDPOINT` can explicitly select its loopback `/api/graphql` endpoint. There is no fixed-port fallback. Codegen outputs contain no endpoint, process ID, or timestamp, so identical schemas produce identical artifacts.

The urql client exposes typed operations for server information, installed extensions, sources, server settings, categories, and extension repositories. This server version changes repositories through `extensionStores` queries and dedicated add/remove mutations; repository URLs cannot be changed through `setSettings`.

## Extensions and sources

Open **Extensions → Manage repositories**, enter your trusted repository index URL and select **Add repository**. New profiles start empty. Suwayomi can migrate a legacy JSON index URL to a newer canonical protobuf index; the repository dialog shows the stored result. Available/Installed/Updates tabs have search, multiple language selection, adult-content visibility and sorting. Refresh reports failed repositories individually; successful actions update the cached lists. The first install explains third-party extension trust, with an optional remembered acknowledgement that can be reset in Settings.

Open **Browse** to manage the sources supplied by installed extensions. Sources are grouped by language and can be pinned or disabled. These preferences are saved in Suwayomi client metadata and survive restart. Disabling controls access in Nihon; it does not unload extension code from the server. Selecting an enabled source opens an explicit M5 placeholder. Recently updated sorts by successful installs/updates on this device because the server has no release timestamp. Long lists render a bounded window and include previous/next row buttons for keyboard and gamepad navigation.

## Validate

```powershell
npm run check
```

The aggregate check runs formatting, lint, strict typechecking, unit tests, and real Electron smoke tests. E2E setup builds the app and prepares a verified shared test runtime; the test windows use isolated temporary profiles. The first test-runtime setup may download the release. The tests exercise boot-to-GraphQL, diagnostics, keyboard/gamepad navigation, persisted appearance/audio, normal shutdown, forced Electron termination, and repository/extension/source flows with mocked GraphQL.

Run the heavier real-server integration suite separately:

```powershell
npm run test:integration
```

It provisions a cold cache, queries the actual server with generated operations, checks cached startup, and verifies Java/guardian process cleanup. CI skips this suite unless `NIHON_RUN_INTEGRATION=1`. `NIHON_TEST_ARCHIVE` can supply an already downloaded official archive; its size and checksum are still verified. The E2E tests require an interactive desktop session. Generated test reports and runtime data are ignored by Git.

M4 verification on Windows on 2026-11-10: 133 unit tests and six Electron E2E scenarios, formatting, lint, strict typechecking and build. Live code generation succeeded against the pinned server. The real-repository check installed xkcd and confirmed a disabled/pinned source survived an app/server restart. See [MILESTONES.md](docs/MILESTONES.md) for verification details and limits, including the sidecar integration suite and cleanup guarantees.

Individual commands:

| Command                    | Purpose                                                               |
| -------------------------- | --------------------------------------------------------------------- |
| `npm run dev`              | Start the development app                                             |
| `npm start`                | Launch the previously built app                                       |
| `npm run build`            | Build main, preload, guardian, and renderer; verify the Java adapter  |
| `npm run build:bootstrap`  | Rebuild the original Java lifecycle adapter after changing its source |
| `npm run codegen`          | Introspect the running pinned server and regenerate schema/types      |
| `npm run typecheck`        | Check strict TypeScript across the workspace                          |
| `npm run lint`             | Run ESLint                                                            |
| `npm run format`           | Format source and documentation                                       |
| `npm run format:check`     | Check Prettier formatting                                             |
| `npm test`                 | Run Vitest once                                                       |
| `npm run test:e2e`         | Launch the built app for Playwright smoke tests                       |
| `npm run test:integration` | Exercise the real sidecar, cache, operations, and process cleanup     |
| `npm run check`            | Run the aggregate verification sequence                               |

`build` produces application build output, not a Windows installer. Installer and portable builds are the M9 deliverables; a `dist` command will be added with that milestone.

## Repository map

```text
apps/desktop/       Electron main, preload, and React renderer
packages/ui/        Original reusable visual components
packages/api-client/ Introspected schema, generated types/documents, and urql client
packages/audio/     Validated packs, Web Audio engine, and copy-only importer
audio-packs/        Documented pack template; no bundled music
docs/               Architecture, decisions, credits, and roadmap
```

Read [AGENTS.md](AGENTS.md) before changing the project. [DECISIONS.md](docs/DECISIONS.md) records implementation choices, [ARCHITECTURE.md](docs/ARCHITECTURE.md) separates current behavior from planned integration, and [MILESTONES.md](docs/MILESTONES.md) tracks remaining work. The original request is preserved in [BRIEF.md](docs/BRIEF.md).

## Java adapter development

Normal builds use the checked-in original Java adapter classes and verify their source/class hashes; they do not need a JDK. The adapter gives Java a stdin lifetime channel so normal close and a broken guardian pipe can run JVM shutdown hooks on Windows.

After changing `NihonSidecarBootstrap.java`, set `NIHON_JAVA` to a Java 21+ executable, such as the downloaded bundled JRE, and run `npm run build:bootstrap`. The development script downloads a pinned, checksummed Eclipse ECJ compiler and regenerates the Java 17 target classes and manifest. It does not modify the Suwayomi JAR.

## Personal sounds and wallpapers

Import your own folder with `npm run pack:import -- "C:\Users\elian\Downloads\KHS" --name KHS`. The command copies media into `%APPDATA%\Nihon\packs\KHS`; it never moves or changes the originals. The default KHS preset recognizes Error Select before Select and supports one file for several events. Re-import preserves SFX mappings while discovering new music and wallpaper files.

Open Settings → Audio, choose the pack, and use Sound Mapper for previews, assignments and test events. Master/music/SFX volumes, per-event mute, page-turn cursor reuse, reader music level, wallpaper fit/dim/blur/static frame, and low-CPU mode persist locally. Empty music stays silent; missing wallpapers use the original animated starfield. Playback unlocks after the first keyboard, pointer, or controller interaction. No personal media is included in this repository or build.

The Component gallery opens `#/demo`, the file-based desktop equivalent of `/demo`. D-pad/arrows move focus, A/Enter selects, B/Esc backs out, and bumpers/PageUp/PageDown switch tabs. See [AUDIO_PACKS.md](docs/AUDIO_PACKS.md), [THEMING.md](docs/THEMING.md), and [PACK_IMPORT_NOTES.md](docs/PACK_IMPORT_NOTES.md).

## Remaining work

M4 is next: extension and source management. KCEF is disabled in M1; source challenge/WebView behavior and extension compatibility have not been exercised. Packaging remains M9, including installers and a final bundled-resource layout.

The visual design uses original CSS/SVG assets and system fonts. No game artwork, game fonts, soundtrack, or sound effects are included. See [CREDITS.md](docs/CREDITS.md).
