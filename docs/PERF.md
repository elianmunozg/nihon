# Performance measurements

## M8 production builds

Measured on Windows x64 with Node 24.14.0, Electron 45.2.3 and Suwayomi v2.4.2366. The before build is M7 commit `ab2f89e`; the after candidate includes M8 Settings, backup, language, recovery and route splitting. Runs use immutable production-build copies and isolated profiles. They do not touch the personal library or packs.

## Method and scope

The local harness is `tests/perf/measure.ts`, exposed by `npm run perf`. It launches the real Electron app and pinned Java server. Catalog/progress responses and 24 original 600×6000 page images are fixtures; no third-party manga or soundtrack is included. The long-strip sample scrolls for five seconds with enhancement off and the window focused/visible on a 144 Hz display.

Startup starts immediately before Electron launch. First paint means first-contentful-paint; interactive means the main menu is visible after service startup. Server readiness is the native connection-marker modification time. Cold means a fresh data/profile directory with a verified bundled-JRE distribution already available; it excludes the initial 344 MB network download. Warm restarts the same profile. No fixed port or system Java is used.

Memory is collected after explicit Chromium GC: renderer JS heap plus the sum of Electron process working sets, including GPU/utilities. Working-set sums can double-count shared pages and exclude the JVM and OS filesystem caches. They are not total application private memory. The 30-minute scenario cycles Library, Browse, Updates, History, Downloads, Extensions and Settings. A separate reader check opens/closes the same chapter 20 times. Other development work ran on this host; these are single observations, not controlled averages or a hardware recommendation.

## Results

| Metric                                    |  Before M7 |   After M8 |
| ----------------------------------------- | ---------: | ---------: |
| Cold first-contentful-paint               | 1,169.6 ms | 2,400.7 ms |
| Cold interactive menu                     |   7,107 ms |   9,322 ms |
| Cold native server ready                  | 6,773.6 ms | 8,889.5 ms |
| Warm first-contentful-paint               |   895.1 ms | 1,013.7 ms |
| Warm interactive menu                     |   5,457 ms |   8,100 ms |
| Warm native server ready                  | 4,712.2 ms | 7,499.6 ms |
| Long-strip animation rate                 | 144.14 FPS | 144.15 FPS |
| Long-strip p95 frame interval             |     7.0 ms |     7.0 ms |
| Renderer heap after 30 minutes            |   9.47 MiB |  10.52 MiB |
| Electron working-set sum after 30 minutes | 669.95 MiB | 664.54 MiB |

Before startup values use a repeat with the corrected native-ready timing method. The earlier 30-minute M7 run observed cold/warm interactive times of 9,106/7,592 ms; this variation is why no causal startup-speed claim is based on a single run. Its final memory sample was at 1,804,849 ms. An interrupted after run stopped around 21 minutes and is excluded from the final 30-minute result.

The final M8 cold/warm observations were slower than the repeated M7 baseline. Native server readiness accounted for 8.89 seconds of its 9.32-second cold menu time. Route splitting reduced code loading, but these observations do not demonstrate a startup-time improvement. The after run recorded 28 periodic post-GC samples and its final sample at 1,809,672 ms (30 minutes 9.7 seconds).

A supplemental Windows `Get-Process` read of the exact owned cold-run PIDs at approximately 29 minutes 55 seconds measured Java at **513.60 MiB working set / 551.30 MiB private bytes**, and the guardian at **90.27 MiB working set / 19.63 MiB private bytes**. Neither PID overlaps the Electron process list. Combining these near-end samples gives approximately **1,268.41 MiB (1.24 GiB)** of summed working sets, with the shared-page caveat above. Backend memory was not captured in M7's baseline, so no backend-memory improvement is claimed. The server database is the isolated fixture profile, not a populated personal library.

The M7 reader-cycle heap was 7.11 MiB initially and 7.74 MiB after 20 cycles (+0.63 MiB). The final M8 candidate measured 8.29 MiB initially and 8.50 MiB after 20 cycles (+0.21 MiB). Intermediate M8 samples at cycles 5/10/15 were 8.21/8.38/8.45 MiB. The finite check shows a small retained increase rather than runaway JS growth; it cannot prove absence of every leak. The longer memory run and explicit cache bounds provide additional evidence.

The separate 10-minute M8 exploratory scenario ran for 611,558 ms across all seven destinations with zero unhandled page errors and zero console errors. It also recorded all four owned cold/warm Java/guardian PIDs as exited. This is automated exploration plus separate visual/E2E review, rather than ten minutes of unscripted human use. Earlier runs had handled source-icon HTTP errors from a mock URL mismatch; that fixture was corrected before this clean exploratory run.

The final uninterrupted 30-minute M8 run also recorded zero page errors, zero console errors, a successful warm restart and all four owned cold/warm Java/guardian PIDs exited. Its detached local runner finished with exit code 0. Raw JSON, supplemental process samples and runner logs are retained outside the repository; interrupted runs are not counted as passing measurements.

## Changes and byte counts

Route-level imports now defer Settings, catalog/activity/extension screens and the gallery. Spanish loads on selection. M7's renderer entry was approximately 818 KB; the M8 entry before splitting was approximately 1,019 KB. The split M8 entry is 360,952 bytes, with 286,905-byte UI and 154,106-byte API module preloads: **801,963 bytes total initial JavaScript**, before the selected route's chunk. The existing approximately 3.45 MB enhancement library remains worker-loaded only when requested. Entry-file reduction is not reported as an equivalent reduction in total startup traffic.

