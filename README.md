# Nihon

A Windows-first desktop manga reader with an original midnight-blue command-menu interface. Electron hosts the React frontend; a private Suwayomi-Server process supplies the extension-compatible backend. Nihon does not implement an Android extension runtime.

## Current milestone: M8

M1 adds a managed **Suwayomi v2.4.2366** sidecar with its own bundled Java runtime, verified downloads and cache, startup progress, diagnostics, retry, and a typed GraphQL connection. After boot, the connection screen shows the real server version and counts of installed extensions, sources, categories, and repositories. The menu opens automatically once the service is ready; server diagnostics remain available from its footer.

M2 + M3 add original command-menu components, one keyboard/gamepad focus controller, two palettes, the component gallery, private audio packs, a sound mapper, and wallpaper playback. M4 adds repository management and extension/source controls. M5 adds source browsing/search/filters, manga details, chapter flags, and a category-based library with private cover/snapshot caches. M6 adds the reader and optional shader enhancement; M7 adds updates, history, downloads and offline chapters. M8 adds reviewed backup/restore, complete Settings, rebindable controls, English/Spanish interface catalogs, first-run setup, error recovery and measured performance improvements. See [BACKUPS.md](docs/BACKUPS.md), [SETTINGS.md](docs/SETTINGS.md) and [PERF.md](docs/PERF.md). Nihon configures no extension repositories. A fresh server includes Suwayomi's built-in Local source, so one source with zero installed extensions is expected. Installers remain M9.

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

Open **Browse** to manage the sources supplied by installed extensions. Sources are grouped by language and can be pinned or disabled. These preferences are saved in Suwayomi client metadata and survive restart. Disabling controls access in Nihon; it does not unload extension code from the server. Selecting an enabled source opens its Browse screen. Recently updated extension sorting uses successful installs/updates on this device because the server has no release timestamp. Long lists render a bounded window and include previous/next row buttons for keyboard and gamepad navigation.

## Browse, manga and Library

Choose an enabled source, use **Popular / Latest / Search**, and open **Source filters** for its generated controls. Latest appears only when supported. Searches debounce and old requests cancel on navigation; additional pages load near the end of the grid or through **Load more titles**. The Settings → **Library & Browse** adult-content filter defaults on. Because this server exposes warnings at source level, it hides both adult and mixed sources rather than guessing individual titles' ratings.

Open a cover for metadata, description, genres and chapters. **Add to library** opens a category picker that can also create a category. Chapter search/order/filters and selection support mark read/unread, mark previous as read and bookmark actions. The progress gauge and library unread badges use server state. **Start reading / Resume** and chapter buttons open the reader, with four styles, both directions, fit/zoom/pan controls, progress synchronization and global/per-manga preferences. Reader preferences offer **Off / Fast / Quality** shader upscaling and sharpness, with WebGPU, WebGL and smoothing fallbacks. See [READER.md](docs/READER.md) for controls, pairing and resource limits. Optional external AI/Vulkan upscaling is not implemented.

For a mixed source such as Weeb Central, uncheck **Settings → Library & Browse → Hide NSFW sources and content in Browse** to expose it. New profiles retain the default-on content filter. The real M6 check used the already-installed source to read One Piece chapter 1 (57 pages), verified both shader modes through WebGPU in all styles/directions, and resumed on page 5 after restart. Personal preferences were restored afterward; no repository, extension or sample manga content was bundled.

Library includes **All**, server categories, category management, filters, local search, sorting and multiple selection. Use **Library filters** to save a category's cover size/display options; Settings supplies defaults. Controller X adds/removes the focused title, Y opens filters, A opens a cover, B goes back and bumpers switch tabs. Keyboard X/Y and Page Up/Down offer the same actions. Native controls remain keyboard editable. Controller input is tested through simulation; physical mappings are not verified.

After service startup, the saved library appears immediately and revalidates in the background. Its validated snapshot and covers live under `%APPDATA%\Nihon\library-cache`, separate from the source tree. Covers have a 32 MiB memory budget, a 256 MiB disk budget, a 16 MiB per-image limit and at most four concurrent loads. Snapshot writes are atomic and limited to 16 MiB. Unavailable covers use original geometry. Runtime media and manga metadata are never bundled or committed.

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

See [MILESTONES.md](docs/MILESTONES.md) for verification counts and limits. M5's real-source check browsed the installed xkcd (EN) source, loaded 3,321 chapters, added the manga to a category and confirmed it persisted after a full app/server restart. Live code generation succeeded against the restarted pinned server. Generated test content contains no third-party manga images.

Individual commands:

| Command                                           | Purpose                                                               |
| ------------------------------------------------- | --------------------------------------------------------------------- |
| `npm run dev`                                     | Start the development app                                             |
| `npm start`                                       | Launch the previously built app                                       |
| `npm run build`                                   | Build main, preload, guardian, and renderer; verify the Java adapter  |
| `npm run build:bootstrap`                         | Rebuild the original Java lifecycle adapter after changing its source |
| `npm run codegen`                                 | Introspect the running pinned server and regenerate schema/types      |
| `npm run typecheck`                               | Check strict TypeScript across the workspace                          |
| `npm run lint`                                    | Run ESLint                                                            |
| `npm run format`                                  | Format source and documentation                                       |
| `npm run format:check`                            | Check Prettier formatting                                             |
| `npm test`                                        | Run Vitest once                                                       |
| `npm run test:e2e`                                | Launch the built app for Playwright smoke tests                       |
| `npm run test:integration`                        | Exercise the real sidecar, cache, operations, and process cleanup     |
| `npm run perf -- <absolute-output.json> after 30` | Run the isolated 30-minute performance scenario                       |
| `npm run check`                                   | Run the aggregate verification sequence                               |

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

## Backup, settings and remaining work

Settings → Backup exports selected server data and validates a native-picked `.tachibk` / `.proto.gz` before review and confirmation. Restore first saves a private safety backup. The pinned server cannot cancel an active restore or report per-title restored/skipped/failed totals; the interface explains these limits. The supplied real backup was empty, so a personal-library/progress restore could not be verified; generated nonempty metadata passed an isolated restart round trip. Automatic backups use the server scheduler while Nihon runs.

Settings also offers startup/exit behavior, global reader defaults, library/download policies, Audio/Sound Mapper, scoped controls, theme/motion/scale, language, server port/data-folder controls, cache clearing, diagnostic ZIPs and dependency notices. Setup is skippable and rerunnable from About. Route loading is split, background animation/controller polling pauses while unfocused, and sustained slow frames can enable Simple mode with an undo notice.

Packaging remains M9, including installers and a final bundled-resource layout. It has not started. KCEF stays disabled; source challenge/WebView behavior is unverified. Windows x64 is the tested platform; physical gamepad and other-platform checks remain outstanding.

The visual design uses original CSS/SVG assets and system fonts. No game artwork, game fonts, soundtrack, or sound effects are included. See [CREDITS.md](docs/CREDITS.md).
