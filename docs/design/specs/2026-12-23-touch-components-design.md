# Touch components (2026-12-23)

Status: approved by the user on the mockup (2026-12-23, "start implementing"); in build. Mockup = reference for look, motion and numbers: `.artifacts/ui-components/mobile/page.src.html` (local, gitignored).

## Why

- The library has no gesture components: phones get the desktop controls. Swipe, hold, pull, pinch, throw are unused.
- Goal: feels like a native app, 0 JS before the first touch, works with a mouse and a keyboard too.

## Goals

- 16 components in `@rivetjs/ui`, behaviour in `@rivetjs/cdk`, shipped `rivet` theme, light + dark, 320 px and up, RTL, reduced motion.
- Gesture progress is public: a CSS variable + `onProgress`, so apps add their own parallax. Always on where the look needs it (`SwipeBack`, `PullToRefresh`, `CollapsibleHeader`); elsewhere it starts with `onProgress`, because following keyframes costs a frame loop.
- Every gesture has a button or key that does the same (WCAG 2.5.1, 2.5.7).
- Docs: one page per component, examples that use the components together, one mobile showcase.

## Non-goals

- Router stack with a live previous page (`2026-10-12-mobile-design.md` §5.2, parked): `SwipeBack` ships the gesture + progress, the app decides what "back" does.
- `SwipeBack` and `SwipeActions` on native scroll: tried in the mockup; back felt unnatural (user), actions allow one action only.
- Haptics on iOS: Safari has no `navigator.vibrate`.

## Approaches

- **1. Finger = direct writes, release = pre-computed keyframes (picked).** While the finger is down: `transform` / `opacity` written to a few elements. On release: a spring is computed up front and handed to the browser as WAAPI keyframes, played off the main thread. Interruptible: the value at any moment is known from the samples.
- 2. House motion `Motion1D` (`requestAnimationFrame`): one more consumer of a known engine; main thread, 60 Hz in Safari, drops frames under load. Stays for components that already use it and for values that change layout.
- 3. Native scroll snap: smoothest, no velocity handling; one axis, no more than one action, no rubber band control.

## Layers

| cdk module | Holds | ui on top |
| --- | --- | --- |
| `gestures` | axis-locked drag, hold, touch claim, spring values, sampled springs, resistance, tick | all below |
| `swipe-actions` | open / close, shared widths, long swipe, one open row, closing the gap | `SwipeActions` |
| `pull-to-refresh` | pull distance, armed, busy until the promise settles | `PullToRefresh` |
| `hold-menu` | lift + menu, fan placement, slide to pick | `HoldMenu` `HoldFan` |
| `scrub-chart` | nearest point, two fingers, keys | `ScrubChart` |
| `select-grid` | hold + paint, pinch columns, FLIP of the cells | `SelectGrid` |
| `card-deck` | throw, turn, stack, undo | `CardDeck` |
| `slide-to-confirm` | letters taken in, waiting, answer | `SlideToConfirm` |
| `hold-button` | fill while held, spring back | `HoldButton` |
| `scenes` | shapes and contents that spring between named scenes | `LivePill` |
| `morph-button` | own spec `2026-12-24-morph-button-design.md` | `MorphButton` |
| `ruler-slider` | glide, stop on a mark, geared digits | `RulerSlider` |
| `index-rail` | fisheye, thinning, jump | `IndexRail` |
| `swipe-back` | start area, commit, progress | `SwipeBack` |
| `collapsible-header` | scroll-linked parts, settle, stretch | `CollapsibleHeader` |
| `swipe-reply` | pull to answer, reaction bar, flight + landing | `SwipeReply` |

## Behaviour contract (cdk)

- `attach<Name>(element, options) → controller`. One controller per element (attaching again returns it), found parts by `data-*`, no classes. `controller.destroy()` removes listeners and inline styles.
- Options are read when needed, so getters stay live.
- `controller.press(event)`: hands over the pointerdown that started the page (cold first touch). The same event is never handled twice.
- Nothing at import time, no work on the server.

## `@rivetjs/cdk/gestures` (contract)

```ts
export interface SpringOptions { velocity?: number; stiffness?: number; damping?: number; onRest?: () => void } // px/s, 320, 32
export interface SpringValue { get(): number; at(ms: number): number; set(value: number): void; to(target: number, options?: SpringOptions): void; stop(): void; readonly isMoving: boolean }
export type Pose = (value: number, ms: number) => readonly (readonly [HTMLElement, Partial<Record<string, string | number>>])[];
export function springValue(initial: number, options: { pose?: Pose; draw?: (value: number) => void; precision?: number }): SpringValue;
export function springCurve(stiffness?: number, damping?: number): number[]; // 0 … 1 at 60 per second

export interface DragOptions {
  axis?: "x" | "y"; threshold?: number;                       // 6 px
  canStart?(event: PointerEvent): boolean;
  onStart?(event: PointerEvent): void;
  onMove(delta: { x: number; y: number }, event: PointerEvent): void;
  onEnd?(end: { x: number; y: number; vx: number; vy: number; isCancelled: boolean }, event: PointerEvent): void;
  onTap?(event: PointerEvent): void;
}
export function attachDrag(element: HTMLElement, options: DragOptions): Gesture;
export function attachHold(element: HTMLElement, options: HoldOptions): Gesture;
export function claimTouch(element: HTMLElement, isMine: (dx: number, dy: number, event: TouchEvent) => boolean): () => void;
export function resist(distance: number, limit: number): number;
export function tick(ms?: number): void;
export function reducesMotion(): boolean;
```

