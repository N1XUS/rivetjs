---
title: DotMatrix
description: "A field of small dots over the lower part of any box that follows a voice."
template: reference
status: experimental
related: [components/aurora, components/glow-line, components/voice-orb, components/voice-visualizer, components/card]
---

`DotMatrix` is a mound of small dots at the bottom of a box that rises and widens with a voice. It keeps to the middle and leaves the corners quiet, so it suits cards with buttons or a face in them: a call, a voice memo, a sync that runs in the background.

## Usage

::example{id=dot-matrix-basic}

## Anatomy

Put `DotMatrix` first inside any box. It fills the box behind the content, takes over its corner radius and never catches the pointer.

```tsx
import { Card } from "@rivetjs/ui/card";
import { DotMatrix } from "@rivetjs/ui/dot-matrix";

export default () => (
  <Card>
    <DotMatrix />
    <Card.Header>
      <Card.Title>Any content</Card.Title>
    </Card.Header>
  </Card>
);
```

The parent needs no extra classes: a box that holds an effect gets its own stacking context and, unless it is positioned already, `position: relative`. A child with its own background covers the light.

## Examples

### Call card

::example{id=dot-matrix-call}

Use this when the light stands for another person. The dots follow their voice, and `isActive` lets them lie down when the call ends. The card says "On the call", "You are muted" and "Call ended" in text.

### Motion

::example{id=dot-matrix-motion}

Use `pulse` or `rotate` when there is no voice to follow. A change of motion blends. The button next to the choices holds the dots with `isPaused`.

### Looks

::example{id=dot-matrix-looks}

`dotSize` makes dots and pixels larger, which reads better from a distance. `glow` draws the same shape as a soft hill.

## Voice

`voice` takes a function that returns the current level. [`@rivetjs/cdk/voice`](https://cdk.rivetjs.severyn.pro/foundations/voice/) has one for a microphone stream, one for an audio element and a made-up voice for demos. The level is read once per drawn frame and never passes through a signal. Without `voice` the light breathes quietly.

## Text over the dots

At `size={1}` the mound stays in the lower 60 percent of the box. Put text above it, or lower the mound with `size`. Do not put muted text on the dots: a bright dot next to a thin grey letter makes it hard to read.

## Performance

- Nothing is drawn while the box is off screen, the tab is hidden, the effect is off, or it is paused and settled.
- Dots and pixels draw at most 30 times a second. All effects on a page share one frame loop.
- The server sends an empty layer. The drawing code loads when the layer comes into view.

## Styling Reference

### CSS Classes

- `.effect` - Shared layer: fills the host behind its content.
- `.dot-matrix` - The layer of this component.

### Data Attributes

- `[data-motion]`, `[data-status]` - The props of the same name.
- `[data-active="false"]` - Switched off.
- `[data-paused="true"]` - Motion on hold.
- `[data-look]` - The look being drawn (`custom` for a function). Present once the layer has been on screen.

### CSS Variables

| Variable           | Default         | Description                            |
| ------------------ | --------------- | -------------------------------------- |
| `--effect-success` | theme `success` | Tint of `status="success"`             |
| `--effect-error`   | theme `danger`  | Tint of `status="error"`               |
| `--effect-cell`    | -               | Dot pitch, written by the drawing code |

## API Reference

See the [full module API](/api/rivetjs/ui/dot-matrix/) for every named export.

### DotMatrix

A `div` with `aria-hidden`. It also takes `div` attributes, `class` and `style`. Every prop may change while the dots move; the change blends.

| Prop       | Type                                                                | Default      | Description                           |
| ---------- | ------------------------------------------------------------------- | ------------ | ------------------------------------- |
| `look`     | `"dither" \| "pixel" \| "glow" \| function`                         | `"dither"`   | How the light is drawn                |
| `motion`   | `"voice" \| "pulse" \| "rotate" \| "none"`                          | `"voice"`    | What moves the dots                   |
| `palette`  | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[]` | `"spectrum"` | Named palette or CSS colours in order |
| `status`   | `"active" \| "thinking" \| "success" \| "error"`                    | `"active"`   | The thinking sweep or a result tint   |
| `size`     | `number`                                                            | `1`          | Height of the mound, as a factor      |
| `speed`    | `number`                                                            | `1`          | Speed factor                          |
| `dotSize`  | `number`                                                            | `1`          | Size factor of dots and pixels        |
| `isActive` | `boolean`                                                           | `true`       | Fades the light in and out            |
| `isPaused` | `boolean`                                                           | `false`      | Holds the motion where it is          |
| `voice`    | `VoiceSource`                                                       | -            | Level for `motion="voice"`            |

::api{symbol="@rivetjs/ui/dot-matrix#DotMatrixRootProps"}

## Accessibility

- The dots are decoration and hidden from assistive technology. Write the state of the call or the task as text.
- Motion that starts by itself and lasts longer than five seconds needs a way to stop it (WCAG 2.2.2). Bind `isPaused` to a button, or switch the dots off with `isActive`.
- With reduced motion the dots stand still.
- Buttons in the same card keep their own names; the dots never catch the pointer.

## Related Components

- [Aurora](/components/aurora/)
- [GlowLine](/components/glow-line/)
- [VoiceOrb](/components/voice-orb/)
- [VoiceVisualizer](/components/voice-visualizer/)
- [Card](/components/card/)
