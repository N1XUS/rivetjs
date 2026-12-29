---
title: Zoom tile
description: "Lifts the element itself off the page under two fingers and puts it back."
template: guide
status: experimental
related: [foundations/gestures, foundations/undo-bar]
---

`attachZoomTile` lets two fingers lift a picture, a video or a chart off the page. For a styled one, use [`ZoomTile`](https://ui.rivetjs.severyn.pro/components/zoom-tile/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute. The handle lies over the content and takes the touches.

```html
<div data-zoom-tile class="tile">
  <div data-zoom-content><img src="/map.webp" alt="The way from the station" /></div>
  <button data-zoom-handle type="button" aria-label="Zoom the map"></button>
</div>
```

```css
.tile {
  position: relative;
}
.tile [data-zoom-content] {
  height: 100%;
  overflow: hidden;
  border-radius: 18px;
}
.tile [data-zoom-handle] {
  position: absolute;
  inset: 0;
  opacity: 0;
  /* One finger scrolls, two are ours. */
  touch-action: pan-x pan-y;
}
```

Optional: `<div data-zoom-overlay hidden>` in the tile. It lies over the window while the content stays big. Give it `position: absolute; inset: 0; pointer-events: none`, and `pointer-events: auto` to its buttons and links: only they take a press.

While it is away, the content is in a layer at the end of the body: `[data-zoom-layer] > [data-zoom-backdrop]`. Style them with `layerClass` and `backdropClass`.

## Attach

```tsx check
import { attachZoomTile, type ZoomTileController } from "@rivetjs/cdk/zoom-tile";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";

export function MapTile() {
  const tile = ref<HTMLDivElement>();
  let zoom: ZoomTileController | undefined;
  const attach = () => (zoom ??= attachZoomTile(tile()!, { backdropClass: "dark" }));
  onCleanup(() => zoom?.destroy());
  return (
    <div ref={tile} data-zoom-tile="" class="tile">
      <div data-zoom-content="">
        <img src="/map.webp" alt="The way from the station" />
      </div>
      <button
        type="button"
        data-zoom-handle=""
        aria-label="Zoom the map"
        onPointerDown={(event) => attach().press(event)}
        onClick={(event) => attach().click(event)}
      />
    </div>
  );
}
```

## Options

| Option                             | Default | Behavior                                                       |
| ---------------------------------- | ------- | -------------------------------------------------------------- |
| `maxScale`                         | `4`     | How far two fingers can zoom. Beyond it the content resists.   |
| `isDisabled`                       | `false` | It stays in its place.                                         |
| `onOpenChange(isOpen)`             | -       | It stays big after a double tap or a key, or goes back.        |
| `onNearChange(isNear)`             | -       | Big enough for small print, or not any more.                   |
| `layerClass`, `backdropClass`      | -       | Classes of the layer above the page and of its backdrop.       |

## Controller

| Member            | Behavior                                                                  |
| ----------------- | ------------------------------------------------------------------------- |
| `isOpen`          | It stays big.                                                             |
| `press(event)`    | Hands over the `pointerdown` that attached it.                            |
| `click(event)`    | Hands over the `click` that attached it. A second one within 320 ms opens. |
| `open()`          | Big, in the middle of the window.                                         |
| `close()`         | Back into its place.                                                      |
| `cancel()`        | Lets go of the fingers.                                                   |
| `destroy()`       | Puts the content back at once and removes listeners.                      |

## The element itself

The content is moved, not copied: a canvas keeps its drawing and a chart its state. Two things follow from it. An `<iframe>` in it loads again, and a selector that needs the tile around the content does not match while it is away; font, color and corners are carried over.

## Poses

`pinchPose`, `zoomPose`, `bigPose` and `mixPose` are the pure functions behind it. A pose is `{ x, y, scale, turn }` around the top left corner.

## Accessibility

- The handle is a button; Enter and Space are a `click` without a pointer and open at once.
- While it is big, Escape, a press on the backdrop, scrolling and leaving the handle with Tab bring it back. A scroll within 150 ms of opening does not: it is the one that brought the tile into view. With an overlay, Tab goes round between the handle and its controls.
- With reduced motion it is there or back without flying.