## Rules for every gesture

- The page never moves during a gesture: `touch-action` for the axis (works on the very first touch), a non-passive `touchmove` once the code is there. iOS ignores a `touchmove` listener added after the touch began, so a first hold on a cold page may lose the finger; the menu then stays open and is used by tapping.
- Thresholds have 28 px (long swipe) / 10 px (short) of slack: a resting finger trembles.
- Velocity decides together with distance; a cancelled pointer (call, notification) always goes back.
- Second finger is ignored unless the component uses it. The `click` after a drag is swallowed.
- Per frame: `transform`, `opacity`, `scale`, `translate` only. Layout once, at the end.
- `prefers-reduced-motion`: the finger still moves things, releases jump, no flights.
- Tick (`navigator.vibrate`) at thresholds, off with `isSilent`.

## Loading

- Markup is final on the server. `onPointerDown` / `onKeyDown` handlers attach on demand; a client effect with `when: "interaction"` attaches the rest. Nothing before the first touch.
- `CollapsibleHeader` attaches with `when: "visible"` (it follows the scroll, there is no first press).

## Components

- `SwipeActions` (`.Start` `.End` `.Action` `.Content`): any number of actions per side, sharing the opened width; slot = min(68 px, 20 % of the row); long swipe mark = min(max(50 %, opened + 44 px), 76 %); outer action runs on a long swipe. `isDismissing`: the row leaves, the rows below close the gap, then `onAction`. Opening a row closes the other. Tab reaches the actions: focus opens the side, Escape closes.
- `PullToRefresh` (`onRefresh: () => Promise`): ring fills to 100 % exactly where it arms (56 px), spinner until the promise settles. `isRefreshing` for controlled use. A visually hidden button does the same.
- `HoldMenu` (`.Trigger` `.Menu` `.Item`): hold 340 ms, the item lifts out, grows, the menu drops out; slide to an action and let go, or let go and tap. Enter / Space / context menu key open it.
- `HoldFan` (`.Item`): 3 to 5 actions around the finger, away from the edges.
- `ScrubChart`: `data`, `formatValue`, `formatLabel`; drag reads a point, two fingers compare; Arrow keys, Home, End. Server-rendered SVG. 2026-12-26: parts `Readout`, `Value`, `Details`, `Change`, `Label`, `Plot`, `Point index`, `Tip`; `useScrubChart()`; children = the whole layout (were: between readout and line).
- `SelectGrid` (`.Item`): hold (300 ms) or swipe sideways, then every item touched joins; pinch changes columns (`minColumns`, `maxColumns`). Items are toggle buttons.
- `CardDeck` (`.Stack` `.Card` `.Mark` `.Actions` `.Action`): leaves with speed and turn; `onSwipe(key, direction)`, `onProgress`. Buttons for the same, anywhere in the deck (`useCardDeck()`). A card is made once per key: `(item: () => T, state) => Content` (2026-12-25).
- `SlideToConfirm`: `onConfirm: () => Promise`; text taken in letter by letter; waits; opens into `labels.done`, or springs back with `labels.error`. `role="slider"`, Arrow keys, Enter at the end. Parts `.Content` (`.Label` `.Action` `.Thumb`) and `.Result`, `useSlideToConfirm()`, `state` from outside, `labels` for every word (2026-12-25).
- `HoldButton`: `duration` 1100 ms, `onHold`; letting go early springs back. Space and Enter work held.
- `LivePill` (`.Part` `.Item` `.Scene`): named scenes; shared elements travel; width and height on separate springs, loose when growing, tight when shrinking; content rides the edge it sits near; stagger 40 + 34 n ms. `pull={{ from, to }}` ties two scenes to the finger. Two parts = two blobs that split like a drop. Scenes may come later (`Show`); `useLivePill()` = `{ scene(), go(scene) }`; a scene can be a link (`href`), an action any element (`render`) (2026-12-25).
- `MorphButton`: button, progress, failure, done, card; own engine since 2026-12-24 (`2026-12-24-morph-button-design.md`). (`Morph` stays: it is a pill that opens a panel.)
- `RulerSlider`: `min` `max` `step` `value`; glides, rests on a mark; digits geared to the ruler. `role="slider"`.
- `IndexRail`: `sections`, `target`; as many letters as fit 26 px apart (every 2nd or 3rd one), dots between; under the thumb they open. Each letter is a button for assistive technology.
- `SwipeBack` (`.Page` `.Under`): `startArea` 0.5 of the width (1 = anywhere), commits at 45 % (iOS ≈ 40 %, measured); `--swipe-back-progress`, `onProgress`, `onBack`. Safari owns the very edge of the screen.
- `CollapsibleHeader` (`.Bar` `.Cover` `.Title` …): sticky inside the scroller, scroll-linked (ScrollTimeline, scroll listener where missing), settles open or closed 110 ms after the finger leaves, stretches on pull. `variant` cover / large-title.
- `SwipeReply` (around the bubble; `.Badge` / `.Counts`, `.Actions`, `.Bar` with `.Reactions` and `.More`, `.Quote`; `useSwipeReply()`): pull right to answer (56 px); hold 380 ms for reactions; the picked icon flies in an arc, lands with two hops, the message gives; same icon again removes it.

