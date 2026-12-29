---
title: ZoomTile
description: "A picture or a chart lifts off the page under two fingers and drops back into its place."
template: reference
status: experimental
related: [components/lightbox, components/compare, components/scrub-chart]
---

For a quick closer look without leaving the page. Pinch and the picture follows both fingers, turned and moved as you like; let go and it is back in its place. For a set of pictures to look through, use [Lightbox](/components/lightbox/).

## Usage

```tsx
import { ZoomTile } from "@rivetjs/ui/zoom-tile";
```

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

### More When It Is Near

::example{id=zoom-tile-report}

Pass a function as the child. Its argument says if the content is big enough to read small print.

### Look Closer

::example{id=zoom-tile-menu}

### Disabled

::example{id=zoom-tile-disabled}

### Controlled

::example{id=zoom-tile-controlled}

`isOpen` takes a signal, a value or an accessor. A value you do not change is followed: the picture goes back.

### Custom Overlay

::example{id=zoom-tile-custom-overlay}

`overlay` lies over the window while the picture stays big. Only links, buttons and fields in it take a press; beside them it closes as always. In your own components in the tile, `useZoomTile()` returns the same state.

## Customization

### Tailwind CSS

::example{id=zoom-tile-custom-styles}

### Global CSS

```css
@layer components {
  .zoom-tile {
    --zoom-tile-radius: 8px;
  }

  .zoom-tile__layer {
    --zoom-tile-backdrop: rgb(0 0 0 / 0.85);
  }
}
```

## Decisions

- One finger scrolls the page as always. Two fingers are ours, also when the second one comes later.
- A double tap, a double click or Enter makes it big and it stays. Press beside it, scroll, pull it down or press Escape and it goes back.
- On a computer: pinch on the trackpad, or turn the wheel with Ctrl.
- The tile is one button, so its content cannot have links or buttons of its own. Put them into `overlay`.
- While it is big, the content is not in its place on the page. Font, colour and text alignment go along; other styles that come from around the tile do not. Give them to `layerClass` too.
- Use a picture with enough pixels: it is seen up to `maxScale` times as wide.

## Styling Reference

### CSS Classes

- `.zoom-tile` - The root, as large as its place on the page.
- `.zoom-tile__content` - What is lifted.
- `.zoom-tile__handle` - The button over it.
- `.zoom-tile__layer`, `.zoom-tile__backdrop` - Above the page while it is away.
- `.zoom-tile__overlay` - Your own parts over the big one.

### CSS Variables

- `--zoom-tile-radius` - Corners.
- `--zoom-tile-backdrop` - Colour of the page behind. It is on the layer: set it in `layerClass` or on `:root`.

### Data Attributes

- `[data-zoomed]` - On the root: its content is off the page.
- `[data-near]` - On the content: big enough for small print.
- `[data-open]` - On the layer: it stays big.
- `[data-slot]`: `zoom-tile`, `zoom-tile-content`, `zoom-tile-handle`, `zoom-tile-overlay`.

## API Reference

See the [full module API](/api/rivetjs/ui/zoom-tile/) for every named export and prop type.

### ZoomTile

| Prop           | Type                                            | Default | Description                                                 |
| -------------- | ----------------------------------------------- | ------- | ----------------------------------------------------------- |
| `label`        | `string`                                        | -       | Name of the button. Required                                |
| `children`     | `Content \| (isNear: () => boolean) => Content` | -       | What is lifted                                              |
| `isOpen`       | `boolean \| Signal<boolean> \| () => boolean`   | -       | It stays big. A signal is written too                       |
| `overlay`      | `Content \| (state) => Content`                 | -       | Over the window while it stays big                          |
| `closeLabel`   | `string`                                        | `label` | Name of the button while it is big                          |
| `layerClass`   | `string`                                        | -       | Classes of the layer above the page                         |
| `isDisabled`   | `boolean`                                       | `false` | It stays in its place                                       |
| `maxScale`     | `number`                                        | `4`     | How far two fingers can zoom. Beyond it the content resists |
| `onOpenChange` | `(isOpen: boolean) => void`                     | -       | It stays big, or goes back                                  |

### useZoomTile

The `overlay` function gets the same.

| Member              | Type      | Description                |
| ------------------- | --------- | -------------------------- |
| `isNear()`          | `boolean` | Big enough for small print |
| `isOpen()`          | `boolean` | It stays big               |
| `open()`, `close()` | `void`    | There and back             |

For your own markup, use [`attachZoomTile`](site:cdk/foundations/zoom-tile/).

## Accessibility

- The handle is a button with `aria-expanded`. Enter makes the content big and small again, Escape makes it small. With an `overlay`, Tab goes round between the handle and its controls.
- Everything two fingers do has a way with one pointer: double tap to enlarge, press beside it to go back.
- Put what matters into the text too. What is only drawn when it is near is an extra.
- With reduced motion it is big or small without flying.

## Related Components

- [Lightbox](/components/lightbox/): A set of pictures, full screen.
- [Compare](/components/compare/): Two pictures under one handle.
- [Card](/components/card/): A tile in a card is lifted out of it, over everything.
- [ScrubChart](/components/scrub-chart/): For a chart that is read with a finger. Do not put it into a tile, both want the touch.
