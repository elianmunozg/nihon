# Theming and menu navigation

M8 adds the eleven-section Settings view, skippable onboarding and an original themed recovery screen. Keyboard shortcuts and standard gamepad buttons can be rebound in Settings → Controls; scoped conflicts are rejected and help prompts use the active bindings. English/Spanish presentation catalogs switch live, with English fallback. User metadata stays unchanged. See [SETTINGS.md](SETTINGS.md).

Dialogs and toasts each serialize through a shared display queue and portal above the reader. A toast's lifetime starts when it becomes visible; dialogs retain closing-animation time before the next opens. Critical exit confirmation can preempt an ordinary modal. The recovery screen offers diagnostics, interface reload and app restart, and keeps keyboard/gamepad operation available.

Settings → Theme combines system and forced reduced motion, scale 80–150%, palette accents and Simple mode. Two sustained slow-frame windows can automatically enable Simple mode with a dismiss/undo notice; users can disable this behavior. The original canvas background, controller poller and performance sampler stop requesting frames while hidden/unfocused. [PERF.md](PERF.md) records measurements and their limits.

M7's activity screens reuse Panel, TabBar, CurvedGauge, Dialog, Toast and the shared keyboard/gamepad controller. Date headers, chapter rows and queues use windowed lists; covers are lazy-loaded through the private cover cache. The Updates command can display a persisted unseen-chapter count. Activity help follows the focused control and last input device, while reduced motion and Simple mode retain the same theme behavior. Downloads and History open the existing reader portal with focus restored on return.

M6's reader uses an original full-window portal with the same navy/cyan/gold surfaces and shared Dialog/Panel/CurvedGauge. Its chrome occupies reserved rows outside page content. The underlying app becomes inert and hidden from accessibility while reading. Reader actions are offered to the same focus controller before its default menu navigation; dialogs retain priority and controller/native-control behavior. No second gamepad loop is introduced. Simple mode/reduced motion remove chrome fades, and page changes have no positional animation.

Nihon's M2 menu uses original CSS/SVG geometry, translucent blue command panels, pale glowing edges, a gold selection pointer, and short unfold/slide transitions. No game artwork, logos, UI textures, audio, or fonts are copied. The display and body fonts use the user's installed operating-system font stack; there are no remote font requests or bundled font files.

## Theme definitions

The theme boundary is `apps/desktop/src/renderer/themes/`:

- `starlight.css` supplies the midnight navy, cyan, gold, panel, border, and typography variables.
- `lunar.css` supplies an original violet alternate palette selected by `data-theme="lunar"` on the document root.

Settings → Appearance exposes the **Menu theme** selector. The selection is stored locally. Shared components consume CSS variables such as `--bg`, `--text`, `--text-muted`, `--cyan`, `--gold`, `--border`, `--panel-start`, and `--panel-end`. Add alternate palettes at this boundary and keep source/API behavior out of visual primitives.

Application panels remain translucent so a private pack wallpaper or the default background can show through. The wallpaper/animated-background layer is composed separately by the renderer's `audio/Backdrop.tsx`, not baked into the shared components. That layer owns the original canvas starfield, user media, dim/blur/fit treatment, focus pausing, and static/low-CPU behavior. See [AUDIO_PACKS.md](AUDIO_PACKS.md) for the media manifest and private pack storage contract.

## Shared components

`packages/ui` exports:

| Component       | Purpose                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------- |
| `CommandList`   | Stacked command buttons with a smoothly sliding gold focus highlight and original diamond pointer |
| `Panel`         | Slanted/rounded translucent surface with a readable border                                        |
| `InfoPanel`     | Eyebrow/title/content composition using the shared surface                                        |
| `HelpBar`       | Keyboard or standard gamepad button prompts following the last input device                       |
| `CurvedGauge`   | Original curved progress arc with an accessible numeric value                                     |
| `TabBar`        | Tab selection that emits one semantic tab-switch event                                            |
| `Dialog`        | Unfolding modal with scoped focus, back handling, and focus restoration                           |
| `Toast`         | Accessible status feedback with optional dismissal                                                |
| `LoadingScreen` | Original loading ornament, progress animation, and rotating tips                                  |
| `ScreenState`   | Original themed loading, empty or error state with optional retry action                          |