## Traps found in the mockup (iOS Safari)

- `CollapsibleHeader` as an overlay moves the page and leaves a gap on pull: it must be `position: sticky; height: 0` inside the scroller; the scroller needs `z-index: 0`.
- Safari tints its status bar from the colour a sticky header shows at the top edge: no dark gradient there.
- `linear()` easing is not accelerated; sampled keyframes are.
- A scale spring is invisible on an 18 px icon; bounce = real hops (19 px, 7 px).
- `100cqh` inside `atan2()` is 0: resolve it through a registered `<length>` property first (`IndexRail`).
- A tap focuses nothing, so every `focus()` from code after a tap shows a ring: `moveFocus` of `cdk/gestures` passes `focusVisible: false` after a pointer.

## Tests

- cdk: `libs/cdk/tests/<name>.browser.test.tsx` (real layout + pointer events), base units in `gestures.test.ts`.
- ui: server markup, a11y names and keys; cold first gesture = the ui-docs examples (docs-kit `swipe` step on production pages).
- Production example checks at 390 and 320 px; iOS Safari in the simulator.

## Build order

1. `gestures` + `SwipeActions` end to end = the pattern.
2. Registration of every subpath, then four lanes with disjoint folders: (a) `PullToRefresh` `SwipeReply` `IndexRail` `CollapsibleHeader`; (b) `HoldMenu` `HoldFan` `SelectGrid` `CardDeck`; (c) `SlideToConfirm` `HoldButton` `RulerSlider` `ScrubChart`; (d) `LivePill` `MorphButton` `SwipeBack`.
3. Linked examples + `showcase-mobile`.
4. Reviewers, fixes, gates.

## LayeredCard (approved and built 2026-12-24)

- Mock: `.artifacts/ui-components/layer/` (`page.src.html` → `node build.mjs`; checks `front.mjs`, `momentum.mjs`, `switches.mjs`, `react.mjs`, `toggle.mjs`, `calm.mjs`)
- Back layer stays, card scrolls over it natively, grows to full width, title sticks, corners flatten
- One position number for everything: above 0 = scroll position, below 0 = card pulled down. Finger, momentum and springs all move it, so release speed carries over (user request)
- Browser momentum that reaches rest hands its speed to a small bounce
- Values for the back layer (user request): `--progress` 0 → 1 (rest → full), `--pull` 0 → 1 (1 = will refresh), `--reveal` 0 → 1 (back layer in front); same through `onProgress`. Reduced motion: `--progress` / `--pull` stay 0, `--reveal` jumps
- Positions `"rest" | "full" | "back"` (user request): controlled `position`, `onPositionChange` may refuse; nothing happens on a click unless the user wires it; `away="leave" | "fold"` (fold keeps the title strip)
- `back`: card inert, focus to the button that brings it back, Escape / swipe up / wheel return
- Open / close = spring that turns round at its current speed; arrow bends with the progress
- Decided: name `LayeredCard`; stops anywhere by default (`isSettling` = low or full); slim `bar` at full
- Wheel (user request): what a turn of the wheel does is fixed when it begins: a scrolled card scrolls, also when it arrives at rest; only a new turn at rest pulls; in front it lifts the card (`attachWheelPull` in cdk `gestures`)
- Opened up 2026-12-26: `bar` and `Title` take functions, parts `Trigger` `Handle` `Label` `Arrow`, `level`, `indicator`, `useLayeredCard()`, `labels.show`; cdk part `[data-layer-trigger]`
- Built: cdk `layered-card/`, ui `layered-card/`, examples `layered-card-{basic,balance,product,custom-title,custom-ring,custom-styles}`. CSS names: `--layered-card-progress`, `-pull`, `-reveal`
