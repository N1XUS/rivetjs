---
title: LayeredCard
description: "A card that scrolls over a layer that stays: it grows to the full screen, loads when pulled, and leaves when the layer comes to the front."
template: reference
status: experimental
related: [components/collapsible-header, components/pull-to-refresh, components/sheet, components/scrub-chart]
---

Use it for a screen with one thing to look at and a list that belongs to it: a picture and its details, a balance and its payments, a map and its stops. For your own markup, use [`attachLayeredCard`](site:cdk/foundations/layered-card/).

## Usage

```tsx
import { LayeredCard } from "@rivetjs/ui/layered-card";
```

::example{id=layered-card-basic}

Scroll the card, press its title, or tap the picture.

## Anatomy

```tsx
import { LayeredCard } from "@rivetjs/ui/layered-card";

export default () => (
  <LayeredCard
    class="h-dvh"
    bar={() => (
      <>
        <span>What stays in sight</span>
        <LayeredCard.Close aria-label="Let the card down" />
      </>
    )}
  >
    <LayeredCard.Back>
      <LayeredCard.Close />
      <p>What stays</p>
    </LayeredCard.Back>
    <LayeredCard.Card>
      <LayeredCard.Title>
        {() => (
          <>
            <LayeredCard.Trigger>
              {() => (
                <>
                  <LayeredCard.Handle />
                  <LayeredCard.Label>What scrolls</LayeredCard.Label>
                  <LayeredCard.Arrow />
                </>
              )}
            </LayeredCard.Trigger>
            <button type="button">Edit</button>
          </>
        )}
      </LayeredCard.Title>
      <p>Rows</p>
    </LayeredCard.Card>
  </LayeredCard>
);
```

`<LayeredCard.Title>What scrolls</LayeredCard.Title>` is the short form: the whole title is the button, with handle, words and arrow.

- Give the root a height. It is the screen, or a part of it.
- `peek` is how much of the card shows at rest: a CSS length, `40cqh` by default. `cqh` is a hundredth of the height of the root.
- `Back` is as large as the root. What should be seen at rest belongs above the card.
- The card is a little narrower at rest than when it is full. Keep what is inside 12 px or more from its sides, or it sticks out.

## Examples

### Bar and Refresh

::example{id=layered-card-balance}

With `onRefresh` the card can be pulled down. The ring fills with the pull and spins until your promise settles. `bar` is shown at the top while the card is full: a name and the number people came for. The chart is as wide as the screen (`isEdgeToEdge`), and its area runs on behind the card.

### Controlled

::example{id=layered-card-product}

Give `position` a signal. `"rest"` is low, `"full"` covers the layer, `"back"` brings the layer to the front. With `away="fold"` the card keeps its title in sight, without it the card leaves.

### A Button Beside the Title

::example{id=layered-card-custom-title}

A function in `Title` draws the row: a `LayeredCard.Trigger` with the words, and your own buttons beside it. `useLayeredCard()` gives any component inside of the card its position and `go()`.

### Custom Ring and Bar

::example{id=layered-card-custom-ring}

`indicator` takes the place of the ring. `bar` is a function when parts of the card stand in it.

### Follow the Movement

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

### Bring the Layer to the Front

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

## Customization

### Tailwind CSS

::example{id=layered-card-custom-styles}

### Global CSS

```css
@layer components {
  .layered-card {
    --layered-card-background: var(--color-stone-900);
    --layered-card-radius: 16px;
  }
  .layered-card__handle {
    width: 4rem;
  }
}
```

## Decisions

- The card stops anywhere, like a page. With `isSettling` it comes to rest low or full. Take that when half a card says nothing, for example with a large picture in it.
- `defaultPosition="full"` starts with the card over the layer, already in the HTML of the server.
- `go()` of the hook asks `onPositionChange`, as a press of the title does. A `position` that your app keeps moves only when your app says so.
- `Close` shows only while the layer is in front. In `bar` it shows with the bar and lets the card down.
- What you make `inert` in the card yourself stays inert when the card comes back.
- A mouse pulls the card. With `isSelectable` it selects text there instead.
- `isRefreshing` shows the ring for a load that your app started. `onRefreshingChange` says when loading begins and ends, also after a pull.
- A phone ticks once where letting go loads. `isSilent` turns that off.

## Styling Reference

### CSS Classes

