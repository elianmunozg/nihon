# Reader layout root-cause analysis

- Before production changes, a Playwright probe launched both actual packaged executables with isolated profiles and original numbered pages, dumping every canvas ancestor through `<html>` in both chrome states.
- The running app at task start was `work/m9-parked/generated/release/offline/win-unpacked/Nihon.exe`, modified November 10, 2026; the rebuilt executable under `outputs/nihon/release/offline/win-unpacked` was modified November 11.
- In the parked build, `._reader_ua219_1` is a fixed **grid**, with `grid-template: auto minmax(0px, 1fr) auto / 2560px` and visible overflow.
- Its `._viewport_ua219_87` is **relative**, in grid row 2, with `overflow: auto`; its rect is `(0,72,2560,1217)` with both visible and hidden chrome at inner size `2560×1440`.
- Those retained grid rows account for the 72px top and 151px bottom bands; the scrollable pane accounts for its native scrollbar. The parked artifact predates the overlay fix.
- The previous fix's rebuilt executable measures `(0,0,2560,1440)` in both states, with absolute viewport and fixed clipped root; it does not reproduce those reserved rows.
- However, selecting Fit Width still creates two `1280×1920` pages there: a `2560×1920` unit exceeds the 1440px viewport height by 480px.
- Reader preferences stored one global `fit` across styles, without a one-time migration; an existing Width selection therefore survives entering a paged style.
- The prior regression used fresh profiles, explicitly selected fits and identical portraits, and masked pixels inside DOM page boxes; it did not prove all four painted frame edges or migrate an existing Width preference.
- This correction uses normalized spread geometry, explicit transform panning, per-style fit defaults/migration, red-frame pixel checks, live viewport/ancestor assertions, and verified fresh executable paths.
- Raw dumps and original generated captures are local under `work/reader-v2-ancestors-*.json` and gitignored `docs/screens/rca/`; no personal manga images were copied.