Blur/visibility now stops the original canvas starfield, controller poller and frame-health RAF loops. Existing reader decoding is asynchronous and decoded pages/tile queues remain bounded; covers retain memory/disk budgets. The optional low-end profile uses two four-second visible/focused windows, at least 12 samples each, and at least 60% of frame intervals over 32 ms. It enables Simple mode with a dismiss/undo notice, and can be disabled in Theme settings.

## Reproduce

```powershell
npm run build
# Select the verified distribution folder containing bin/ and jre/.
$env:NIHON_TEST_RESOURCES_DIR = "C:\path\to\Suwayomi-Server"
npm run perf -- "C:\temp\nihon-after.json" after 30
```

The E2E runtime setup prepares a verified distribution under the OS temporary test cache. `NIHON_PERF_SOURCE` can point at another already built checkout for comparison; pass `before` for the M7 settings layout. `NIHON_PERF_STARTUP_ONLY=1` measures only cold/warm startup. Keep the interactive desktop session open for the entire run. The JSON includes raw timings, post-GC samples, errors and owned-process cleanup. Profiles, JSON, screenshots, archives and personal content remain outside Git.

## M9 packaged candidate — Windows x64, 2026-11-11

The actual NSIS-installed executable and actual portable SFX launcher were measured with fresh isolated app data. Online cold repeats begin with the independently verified official archive present and still perform extraction; offline cold uses bundled JRE/server resources. Warm restarts the same data and restores Simple mode and the generated test pack. Portable timings include temporary launcher extraction on every launch. The online installed warm sample also contains the isolated xkcd library check. Original internet-first observations reached the menu in 33.6 seconds (installer, after deliberate failure/retry) and 34.5 seconds (portable); repeated network transfers later slowed and are excluded from the seeded timing table.

| Artifact         | Phase |  FCP ms | Menu ms | Native ready ms | JS heap MiB | Owned working sets MiB |
| ---------------- | ----- | ------: | ------: | --------------: | ----------: | ---------------------: |
| online setup     | cold  |     n/a | 15897.0 |         14947.9 |         6.3 |                 1110.6 |
| online setup     | warm  |   944.1 |  7289.0 |          6401.4 |         8.1 |                 1172.6 |
| online portable  | cold  |  9222.7 | 25431.0 |         24553.5 |         6.2 |                 1098.5 |
| online portable  | warm  |  8031.0 | 13964.0 |         13525.3 |         5.9 |                 1135.1 |
| offline setup    | cold  |  1778.0 |  7645.0 |          6778.5 |         6.2 |                 1152.5 |
| offline setup    | warm  |   861.5 |  6683.0 |          6263.2 |         5.9 |                 1168.8 |
| offline portable | cold  | 26122.1 | 32407.0 |         31497.7 |         6.2 |                 1174.4 |
| offline portable | warm  | 18519.2 | 25284.0 |         24314.0 |         5.9 |                 1146.0 |

Memory follows 15 seconds of idle and explicit renderer GC. Working-set sums include the JVM, guardian, Electron/GPU/utilities and portable launcher where applicable, can double-count shared pages, and are not private committed memory. The candidate data is retained in ignored JSON. Early candidate process collection preceded the final creation-time refinement; final post-build results below supersede these observations. No statistical speed or memory improvement is claimed. The host also has a separate development app, excluded from the final process identities.

The online installer FCP is n/a because its deliberate first-download failure had already painted the boot UI before the successful startup timer was reset. Native ready is connection-marker mtime, and menu means the verified main menu became visible. This is a bounded idle sample, not another 30-minute run; the M8 long-run/leak checks above remain separate. Reproduce with npm run test:packaged; optional NIHON_PACKAGED_ARCHIVE enables explicitly labeled seeded repeats. Artifact hashes and exact process identities are in the generated release JSON.

### Final M9 delivery verification

All four rebuilt artifacts passed together. These post-build samples supersede the candidate observations above and use PID plus creation-time ownership checks throughout. Online cold repeats use the verified archive fixture; the separately retained first-network evidence applies to the byte-identical application ASAR. The final run used empty libraries, generated media and default/cached startup; it did not repeat the external repository install, which passed separately. Values remain single observations on a shared development PC.

| Artifact         | Phase |  FCP ms | Menu ms | Native ready ms | JS heap MiB | Owned working sets MiB |
| ---------------- | ----- | ------: | ------: | --------------: | ----------: | ---------------------: |
| online setup     | cold  |     n/a | 19674.0 |         18021.9 |         6.4 |                 1102.2 |
| online setup     | warm  |   933.0 |  7287.0 |          6349.1 |         6.0 |                 1152.3 |
| online portable  | cold  | 11469.1 | 26834.0 |         26067.7 |         6.2 |                 1091.5 |
| online portable  | warm  |  8397.6 | 14399.0 |         13943.0 |         6.7 |                 1179.7 |
| offline setup    | cold  |  1729.7 |  7633.0 |          6652.3 |         6.2 |                 1162.1 |
| offline setup    | warm  |   926.7 |  7180.0 |          6342.9 |         5.9 |                 1160.3 |
| offline portable | cold  | 26645.4 | 32391.0 |         31599.3 |         6.3 |                 1143.9 |
| offline portable | warm  | 18849.1 | 24859.0 |         24283.7 |         5.9 |                 1134.2 |

Exact hashes, process identities, elapsed values and memory components accompany release/online/packaged-setup.json, packaged-portable.json and the corresponding offline files. release/implementation-verification.json records the unchanged application ASAR; network-first-run.json and real-source-check.json preserve the earlier network and real-content stages. No personal content is bundled or committed.
