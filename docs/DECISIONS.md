# Implementation decisions

## 2026-11-11 — M9 release boundaries and verified media removal

Windows x64 is the release target. Use pinned electron-builder 26.18.0 with an assisted per-user NSIS installer and portable executable, no elevation, and no publishing. Online installers retain the existing pinned first-use download; offline installers include only the verified server/JRE, omitting upstream launchers and the unused upstream Electron UI. Guarded Java/bootstrap/native files are outside asar. App data/packs remain in userData. Automatic updates are scaffolded behind a disabled build gate; enabling it fails until a signed feed and update tests exist.

The pinned upstream JAR contains `res/raw/fallbackring.ogg` (14,611 expanded bytes). M9's strict no-audio policy requires removing it from the bundled copy. A deterministic ZIP64 transformation removes that one resource and preserves all other compressed entry bytes and duplicate license-directory references. Original downloaded/cached JARs remain untouched and verified as `af9feb20af9d7ebe9e30769e6c6ebc7fc7ab1c447388d42e0280b1da5fe07bfd`. Only bundled discovery additionally accepts the derived JAR hash `1523d5daf440dc5941cb9587b9ada070689fd63db81f55c41a96df71c3baecac` (182,938,365 bytes). All other mismatches remain invalid. Record the derivation beside the bundled server and retain MPL/source notices. A complete archive CRC test passed. This is an explicit resource-only deviation from M1's unmodified-binary decision; server code/API and the JRE are unchanged.

Use @electron/asar 3.4.1 for release inspection. Version 4.3.1 pulled an unpatched glob cancellation advisory, so the compatible v3 line avoids the reported dependency issue; the install currently reports zero audit vulnerabilities. Pinned native 7-Zip tooling is build/test-only. Signing is optional through electron-builder's certificate environment variables; no certificate is required to build and no release is pushed.

This host is Windows 11 Pro, without Windows Sandbox and without an elevated token. The user explicitly authorized isolated local profiles as a partial substitute: override APPDATA/LOCALAPPDATA/USERPROFILE, use a confined double-opt-in packaged test profile, silently install to a temporary per-user directory, and exercise both variants, retention/deletion and failure/retry. Record the clean-machine check as PARTIAL and leave the real PC/VM procedure PENDING. Windows CI is authored but cannot be claimed executed without a pushed workflow run.

## 2026-11-11 — M8 measured polish and recovery

Measure production builds with isolated profiles, the same pinned pre-provisioned JRE, generated page artwork and real elapsed time. Compare M7's committed build with the M8 candidate, and keep JSON artifacts outside Git. First-contentful-paint comes from the browser paint entry; interactive means the main menu is visible; native server readiness uses the connection marker time rather than counting a later UI observation as server startup. Fresh-profile cold runs exclude the archive download, and single-machine samples do not establish a statistically significant startup improvement. PERF.md records exact runs, timing scope and limitations.

Lazy-load screens, the gallery and the Spanish catalog. Keep the shared UI/API module preloads explicit in size reporting; a smaller entry file alone is not an equivalent reduction in all startup bytes. Pause the starfield, controller polling and frame-health sampler when hidden/unfocused. Reuse the existing bounded cover/decoded-page/tile caches instead of creating another cache. Two four-second windows with at least 60% of samples over 32 ms trigger an optional Simple-mode notice with undo; hidden/unfocused frames do not count.

Use a global themed error boundary with bounded redacted renderer diagnostics, interface reload and app restart. Keep one focus controller active even during recovery. Serialize dialog and toast display independently, retain modal closing time, start a toast's timer only when it is visible and portal both above the reader. High-priority close confirmation can preempt normal dialogs. Unit tests cover queue ordering/preemption/teardown and sustained-frame detection; Electron tests inject an invalid source value to exercise the actual recovery path.

Native backup exports use exclusive same-folder temporary files, fsync and rename; quit/restart waits for export/validation as well as restore. Validated input bytes expire after 15 minutes through a timer. Safety retention preserves a selected older input inside the safety folder in addition to the five newest files. A regression test verifies that retention does not delete that original. Settings independently loads categories when it is the startup screen, and the membership picker discards deleted category defaults.

Generated Graphify reports and local Codex caches are tooling artifacts, excluded from formatting/lint inputs. Temporary build experiments were preserved outside the application source; the normal Playwright global build/runtime setup remains enabled. These local tools are not M8 runtime dependencies.

Final verification passed 196 unit tests, 13 Electron E2E tests, three real-server integration tests and live codegen. The uninterrupted 30-minute screen cycle ended with zero page/console errors, 10.52 MiB renderer heap, 664.54 MiB summed Electron working sets and successful warm shutdown of all owned Java/guardian PIDs. The near-end Java/guardian sample is reported separately in PERF.md; summed resident sets are not private physical memory. Cold/warm timings did not demonstrate a startup-speed improvement, and a populated personal-backup restore remains unverified because the supplied backup was empty. M9 has not started.

## 2026-11-10 — M8 settings and onboarding

Keep privileged application preferences in a small versioned, validated, atomically written main-process file. Retain the existing renderer preference stores instead of introducing competing audio/reader/catalog databases. Typed preload methods grant only named settings, native picker, cache, diagnostic and window capabilities. Configured port/data-directory overrides remain loopback/dedicated-profile constraints on Suwayomi; a stopped copy into an empty destination preserves the old profile. A copy failure keeps the previous active location. No extension repositories are installed by onboarding unless the user enters one.

The one existing focus controller now consumes validated scoped keyboard and gamepad mappings. Conflicts consider global/menu/reader scope; gamepad reassignment swaps actions rather than silently removing another action. Capture fields bypass navigation while recording. Prompts use the same configuration. Native text editing/Tab remain available. Settings controls update optimistically while main serializes atomic writes, and roll back failed saves; tests caught and fixed a checkbox reverting during that asynchronous boundary.

Use exact i18next 27.1.1/react-i18next 18.0.1 and an explicit English fallback (v27 has no implicit fallback). Committed English/Spanish catalogs cover extracted presentation strings; metadata is not translated. The language test switches without restarting, restarts into History in Spanish, then restores English and verifies controls/theme preferences. About notices are generated from pinned production dependency licenses. Native picker/diagnostic and upstream server messages may remain in their original language.

