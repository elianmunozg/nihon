# Release guide — Nihon v1.0.0

## Build

Windows x64, Node.js 24 LTS and npm 10+ are required for the verified build. A system Java/JDK is unnecessary; normal builds verify the checked-in original lifecycle adapter. Run from the repository root:

```powershell
npm ci
npm run check
npm run test:integration
npm run dist -- --variant=online
npm run dist -- --variant=offline
# Or build both sequentially:
npm run dist -- --variant=all
npm run audit:assets
npm run test:packaged
```

`npm run dist` defaults to online. Both variants produce a per-user, no-elevation NSIS installer with folder choice/shortcuts and a no-install portable executable. Identity is `app.nihon.desktop`, product/executable name Nihon. Root `package.json` is the release version source. Production staging includes compiled code and the current-platform ZIP extractor native module, with guardian/bootstrap/native files unpacked from ASAR. Source maps, test fixtures, personal media and development dependencies are excluded. The build audits both actual executable payloads, ASAR, resources/JARs and all available Git refs; audit failure fails the build.

The offline variant copies only the pinned server/JRE into resources. The online variant downloads the official bundled-JRE release on first use, checks **343,828,201 bytes** and SHA-256 **b955f374a8d94b8d1c2750ae28fa7eb2066b479957561b5ba9cf8ac993c8fc13**, extracts atomically and caches it. Later starts use the verified cache. No `latest` lookup or system Java is used.

## Artifacts and trade-offs

| Relative path                                          |                       Size | Trade-off                                                                |
| ------------------------------------------------------ | -------------------------: | ------------------------------------------------------------------------ |
| `release/online/Nihon-1.0.0-online-setup-x64.exe`      | 123,223,529 B (117.52 MiB) | Smaller transfer; internet and archive extraction required on first boot |
| `release/online/Nihon-1.0.0-online-portable-x64.exe`   | 112,059,745 B (106.87 MiB) | No install; launcher extraction each time plus first-use server download |
| `release/offline/Nihon-1.0.0-offline-setup-x64.exe`    | 324,087,334 B (309.07 MiB) | Larger; no server/JRE download needed on first boot                      |
| `release/offline/Nihon-1.0.0-offline-portable-x64.exe` | 301,796,862 B (287.82 MiB) | Larger; offline server included, launcher extraction each time           |

Exact byte counts and SHA-256 values are written to each variant's `asset-audit.json`; `build-manifest.json` records version/targets/pin. `packaged-setup.json` and `packaged-portable.json` bind verification and performance observations to the tested artifact hash. Rebuilding changes executable bytes, so do not reuse an earlier hash/report for a later build. Final measured values are summarized below after verification.

Both variants store data under `%APPDATA%\Nihon`, with user packs under `packs`, server data/cache/logs under `suwayomi` and covers/snapshots in `library-cache`. Portable files do not carry personal data beside the launcher. Custom data/download folders remain outside the installation. Main/preload retain context isolation, sandboxing and narrow typed IPC.

## Media and license audit

The original icon is generated from `build/icon.svg`: open-book geometry, a hexagon and a four-point compass star. No game emblem, logo, art, font, texture or soundtrack is used. `build/icon-hashes.json` is the only approved raster-icon allowlist. Recorded audio/video allowlist is empty; default effects are procedural Web Audio. The audit rejects personal pack paths/names, recorded media, unknown own-app images and unreviewed nested archives. Licensed vendor UI images inside server/JRE resources are inspected separately; their provenance/notices remain.

The official server JAR unexpectedly contains an unused Android fallback ringtone. A bundled-only transformation removes **exactly `res/raw/fallbackring.ogg`** while retaining every other compressed entry and all licenses. No classes are changed. This is a deliberate deviation from M1's unmodified bundled-JAR policy to meet M9's stricter no-recorded-media policy; online downloaded/cache originals remain unmodified.

| JAR                              | SHA-256                                                            |
| -------------------------------- | ------------------------------------------------------------------ |
| Official original                | `af9feb20af9d7ebe9e30769e6c6ebc7fc7ab1c447388d42e0280b1da5fe07bfd` |
| Bundled resource-only derivation | `1523d5daf440dc5941cb9587b9ada070689fd63db81f55c41a96df71c3baecac` |

`scripts/strip-zip-entry.ts` handles the actual ZIP64 directory without recompressing code. Its exact source accompanies binary notices; `derivation.json` accompanies bundled resources. Source archive/JAR hashes are checked before transformation. Full archive CRC verification and an actual packaged GraphQL startup were run. The manager accepts the derived hash only for bundled discovery; cache/download checks still require original hashes.

