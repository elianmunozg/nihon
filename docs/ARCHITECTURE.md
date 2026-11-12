# Architecture

## M9 release boundary

```mermaid
flowchart TD
  Source[Versioned source / pinned lockfile] --> Build[Production build / original icon / notices]
  Build --> Stage[Minimal release stage]
  Stage --> ASAR[ASAR: bundled code + ZIP extractor]
  ASAR --> Native[Unpacked guardian / bootstrap classes / native module]
  Pin[Pinned verified Suwayomi archive] --> Derive[Offline-only unused ringtone removal]
  Derive --> Offline[Offline resources: server / JRE / provenance]
  Stage --> Online[Online: runtime download and verified cache]
  Offline --> Builder[electron-builder: NSIS + portable]
  Online --> Builder
  Builder --> Audit[Inspect actual exe payload / ASAR / resources / Git history]
  Audit --> Smoke[Real packaged process / isolated environment / restart / uninstall]
  Smoke --> Reports[Artifact hashes / PERF / explicit partial clean-machine record]
```

Identity is `app.nihon.desktop`, product Nihon, version from root package.json. Both launchers keep writable data in Electron userData rather than the install directory. Packaged guardian/bootstrap/native locations use app.asar.unpacked; offline Java/server resources are outside ASAR. Runtime online/cache checks retain original archive/JAR hashes; bundled discovery additionally accepts the explicitly pinned resource-only JAR derivation. No shader/model downloader or updater is added in M9.

Packaged test isolation requires both an explicit argument and environment opt-in, a data directory inside a validated temporary envelope and contained APPDATA/LOCALAPPDATA/USERPROFILE. It does not bypass single-instance locking. Uninstall defaults to keep data and invokes a guarded, confirmed headless cleanup only on opt-in; incomplete test context fails closed. The removal guard refuses links at the root, live server markers and unrelated paths. Custom external data remains outside its scope.

Local release verification is partial without Windows Sandbox/admin/a fresh OS. Installer and actual portable launchers are exercised separately; CDP is used only for the portable wrapper's test transport. The CI workflow is local until published and run. See RELEASE.md and KNOWN_ISSUES.md for the exact coverage and remaining checklist.

## M8 settings, recovery and rendering

```mermaid
flowchart LR
  Setup[Skippable onboarding / Settings] --> Bridge[Validated typed preload]
  Bridge --> Preferences[Versioned atomic app settings]
  Bridge --> Native[Named native dialogs / diagnostics / cache actions]
  Preferences --> Lifecycle[Window bounds / close confirmation / server overrides]
  UI[Lazy screen modules] --> Focus[One scoped keyboard and gamepad controller]
  UI --> Messages[English catalog / lazy Spanish catalog]
  UI --> Queue[Serialized dialog and toast queues]
  Boundary[Global error boundary] --> Recovery[Themed retry / diagnostics / restart]
  Recovery --> Bridge
  Frames[Visible focused frame samples] --> Profile[Dismissable automatic Simple mode]
  Visibility[Blur / hidden] --> Pause[Stop background and controller animation frames]
```

Existing audio, catalog, reader and appearance stores keep ownership of their preferences. Main owns privileged application settings and native actions; it receives bounded renderer errors for redacted diagnostics. Controls configuration feeds one focus controller. Recovery remounts that controller after the normal interface has unmounted. Dialogs/toasts are portaled above the reader, queued and released on teardown. High-priority exit confirmation can preempt an ordinary dialog.

Screens and the component gallery load on demand. Shared modules still preload at startup; PERF.md reports their size separately from the entry module. Reader decoded/page/worker caches and cover caches retain their existing bounds. No arbitrary renderer filesystem, IPC or process capability is added.

## M8 backup boundary

```mermaid
flowchart LR
  Settings[Backup review] --> Bridge[Typed preload]
  Bridge --> Native[Native file dialogs]
  Native --> Service[Main BackupService]
  Service --> Summary[Bounded gzip/protobuf metadata]
  Service --> API[Generated BackupApi multipart documents]
  API --> Server[Managed pinned Suwayomi]
  Service --> Safety[Five private safety exports]
  Server --> Status[Native restore-step polling]
  Status --> Settings
  Quit[App quit] --> Wait[Wait for restore and progress flush]
  Wait --> Stop[Graceful sidecar stop]
```

Renderer receives an expiring selection token and summary, never arbitrary filesystem capabilities or backup bytes. Main validates native-selected files, preserves originals, blocks restore until safety export succeeds and confines server download URLs to the local backup route. Backend limitations and formats are documented in BACKUPS.md.

## M7 activity and offline data

```mermaid
flowchart LR
  Menu[Updates badge / Updates / History / Downloads] --> Store[Shared activity snapshot]
  Store <--> Cache[Bounded private metadata cache]
  Store --> Poll[Sequential status and feed polling]
  Poll --> API[Generated ActivityApi]
  API --> Server[Managed Suwayomi]
  Server --> Queue[Server-persisted download queue]
  Server --> Pages[Saved folders or CBZ]
  Detail[Manga detail download actions] --> API
  Reader[Existing reader] --> Server
  Progress[Main completion write] --> Delete[Optional generated delete-after-read]
  Settings[Download settings] --> IPC[Validated policy / native location / disk usage IPC]
  IPC --> Policy[Atomic policy in userData]
```

