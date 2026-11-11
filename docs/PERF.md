# M8 performance measurements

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
