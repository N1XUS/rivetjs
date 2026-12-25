---
title: Spotlight
description: "A coloured trail behind the pointer, under the content of any box. Nothing runs before the pointer enters."
template: reference
status: experimental
related: [components/veil, components/border-beam, components/holo-card, components/card]
---

`Spotlight` leaves a coloured trail behind the pointer, under the content of a box. The trail cools within about two seconds. Use it on things people choose between: plans, topics, tiles. It says "this one is alive" and nothing more, so it can never be the only sign that a card is a link or a button.

## Usage

::example{id=spotlight-basic}

## Anatomy

Put `Spotlight` first inside any box. It fills the box behind the content, takes over its corner radius and never catches the pointer.

```tsx
import { Card } from "@rivetjs/ui/card";
import { Spotlight } from "@rivetjs/ui/spotlight";

export default () => (
  <Card>
    <Spotlight />
    <Card.Header>
      <Card.Title>Any content</Card.Title>
    </Card.Header>
  </Card>
);
```

The parent needs no extra classes: a box that holds an effect gets its own stacking context and, unless it is positioned already, `position: relative`. A child with its own background covers the light.

## Examples

### Grid of cards

::example{id=spotlight-cards}

Put one `Spotlight` in each card. The light passes from card to card, the old card cools while the new one warms up. A card that no pointer has touched has no canvas.

### Looks

::example{id=spotlight-looks}

`dither` and `pixel` draw the trail as dots or squares. `palette` takes a name or your own CSS colours, `size` makes the trail wider.

## Text over the trail

The trail passes under all the text of the box, so keep it light:

- `intensity` sets the strength from 0 to 1. At the default of 0.6, `look="glow"` with the default palette keeps muted text at 4.5:1. If you raise it, or bring your own colours, check the contrast again.
- `look="dither"` and `look="pixel"` leave bright points between the letters. Use them only under text in the foreground colour.
- `size` changes the width only; the strength stays.

## Performance

- When the box comes into view, the component only starts to listen for the pointer. No canvas exists and no frame is drawn before the pointer enters.
- Drawing stops when the trail is cold, and also while the pointer rests.

## Styling Reference

### CSS Classes

- `.effect` - Shared layer: fills the host behind its content.
- `.spotlight` - The layer of this component.

### Data Attributes

- `[data-look]` - The look being drawn (`custom` for a function). Present once the pointer has entered.

## API Reference

See the [full module API](/api/rivetjs/ui/spotlight/) for every named export.

### Spotlight

A `div` with `aria-hidden`. It also takes `div` attributes, `class` and `style`.

| Prop        | Type                                                                | Default      | Description                           |
| ----------- | ------------------------------------------------------------------- | ------------ | ------------------------------------- |
| `look`      | `"glow" \| "dither" \| "pixel" \| function`                         | `"glow"`     | How the trail is drawn                |
| `palette`   | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[]` | `"spectrum"` | Named palette or CSS colours in order |
| `size`      | `number`                                                            | `1`          | Width of the trail, as a factor       |
| `intensity` | `number`                                                            | `0.6`        | Strength of the colour, 0 to 1        |

::api{symbol="@rivetjs/ui/spotlight#SpotlightRootProps"}

## Accessibility

- The trail is decoration and hidden from assistive technology. Keyboard users do not see it, so give links and buttons their own hover and focus styles.
- Only the pointer starts the motion, and it ends by itself within a few seconds, so it needs no pause control (WCAG 2.2.2). To switch it off for everybody, leave the component out.
- With reduced motion there is no trail.
- On touch screens the trail follows a finger that is down, and never blocks scrolling.

## Related Components

- [Veil](/components/veil/)
- [BorderBeam](/components/border-beam/)
- [HoloCard](/components/holo-card/)
- [Card](/components/card/)
