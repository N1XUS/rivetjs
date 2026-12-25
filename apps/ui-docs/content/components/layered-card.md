---
title: LayeredCard
description: "A card that scrolls over a layer that stays: it grows to the full screen, loads when pulled, and leaves when the layer comes to the front."
template: reference
status: experimental
related: [components/collapsible-header, components/pull-to-refresh, components/sheet, components/scrub-chart]
---

Use it for a screen with one thing to look at and a list that belongs to it: a picture and its details, a balance and its payments, a map and its stops.

## Usage

::example{id=layered-card-basic}

Scroll the card, press its title, or tap the picture.

## Anatomy

```tsx
import { LayeredCard } from "@rivetjs/ui/layered-card";

export default () => (
  <LayeredCard class="h-dvh">
    <LayeredCard.Back>
      <LayeredCard.Close />
      <p>What stays</p>
    </LayeredCard.Back>
    <LayeredCard.Card>
      <LayeredCard.Title>What scrolls</LayeredCard.Title>
      <p>Rows</p>
    </LayeredCard.Card>
  </LayeredCard>
);
```

- Give the root a height. It is the screen, or a part of it.
- `peek` is how much of the card shows at rest: a CSS length, `40cqh` by default. `cqh` is a hundredth of the height of the root.
- `Back` is as large as the root. What should be seen at rest belongs above the card.
- The card is a little narrower at rest than when it is full. Keep what is inside 12 px or more from its sides, or it sticks out.

## Examples

### Bar and refresh

::example{id=layered-card-balance}

With `onRefresh` the card can be pulled down. The ring fills with the pull and spins until your promise settles. `bar` is shown at the top while the card is full: a name and the number people came for. The chart is as wide as the screen (`isEdgeToEdge`), and its area runs on behind the card.

### Move it from your code

::example{id=layered-card-product}

Give `position` a signal. `"rest"` is low, `"full"` covers the layer, `"back"` brings the layer to the front. With `away="fold"` the card keeps its title in sight, without it the card leaves.

## React to the movement

`Back` and everything in it get three numbers from 0 to 1. Use them in CSS:

| Variable                  | Goes to 1                                  |
| ------------------------- | ------------------------------------------ |
| `--layered-card-progress` | while the card goes from rest to full      |
| `--layered-card-pull`     | while it is pulled, until letting go loads |
| `--layered-card-reveal`   | while the layer comes to the front         |

```css
.picture {
  transform: scale(calc(1 + var(--layered-card-progress) * 0.3 + var(--layered-card-pull) * 0.08));
}
```

The first one follows the scroll before any JavaScript has loaded. Change `transform` and `opacity` with them, not sizes.

For a canvas, a video or a 3D scene, take the same numbers in code. Do not write a signal there that rebuilds a list:

```tsx
import { LayeredCard } from "@rivetjs/ui/layered-card";

export function Scene(props: { draw: (zoom: number) => void }) {
  return (
    <LayeredCard class="h-dvh" onProgress={({ progress, pull }) => props.draw(1 + progress * 0.3 + pull * 0.1)}>
      <LayeredCard.Back>A canvas</LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Details</LayeredCard.Title>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
```

## Bring the layer to the front

Nothing happens by itself when the layer is tapped. Write to `position` where it should happen: on the whole layer, on one button, or after something else has finished. `LayeredCard.Close` then shows and brings the card back. So do Escape, a swipe up and the wheel.

To keep the card where it is, return `false`:

```tsx
import { LayeredCard } from "@rivetjs/ui/layered-card";

export function Draft(props: { isSaved: boolean }) {
  return (
    <LayeredCard class="h-dvh" defaultPosition="full" onPositionChange={(next) => next === "full" || props.isSaved}>
      <LayeredCard.Back>A map</LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Your note</LayeredCard.Title>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
```

This is asked before a press, a key or a swipe of the card. Scrolling is done by the browser and only reported.

## Where it stops

The card stops anywhere, like a page. With `isSettling` it comes to rest low or full. Take that when half a card says nothing, for example with a large picture in it.

## With other components

- [ScrubChart](/components/scrub-chart/): In `Back`. It takes sideways drags, the card takes the others.
- [SwipeActions](/components/swipe-actions/): For the rows of the card.
- [CollapsibleHeader](/components/collapsible-header/): When the picture should fold into a bar and not stay behind.
- [Sheet](/components/sheet/): When the card comes over a page that was there before.

## Styling Reference

### CSS Classes

