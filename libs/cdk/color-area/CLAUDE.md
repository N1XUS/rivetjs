# @rivetjs/cdk/color-area

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

RAC `ColorArea` + react-aria `useColorArea` / `useColorAreaGradient`: 2D (x/y channel) color picker, thumb drag (useMove) + keys, two hidden range inputs, gradient background as inline style.

## Entry points

- `@rivetjs/cdk/color-area` -> `index.tsx`: `ColorArea`, `ColorAreaContext` (rv-color-area), `ColorAreaStateContext` (rv-color-area-state), `ColorAreaProps`, `ColorAreaRenderProps`; re-exports `behaviour.tsx` (`export *`)
- `@rivetjs/cdk/color-area/behaviour` -> `behaviour.tsx`: `colorAreaProps(opts, state)` bags, free handlers `colorAreaPointerDown` / `colorAreaThumbPointerDown` / `colorAreaThumbKeyDown` / `colorAreaInputChange` / `colorAreaInputFocus` / focus-within, styles `colorAreaStyle` / `colorAreaThumbStyle` / `colorAreaInputStyle`, `createColorAreaInteraction()` (JSON move state)
- `line.tsx`: `ColorAreaLine` (re-exported by `index.tsx`); `lag.ts`: the glide to a far press
- state: `@rivetjs/cdk/color` `createColorAreaState`, `createColorAreaDots` (`values`; module export, not in the barrel); thumb: `../color-thumb` (`InternalColorThumbContext`)

- `contexts.ts` (BIG-UI 2026-10-27): `ColorAreaContext`, `ColorAreaStateContext` live in this leaf (re-exported by `index.tsx`), so `color-picker` and siblings read them without importing the component and its behaviour closure (color-picker-basic −28 % JS gz)

## Rules / invariants

- Default class `rv-ColorArea`; root `role="group"`, inputs `aria-roledescription="2D slider"`; style bound explicitly (OWNED `style`), never in a spread.
- Window listeners via `getOwnerWindow(containerRef())` (no bare `window` in .tsx).
- Resume: handlers / bindings capture only plain locals + state (signals, JSON move states, string colors); bags passed to `*Props` are explicit fields, never `...props` (a closure reading `props.x` captures the whole props object).
- Live props (P5): body untracked (`colorArea`); `liveOptions(ctx, ["isDisabled"], ["value"])`: a live `isDisabled` is stored as `state.disabled` (`isColorAreaDisabled(state)`, `../color/area-state.ts`); handlers stay attached and check `read(props.isDisabled)` (`AriaColorAreaOptions.isDisabled` = `MaybeAccessor`); inputs `disabled`, root / thumb `data-disabled`, `isDisabled()` follow. Flags go into the spread bag only (an explicit attribute after a spread overrides the bag's key). Tests `tests/live-controlled.browser.test.tsx` "live flags: color parts", `tests/live-flags-ssr.test.ts`, story `/live-props` `#lf-color-*`.

## Rivet additions (2026-12-24)

- Touch / pen on the area (`onColorAreaTouch`): `pan-y`; nothing changes before intent: ≥ 6 px sideways → `onColorAreaDown` at the finger, vertical → page (pointercancel), lift → tap. Its window listeners are added before the move's, so the first move already sees the thumb under the finger. Thumb keeps `touch-action: none`. `pointercancel` ends a drag.
- `--rv-color-area-inset` (length): `reachOf` / `pointOf` (pointer), `gradient()` (stops) and `colorAreaThumbStyle` (`calc`) all use it — change them together. JS reads it with `parseFloat` of the computed value: a `calc()` needs `@property` (ui registers it).
- `transform-origin` of the thumb = the edge it touches: a `scale` grows inwards.
- `--rv-color-area-glide` (time): `interaction.lag` (seen minus actual, shares) closes over that time from a press; the color is written at once. Ended on pointer up, so a CSS transition of `left` / `top` can take over from the seen place. Taps never start it. 0 frames at rest.
- `values`: one ordinary state + interaction + options per color (`dotOf`); created up front (a cold press may come before the thumbs are awake), more when the list grows. `nearestColorAreaDot` picks by distance for area and thumb presses. `soloIndex`: others `isMerged` = place of the solo dot, inputs disabled, never hit.
- Names: with `values` a dot is "<label> n"; while `soloIndex` leaves one in play it is "<label>" without a number (`labelOf`).
- `axis: "x"` (live; `isOneWay(state)`): scale of one direction: thumb at half height, y channel never written, y input disabled, up / down / Page keys step x, plain slider role. `valueText(color, axis)` replaces `aria-valuetext`. User of both: ui `LightPad` (white tone).
- `ColorAreaLine`: pieces get `--rv-x1` … `--rv-y2`; place, length and turn are CSS (`cqw` / `cqh`, `hypot`, `atan2`) inside a size container inset like the thumbs.
- Keep the `render` branch and the default branch in step (both pick the dot).

## Tests

- `tests/color-area.browser.test.tsx` (RAC ColorArea.test.js port + touch, inset, several colors, glide, line), story `tests-components/color.test.ts` (`/color` #area: key + drag after resume).

## Gotchas

- Value signals on resumed pages must hold strings (Color instances are not serializable).

## See also

[../color/CLAUDE.md](../color/CLAUDE.md), [../color-thumb/CLAUDE.md](../color-thumb/CLAUDE.md), `apps/cdk-docs/content/components/color-area.md`

- `render` (RAC DOMRenderProps): `if (render) return render(attrs, renderProps)` before the compiled element (default path unchanged); reactive attrs are accessors, handlers inline arrows; the state + thumb contexts wrap the children accessor; tests `tests/render-date-color.browser.test.tsx`
- Thumb `data-rk` = `COLOR_AREA_KEYS` (arrows, PageUp / PageDown, Home / End; with the handlers, so not on a static disabled area): a cold key is held instead of stepping the native range inputs (SLIDER-KEY; `tests/color-area.browser.test.tsx`).
