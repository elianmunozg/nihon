# Architecture

## M4 extensions and sources

```mermaid
flowchart LR
  UI[Extensions / Sources screens] --> API[Shared endpoint-scoped typed urql client]
  API --> GQL[Local Suwayomi GraphQL]
  GQL --> DB[Repository config and source metadata]
  UI --> Bridge[preload repositories.inspect]
  Bridge --> Probe[Main bounded HTTP/index inspection]
  Probe --> Repos[User-selected repository indexes]
  GQL --> Repos
  UI --> Icons[Lazy icons through local server proxy]
```

The screens use generated fragments and operations from the pinned server. Catalog/source caches live in memory and survive tab/screen changes; refresh and mutation results update them. Each repository is checked separately because Suwayomi's aggregate refresh does not expose per-repository failures. Failed repository entries retain the last good in-memory snapshot with actions blocked until health recovers. A new profile has no repositories.

Repository inspection is a narrow typed IPC capability with validated arguments and trusted-sender checks. The renderer CSP allows icons only from the local server origin family, alongside private pack media. The API resolves and rejects cross-origin icon URLs. Main performs bounded HTTP(S) reads and never executes repository content; Suwayomi validates and runs APK extensions.

Source visibility and pinning use persisted client metadata `nihon.enabled` / `nihon.pinned`, because the schema has no native source enable/disable fields. This controls Nihon's source entry points, not the server extension runtime. Source selection opens a placeholder; no manga search, popular/latest fetch, or reader logic is included in M4.

## Retained media and menu foundation (M2 + M3)

The sidecar architecture below is retained. M2 + M3 add a shared focus/theme layer and private media path:

```text
Node importer (explicit command only)
  source folder --copy--> userData/packs/<name>/manifest.json + music/sfx/wall

Electron main/media/PackService
  ├─ validates manifests and confined filesystem paths
  ├─ narrow IPC: list/load/save mappings/cache/open packs folder
  └─ nihon-pack://local/<pack>/<file> media streaming, Range and HEAD
       ↓
Renderer AudioProvider + FocusProvider
  ├─ decoded SFX / silence offsets / RMS cache / procedural defaults
  ├─ streamed music decks, crossfade, ducking and context preference
  ├─ original canvas backdrop or private image/GIF/video
  └─ App → Settings Audio/Sound Mapper/Wallpaper and #/demo
```

Only the importer accesses the original selected folder. Runtime never resolves source-folder references; manifests contain confined pack-relative paths. Personal packs are excluded from Git and installer filters. Sound mapping writes only the copied pack's JSON, while analysis writes a private cache. The audio engine has no Node/filesystem capabilities.

## Retained Suwayomi runtime

```text
Electron main
  ├─ creates the isolated desktop window
  ├─ SuwayomiManager
  │    ├─ finds bundled copy, verified cache, or pinned official download
  │    ├─ verifies archive/JAR integrity and prepares dedicated data
  │    ├─ chooses a loopback port and waits for GraphQL readiness
  │    ├─ publishes lifecycle/progress and bounded diagnostic logs
  │    └─ owns bounded retries and orderly shutdown
  │          ↓ private IPC
  └─ independent Node guardian
       └─ bundled Java + original NihonSidecarBootstrap
            ├─ unmodified Suwayomi JAR on the classpath
            ├─ stdin stop/EOF → System.exit → JVM shutdown hooks
            └─ descendant process cleanup hook

Electron main ↔ narrow preload ↔ window.nihon.suwayomi
                                 ├─ status and subscription
                                 ├─ recent logs
                                 └─ restart request
                                           ↓ dynamic ready endpoint
React renderer
  ├─ themed boot/diagnostics and live connection debug screen
  ├─ typed urql client → http://127.0.0.1:<chosen port>/api/graphql
  └─ M0 menu preview and local appearance preferences
```

Main owns privileged process, download, filesystem, and runtime operations. The renderer remains sandboxed, with context isolation enabled and Node integration disabled. The preload exposes named app/window/service capabilities rather than raw IPC or filesystem access. Main validates the sender window, frame, and application document before servicing privileged requests.

The urql client reads the manager's ready endpoint from preload and accepts only an HTTP `127.0.0.1` URL with an explicit port and the `/api/graphql` path. It uses generated documents and a typed error layer. The production content security policy permits loopback API requests while continuing to block external document navigation and new windows.

## Sidecar lifecycle and storage

`SuwayomiManager` exposes typed `start`, `stop`, `restart`, `getStatus`, `onStatusChange`, and `getLogs` methods. States are `downloading`, `extracting`, `starting`, `ready`, `crashed`, and `stopped`. A start first prepares the profile, then provisions the runtime if necessary. Status includes real received/total download bytes. Readiness requires a successful GraphQL `__typename` response, with exponential polling from 100 ms up to 2 seconds and a default 120-second startup deadline.