- `.layered-card` - The whole. `.layered-card__view` scrolls.
- `.layered-card__back` - The layer that stays. `.layered-card__close` - The button on it.
- `.layered-card__card`, `.layered-card__skin` - The card and its surface with the round corners.
- `.layered-card__title`, `.layered-card__trigger`, `.layered-card__handle`, `.layered-card__label`, `.layered-card__arrow` - The title and the button in it.
- `.layered-card__bar` - What stays at the top while the card is full.
- `.layered-card__indicator`, `.layered-card__ring` - Shown while the card is pulled and while it loads.
- `.layered-card__refresh` - The button for the keyboard. `.layered-card__status` - The announcement.

### CSS Variables

- `--layered-card-peek` - What shows at rest. The prop `peek` sets it.
- `--layered-card-background` - The colour of the card. Default `--surface`.
- `--layered-card-radius` - Its corners. Default 28 px.
- `--layered-card-bar-height` - 56 px when there is a bar.
- `--layered-card-progress`, `--layered-card-pull`, `--layered-card-reveal` - See above.

### Data Attributes

- `[data-position="rest" | "full" | "back"]` on the root.
- `[data-full]` - The card is full. `[data-front]` - The layer is in front, or on its way.
- `[data-armed]` - Letting go loads. `[data-refreshing]` - It loads.
- `[data-moving]` - A finger or a spring moves the card.
- `[data-slot]`: `layered-card`, `layered-card-view`, `layered-card-back`, `layered-card-card`, `layered-card-skin`, `layered-card-title`, `layered-card-trigger`, `layered-card-bar`, `layered-card-close`, `layered-card-indicator`, `layered-card-refresh`, `layered-card-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/layered-card/) for every named export and prop type.

### LayeredCard

| Prop                 | Type                                      | Default   | Description                                                                 |
| -------------------- | ----------------------------------------- | --------- | --------------------------------------------------------------------------- |
| `position`           | `"rest" \| "full" \| "back"`, or a signal | -         | Where the card is                                                           |
| `defaultPosition`    | `"rest" \| "full" \| "back"`              | `"rest"`  | Where it starts                                                             |
| `onPositionChange`   | `(position) => unknown`                   | -         | A person changed it. Return `false` to refuse                               |
| `onProgress`         | `({ progress, pull, reveal }) => void`    | -         | On every frame of a movement. Read once                                     |
| `onRefresh`          | `() => unknown`                           | -         | Loads after a pull. Return a promise                                        |
| `isRefreshing`       | `boolean`                                 | -         | Shows the ring while true, when your app keeps that state                   |
| `onRefreshingChange` | `(isRefreshing: boolean) => void`         | -         | Loading began or ended                                                      |
| `away`               | `"leave" \| "fold"`                       | `"leave"` | What the card does when the layer comes to the front                        |
| `peek`               | `string`                                  | `"40cqh"` | How much of the card shows at rest                                          |
| `isSettling`         | `boolean`                                 | `false`   | Rests low or full, never between                                            |
| `bar`                | `Content`                                 | -         | Stays at the top while the card is full                                     |
| `isSilent`           | `boolean`                                 | `false`   | No vibration where letting go loads                                         |
| `isSelectable`       | `boolean`                                 | `false`   | A mouse selects text instead of pulling. It keeps the buttons and the wheel |
| `labels`             | `Partial<LayeredCard.Labels>`             | English   | `refresh`, `refreshing`, `updated`                                          |

### LayeredCard.Back, .Card, .Title, .Close

They take `children` and the props of their element. `Back` and `Card` are a `div`, `Title` is an `h2` with a button in it, `Close` is a button with a cross. Translate its `aria-label`, "Show the card".

For your own markup, use [`attachLayeredCard`](https://cdk.rivetjs.severyn.pro/foundations/layered-card/).

## Accessibility

- The title is a heading and a button that says whether the card is full. Space and Enter open and close it.
- While the layer is in front, the card cannot be reached with the keyboard or a screen reader. The focus goes to `Close`, and back to the title when the card is back. Give a layer that can come to the front a `Close` or a button of your own.
- Escape brings the card back.
- With `onRefresh` there is a button for the keyboard. It comes into sight when it has the focus. Loading and the end of it are announced.
- A tap on the layer is a shortcut. Have a button for the same thing when it matters, as in the last example.
- With reduced motion the card still follows the finger and the scroll. The layer keeps still, and the card jumps instead of gliding.

## Related Components

- [CollapsibleHeader](/components/collapsible-header/): A header that folds.
- [PullToRefresh](/components/pull-to-refresh/): Only the pull, for any list.
- [Sheet](/components/sheet/): A panel over a page.
