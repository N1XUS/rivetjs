---
title: ZoomTile
description: "A picture or a chart lifts off the page under two fingers and drops back into its place."
template: reference
status: experimental
related: [components/lightbox, components/compare, components/scrub-chart]
---

For a quick closer look without leaving the page. Pinch and the picture follows both fingers, turned and moved as you like; let go and it is back in its place. For a set of pictures to look through, use [Lightbox](/components/lightbox/).

## Usage

::example{id=zoom-tile-post}

## Anatomy

```tsx
import { ZoomTile } from "@rivetjs/ui/zoom-tile";

export default () => (
  <ZoomTile label="Zoom the map">
    <img src="/map.webp" alt="The way from the station" />
  </ZoomTile>
);
```

The content itself is lifted, not a copy. A video plays on and a chart keeps its state.

## Examples

### More when it is near

::example{id=zoom-tile-report}

Pass a function as the child. Its argument says if the content is big enough to read small print.

### Look closer

::example{id=zoom-tile-menu}

## Decisions

- One finger scrolls the page as always. Two fingers are ours, also when the second one comes later.
- A double tap, a double click or Enter makes it big and it stays. Press beside it, scroll, pull it down or press Escape and it goes back.
- On a computer: pinch on the trackpad, or turn the wheel with Ctrl.
- The tile is one button, so its content cannot have links or buttons of its own.
- Use a picture with enough pixels: it is seen up to `maxScale` times as wide.

## With other components

- [Card](/components/card/): A tile in a card is lifted out of it, over everything.
- [ScrubChart](/components/scrub-chart/): For a chart that is read with a finger. Do not put it into a tile, both want the touch.

## Styling Reference

### CSS Classes

- `.zoom-tile` - The root, as large as its place on the page.
- `.zoom-tile__content` - What is lifted.
- `.zoom-tile__handle` - The button over it.
- `.zoom-tile__layer`, `.zoom-tile__backdrop` - Above the page while it is away.

### CSS Variables

- `--zoom-tile-radius` - Corners.

### Data Attributes

- `[data-zoomed]` - On the root: its content is off the page.
- `[data-near]` - On the content: big enough for small print.
- `[data-open]` - On the layer: it stays big.
- `[data-slot]`: `zoom-tile`, `zoom-tile-content`, `zoom-tile-handle`.

## API Reference

See the [full module API](/api/rivetjs/ui/zoom-tile/) for every named export and prop type.

### ZoomTile

| Prop           | Type                                            | Default | Description                                                  |
| -------------- | ----------------------------------------------- | ------- | ------------------------------------------------------------ |
| `label`        | `string`                                        | -       | Name of the button. Required                                 |
| `children`     | `Content \| (isNear: () => boolean) => Content` | -       | What is lifted                                               |
| `isDisabled`   | `boolean`                                       | `false` | It stays in its place                                        |
| `maxScale`     | `number`                                        | `4`     | How far two fingers can zoom. Beyond it the content resists  |
| `onOpenChange` | `(isOpen: boolean) => void`                     | -       | It stays big, or goes back                                   |

For your own markup, use [`attachZoomTile`](https://cdk.rivetjs.severyn.pro/foundations/zoom-tile/).

## Accessibility

- The handle is a button with `aria-expanded`. Enter makes the content big and small again, Escape makes it small.
- Everything two fingers do has a way with one pointer: double tap to enlarge, press beside it to go back.
- Put what matters into the text too. What is only drawn when it is near is an extra.
- With reduced motion it is big or small without flying.

## Related Components

- [Lightbox](/components/lightbox/): A set of pictures, full screen.
- [Compare](/components/compare/): Two pictures under one handle.
- [ScrubChart](/components/scrub-chart/): Reads a chart with a finger.
