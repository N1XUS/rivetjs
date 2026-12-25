# libs/cdk/effects

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/effects`: canvas light for any element. Headless: the caller owns the layer element and its CSS (`@rivetjs/ui` `styles/components/effect.css` is one). Spec: `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File                                               | What                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `loop.ts`                                          | One rAF, one IntersectionObserver, one ResizeObserver for all effects. `startDrawing` / `wakeDrawing` / `stopDrawing`, `Drawing.draw()` returns `false` to sleep. Sleeping on a timer between 30-a-second frames was tried (2026-12-24): no saving at 60 Hz, not kept. `spring`, `rests`, `prefersStill`, small maths. |
| `palette.ts`                                       | Named palettes (a dark and a light set), own CSS colours mixed in OKLab, `livePalette` (eases towards a new palette / theme). Dark or light = luminance of the layer's computed text colour.                                                                                                                           |
| `cells.ts`                                         | `drawEffect(layer, field, options)` create-or-update, `stopEffect(layer)`. Looks glow / dither / pixel / function, springs for presence, status, motion; canvases `data-under` (blurred copy), dots, `data-rim`.                                                                                                       |
| `fields.ts`                                        | `beamField`, `auroraField`, `dotsField`, `lineField`: strength per cell.                                                                                                                                                                                                                                               |
| `orb.ts`                                           | `orbField` (state weights; soft look drawn as paths).                                                                                                                                                                                                                                                                  |
| `orb-shapes/`                                      | `@rivetjs/cdk/effects/orb-shapes`, a chunk of its own (see "Orb shapes").                                                                                                                                                                                                                                              |
| `heat.ts`                                          | Pointer warmth grid (`followHeat`) used by veil, spotlight, generating; `settled` = cold, the drawing may sleep.                                                                                                                                                                                                       |
| `surface.ts`                                       | Internal: coarse-grid canvas under veil and spotlight (`fieldSurface`), `var(--x)` colours (`resolveColors`).                                                                                                                                                                                                          |
| `veil.ts` `spotlight.ts` `wave.ts` `generating.ts` | Own drawings on the same loop.                                                                                                                                                                                                                                                                                         |

## Rules / invariants

- Nothing at import time or on the server. No signal writes per frame; voice levels are pulled (`VoiceSource`).
- Dots draw at most 30 times a second (`FieldProgram.interval()` may ask for more: the orb does while a shape changes). A layer off screen, in a hidden tab, faded out or paused and settled schedules no frame.
- Only cells the field can light are computed (`FieldProgram.reach`); above 40 000 cells the dot grows.
- Hairlines are strokes (`FieldProgram.rim`, device resolution), never cells: a 1 px line made of cells turns rounded corners into stairs (user report 2026-12-23).
- Works without any stylesheet: position, hard cells, halo blur and pixel gaps are inline styles on the canvases (`layerCanvas`, `styleCells`).
- Every option change blends. `prefers-reduced-motion`: one still frame per change, no loop.
- Light is uneven on purpose (`unevenness()` in `fields.ts`: head pace, width, strength and depth drift; random start per layer). `none` and the result colours stay even.
- Light surfaces get calmer light: `SOFT_LIGHT` in `cells.ts`, own light palettes. Depth follows the host height, so a chip or a composer keeps its middle clear.
- The wave moves content up and down only, wherever it starts (user reports 2026-12-23): no stretch or displacement across, the displacement never reads a colour: browsers convert filter colours to the screen profile, so a neutral grey moved everything 4 px on a monitor with another gamma (his recording). Up / down is alpha, across is black plus a whole-pixel `feOffset`. Playwright forces sRGB (`--force-color-profile=srgb`): check filters with `ignoreDefaultArgs` and another profile. `[data-wave-content]` needs a permanent `will-change: transform` (in the ui stylesheet): a layer made for the wave alone snaps to whole pixels, so text on half a pixel hops sideways at the start and end. Its displacement maps are small on purpose: they are drawn during the first press.
- Fields are factories: state lives per layer, a field object is never shared.
- Text colour is looked up twice a second while drawing; a sleeping layer (paused, reduced motion) is woken by `loop.ts` when `class` / `data-theme` of `<html>` / `<body>` or the system scheme changes (`Drawing.recheck`).

## Orb shapes

`createOrbFigure()` → `{ show(shape), palette, isCircle, step, fill, light }`, passed as `EffectOptions.figure`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

- `orb.ts` knows only the `OrbFigure` interface; an orb without one loads and runs nothing of this. `isCircle` (circle, settled) = the orb draws itself, so circle + figure is the plain orb, pixel for pixel.
- `outline.ts` drawing → 240 outline points (closed: from the top, clockwise; line: `thereAndBack`, the share of points for the way there (50 to 75 %), start and direction with the least way from a circle, so the outline closes like a mouth; evenly spread points crumpled for 200 ms, test "it does not crumple") + features (ring 40 points, line 28), each with its root on the outline. Area = the circle's, reach ≤ 1.3 radii.
- Drawn lines: `shut()` closes one only when its ends (first / last 15 %) come within 10 % of its length and cuts what ran over; `steady()` takes the tremor out of lines with ≥ 24 short steps. The old 45 % rule made a 3 a B (user report 2026-12-24). `bodyRibbon` keeps full width at tips that stick out, thins at cuts that go in.
- `figure.ts` moves: per point closed-form spring (8.5 / 10) + carried speed, lower points up to 0.13 s later. Marks: `grown` 0 (outline) → 1 (neck closed) → 2 (in place). Never let a feature fade in: bud and drop (rings), peel or sprout (lines); shared ones glide (user rule).
- `ribbon.ts` = the one description both looks draw from: soft as paths, dots by nearest point per cell (splat around each point) + distance along the normal. `HALO` + largest offset = splat radius.
- `svg.ts`: parsed with `DOMParser` (inert), only allow-listed geometry attributes reach a measured element. Never insert the markup itself.
- `shapes.ts` holds effect light in hex like `palette.ts`; `palette: { dark, light }` is chosen in `cells.ts` by the layer's text colour.

## Commands

- `npx vitest run --project cdk libs/cdk/tests/orb-shapes.test.ts`; SVG reading needs a browser: `--project cdk-browser libs/cdk/tests/orb-shapes.browser.test.tsx`

- `npx vitest run --project cdk libs/cdk/tests/effects` (engine, veil, wave, Safari path, generating)

## See also

[../CLAUDE.md](../CLAUDE.md) · `../voice/CLAUDE.md` · `apps/cdk-docs/content/foundations/effects.md`

- `moving.ts`: `moving` / `put` / `moveOn`, a number on a spring that can be turned around halfway (cashflow-line, candle-chart).
