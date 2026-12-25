---
title: Veil
description: "A slow, flowing field of your own colours for heroes and cards, with an optional heat distortion under the pointer."
template: reference
status: experimental
related: [components/spotlight, components/aurora, components/border-beam, components/card, components/button]
---

`Veil` is a slow field of your own colours behind a hero, a banner or a card. One side stays clear for the text. The pointer bends the colours a little, like warm air. Use it once on a page, where the page introduces itself, and not behind content that people read for long.

## Usage

::example{id=veil-basic}

## Anatomy

Put `Veil` first inside any box. It fills the box behind the content, takes over its corner radius and never catches the pointer.

```tsx
import { Card } from "@rivetjs/ui/card";
import { Veil } from "@rivetjs/ui/veil";

export default () => (
  <Card>
    <Veil colors={["#0ea5e9", "#14b8a6", "#6366f1"]} />
    <Card.Header>
      <Card.Title>Any content</Card.Title>
    </Card.Header>
  </Card>
);
```

The parent needs no extra classes: a box that holds an effect gets its own stacking context and, unless it is positioned already, `position: relative`. A child with its own background covers the light.

## Examples

### Colours

::example{id=veil-colors}

`colors` takes any list of CSS colours, also theme variables such as `var(--accent)`. The last colour runs back into the first. Pick neighbours that are close in hue: blue next to orange passes through grey-pink. A new list blends in; it never cuts.

### Looks and pause

::example{id=veil-looks}

`glow` is the default. `dither` and `pixel` give the same field a printed look. A function draws your own: `(strength, x, y, time) => opacity`. The button holds the field with `isPaused`.

### Clear side

::example{id=veil-fade}

`fade` names the side that stays clear. `start` and `end` follow the text direction, so the clear side moves with the text in right-to-left languages. In a box narrower than 640 px both keep the top clear instead, because text and colour no longer fit side by side: put the text at the top there.

## Text over the field

Text must keep a contrast of at least 4.5:1, in the light and in the dark theme. These options help:

- `fade`: the first 30 percent on the clear side have no colour at all, and the field is at full strength only from 80 percent (90 percent with `top` and `bottom`). Keep text in the first 40 percent.
- `intensity`: lower it when text has to sit on the field. With `fade="none"`, `intensity={0.35}` keeps text in the foreground colour above 7:1 with the default colours. Check your own colours.
- `isInteractive={false}`: the pointer then never brings colour to the clear side.
- Use the foreground colour for text on the field, not a muted one.

## Performance

- The field is computed on a coarse grid and blurred, so a large hero costs little.
- Nothing is drawn while the box is off screen, the tab is hidden, or the field is paused and settled.
- The server sends an empty layer. The drawing code loads when the layer comes into view, and the field fades in.

## Styling Reference

### CSS Classes

- `.effect` - Shared layer: fills the host behind its content.
- `.veil` - The layer of this component.

### Data Attributes

- `[data-fade]` - `start`, `end`, `top`, `bottom` or `none`.
- `[data-active="false"]` - Switched off.
- `[data-paused="true"]` - Motion on hold.
- `[data-look]` - The look being drawn (`custom` for a function). Present once the layer has been on screen.

## API Reference

See the [full module API](/api/rivetjs/ui/veil/) for every named export.

### Veil

A `div` with `aria-hidden`. It also takes `div` attributes, `class` and `style`.

| Prop            | Type                                              | Default                    | Description                    |
| --------------- | ------------------------------------------------- | -------------------------- | ------------------------------ |
| `colors`        | `string[]`                                        | orange, pink, violet, blue | CSS colours in order           |
| `look`          | `"glow" \| "dither" \| "pixel" \| function`       | `"glow"`                   | How the colour is drawn        |
| `fade`          | `"start" \| "end" \| "top" \| "bottom" \| "none"` | `"start"`                  | Side that stays clear          |
| `intensity`     | `number`                                          | `1`                        | Strength of the colour, 0 to 1 |
| `speed`         | `number`                                          | `1`                        | Speed factor                   |
| `isInteractive` | `boolean`                                         | `true`                     | The pointer bends the field    |
| `isPaused`      | `boolean`                                         | `false`                    | Holds the field where it is    |
| `isActive`      | `boolean`                                         | `true`                     | Fades the field in and out     |

`intensity={1}` is a soft tint in the light theme and a stronger colour in the dark theme.

::api{symbol="@rivetjs/ui/veil#VeilRootProps"}

## Accessibility

- The field is decoration and hidden from assistive technology. It must not carry a message. If it shows a state, write the state as text.
- The field moves for as long as it is on screen, so it needs a way to stop it (WCAG 2.2.2). Bind `isPaused` to a button, as in "Looks and pause", or set `isPaused` from the start: the field then fades in and stands still.
- With reduced motion the field is one still picture and ignores the pointer.
- On touch screens the field reacts only while a finger is down, and never blocks scrolling.

## Related Components

- [Spotlight](/components/spotlight/)
- [Aurora](/components/aurora/)
- [BorderBeam](/components/border-beam/)
- [Card](/components/card/)