`scripts/licenses.mjs` generates npm notices, appends Suwayomi MPL-2.0, JRE GPLv2/component exceptions, NSIS component notices and shader MIT texts, then builds them into Settings → About. Electron/Chromium notices stay next to the executable. Upstream source links and the transformation source are in `build/notices`. Optional AI components are documented but absent; no model is distributed. See [CREDITS.md](CREDITS.md).

## Signing and auto-update

Unsigned builds work without secrets (`forceCodeSigning: false`). To sign, provide a trusted certificate through electron-builder's `WIN_CSC_LINK`/`WIN_CSC_KEY_PASSWORD` or `CSC_LINK`/`CSC_KEY_PASSWORD` environment variables for the build process only. Do not commit certificates, passwords or `.env` files. Check the finished exe with `Get-AuthenticodeSignature`, and verify timestamp/chain on a clean system. No certificate was supplied here, so actual signing and SmartScreen reputation are unverified. Follow [electron-builder signing documentation](https://www.electron.build/docs/features/code-signing-win/).

`publish: null` and `--publish never` prevent publication. There is no update feed. `NIHON_ENABLE_AUTO_UPDATE` is off by default; setting it to `1` deliberately fails configuration until signed delivery is implemented and tested. It is an explicit scaffold/gate, not a working updater. No artifact or Git commit is pushed by these commands.

## Isolated local verification

Repeat runs may set `NIHON_PACKAGED_ARCHIVE` to an already downloaded official archive. The test runner verifies its pinned size/SHA-256 and copies it into the isolated download cache; the production executable has no archive override. Reports distinguish `verifiedArchiveSeed` from `actualInternetDownload`. The local installer and portable fresh-network stages both completed with the same executable hashes and pinned archive verification; `release/online/network-first-run.json` preserves that evidence. Later repeats use the verified archive because repeated transfers slowed substantially. Failure/Retry, extraction, GraphQL, UI, persistence and removal still run against real packaged processes. Run without this environment variable to repeat the full network path.

An opt-in local `NIHON_PACKAGED_REAL_SOURCE=1` check uses the repository URL already supplied by the user, installs xkcd, opens the English source and a real chapter, adds it to a category and checks persistence after restart. CI leaves this off and never installs third-party extensions. Test-owned process tracking compares PID and creation time, excluding older processes with stale Windows parent IDs; cleanup rechecks the opened process identity before terminating it.

**PARTIAL (isolated profile, no admin, no Windows Sandbox)**.

The host is Windows 11 Pro, build 10.0.26300. This session has no admin rights and no Windows Sandbox. The user explicitly accepted isolated local profiles as the M9 substitute. The test process overrides APPDATA, LOCALAPPDATA and USERPROFILE to fresh canonical folders under a validated direct `nihon-packaged-*` temporary envelope. Nihon userData is its separate `data` child, so deleting app data preserves the fake Windows user folders. Registry state and installed OS components are shared, so this is not a fresh Windows account or VM.

`npm run test:packaged` tests the four installer/portable × online/offline combinations serially. Silent setup uses `/S /CURRENTUSER /D=<temporary folder>` with `/D` last. It refuses to run while another Nihon instance or a registered Nihon installation exists. Installed `Nihon.exe` uses Playwright Electron `executablePath`. The portable NSIS wrapper does not forward the Electron inspector transport, so its **actual launcher** is spawned and controlled through a loopback-only Chromium debug connection; this is a test-transport adaptation, not a substitute unpacked executable.

Covered checks: initial boot/service states; real first-use online transfer/progress, pinned size/SHA-256 and extraction; bundled offline boot; local GraphQL readiness; main menu, empty Extensions and Settings; generated-only pack audio/wallpaper loading; preference persistence after restart; normal quit with recorded Electron/Java/guardian PIDs gone; silent uninstall keeping data, followed by explicit data deletion. Portable removal retains data, and its explicit confirmed cleanup path removes only the isolated profile. The online installer test injects a failed HTTPS transport in its isolated main process, checks a readable error and Retry, restores transport and performs a real download. It does not claim a system proxy or network-adapter outage test.

**Not covered:** Defender/SmartScreen reputation/quarantine behavior, missing system components, machine-wide installs, real certificate signing, other operating systems and physical controllers. Offline transport isolation does not uninstall host networking components. A real-PC/VM test remains **PENDING** in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