Runtime resolution is bundled resources first, the version/platform cache second, then the pinned GitHub release archive with bundled JRE. Downloads are verified by pinned byte count and SHA-256 and extracted through staging before installation. Damaged cached artifacts are repaired from a verified archive or re-downloaded. The unmodified server JAR hash is checked during runtime discovery; a cache manifest also records the Java executable hash and archive identity.

The dedicated layout under Electron userData is:

```text
suwayomi/
  data/                         Suwayomi server.conf, database, and future manga data
  downloads/<pinned archive>    Verified release cache
  runtime/<version>/<target>/   Extracted server and JRE
  logs/sidecar.log              Active Nihon log, plus three rotated files
  connection.json               Live endpoint/version/PID marker while ready
```

Nihon initializes an empty extension-store configuration only when `server.conf` does not exist. It preserves subsequent server settings. JVM launch overrides enforce a dedicated root, loopback IP/selected port, disabled built-in WebUI/auto-open/system tray/KCEF, and headless mode. Each unexpected server exit is retried on a newly selected local port, up to two automatic restarts by default. Exhaustion or provisioning failure produces a readable `crashed` status and manual retry.

Stdout and stderr feed a serialized rotating log: an approximately 1 MiB active file, three retained rotations, and the last 300 lines in memory. ANSI control sequences are stripped and individual captured lines are bounded. Suwayomi's own internal logs remain within its dedicated data directory.

## Process ownership and shutdown

The guardian is a separate Node process with a private IPC channel to Electron and a stdin channel to Java. On normal stop or lost Electron IPC, it sends `stop` to the original Java adapter. The adapter calls `System.exit(0)`, allowing Suwayomi's existing JVM hooks to stop Javalin and close its database. If the guardian itself dies, Java observes stdin EOF and takes the same shutdown route. An additional original `ProcessHandle` hook terminates Java descendants.

The guardian force-kills the server tree after an 8-second graceful-shutdown timeout. Main waits up to 11 seconds before applying its own Java/guardian tree fallback. Windows uses targeted `taskkill /PID ... /T /F` only for those known processes; Unix uses the server process group. Main intercepts application quit and handles process/session signals where available. Forced fallback can bypass JVM cleanup; process termination and filesystem durability are separate guarantees.

The Java source and small Java 17 target class files are checked in together with their hash manifest. The normal build verifies them and copies the classes beside the guardian. The development-only `build:bootstrap` command uses pinned Eclipse ECJ to rebuild that original adapter; it does not patch Suwayomi or require users to install a JDK.

## Introspected API contract

`npm run codegen` discovers the live ready endpoint from `connection.json`, or accepts an explicit validated loopback override. It introspects the pinned running version, validates all operation documents, and writes a stable SDL snapshot, full introspection JSON, source/version/hash metadata, full schema types, and typed operation documents. Local ports, process IDs, and timestamps are excluded from tracked generated output.

The first operations cover server information, installed extensions, sources, settings get/set, library categories, and extension repositories. Suwayomi v2.4.2366 exposes repositories through `extensionStores` plus dedicated add/remove mutations; `PartialSettingsTypeInput` cannot set them. Nihon's repository helper applies that verified API. A fresh server reports zero installed extensions, the built-in Local source, a Default category, and no repository URLs.

## Later boundaries

- UI components and theme tokens remain independent of source APIs and process management.
- Renderer state uses Zustand for local UI preferences and selection. Server-owned manga data remains in the typed API layer.
- The audio package will own context playlists, event SFX, crossfades, ducking, volume, and autoplay unlocking. Main will provide constrained discovery/access to user pack files as needed.
- Reader progress will be synchronized to the server; local UI state must not become a competing manga database.
- Runtime data belongs in platform app data, not the source tree or installation folder.
- Packaging will include the verified sidecar strategy, app assets, and user-facing diagnostics once M9 is reached.

## Build and test

Vite builds the renderer; esbuild produces main, preload, and guardian bundles. Unit tests mock process/network boundaries for manager state, retries, cancellation, diagnostics, and API failures. Playwright launches real Electron and the real pinned server in isolated profiles. The separately runnable integration suite covers provisioning/cache, generated operations, and process cleanup, and skips in CI unless explicitly enabled.

M9 packaging must place the server/JRE and Java bootstrap classes on the real filesystem outside ASAR, and unpack the native ZIP extractor. Java cannot load its classpath from an Electron ASAR archive. The guardian bundle must remain executable by the independent Node-mode process. M1 tests run these assets from normal built directories; no installer layout is claimed yet.

Extension-management screens, source browsing, manga detail/library operations, a reader, downloads and backups remain later milestones at this checkpoint. Non-Windows sidecar behavior and KCEF challenge flows remain unverified.
