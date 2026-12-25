---
title: Aurora
description: "Coloured light rising from the bottom edge of any box, moving with a voice or sweeping while the app thinks."
template: reference
status: experimental
related: [components/dot-matrix, components/glow-line, components/border-beam, components/voice-orb, components/prompt-input, showcase/voice]
---

`Aurora` is light that rises from the bottom edge of a box. Use it when a box listens or answers: a composer that takes dictation, a card that waits for a reply. It follows a voice, sweeps while the app thinks, and tints for a result.

## Usage

::example{id=aurora-basic}

## Anatomy

Put `Aurora` first inside any box. It fills the box behind the content, takes over its corner radius and never catches the pointer.

```tsx
import { Card } from "@rivetjs/ui/card";
import { Aurora } from "@rivetjs/ui/aurora";

export default () => (
  <Card>
    <Aurora />
    <Card.Header>
      <Card.Title>Any content</Card.Title>
    </Card.Header>
  </Card>
);
```

The parent needs no extra classes: a box that holds an effect gets its own stacking context and, unless it is positioned already, `position: relative`. A child with its own background covers the light.

## Examples

### Listening composer

::example{id=aurora-composer}

Use this when people speak into a text field. The light is off until dictation starts, and fades in with it. The line below says the same in a `role="status"` element. The microphone opens only after you press "Use my microphone"; until then a made-up voice moves the light.

### Status

::example{id=aurora-status}

Use `status` when the same box goes through several steps. `thinking` sends one crest from side to side. `success` and `error` tint the light, hold it for a moment and let it fade out. Always write the result as text.

### Looks and pause

::example{id=aurora-looks}

- `dither` (default): fine dots that get denser towards the edge.
- `pixel`: small squares in a few steps of opacity.
- `glow`: soft light. In the light theme it is a calmer tint.
- A function draws your own look: `(strength, x, y, time) => opacity`. `strength` and the opacity go from 0 to 1, `x` and `y` count cells, `time` is in seconds.

One button sets `isPaused` for all four. Offer such a control whenever the light keeps moving next to text.

## Voice

`voice` takes a function that returns the current level. [`@rivetjs/cdk/voice`](https://cdk.rivetjs.severyn.pro/foundations/voice/) has one for a microphone stream, one for an audio element and a made-up voice for demos. The level is read once per drawn frame and never passes through a signal. Without `voice` the light breathes quietly.

## Text over the light

The light is strongest at the bottom edge and ends below the top of the box. Keep text in the upper part. If text has to sit lower:

- make the light lower with `size`, for example `size={0.6}`;
- use the foreground colour, not a muted one;
- take `look="glow"`: it has no bright dots between the letters.

## Performance

- Nothing is drawn while the box is off screen, the tab is hidden, the effect is off, or it is paused and settled.
- Dots and pixels draw at most 30 times a second. All effects on a page share one frame loop.
- The server sends an empty layer. The drawing code loads when the layer comes into view.

## Styling Reference

### CSS Classes

- `.effect` - Shared layer: fills the host behind its content.
- `.aurora` - The layer of this component.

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

See the [full module API](/api/rivetjs/ui/aurora/) for every named export.

### Aurora

A `div` with `aria-hidden`. It also takes `div` attributes, `class` and `style`. Every prop may change while the light runs; the change blends.

| Prop       | Type                                                                | Default      | Description                           |
| ---------- | ------------------------------------------------------------------- | ------------ | ------------------------------------- |
| `look`     | `"dither" \| "pixel" \| "glow" \| function`                         | `"dither"`   | How the light is drawn                |
| `motion`   | `"voice" \| "pulse" \| "rotate" \| "none"`                          | `"voice"`    | What moves the light                  |
| `palette`  | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[]` | `"spectrum"` | Named palette or CSS colours in order |
| `status`   | `"active" \| "thinking" \| "success" \| "error"`                    | `"active"`   | The thinking sweep or a result tint   |
| `size`     | `number`                                                            | `1`          | Height of the light, as a factor      |
| `speed`    | `number`                                                            | `1`          | Speed factor                          |
| `dotSize`  | `number`                                                            | `1`          | Size factor of dots and pixels        |
| `isActive` | `boolean`                                                           | `true`       | Fades the light in and out            |
| `isPaused` | `boolean`                                                           | `false`      | Holds the motion where it is          |
| `voice`    | `VoiceSource`                                                       | -            | Level for `motion="voice"`            |

`motion="pulse"` lets the whole light swell and fall, `"rotate"` makes slow waves whose colours drift along the edge, `"none"` keeps the colours in place.

::api{symbol="@rivetjs/ui/aurora#AuroraRootProps"}

## Accessibility

- The light is decoration and hidden from assistive technology. Write the state as text, in a `role="status"` element when it changes by itself.
- Motion that starts by itself and lasts longer than five seconds needs a way to stop it (WCAG 2.2.2). Bind `isPaused` to a button, or switch the light off with `isActive` when the work ends.
- With reduced motion the light stands still. Status colours still change.
- Colour is never the only sign of success or an error.

## Related Components

- [DotMatrix](/components/dot-matrix/)
- [GlowLine](/components/glow-line/)
- [BorderBeam](/components/border-beam/)
- [VoiceOrb](/components/voice-orb/)
- [PromptInput](/components/prompt-input/)