ActivityApi reuses the endpoint-scoped urql client and generated documents. Polling and caches are shared across screen changes; long feeds and queue rows reuse windowed lists and private cover caching. The pinned local HEAD endpoint supplies per-chapter archive size because GraphQL has no byte-size field. No new renderer filesystem access is exposed. Queue persistence and saved-page serving belong to Suwayomi. Main owns native directory selection, bounded link-aware disk inspection and the validated delete-after-read policy. Main saves reader completion before deleting a finished download, preserving shutdown flush ordering. See ACTIVITY.md and DECISIONS.md for server gaps and policy semantics.

## M6 reader core

```mermaid
flowchart LR
  Detail[Manga detail / Resume] --> Reader[Reader portal]
  Reader --> API[Generated ReaderApi]
  API --> Server[Managed Suwayomi]
  Reader --> Queue[Typed progress IPC / main debounce]
  Queue --> Server
  Quit[Native quit] --> Flush[Flush queued progress]
  Flush --> Stop[Stop sidecar]
  Reader --> Scheduler[Two-load scheduler / cancellation]
  Scheduler --> Cache[96 MiB decoded LRU]
  Cache --> Tiles[Visible page slices / virtual strip]
  Tiles --> Worker[Upscaler worker / bounded tile queue]
  Worker --> GPU[Anime4K WebGPU or original WebGL]
  GPU --> Enhanced[Enhanced visible tile]
  Worker --> Smoothing[High-quality smoothing fallback]
```

Reader style/direction/fit/pairing are pure functions. Local global/per-manga preferences do not replace server reading progress. The reader reuses the existing focus/gamepad and audio providers, reserves space for auto-hiding chrome, and restores the underlying detail focus on close. Page URL resolution is origin/path constrained. Main validates progress IPC and drains its generated writes before server shutdown. See DECISIONS.md for index semantics, pairing, resource limits and failure behavior.

The `Upscaler` interface isolates enhancement from page loading, layout and progress. Its worker owns GPU contexts, pipelines, intermediate resources and serial execution. Transferable tiles are bounded and replace stale queued work; originals are painted immediately. WebGPU imports the pinned package lazily, WebGL is an original shader fallback and 2D smoothing is the final fallback. The renderer monitors frame time and can stop the worker with a notice. Only same-origin worker scripts are allowed by CSP. License text is copied through Vite's public assets. Optional external AI tooling is not implemented.

## M5 catalog and library

```mermaid
flowchart LR
  Sources[Sources] --> Browse[Source Browse: modes, filters, pagination]
  Browse --> Detail[Manga detail and chapter flags]
  Library[Library: category views and bulk actions] --> Detail
  Browse --> API[Generated MangaApi operations]
  Detail --> API
  Library --> API
  API --> Server[Local pinned Suwayomi]
  Library <--> Memory[Shared in-memory snapshot]
  Memory <--> IPC[Typed library preload]
  IPC <--> Disk[Validated atomic snapshot in userData]
  Covers[Lazy virtualized cover grid] --> Protocol[nihon-cover protocol]
  Protocol --> Cache[Bounded memory/disk cover cache]
  Cache --> Server
```

MangaApi reuses the managed urql client and generated documents. Library reads all server pages in batches of 200 before publishing a complete snapshot. Source results use one-based page numbers, keyed reducer state, deduplication and cancellation to prevent a delayed search from overwriting a newer one. urql owns its fetch AbortController, so navigation cancellation unsubscribes from the operation; passing a fetchOptions signal alone is insufficient. Source requests, detail reads and library revalidation have lifecycle-owned cancellation.

The Library view subscribes to one memory snapshot, hydrates from the narrow main-process cache bridge, then revalidates. Category mutations, membership changes and chapter flag changes refresh that snapshot and unread counts. Preferences are local and validated per category; membership, category ordering and chapter flags are server-owned. Browse/detail subroutes use nested back handlers above the app fallback, with explicit focus on entry/return. Reading routes open the M6 reader; M7 adds server-owned chapter downloads.

VirtualGrid renders visible rows with a small overscan, lazy covers and explicit previous/next cover controls. Chapters reuse the windowed list. The private cover protocol accepts only positive manga IDs and a bounded version token; main constructs the known local thumbnail proxy URL from the manager endpoint. It accepts bounded PNG/JPEG/GIF/WebP bytes, rejects redirects/non-images, deduplicates loads, caps concurrency at four and uses memory/disk eviction. Cache paths are fixed beneath userData/library-cache; linked snapshot files and cache-root links are rejected. No renderer filesystem or arbitrary network capability is added.

The cover cache budgets are 32 MiB memory and 256 MiB disk, with a 16 MiB per-cover cap; snapshot JSON is separately capped at 16 MiB. A disk-cache write failure is surfaced while the fresh in-memory view remains available. Cached data is private runtime material and remains outside the repository and installer resources.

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
