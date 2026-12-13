# Reader

Open a manga and choose Start reading, Resume or a chapter. The reader loads real page URLs from the managed Suwayomi service. Long Strip, Single, Double and Double First Alone styles share Left-to-Right/Right-to-Left controls and Fit Width/Height/Screen/Original. Fit is saved independently for each style: paged styles default to **Fit Screen**, Long Strip to **Fit Width**. The old shared fit is reset once on migration, for global and manga-specific preferences; later choices persist. Landscape pages occupy their own spread. First Alone shows page 1 alone followed by 2–3, 4–5; landscape pages interrupt and restart pairing. RTL reverses physical pair placement and horizontal navigation, not the chapter's logical page sequence.

Use Reader preferences for global defaults or enable **Use preferences only for this manga** to save an independent copy. Simple chrome stays visible; Sticky chrome hides automatically and appears with center tap, mouse movement or M. Both bars and their hints overlay the full-window page viewport; showing or hiding them does not move or resize pages. Fit uses the entire viewport. Paged views pan without visible native scrollbars; Long Strip also hides its scrollbar. Set image gap, preload count, background, page sound, auto-advance and reader music there. Settings are saved locally; reading progress and chapter read flags are server-owned.

| Input                                             | Action                                  |
| ------------------------------------------------- | --------------------------------------- |
| Left / Right, left/right click zones              | Previous/next, reversed in RTL          |
| Up / Down, Space / Shift+Space, PageUp / PageDown | Page or scroll in Long Strip            |
| Home / End                                        | First/last page; strip top/bottom       |
| [ / ]                                             | Previous/next chapter                   |
| M / center tap                                    | Toggle chrome                           |
| F                                                 | Native fullscreen                       |
| G                                                 | Toggle strip gap between zero and 16px  |
| + / − / 0, Ctrl+wheel, pinch                      | Zoom / reset                            |
| Drag, double-click                                | Pan / toggle 200% zoom                  |
| Wheel                                             | Scroll strip or turn paged views        |
| Controller D-pad / stick, A                       | Scroll/page, next page                  |
| Controller B, LB / RB, LT / RT                    | Close/back, previous/next chapter, zoom |

When chrome controls have focus, controller directions/A operate those controls. Y/X opens reader preferences from the reading surface. The chapter drawer supports search. Reaching past either chapter boundary opens a transition; optional auto-advance waits 2.5 seconds and can be canceled.

The pure `computeReaderLayout` function fits a complete spread as one unit, normalizing paired page heights to the taller page while preserving aspect ratios. Fit Screen shows the whole unit centered; Fit Width/Height constrain their corresponding axis, Original preserves each page's native pixels at 1×, and zoom multiplies that fit. Paged overflow uses clamped transform offsets and never a native scroll container. Arrows/D-pad/stick and the wheel pan in an overflowing axis. Space/PageDown/PageUp traverse vertical overflow before turning; page buttons and controller A turn pages directly. Long Strip retains native continuous scrolling with its scrollbar hidden. Resizing, maximizing, fullscreen and device-pixel changes use the live viewport, without decoding page images again.

The earlier parked executable under `work/m9-parked/generated/release` predates this layout. Run the freshly rebuilt installer/portable under this repository's `release/` directory. Evidence and the stale-artifact diagnosis are in [READER_LAYOUT_RCA.md](READER_LAYOUT_RCA.md). Generated red-frame regression captures remain gitignored under `docs/screens/v2/`.

Loaded final pages mark the chapter read; Long Strip waits until the last page's bottom is reached. Progress is debounced for 600ms in main and flushed before normal window shutdown. Errors stay readable with retry controls. Empty/removed chapters do not invent page content or read progress.

Page loads and decoded caches are bounded; very large images are reduced above eight megapixels. This can soften extreme webtoon pages at high zoom. Only visible slices are painted, the strip is windowed, and jumps cancel obsolete loads. A corrupt/failed image keeps its own retry placeholder. Runtime pages are private and never committed or bundled.

Reader preferences include **Off / Fast / Quality** upscaling and sharpness. Fast enhances lines and resamples; Quality adds CNN reconstruction when WebGPU is available. A worker processes only visible tiles while originals stay readable. The fallback chain is WebGPU → WebGL → high-quality smoothing. WebGL Quality approximates enhancement rather than running the CNN. Sustained slow frames or a timed-out worker pause enhancement with a notice and Retry. Working-set caps can soften large pages; use Off to retain the original decoded image. Dependency provenance, maintenance limits and bundled MIT notices are documented in CREDITS.md and DECISIONS.md.

Optional Level 2 AI/Vulkan upscaling is not implemented, its control is disabled, and no external AI runtime/models are downloaded. M7 adds reader entry points from Updates, History and Downloaded chapters; saved pages use the same local proxy while internet is unavailable. See [ACTIVITY.md](ACTIVITY.md) for offline storage and optional delete-after-read behavior.