Window size/position/maximized state is stored separately and checked against connected displays. F11 is a configurable global action. Close requests are deferred until the IPC reply can settle, then the themed confirmation may cancel them. Normal shutdown still drains restore and reader writes before Java/guardian cleanup. A first-run setup can be skipped at every stage and rerun from About. Data migration, requested-port conflicts, settings migration/serialization, shortcut conflicts and i18n fallback have focused unit coverage.

## 2026-11-10 — M8 verified backup contract

Live codegen was rerun against v2.4.2366. `createBackup(input.flags)` returns `/api/graphql/files/backup/<filename>`. `validateBackup(input.backup: Upload!)` returns only missing sources (id/name) and trackers (name), not counts. `restoreBackup(input.backup, flags)` returns id/status; `restoreStatus(id)` polls state/mangaProgress/totalManga. States are IDLE, RESTORING_SETTINGS/CATEGORIES/META/MANGA, SUCCESS and FAILURE. There is no cancel mutation, backup subscription or per-title result list. The implementation includes settings/categories/meta steps in totalManga, so the UI labels them restore steps. Per-title exceptions are logged and can coexist with SUCCESS.

The first real upload caught the pinned multipart parser's lack of nested-variable support. Generated documents now declare `$backup: Upload!` at the top level and map part 0 to `variables.backup`. Native validation/restore, safety export, restart persistence and recorded process cleanup then passed in an isolated round trip. No nested-variable assumption remains.

Compatible .tachibk/.proto.gz files use gzip protobuf. A bounded metadata-only reader uses verified ProtoNumbers: Backup manga 1/category 2/source 101/settings 9001; Manga chapters 16/history 104; Category name 1. Unknown fields are skipped. Suwayomi remains the compatibility validator. `backupInterval`/`backupTTL` are days; `backupTime` is HH:MM. Writable `autoBackupIncludeManga/Categories/Chapters/History/Tracking/ClientData/ServerSettings` use generated setSettings. Defaults: one day, midnight, 14-day retention. Use the native scheduler, active while the server runs.

Confirmation and a full safety export precede restore; five private safety files are retained. Active cancellation and per-title totals are explicitly unavailable. The user's supplied 300-byte bootstrap backup contains zero manga/chapters and one category. Its isolated restore passed with original SHA-256 unchanged; the user confirmed no other backup is available. Generated nonempty metadata independently verified library/category/progress after restart; no personal-library restore is claimed.