- `.layered-card` - The whole. `.layered-card__view` scrolls.
- `.layered-card__back` - The layer that stays. `.layered-card__close` - The button on it.
- `.layered-card__card`, `.layered-card__skin` - The card and its surface with the round corners.
- `.layered-card__title`, `.layered-card__trigger`, `.layered-card__handle`, `.layered-card__label`, `.layered-card__arrow` - The title and the button in it. `.layered-card__heading` - The heading around the button, when other things stand beside it.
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
- `[data-row]` on the title, when a function draws it.
- `[data-moving]` - A finger or a spring moves the card.
- `[data-slot]`: `layered-card`, `layered-card-view`, `layered-card-back`, `layered-card-card`, `layered-card-skin`, `layered-card-title`, `layered-card-trigger`, `layered-card-bar`, `layered-card-close`, `layered-card-indicator`, `layered-card-refresh`, `layered-card-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/layered-card/) for every named export and prop type.

### LayeredCard

| Prop                 | Type                                      | Default   | Description                                                                  |
| -------------------- | ----------------------------------------- | --------- | ---------------------------------------------------------------------------- |
| `position`           | `"rest" \| "full" \| "back"`, or a signal | -         | Where the card is                                                            |
| `defaultPosition`    | `"rest" \| "full" \| "back"`              | `"rest"`  | Where it starts                                                              |
| `onPositionChange`   | `(position) => unknown`                   | -         | A person changed it. Return `false` to refuse                                |
| `onProgress`         | `({ progress, pull, reveal }) => void`    | -         | On every frame of a movement. Read once                                      |
| `onRefresh`          | `() => unknown`                           | -         | Loads after a pull. Return a promise                                         |
| `isRefreshing`       | `boolean`                                 | -         | Shows the ring while true, when your app keeps that state                    |
| `onRefreshingChange` | `(isRefreshing: boolean) => void`         | -         | Loading began or ended                                                       |
| `away`               | `"leave" \| "fold"`                       | `"leave"` | What the card does when the layer comes to the front                         |
| `peek`               | `string`                                  | `"40cqh"` | How much of the card shows at rest                                           |
| `isSettling`         | `boolean`                                 | `false`   | Rests low or full, never between                                             |
| `bar`                | `Content \| (card) => Content`            | -         | Stays at the top while the card is full. A function for parts of the card    |
| `indicator`          | `Content`                                 | a ring    | Shown while the card is pulled. `--layered-card-pull` goes from 0 to 1 on it |
| `isSilent`           | `boolean`                                 | `false`   | No vibration where letting go loads                                          |
| `isSelectable`       | `boolean`                                 | `false`   | A mouse selects text instead of pulling. It keeps the buttons and the wheel  |
| `labels`             | `Partial<LayeredCardLabels>`              | English   | The words, see below                                                         |

### LayeredCard.Title

The props of an `h2`, and:

| Prop       | Type                           | Default | Description                                                 |
| ---------- | ------------------------------ | ------- | ----------------------------------------------------------- |
| `children` | `Content \| (card) => Content` | -       | The words, or a function that draws the row                 |
| `level`    | `1` to `6`                     | `2`     | Level of the heading. The words stay the name of the button |

### LayeredCard.Trigger

The props of a `button`. `children` are the words, or a function that draws everything in the button. `preventDefault()` in your `onClick` keeps the card where it is.

### Other Parts

`Back` and `Card` are a `div`, `Handle`, `Label` and `Arrow` a `span`, `Close` a button with a cross, or with its `children`. All take the props of their element.

### useLayeredCard

For a component inside of the card. The functions of `bar`, `Title` and `Trigger` get the same object.

| Member           | Type                         | Description                                 |
| ---------------- | ---------------------------- | ------------------------------------------- |
| `position()`     | `"rest" \| "full" \| "back"` | Where the card is                           |
| `go(position)`   | `(position) => void`         | Moves it there. `onPositionChange` is asked |
| `isRefreshing()` | `boolean`                    | It loads                                    |
| `refresh()`      | `() => void`                 | Loads with `onRefresh`, as after a pull     |

### Labels

| Label        | Default         | Where                           |
| ------------ | --------------- | ------------------------------- |
| `refresh`    | `Refresh`       | The button for the keyboard     |
| `refreshing` | `Refreshing`    | Announced when loading begins   |
| `updated`    | `Updated`       | Announced when it ends          |
| `show`       | `Show the card` | The name of `LayeredCard.Close` |

## Accessibility

- The title is a heading and a button that says whether the card is full. Give it a `level` that fits the page: `<LayeredCard.Title level={1}>` when it names the screen. Space and Enter open and close it.
- While the layer is in front, the card cannot be reached with the keyboard or a screen reader. The focus goes to `Close`, and back to the title when the card is back. Give a layer that can come to the front a `Close` or a button of your own.
- Escape brings the card back.
- With `onRefresh` there is a button for the keyboard. It comes into sight when it has the focus. Loading and the end of it are announced.
- A tap on the layer is a shortcut. Have a button for the same thing when it matters, as in "Controlled".
- With reduced motion the card still follows the finger and the scroll. The layer keeps still, and the card jumps instead of gliding.

## Related Components

- [CollapsibleHeader](/components/collapsible-header/): When the picture should fold into a bar and not stay behind.
- [PullToRefresh](/components/pull-to-refresh/): Only the pull, for any list.
- [Sheet](/components/sheet/): When the card comes over a page that was there before.
- [ScrubChart](/components/scrub-chart/): In `Back`. It takes sideways drags, the card takes the others.
- [SwipeActions](/components/swipe-actions/): For the rows of the card.