The existing icon, status-pill, and linear-gauge exports remain available. Reading examples in the component gallery are explicitly labeled demonstration values; they are not user library records.

M5 adds `VirtualGrid` for cover rows, with lazy images, a small overscan and keyboard/controller paging controls. Library, source Browse and manga detail use the same Panel/Dialog/TabBar/CurvedGauge primitives. X performs the focused cover's membership action and Y opens the active view's filters; the shared focus controller emits these actions without introducing another gamepad polling loop. Text-input editing retains native behavior. Skeletons respect reduced motion and Simple mode, and empty states use original CSS/SVG rather than sample manga images.

## One focus controller

M4's Extensions and Sources screens use these same primitives and controller. The catalog is windowed with overscan; Previous/Next rows buttons keep all entries reachable by keyboard and standard gamepad. Source pins have their own group above language groups. The local action prompt follows the focused control, and install/result actions emit confirm, success/error and the pack's addToLibrary sound. Closing dialogs become inert as soon as dismissal begins, releasing navigation while their visual exit finishes.

The application root wraps its content in `FocusProvider`. It discovers visible buttons, links, native inputs/selects, disclosure summaries, and explicit tab stops. Hidden, inert, or disabled controls are excluded. The provider uses one document-level keyboard/focus/click path and one standard Gamepad API poller for the whole application.

| Input                           | Action                                                |
| ------------------------------- | ----------------------------------------------------- |
| Arrow keys / D-pad / left stick | Move focus; command lists wrap vertically             |
| Enter / controller A            | Confirm the focused command                           |
| Esc / controller B              | Invoke the innermost registered back action           |
| Page Up / Page Down or LB / RB  | Switch the active visible tab group                   |
| Tab / Shift+Tab                 | Native sequential focus; constrained to an open modal |

Keyboard arrows retain normal editing behavior in ranges, selects, text fields, and editable content. With a gamepad, D-pad/stick directions change the selected native option, left/right changes a range value, and A leaves a select for the next actionable control. This avoids trapping a controller user in a mapper dropdown at the right edge of a row. Disclosure summaries also participate, so diagnostics can be opened and closed without a pointer.

Back handlers register with a priority and return a cleanup function. Dialogs have priority 100, nested screens use the default 0, and the main menu fallback uses -100. Priority makes nested behavior reliable even when React mounts child effects before their parents. An open dialog scopes directional focus and traps Tab; closing restores the previous connected control.

`useFocusNavigation()` exposes the last input device, semantic UI-event emission, back dispatch, and back-handler registration. The root connects these events to the audio engine. Cursor movement is emitted on actual focus changes, not repeated mouse-hover pixels. Confirm is captured before a target click's transition. Tab buttons opt out of generic confirm and emit their semantic tab sound once. Preview/Test-event controls may use `data-no-confirm-sound` to avoid mixing a generic confirm into their requested sample.

## Component gallery route

The **Component gallery** command opens `#/demo`, where every shared menu component can be inspected interactively. This is the desktop equivalent of the requested `/demo` page: hash routing preserves Electron's trusted local document URL when loaded from disk. The gallery contains command, panel, gauge, tab, dialog, toast, help, and loading examples. Esc/B returns to the menu. No extra backend operations are performed by the demonstration controls.

## Accessibility and performance

- Operating-system reduced-motion preference removes positional transitions and continuous CSS loading motion.
- Simple mode disables glow, ornamental effects, and background particles through the root preferences and `data-simple-mode` styling.
- Interface scale remains adjustable from 80% to 150%; native scroll/focus behavior keeps controls reachable at the minimum supported window size.
- Focus remains visible when glow or animation is disabled. Dialogs expose labels and modal semantics; gauges expose bounded values; feedback uses status announcements.
- Gamepad directional holds use an initial delay and a bounded repeat interval; confirm/back/shoulder actions fire on button edges.

Unit coverage exercises spatial navigation, wrapping, gamepad mapping/repeat behavior, focus-based cursor events, confirm-before-transition ordering, native range handling, modal Tab containment, and leaving selects with controller A. Milestone verification must also inspect the actual Electron layout, keyboard behavior, simulated/physical gamepad limitations, Simple mode, and scale before declaring the combined milestone complete.
