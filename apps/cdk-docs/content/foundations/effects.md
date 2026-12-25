---
title: Effects
description: "Canvas light for any element: beams, aurora, dots, an orb, a flowing veil, a pointer spotlight and a wave between two views."
template: guide
status: experimental
related: [foundations/voice, foundations/clipboard, foundations/platform]
---

`@rivetjs/cdk/effects` draws decorative light in an element you own. It has no styles and no components: you give it a layer, it adds canvases and keeps them in step with one shared frame loop. The styled versions are in Rivet UI: [BorderBeam](https://ui.rivetjs.severyn.pro/components/border-beam/), [Aurora](https://ui.rivetjs.severyn.pro/components/aurora/), [DotMatrix](https://ui.rivetjs.severyn.pro/components/dot-matrix/), [GlowLine](https://ui.rivetjs.severyn.pro/components/glow-line/), [VoiceOrb](https://ui.rivetjs.severyn.pro/components/voice-orb/), [Veil](https://ui.rivetjs.severyn.pro/components/veil/), [Spotlight](https://ui.rivetjs.severyn.pro/components/spotlight/), [WaveTransition](https://ui.rivetjs.severyn.pro/components/wave-transition/) and [GeneratingFrame](https://ui.rivetjs.severyn.pro/components/generating-frame/).

::example{id=effects-attach}

## Import

```ts
import { drawEffect, stopEffect, beamField, auroraField, dotsField, lineField, orbField } from "@rivetjs/cdk/effects";
```

## How it works

- `drawEffect(layer, field, options)` attaches a field to an element. Call it again with new options at any time: the change blends. Another field replaces the old one.
- `stopEffect(layer)` removes the canvases. Call it when the layer goes away.
- The layer needs `position: absolute` (or another positioned box) and a size. Its host needs a stacking context when the light sits behind the content.
- Colours follow the theme: the text colour of the layer decides between the light and the dark set.

Call both from a `clientEffect` with `when: "visible"`, as the example does. A page then loads the drawing code only when the layer scrolls into view, and nothing runs on the server.

## Fields

| Field         | Light                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------- |
| `beamField`   | Along the edge of the box                                                                     |
| `auroraField` | Rising from the bottom edge                                                                   |
| `dotsField`   | A mound of dots at the bottom                                                                 |
| `lineField`   | A bright line on the bottom edge                                                              |
| `orbField`    | A ring in the middle, with the states `idle`, `listening`, `thinking`, `speaking` and `ended` |

## Options

| Option                     | Type                                             | Default      | Notes                                                                                                                     |
| -------------------------- | ------------------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `look`                     | `"glow" \| "dither" \| "pixel" \| function`      | `"dither"`   | A function gets `(strength, x, y, time)` and returns the opacity of the cell.                                             |
| `palette`                  | name or CSS colours                              | `"spectrum"` | `spectrum`, `brand`, `ocean`, `ember`, `mono`, your own colours in order, or `{ dark, light }` with one list per surface. |
| `motion`                   | `"rotate" \| "pulse" \| "voice" \| "none"`       | `"none"`     | A change blends from one motion to the next.                                                                              |
| `status`                   | `"active" \| "thinking" \| "success" \| "error"` | `"active"`   | The results tint the light, hold it, then let it fade.                                                                    |
| `size`, `speed`, `dotSize` | `number`                                         | `1`          | Factors.                                                                                                                  |
| `isActive`                 | `boolean`                                        | `true`       | Fades in and out.                                                                                                         |
| `isPaused`                 | `boolean`                                        | `false`      | Holds the motion.                                                                                                         |
| `voice`                    | `VoiceSource`                                    | none         | Level for `motion: "voice"`, read once per drawn frame. See [Voice](/foundations/voice/).                                 |
| `state`                    | `string`                                         | none         | Named state of fields that have some (the orb).                                                                           |
| `figure`                   | `OrbFigure`                                      | none         | Another shape for the orb. See [Orb shapes](#orb-shapes).                                                                 |

## Ready drawings

These draw their own picture and take no field.

| Function                         | Draws                                                                       | Stop with               |
| -------------------------------- | --------------------------------------------------------------------------- | ----------------------- |
| `drawVeil(layer, options)`       | Flowing colour that leaves one side clear for text.                         | `stopEffect(layer)`     |
| `drawSpotlight(layer, options)`  | A trail of light behind the pointer, over the parent of the layer.          | `stopEffect(layer)`     |
| `drawGenerating(layer, options)` | A field that grows with `progress` and dissolves into the finished content. | `stopGenerating(layer)` |
| `startWave(host, options)`       | A wave that swaps two views.                                                | `stopWave(host)`        |

```ts
import { drawVeil, stopEffect } from "@rivetjs/cdk/effects";

export function attachVeil(layer: HTMLElement) {
  drawVeil(layer, { colors: ["#0ea5e9", "#6366f1", "#a855f7"], fade: "start", intensity: 0.8 });
  return () => stopEffect(layer);
}
```

- `drawVeil` options: `colors`, `look` (`"glow"` by default), `speed`, `intensity`, `fade`, `isInteractive`, `isPaused`, `isActive`. On a layer narrower than 640 px, `fade: "start"` and `"end"` become `"top"`.
- `drawSpotlight` options: `look`, `palette`, `size`, `intensity`. With reduced motion there is no trail.
- `drawGenerating` options: `progress`, `isDone`, `isError`, `look`, `palette`.

### Wave between two views

The host needs this structure. The view that is not shown is `inert`:

```html
<div id="card">
  <div data-wave-content>
    <div data-wave-view tabindex="-1">Before</div>
    <div data-wave-view tabindex="-1" inert>After</div>
  </div>
  <div data-wave-light aria-hidden="true"></div>
</div>
```

- `startWave(host, { ...waveSourceOf(host, button), held: true })` pulls the content towards the button and waits. `releaseWave(host)` lets the wave go, `cancelWave(host)` springs back.
- Without `held` the wave takes a short pull and goes. Use that for the keyboard.
- `onSwap` runs when the views change. Return `false` to refuse: the content springs back.
- `syncWave(host, isActive)` follows a state that changed somewhere else.
- The content bends up and down only, wherever the wave starts, so lines of text never slide sideways.
- Give `[data-wave-content]` `will-change: transform`. Without it, text that sits on half a pixel hops sideways when a wave starts and ends.
- Safari gets blur and stretch instead of the bending filter. With reduced motion the views cross-fade.

## Orb shapes

`@rivetjs/cdk/effects/orb-shapes` pours the orb into a face, a heart, a check or any SVG. It is a module of its own, so an orb that stays a circle does not load it.

```ts check
import { drawEffect, orbField } from "@rivetjs/cdk/effects";
import { createOrbFigure, type OrbShape } from "@rivetjs/cdk/effects/orb-shapes";

export function attachOrb(layer: HTMLElement) {
  const figure = createOrbFigure();
  return (state: string, shape: OrbShape) => {
    figure.show(shape);
    drawEffect(layer, orbField, { state, figure, palette: figure.palette });
  };
}
```

- `show(shape)` takes a name (`circle`, `smile`, `sad`, `heart`, `star`, `triangle`, `bolt`, `check`), an SVG as text (a whole file, some elements, the `d` of a path), or `{ strokes, palette, move }`. Call it at any time: a change that runs already carries on from the place and speed it has.
- Keep one figure per orb. It starts as a circle, so the first shape grows out of one.
- The largest closed line is the body, all others are features. They grow out of the outline and go back into it. A drawing without lines is a circle.
- A line counts as closed when its ends meet, as in a circle drawn by hand; a 3 or a C stays open. `isClosed` of a stroke decides it yourself. A line of many short steps is steadied a little.
- An SVG is read in a document of its own: nothing in it runs, loads or gets into your page. Only the lines are used; definitions, masks, hidden parts and shapes without fill and stroke are skipped.
- `move(time, since)` returns `x`, `y`, `rotate` and `scale` of the whole shape.

## Your own field

A field is a function that creates the state of one layer and returns how strong the light is in each cell.

::example{id=effects-own-field}

- `origin` decides what `distance` and `position` mean: `"edge"` (px from the nearest edge, turn around the box), `"bottom"` (px from the bottom, 0–1 across) or `"center"` (share of the width from the middle, turn around it).
- `start(frame)` runs once per frame. Do the work that is the same for all cells there, then return the function for one cell. It gets the distance, the position and the index of the cell, row by row (`frame.columns` across, `frame.cell` px each).
- Set `frame.hue` in that function to choose the place in the palette.
- `reach` limits the work to cells near the origin. Leave it out and every cell is computed.
- Multiply by `frame.active` so the light can fade in and out.

## Rules it keeps

- One frame loop for the whole page. It stops when every layer is off screen, hidden, faded out or paused.
- Dots and pixels draw at most 30 times a second, unless a field asks for more with `interval()`. A very large layer gets larger dots, not more of them.
- With reduced motion each change draws one still frame.
- The light says nothing to assistive technology: hide the layer with `aria-hidden`, or give it a name as an image when it stands alone. Put the state in text.