All four Windows candidate flows passed across targeted runs. The real user-provided repository check installed xkcd, displayed an English chapter and retained its library category after a full app/server restart; its isolated profile was then removed through the tested uninstall policy. Fresh-network stage evidence and the real-source result accompany the online artifacts as network-first-run.json and real-source-check.json. Final artifact JSON remains authoritative for each rebuilt executable.

## Real clean-machine checklist — PENDING

1. Create a fresh Windows x64 VM/account or use Windows Sandbox on another PC. Record OS/build, account type, available disk/RAM/GPU and network. Install no Node/Java/development dependencies. Preserve a snapshot before each variant.
2. Copy a trusted installer/portable plus `asset-audit.json`; compare `Get-FileHash -Algorithm SHA256`. Record Authenticode, Defender and SmartScreen behavior without disabling protection. Verify only the expected original icon/product metadata appears.
3. In a standard non-admin account, run the online installer, choose a folder and verify desktop/Start Menu shortcuts. Start with internet; observe first-download progress, extraction and menu. Restart to verify the cache and saved setting. Repeat from a clean snapshot with the online portable launcher.
4. Repeat both offline artifacts from clean snapshots with internet disconnected before first launch. They must reach the menu without a server download. Local-only GraphQL should answer and Java must use the packaged JRE.
5. In a clean online profile, block the download using a controlled process/network rule or proxy. Record a clear failure and Retry, restore connectivity, then verify successful completion and hashes. Never weaken host protection for this check.
6. Supply your own trusted repository index through Extensions, review the trust dialog, install one extension, find its source and open one legal-to-access chapter. Add to a category, restart and verify state/progress. Record source/extension/version and errors privately; do not bundle content.
7. Select a generated/personal pack from userData and verify sound plus wallpaper and persistence. Ensure installation files remain read-only data-wise; Downloads originals must never be read at runtime.
8. Close normally and check the app's exact recorded process tree for leftover Java/Electron/guardian processes. Repeat task termination on the owned app PID and verify the guardian/EOF path. Never kill unrelated Java by name.
9. Uninstall with default keep: app/shortcuts gone, data retained. Reinstall and opt in to data deletion: only Nihon-owned data gone. Check custom external data/download directories remain. Remove portable exe and confirm its documented data policy.
10. Record missing-component behavior and any machine-wide installer expectation separately: this release is deliberately per-user/no-elevation. Run the packaged performance measurements without other builds, save results, and update RELEASE/KNOWN_ISSUES with actual evidence before marking this checklist complete.

## CI and publication checklist

`.github/workflows/windows.yml` uses `windows-latest`, pinned Node, npm CI, the complete source checks, a two-variant build matrix, payload/history audits, actual silent install/portable tests, explicit PID checks and restricted artifact uploads. Signing secrets are optional and scoped only to the build step. No real third-party extension is installed in CI and no publisher/push step exists. The workflow is created locally and has not been executed on GitHub; treat its first hosted result as pending.

Before publishing the repository, keep `node_modules/`, `release/`, `work/`, build outputs, test/report directories, `.env*` (except the example), certificates/private keys, personal `packs/`/`KHS/`, backups (`*.tachibk`, `*.proto.gz`), logs and local tool caches ignored. Review `git ls-files` as ignore rules cannot remove previously tracked secrets/media. `audit:assets` scans all available refs; CI fetches full history. No personal media paths were found in the executed history scan. Review dependency notices and source obligations before public binary redistribution.

Release checklist: bump root package version/lockfile; review pins and notices; run all checks; build/audit both variants; run the four packaged flows; review process cleanup, hashes, sizes and PERF; complete or explicitly retain the authorized partial clean-machine status; update changelog/known issues/READMEs; create the four requested local M9 commits and annotated `v1.0.0` tag. Publishing is a separate user action.

The embedded guide is a build-time snapshot. Exact hashes, byte counts and post-build verification/performance JSON accompany the executable; the repository PERF.md can include later post-build observations. Repeat measurements distinguish archive-seeded startup from internet transfer. No publication or hosted CI execution is implied.

Final delivery: both installer/portable × online/offline cases passed in one four-case run. Each verification report matches its final executable SHA-256. The online repeat used a verified archive seed; both original fresh internet stages were completed earlier, and both final application ASAR hashes are identical to that evidence. All recorded normal-quit process identities exited, both keep/delete policies passed, and the outside fake-Windows sentinel survived data removal. The workflow remains local and unexecuted on GitHub.