Tagged primary sources: [operations](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/BackupMutation.kt), [multipart parser](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/server/JavalinGraphQLRequestParser.kt), [restore](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/impl/backup/proto/ProtoBackupImport.kt), [models](https://github.com/Suwayomi/Suwayomi-Server/tree/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/impl/backup/proto/models), [settings](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/server-config/src/main/kotlin/suwayomi/tachidesk/server/ServerConfig.kt).

## 2026-11-10 — M7 verified server contract

The M6 baseline passed lint, strict typechecking and all 166 unit tests. The pinned v2.4.2366 schema was inspected before adding operations; live codegen validates the new documents and regenerates types. Field names and inputs come from that schema.

- Updates use `updateLibrary(input: {categories})` and `updateStop(input: {})`; `updateStatus` exposes running/pending/complete/failed/skipped manga lists and `isRunning`. `libraryUpdateStatus` and both update subscriptions also exist. Recent chapters are `chapters(filter: {inLibrary: {equalTo: true}}, order: [{by: FETCHED_AT, byType: DESC}])`; `fetchedAt` is local fetch time rather than publication time. Per-title retry uses the verified `fetchMangaAndChapters` operation because there is no arbitrary-title updater enqueue mutation. See the tagged [UpdateMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/UpdateMutation.kt).
- History uses chapters with `lastReadAt > 0`, ordered by `LAST_READ_AT`; timestamps are epoch seconds. The patch input only permits read/bookmark/page changes, with no history reset. Remove/clear therefore stores `nihon.history.hiddenAt` chapter metadata through `setChapterMetas`, hiding the entry in Nihon until a newer read timestamp. A new Nihon reader write also removes that marker with generated `deleteChapterMetas`, so reopening within the same timestamp second works. It preserves progress and other clients' history; this is an explicit API adaptation.
- Downloads use `enqueueChapterDownloads`, `dequeueChapterDownloads`, `reorderChapterDownload(chapterId,to)`, `startDownloader`, `stopDownloader`, `clearDownloader`, and `deleteDownloadedChapters`. `downloadStatus` contains queue position, state, fractional progress and tries, but no byte count, speed/ETA or failure-message field. `downloadStatusChanged` supports omitted-update recovery; Nihon uses sequential polling instead. Source/disk failures expose ERROR with retry and diagnostics; mutation exceptions retain the server message. See [DownloadMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/DownloadMutation.kt).
- The tagged [DownloadManager](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/impl/download/DownloadManager.kt) persists queued IDs in server preferences and restores/resumes them on startup. `maxSourcesInParallel` controls concurrent source downloaders, not multiple simultaneous chapters within one source. `downloadsPath`, `downloadAsCbz`, `autoDownloadNewChapters`, `autoDownloadNewChaptersLimit`, and category `includeInDownload` are writable. There is no delete-after-read or only-on-update setting; these require explicit Nihon policy. No downloaded byte-size field exists; disk usage must be measured in main without exposing filesystem reads to the renderer.

Downloaded pages continue through the existing generated `fetchChapterPages` and local page proxy; the server's [ChapterDownloadHelper](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/impl/ChapterDownloadHelper.kt) selects saved folders/CBZ files. Reading offline means internet unavailable while the local managed server stays running.

Nihon polls status sequentially rather than adding a WebSocket client: one second during active jobs, five seconds idle, with independent feed revalidation after state changes or fifteen seconds. Metadata caches retain up to 500 entries per feed on disk through Electron localStorage, while complete paginated results are windowed in memory. Seen IDs rather than timestamps prevent same-second discoveries from losing their menu badge. The only-on-update policy snapshots existing IDs, respects the actual default category and per-manga limit, and excludes saved/read/queued IDs. Native queue persistence remains server-owned.

Per-chapter size uses the pinned `HEAD /api/v1/chapter/{id}/download` controller metadata, as described in ACTIVITY.md; no media is transferred by that request. Total/free disk bytes are a bounded main-process filesystem report. The renderer receives only named typed operations for native location selection, that report and a validated atomic delete-after-read preference. Completion writes finish before optional generated deletion and before shutdown stops Java.

The real Windows check used the already-installed Weeb Central source and One Piece Chapter 1 (57 pages, approximately 19 MiB saved). A paused queue survived app/server restart and completed. A closed loopback SOCKS proxy then blocked only the Java service's internet access: a source refresh failed with connection refused, while first/last saved page bytes, the actual reader and History resume worked across further full restarts. This is a controlled offline test rather than disconnecting the machine's network adapter. The original proxy settings, library membership, reader preferences and saved page/read flags were restored; the test download was deleted. The read timestamp necessarily reflects the verification because the server has no history reset operation. Four recorded Java PIDs exited, and screenshots were reviewed outside Git.

## 2026-11-10 — M6 shader upscaling

Level 1 uses an `Upscaler` interface with a single worker, transferable image tiles, one running request and at most four queued tiles. A newer request replaces an older queued tile for the same page; cancellation releases bitmaps and ignores obsolete results. Original high-quality canvas rendering remains visible until enhancement succeeds. Only visible page slices are enhanced, including in Long Strip, all fit modes and zoom. GPU work and shader compilation occur in the worker rather than on the UI thread.

The selected browser package is `anime4k-webgpu` **1.0.0** ([official source](https://github.com/Anime4KWebBoost/Anime4K-WebGPU), MIT). Its package metadata, README, declarations, UMD exports, published LICENSE.md and repository activity were inspected. It is not archived, but its last code commit is `ad1ef0c010fd0d69371d0e2a340ab1bffc38d24b` on **2024-06-07**; original Anime4K's last code commit was **2024-04-25**. This is a maintenance limitation and an explicit adaptation to the request for a maintained implementation: there is no claim that the upstream package is actively releasing in 2026. Nihon maintains the pinned adapter and original fallback, verifies them in current Electron, and does not follow a floating release. Both MIT notices are included as public build assets; no demonstration art or video is copied. WebGPU declarations are pinned to `@webgpu/types` 0.1.71 (BSD-3-Clause).

WebGPU Fast applies Anime4K DoG line restoration with GPU resampling. Quality adds its CNNx2M reconstruction before DoG. Sharpness controls DoG strength. The source package uses UMD exports despite named declarations, so the adapter verifies/unwraps those exports before use. Failure or device loss falls back to an original WebGL bicubic/edge-sharpening implementation, then high-quality smoothing if neither GPU path is available. WebGL Quality is an approximation, not the CNN model. Intermediate textures/buffers are released after submission; terminating the worker releases its device/context.

To bound GPU working sets, Fast input tiles are capped at 600,000 pixels, Quality at 360,000 and output at four megapixels. These caps can soften unusually large pages; Off retains the original decoded canvas. After three warmup frames, five consecutive UI frames above 42ms pause shader work with a readable notice and Retry. A 12-second worker watchdog also retains the original image. GPU availability/fallback selection, actual fallback recovery and the frame budget are unit tested; the Electron reader flow checks real worker output pixels in both modes and every style/direction. The dependency is loaded lazily in the worker only when shaders are enabled.

Optional **Level 2 AI/Vulkan upscaling is not completed**. Its UI control is disabled with an availability explanation; no models, sidecar downloads, Vulkan requirement, AI cache or placeholder success behavior is introduced. M7 remains unstarted.

Rapid-input verification exposed stale page callbacks between a DOM commit and passive-effect replacement. Reader keyboard/controller/wheel listeners now use React's [Effect Events](https://react.dev/reference/react/useEffectEvent) to read current committed page, fit and zoom state without resubscribing on each render. Fullscreen tracks the desired state immediately before its IPC acknowledgement. Directional input pans oversized images; explicit page actions retain page navigation. Repeated desktop verification covers these cases.

## 2026-11-10 — M6 reader contract and behavior

Before reader changes, lint, typecheck and all 151 M5 unit tests passed. The running pinned v2.4.2366 server was introspected again, and the new reader documents were validated by live codegen; the schema snapshot did not change.

`chapter(id)` returns the chapter and its manga's ordered chapter metadata. `fetchChapterPages(input: { chapterId })` returns `pages: [String!]` and an updated chapter including `pageCount` and `lastPageRead`. The tagged [ChapterMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/ChapterMutation.kt) constructs zero-based page proxy URLs at `/api/v1/manga/{mangaId}/chapter/{chapterIndex}/page/{pageIndex}`. Chapter index in that path is not the database chapter ID. Nihon uses the returned URLs, resolves them only against the managed origin, and rejects unexpected page paths. The installed xkcd source returned two such URLs for chapter 1. No source URL is fetched directly by the renderer.

`updateChapter(input: { id, patch: { lastPageRead, isRead } })` saves progress and read state. The server clamps progress to 0..pageCount and updates lastReadAt; Nihon uses zero-based indices 0..pageCount−1 and sends isRead=true when the final loaded page is reached (at its bottom in Long Strip). Merely prefetching does not mark a chapter read. There are no nextChapter/previousChapter fields in the schema. Adjacent chapters follow M5's generated metadata ordering: chapter number ascending, reverse source order for ties, then ID.

Ordinary double mode pairs logical indices 0–1, 2–3. First-alone mode displays index 0 alone, then 1–2, 3–4. A landscape page (width > height) flushes any pending portrait and appears alone; pairing then continues. RTL mirrors each pair's physical placement and left/right navigation, while logical progression and vertical strip order stay ascending. This is the precise MangaPlus-style adaptation, not a claim of reproducing another reader's UI. Unknown dimensions are measured as pages decode, preserving the selected logical page.

The reader portal isolates the app's underlying controls with inert and aria-hidden, retaining the same document focus controller and gamepad poller. Simple bars remain visible; Sticky bars auto-hide in reserved header/footer rows, so neither covers page content. Preferences persist globally or as a copied per-manga override. Reader music follows M3's existing reader context/mute/attenuation settings; optional pageTurn uses the pack mapping or cursorMove at 15%, without rewriting the global audio setting.

Main owns a 600 ms progress queue with a narrow validated preload method and generated mutation. The last page in each chapter batch wins, while completion is retained. Reader exit flushes it, and native app quit drains it before stopping Java. A failed write is reported with Retry; network/server failure or an abrupt OS process-tree kill cannot guarantee persistence. Page fetches have 30-second deadlines and a 32 MiB encoded limit. The decoded LRU is 96 MiB, with individual bitmaps reduced above 8 megapixels. ImageBitmap is preferred for asynchronous decoding; fallback image decoding is bounded. At most two loads run, obsolete work cancels on jumps, and overflow preloads do not cause a refetch loop. Canvases paint only visible slices of tall/zoomed pages with a four-megapixel tile limit. Next-chapter prefetch never blocks reading.

## 2026-11-10 — M5 verified API contract

M5 adds source browsing, manga detail and the category-based library to the M4 foundation. Reader entry points remain placeholders for M6. Before M5 changes, lint, strict typechecking and all 133 unit tests passed.

The running pinned Suwayomi **v2.4.2366** was introspected again. `npm run codegen` validated the new operation documents against that live schema before screen implementation. The schema snapshot remains unchanged.

| Feature                     | Verified operation/behavior                                                                                                                                                                                                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popular/latest/search       | `fetchSourceManga(input: {source, type: POPULAR/LATEST/SEARCH, page, query, filters})`; returns `mangas` and `hasNextPage`; page numbering begins at 1                                                                                                                                                     |
| Source capabilities/filters | `source(id)` exposes `supportsLatest` and a `Filter` union. It exposes no separate popular/search capability booleans. Latest is hidden when unsupported; explicit unsupported popular/search errors disable that mode with an explanation                                                                 |
| Filter values               | `FilterChangeInput` uses zero-based `position`, typed text/select/checkbox/tri-state/sort fields and nested `groupChange`. Generated fragments alias the different `default` scalar types and include five nested group levels; deeper groups are identified as unavailable rather than silently submitted |
| Manga/chapter refresh       | `manga(id)` reads stored detail; `fetchMangaAndChapters(input: {id, fetchManga, fetchChapters})` refreshes metadata and/or chapters. The older separate refresh operations are deprecated                                                                                                                  |
| Library membership          | `updateMangas(input: {ids, patch: {inLibrary}})`; `mangas(condition: {inLibrary: true}, first, offset)` reads paginated snapshots                                                                                                                                                                          |
| Categories                  | `categories`, `createCategory`, `updateCategory` (name), `updateCategoryOrder` (position), `deleteCategory(categoryId)`, `updateMangasCategories` with clear/add/remove patches. The built-in default category is protected in the UI                                                                      |
| Chapter state               | `updateChapters(input: {ids, patch: {isRead, isBookmarked}})`; download state is read from `isDownloaded`; M5 does not enqueue downloads                                                                                                                                                                   |
| Covers                      | `thumbnailUrl` is Suwayomi's proxy URL, with `thumbnailUrlLastFetched` for invalidation. Remote source image URLs never become a renderer fetch exception                                                                                                                                                  |

The tagged [SourceMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/SourceMutation.kt), [MangaMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/MangaMutation.kt), [CategoryMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/CategoryMutation.kt), [ChapterMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/ChapterMutation.kt), and [MangaType](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/types/MangaType.kt) confirm these contracts. Source filtering is applied by the server to a fresh filter list for each search. Refresh may return stored data alongside GraphQL errors; the frontend keeps the prior display and surfaces the error instead of presenting a failed refresh as success.

The built-in All tab is client-side; the server's Default category remains a separate protected category. Empty category views can be hidden. Filter/layout/search preferences persist separately by category, with All supplying default cover size/display for categories without an override. Completed filters publication status (`COMPLETED` or `PUBLISHING_FINISHED`), and Started means a server last-read chapter exists. Mark previous as read follows ascending chapter number with reverse source order as the tie-breaker, independent of the displayed chapter sort. No read state changes when the M6 placeholder is opened.

Content warnings are exposed by SourceType rather than MangaType, so the default-on NSFW filter hides mixed/adult sources and their Browse results. Source filter fragments have five nested group levels; deeper groups display an explicit limitation. Separate Popular/Search capability flags do not exist, so explicit unsupported-operation responses hide those modes. These are the M5 API adaptations.

A real cancellation test showed that urql 6 replaces fetchOptions.signal with its own controller. The client now unsubscribes from the operation on navigation abort, which also aborts urql's fetch. The regression test asserts the actual transport signal becomes aborted. Main serves cover bytes through a separate constrained protocol and maintains bounded caches; the renderer never fetches arbitrary source image URLs. Cached library snapshots are validated against the selected generated fragment shape and written atomically.

Visual validation against xkcd exposed millisecond extension upload dates alongside second-based server activity dates. Date rendering and date sorting normalize both units; the tagged [ChapterType](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/types/ChapterType.kt) passes through the extension upload value. Invalid private wallpaper media also now falls back to the original background rather than leaving a broken-image marker; this does not alter the user's pack files.

The actual desktop check used the already-installed **xkcd (EN)** source, manga ID 1 (`xkcd`) and its **3,321 chapters**. It added the manga to **Nihon M5 verification**, restarted both app and server, and confirmed category membership/unread count persisted with no renderer errors. Real covers loaded through the private cache, and live codegen succeeded again. Recorded Java processes exited after both normal closes. Runtime covers, chapter metadata and personal packs remain outside Git.

## 2026-11-07 — M4: verified extension and source API

Before M4 implementation, the M2+M3 checkpoint passed formatting, lint, strict typechecking, 97 unit tests and five real Electron scenarios. The running pinned **Suwayomi v2.4.2366** was introspected again with `npm run codegen`. Its schema is unchanged; the committed generated documents now select catalog/actions, full repository records, source metadata and proxy icons from that schema.

Verified operations and upstream behavior:

| Capability                        | Actual generated contract                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Read repositories                 | `extensionStores { nodes { indexUrl ... } }`                                                                              |
| Persist repository changes        | `addExtensionStore(input: { indexUrl })`, `removeExtensionStore(input: { indexUrl })`; URLs are not a `setSettings` input |
| Read/refresh catalog              | `extensions`, `fetchExtensions(input: {})`                                                                                |
| Install/update/uninstall          | `updateExtension(input: { id: pkgName, patch: { install/update/uninstall: true } })`                                      |
| Bulk update                       | `updateExtensions(input: { ids, patch: { update: true } })`                                                               |
| Read sources                      | `sources { nodes { id ... meta { key value } } }`                                                                         |
| Persist client source preferences | `setSourceMeta(input: { meta: { sourceId, key, value } })`                                                                |

The tagged [ExtensionStoreMutation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/ExtensionStoreMutation.kt) fetches and parses an index before inserting a store and syncing configuration. [ExtensionStoreService](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/impl/extension/ExtensionStoreService.kt) supports legacy `index.min.json`, sibling `repo.json`, protobuf indexes and gzip detection. Migration can change the canonical `indexUrl`; Nihon reloads stores rather than retaining only the submitted URL. The user's JSON URL currently advertises a protobuf `index_v2` in its [repository metadata](https://raw.githubusercontent.com/keiyoushi/extensions/repo/repo.json). Neither URL is a built-in default.

The [extension mutation implementation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/mutations/ExtensionMutation.kt) provides install/update/uninstall patches and bulk updates. Its duplicate-install wrapper filters already-installed packages. [ExtensionsList](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/impl/extension/ExtensionsList.kt) catches individual repository failures without a GraphQL per-store error payload. Nihon separately inspects each repository with bounded main-process HTTP requests, reports failed URLs, preserves last-good in-memory entries for failing repositories and disables their install/update actions. A server-side parsing or download error can still occur after a successful inspection and is shown using the server's message. Uninstall remains available offline.

The privileged inspector validates HTTP(S) URLs without credentials/fragments, enforces a 12-second timeout and 16 MiB body limit, checks JSON metadata or the tagged [protobuf store structure](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/impl/extension/github/NetworkExtensionStore.kt), and leaves final parsing/signature validation to Suwayomi. Only this narrow capability crosses preload; the renderer cannot fetch arbitrary repository URLs. Icons resolve only to the dynamic local server's proxy origin and load lazily.

**Source enable/disable adaptation:** [SourceType](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/types/SourceType.kt) has no native enabled or pinned fields. The [source metadata table](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/manga/model/table/SourceMetaTable.kt) exists for client preferences. Nihon saves `nihon.enabled` and `nihon.pinned` string booleans through generated `setSourceMeta` operations. Disabled sources stay visible for management and cannot open the Browse placeholder; this does not unload extension code or stop Suwayomi's background work. These preferences survive a server/app restart.

**Recently updated adaptation:** [ExtensionType](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/types/ExtensionType.kt) has no release/update timestamp. The UI labels its recent sort as updates on this device and persists successful local action times; entries without a local timestamp sort by name. Adult filtering excludes both `MIXED` and `NSFW`, showing only `SAFE` by default.

The first-install trust dialog gates third-party execution and only persists acknowledgement when the user chooses it. Settings can restore the reminder. The catalog/source client is shared by ready endpoint, with in-memory caches, explicit refresh and mutation invalidation. Virtual rows keep DOM size bounded; previous/next row controls let keyboard and standard gamepad users reach the entire list. Browse contains source management and a selected-source placeholder only; manga browsing remains M5.

Startup shows persisted catalog entries immediately, then refreshes once per managed endpoint and repository signature. This also rebuilds Suwayomi's in-memory update map: the tagged [ExtensionQuery](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/queries/ExtensionQuery.kt) reads database rows without repopulating that map. Explicit refresh replaces cached repository health, and removing the last repository still calls `fetchExtensions` to clear uninstalled orphan entries; deleting a store alone does not cascade into the extension table. Update all runs individual generated update mutations sequentially to provide per-extension progress and retain readable partial-failure results.

The real-server acceptance check used the user's supplied JSON URL, which Suwayomi stored as `https://github.com/keiyoushi/extensions/raw/repo/index.pb`. The catalog contained 1,488 entries at verification. Through the actual desktop UI, xkcd 1.6.1 was installed, its xkcd (FR) source was disabled and pinned, then the application/server were restarted. Generated source queries and the UI both confirmed `nihon.enabled=false` and `nihon.pinned=true` persisted. Codegen passed again against the restarted pinned server. This repository and extension exist only in the user's local runtime profile; fresh profiles remain empty. No APK, repository index, personal wallpaper or SFX is included in Git.

The M4 keyboard test exposed a modal exit-animation issue: a closing dialog remained a focus scope after its back handler was removed. Dialog cleanup now makes the exiting panel inert immediately, so tab/bumper commands reach the current screen while the visual close animation finishes. A focused regression test and the Electron flow cover this behavior.

## 2026-11-07 — M2 + M3: original menus and private media packs

The M1 baseline passed lint, strict typechecking and all 49 unit tests before implementation. The audio package previously contained only event names; this milestone implements its engine. The combined milestone includes the KHS importer add-on and uses the requested final `feat(m2-m3)` commit, rather than splitting one implementation across two competing commit subjects. M4 code is not included in this checkpoint.

The shared menu layer now exports CommandList, Panel, InfoPanel, HelpBar, CurvedGauge, TabBar, Dialog, Toast and LoadingScreen. One FocusProvider owns keyboard and standard Gamepad API navigation, nested back handlers, modal focus, native controls and last-device prompts. The original navy/cyan/gold Starlight theme and violet Lunar variant use system fonts and original CSS/SVG. The gallery uses `#/demo` because Electron loads a trusted local document; hash routing preserves the preload sender check. This is the desktop route corresponding to `/demo`.

Runtime packs live only under Electron userData/packs; the importer alone reads the user-selected source folder. The schema uses the user's camelCase names, replacing the earlier type-only kebab-case proposal. Zod validates manifests and preferences. Missing BGM remains silent, SFX use original synth defaults, and an absent pageTurn stays silent unless its cursor-reuse toggle is enabled at 15% gain. Missing context playlists may use the pack's mainMenu playlist before silence.

SFX are decoded and preloaded, with leading-silence offsets and bounded RMS/peak gains computed in memory. Fingerprinted analyses are cached in each private pack's `.analysis.json`; media files are never rewritten. Same-file events are deduplicated over 25 ms and cursor/tab effects are rate-limited. Music uses streamed, preloaded HTML audio decks with equal-power crossfades, a short overlapping loop handoff, ducking, reader attenuation and optional blur pause. Loop timing is browser/codec dependent rather than sample-accurate. No BGM recording is bundled.

The private `nihon-pack` protocol streams only supported media under the verified packs root, with Range/HEAD support for videos/music. Root, directory and JSON links are rejected; writes use unique exclusive temporary files and atomic renames. The main-process module is named `media` so the required `**/packs/**` Git exclusion cannot accidentally hide source code. Future installer filters explicitly exclude packs and KHS directories.

The CLI KHS preset tests Error Select before Select, normalizes case/space/underscore spelling and preserves the odd `Voicy_ Item Get.mp3` name. Six tiny generated sine fixtures use those exact filenames in tests. Real read-only findings are in PACK_IMPORT_NOTES.md: six MP3 effects and, in a later snapshot, one user-added JPG. Import mapped all seven files with no conflicts or unmapped files. No original media bytes are present in Git, tests, or documentation. Re-import preserves SFX mappings while discovering later music/wall additions.

The default backdrop is an original canvas starfield with a lower-CPU mode; Simple mode and reduced motion disable particles. User images, GIFs and muted looping videos support per-screen/global slots, fit, dim and blur. Videos pause on blur, and static/reduced-motion treatment freezes videos and GIFs without changing the source file. Wallpaper overlays retain readable text.

Runtime validation uses generated test media, real Electron and the existing real Suwayomi sidecar. Physical controller hardware is not available in this workspace; standard gamepad input is exercised through API simulation and unit tests. Reader-specific audio/wallpaper settings can be previewed, but the reader itself remains a later milestone. No extension runtime is reimplemented.

## 2026-11-07 — M1 verified upstream facts (before implementation)

Baseline M0 lint, strict typecheck and all 18 unit tests passed before M1 code changes. Git uses the existing local author `ELIAN.MUNOZ <elian.munoz@ucr.ac.cr>`; the repository has no remote and no commit has been pushed to an account.

The selected release is **v2.4.2366**, published 2026-09-30. Runtime code will pin this tag in one constant rather than resolve a moving release. The [official release API](https://api.github.com/repos/Suwayomi/Suwayomi-Server/releases/tags/v2.4.2366), [README at the tag](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/README.md), and [stable configuration document](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/docs/Configuring-Suwayomi%E2%80%90Server.md) were read. The wiki warns that its current content targets preview, so the tagged document and source are authoritative for this implementation.

Portable runtime archives verified from that release's asset metadata:

| OS/architecture | Asset                                          |     Bytes | SHA-256                                                            |
| --------------- | ---------------------------------------------- | --------: | ------------------------------------------------------------------ |
| Windows x64     | `Suwayomi-Server-v2.4.2366-windows-x64.zip`    | 343828201 | `b955f374a8d94b8d1c2750ae28fa7eb2066b479957561b5ba9cf8ac993c8fc13` |
| Linux x64       | `Suwayomi-Server-v2.4.2366-linux-x64.tar.gz`   | 337841487 | `7a469f8c820e65305f795d61f1776c783919884531497b587bdff898a7e0fa73` |
| macOS arm64     | `Suwayomi-Server-v2.4.2366-macOS-arm64.tar.gz` | 329964641 | `3b269855928070253a4d9f7c4a57d9ff99d0272102410233c459b02a732e87e7` |
| macOS x64       | `Suwayomi-Server-v2.4.2366-macOS-x64.tar.gz`   | 336352325 | `18768b2e3b7fb25bf3eff9e4b4b14b6235b2dfea320701ab172ea7f902eeb97e` |

The release also has an MSI, AppImage, Debian package, Linux assets archive, standalone JAR and `Checksums.sha256`. Those are not substitutes for the selected portable JRE bundles. There is no Windows arm64 or Linux arm64 JRE archive in this release; unsupported combinations must fail clearly rather than invent a URL or require system Java silently.

Verified runtime settings use JVM system properties before `-jar`, prefixed `-Dsuwayomi.tachidesk.config.`. `server.rootDir` is a special command-line-only override, confirmed by [ApplicationRootDir.kt](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/AndroidCompat/Config/src/main/java/xyz/nulldev/ts/config/ApplicationRootDir.kt). Nihon will pass a dedicated directory under its own userData, `server.ip=127.0.0.1`, and a runtime-selected `server.port`. It will set `server.webUIEnabled=false`, `server.initialOpenInBrowserEnabled=false`, `server.systemTrayEnabled=false` and `server.kcefEnabled=false`, plus Java headless mode. Disabling KCEF avoids a second embedded browser runtime at this milestone; challenge-solving WebView behavior will need separate validation when sources are implemented.

The [tagged contributor API documentation](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/CONTRIBUTING.md) and [GraphQL routing source](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/graphql/GraphQL.kt) identify POST `/api/graphql` and GET GraphiQL on the same path. Readiness will require a successful JSON response to the standard GraphQL query `query NihonHealth { __typename }`, not merely an open TCP socket. Application fields/operations will be selected only after live introspection and validated by GraphQL Code Generator.

Repository configuration is `extensionStores` in this release; the older `extensionRepos` is deprecated/migrated. No repository will be inserted by Nihon. Server settings are persisted by Suwayomi, so safety launch overrides must not overwrite the entire user's server configuration on every start.

No HTTP/GraphQL shutdown operation was found in the tagged InfoMutation/GlobalAPI sources. The server registers a JVM shutdown hook in JavalinSetup. Unix signals can execute that hook; Windows needs a console-control strategy or termination fallback. Exact shutdown guarantees and verified process-tree tests will be recorded after implementation instead of claiming that a Windows `SIGTERM` is graceful.

## 2026-11-07 — M1 implementation

### Runtime pin, cache, and data isolation

The single server version constant is `SUWAYOMI_VERSION` in `apps/desktop/src/main/suwayomi/config.ts`. It is **v2.4.2366**. The verified Windows ZIP contains `bin/Suwayomi-Server.jar` and `jre/bin/java.exe`; its bundled runtime reports OpenJDK 25.0.4, Zulu25.36+15-CA, build 25.0.4+7-LTS. Runtime detection uses a bundled resource, then a version/platform cache, then the exact official release URL. There is no moving-release lookup and no system-Java fallback.

The manager checks pinned archive size/SHA-256 before staging extraction, verifies the unmodified server JAR during discovery, and records the Java executable checksum in the extracted cache manifest. It repairs damaged cache entries from verified archives. Its own data, downloads, runtime cache, connection marker, and logs stay beneath Electron userData, separate from the user's existing Suwayomi/Tachidesk directories. New profiles start with no repository URLs; existing server settings are preserved.

Lifecycle states and progress are structured-clone-safe and shared through a narrow typed bridge. Main validates the IPC sender. The renderer's API client accepts only the dynamically reported ready HTTP loopback GraphQL endpoint. A free port is selected for each launch attempt; an intervening port collision or unexpected server exit gets a new attempt rather than assuming port 4567. The default health deadline is 120 seconds, polling exponentially from 100 ms to a 2-second cap. Two automatic restarts follow unexpected exits before `crashed`; provisioning failures expose diagnostics and manual retry.

### Windows shutdown requires an original lifecycle adapter

Live introspection confirmed that the pinned GraphQL Mutation root has no shutdown/restart operation. The tagged [JavalinSetup.kt](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/server/src/main/kotlin/suwayomi/tachidesk/server/JavalinSetup.kt) registers a JVM shutdown hook. On Windows, terminating a Java process through Node's signal emulation would bypass that path.

Nihon therefore launches an independent Node guardian and an original, small Java adapter. The unmodified Suwayomi JAR stays on the classpath; the adapter reads its manifest main class and invokes it. A stdin `stop` command or EOF calls `System.exit(0)`, so normal JVM hooks run on Windows as well. A `ProcessHandle` shutdown hook cleans Java descendants. Lost Electron IPC stops the guardian's Java process; loss of the guardian closes Java stdin. The guardian uses an 8-second force-kill fallback; main waits 11 seconds before its own targeted process-tree fallback. Abrupt whole-system termination cannot promise a graceful database close; the tested process-exit paths will be recorded with final verification.

The adapter is original project source, not a modification of the Suwayomi JAR or a replacement extension runtime. Its Java 17 target classes are checked in with source/class hashes in `compiled.json`, and normal builds verify those hashes. Rebuilding uses `npm run build:bootstrap` with `NIHON_JAVA` pointing to Java 21+; the bundled Java 25 runtime can execute the compiler. The development-only [Eclipse ECJ 3.46.100 artifact](https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.46.100/ecj-3.46.100.pom) is fetched from Maven Central and pinned to SHA-256 `74c93172475fee0cd4e6eefb44233516dd40525642da35d009146d97ea598229`. Ordinary users need no JDK or compiler download.

### API facts discovered from the live pinned server

The real bundled-JRE server answered `query NihonHealth { __typename }` and was fully introspected before operation documents were written. The committed canonical SDL hash is `f1896764ed1b7dbf463048587ff54a545523241fa9a159cf2c817075cc712d01`, also recorded in `packages/api-client/schema/source.json`. Repeated codegen produced identical schema, metadata, and TypeScript artifacts. No local endpoint, timestamp, or PID is embedded in those files.

Installed extensions use `extensions(condition: { isInstalled: true })`. Sources and categories return node lists with total counts. A clean server reported **0 installed extensions**, **1 Local source**, **1 Default category**, and **0 extension stores**. This is real upstream default data, not a sample library or a preconfigured external repository.

The repository API differs from the initial brief's settings assumption: `SettingsType` has a deprecated `extensionRepos` getter, but the live `PartialSettingsTypeInput` contains neither `extensionRepos` nor `extensionStores`. The working write API is `addExtensionStore`/`removeExtensionStore`, paired with `extensionStores` queries. The typed API layer includes those operations and implements repository replacement by adding missing stores before removing obsolete ones. No repository is inserted automatically.

`npm run codegen` reads the live marker in userData, with `NIHON_USER_DATA_DIR` for an isolated profile or `NIHON_GRAPHQL_ENDPOINT` for an explicit loopback endpoint. It introspects, validates all operation documents, verifies the reported release, and generates full schema types separately from typed operation documents. Current typescript-operations also emits referenced input/enum types, so separate output modules avoid duplicate declarations. Custom scalars are explicitly mapped to strings or `unknown`; generated files contain no `any`.

### M1 toolchain additions and limits

| Dependency                          | Pinned version | Purpose                                                      |
| ----------------------------------- | -------------- | ------------------------------------------------------------ |
| `@urql/core`                        | 6.0.3          | Dynamic-endpoint GraphQL client                              |
| `graphql`                           | 17.1.0         | Introspection, schema validation, generated document support |
| `@graphql-codegen/cli`              | 8.0.0          | Live contract generation                                     |
| TypeScript / operations plugins     | 7.0.0 / 7.0.0  | Generated schema and operation types                         |
| Typed-document-node plugin          | 8.0.0          | Typed operation documents                                    |
| `@graphql-typed-document-node/core` | 3.2.0          | Typed document contract                                      |
| `tar`                               | 7.5.22         | Portable tar.gz runtime extraction                           |
| `@electron-internal/extract-zip`    | 1.0.8          | Maintained ZIP extraction with path protections              |

Node's minimum rises from the M0 22.13.0 baseline to **22.18.0** because Codegen 8 requires it; Node 24 LTS remains recommended. The maintained Electron ZIP extractor replaces the vulnerable classic `extract-zip` 2.0.1 dependency. The installation reported zero npm audit vulnerabilities at this implementation snapshot.

Only Windows x64 has been exercised. Linux x64 and macOS x64/arm64 have verified release metadata and selection paths, but no runtime claim is made for them yet. KCEF is disabled to avoid another browser runtime; extension/source challenge handling remains untested. The boot/connection screen is deliberately temporary, the manga menus remain previews, and M2 has not started. Installer/portable distribution remains M9.

### M1 verification results

All 49 unit tests, 2 real-server integration tests and 3 Electron E2E tests passed. Tests exercise cold provisioning through the compiled main process, generated operations/settings, warm cache reuse, normal shutdown, forced Electron main termination and forced guardian termination. The latter two paths confirm Java/guardian cleanup by their exact PIDs. A normal development launch was visually verified at the live GraphQL screen, live codegen succeeded using its connection marker, and native window closure logged the JVM shutdown request and Javalin stop before process exit. The next cached Java launch reached GraphQL in about 5.6 seconds on this machine. These are Windows x64 observations; full-tree force-kill and power loss cannot guarantee graceful hooks.

The native ZIP extractor is imported by its named `extract` export to preserve interoperability with the CommonJS main bundle. The cold Electron test uses a checksum-verified official archive seed and performs real extraction; the separate normal development launch exercised the network download. E2E runtime caching avoids downloading the same 344 MB archive for every test profile.

## 2026-11-07 — M0 foundation

### Delivery scope

The first milestone is the launchable desktop scaffold requested in the brief. It establishes real tooling and an honest menu shell. Manga operations, a running backend, gamepad parity, the audio engine, and installers remain incomplete. A placeholder package or menu destination does not count as the later milestone's implementation.

### Native desktop application

Electron hosts the frontend. Development uses Vite and React with strict TypeScript. This is a local desktop project, not a hosted website. Standard native window chrome is retained initially to preserve familiar window controls and avoid an unnecessary custom chrome accessibility surface.

### Package boundaries

The npm workspace contains `apps/desktop`, `packages/ui`, `packages/api-client`, and `packages/audio`. Shared packages are private source workspaces at this stage. The desktop application is the only executable product. The lockfile records exact resolved dependencies; version choices will be maintained with tested updates.

### Toolchain version choices

Direct dependencies are pinned, rather than floating across major releases. Package versions and compatibility metadata were checked against the npm registry during scaffold creation.

| Tool          | M0 version                              | Reason                                                                                                  |
| ------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Node.js       | Recommended 24 LTS; minimum 22.13.0     | Modern supported desktop development runtime; scaffold environment is 24.14.0                           |
| npm           | Minimum 10; scaffold environment 11.9.0 | Native workspaces and reproducible lockfile installation                                                |
| Electron      | 45.2.3                                  | Native desktop shell, isolated preload, and sandboxed renderer                                          |
| Vite          | 8.3.6                                   | Renderer development server and production build                                                        |
| React         | 19.3.1                                  | Typed component frontend                                                                                |
| Zustand       | 5.1.0                                   | Small persisted local UI state boundary                                                                 |
| Framer Motion | 14.10.1                                 | Component transitions with reduced-motion support                                                       |
| TypeScript    | 6.0.3                                   | Strict types; `typescript-eslint` 8.72.1 requires TypeScript below 6.1, so TypeScript 7 is not selected |
| ESLint        | 10.14.0                                 | Current pinned lint toolchain compatible with selected tooling                                          |
| Prettier      | 3.9.10                                  | Consistent source and documentation formatting                                                          |
| Vitest        | 5.1.0                                   | Unit tests using the Vite ecosystem                                                                     |
| Playwright    | 1.65.0                                  | E2E automation against the actual Electron application                                                  |
| esbuild       | 0.28.2                                  | Bundles main and sandbox-compatible preload as CommonJS                                                 |
| jsdom         | 27.4.0                                  | Test DOM compatible with the installed Node.js 24.14.0; jsdom 31 requires Node.js 24.15 or newer        |

Implementation references: [Electron security](https://electronjs.org/docs/latest/tutorial/security), [Vite JavaScript API](https://vite.dev/guide/api-javascript), [Playwright Electron API](https://playwright.dev/docs/api/class-electron), and [esbuild API](https://esbuild.github.io/api/). Registry metadata and the checked-in lockfile are the source for exact dependency versions; these links describe the APIs and security model rather than certifying every installed package version.

The lint toolchain currently pulls in `minimatch` 10.2.6 through ESLint and typescript-eslint. A temporary root override pins `minimatch` to 11.0.1, the patched version identified by [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249). This addresses the advisory's glob-pattern amplification issue in development tooling. Remove the override once upstream tooling selects a patched compatible dependency range, then rerun lint and the full checks. The updated installation reported zero npm audit vulnerabilities; this is the audit result at scaffold time, not a guarantee against future advisories.

### Electron security

The renderer runs with context isolation and without Node.js integration. A narrow preload bridge exposes only declared app/window operations. External navigation is not an alternate route to privileged renderer content. New IPC handlers must validate inputs and keep process/filesystem privileges in main.

### Backend contract

Suwayomi-Server is the required backend. M0 does not download or launch it and does not guess its GraphQL schema. M1 will choose and document an exact tested release and platform artifact, use a dedicated data directory and free loopback port, introspect the live schema, and generate the client types. A fixed default port from the brief is not assumed to be available on a user's computer.

The app will start without repository URLs. Repository settings and extension lifecycle will be delegated to the pinned server version after its API has been verified.

### Visual assets and fonts

The first interface uses original CSS/SVG geometry, a navy/cyan/gold palette, and installed system fonts. No font files or remote font request are needed for M0. A self-hosted open-license display font can be selected in M2 after its license is recorded. No game art, logos, fonts, UI textures, or audio are copied.

### Audio

M0 ships no audio files and does not play sound. M3 will provide original procedural SFX and a file-based user pack loader. Background music stays silent unless a verified licensed track is supplied. The example manifest describes the planned pack shape; it is not evidence of a working loader.

### Verification and packaging

Vitest tests logic; Playwright smoke tests launch the built Electron application with a temporary user-data profile, including a real restart for preference persistence. M0's full check includes both, plus lint, formatting and strict typechecking; the E2E global setup performs the build. Windows installer and portable outputs are reserved for M9. The `dist` command will be added when packaging has been implemented and tested.

### Supported environments

Windows is the primary target for M0. The source avoids unnecessary platform assumptions where practical, but Linux and macOS support is not claimed before being run and tested on those systems. Node.js 24 LTS is recommended; the workspace minimum is Node.js 22.13.0.
