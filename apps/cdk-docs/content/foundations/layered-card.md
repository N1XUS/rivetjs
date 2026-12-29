---
title: Layered card
description: "A card that scrolls over a layer that stays, with pull to refresh and a way to bring the layer to the front."
template: guide
status: experimental
related: [foundations/gestures, foundations/pull-to-refresh, foundations/collapsible-header]
---

The card is ordinary content after a sticky layer, so the browser scrolls it. `attachLayeredCard` adds what the browser does not do: opening and closing with a spring, pulling, bringing the layer to the front, and one speed for all of them. A finger that lets go, a spring and the scroll go on from the same number.

## Import and example

```tsx check
import { attachLayeredCard } from "@rivetjs/cdk/layered-card";
import type { LayeredCardController } from "@rivetjs/cdk/layered-card";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Trip(props: { picture: string; children: Content }) {
  const root = ref<HTMLElement>();
  let layer: LayeredCardController | undefined;
  clientEffect(
    () => {
      const element = root();
      if (!element) return;
      layer = attachLayeredCard(element);
      onCleanup(() => layer?.destroy());
    },
    { when: "visible" },
  );
  return (
    <section ref={root} data-layered-card="" class="layers">
      <div data-layer-view="" class="layers__view">
        <div data-layer-back="" tabIndex={-1} class="layers__back" onClick={() => layer?.go("back")}>
          <img src={props.picture} alt="" />
          <button type="button" data-layer-close="" onClick={(event) => (event.stopPropagation(), layer?.toggle())}>
            Show the card
          </button>
        </div>
        <div data-layer-card="" class="layers__card">
          <h2 data-layer-title="">
            <button type="button" data-layer-trigger="" aria-expanded="false" onClick={() => layer?.toggle()}>
              Your days
            </button>
          </h2>
          {props.children}
        </div>
      </div>
    </section>
  );
}
```

```css
.layers {
  position: relative;
  height: 100dvh;
  overflow: clip;
}
.layers__view {
  position: absolute;
  inset: 0;
  overflow-y: auto;
  overscroll-behavior: none;
}
.layers__back {
  position: sticky;
  top: 0;
  height: 100%;
}
.layers__card {
  position: relative;
  margin-top: -40dvh;
  min-height: 100%;
  background: white;
}
```

## Options

They are read when they are needed, so a getter keeps them live.

| Option               | Behavior                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `onPositionChange`   | A person changes the position. Return `false` to refuse. Scrolling is only reported.                       |
| `onProgress`         | `{ progress, pull, reveal }`, each 0 to 1, on every frame of a movement. Read once.                        |
| `onRefresh`          | Loads after a pull. The card waits below its place until the promise settles. Without it a pull goes back. |
| `isRefreshing`       | For an app that keeps the state itself: the card waits as long as this is true.                            |
| `onRefreshingChange` | Loading began or ended.                                                                                    |
| `isSettling`         | The card comes to rest low or full. Add CSS scroll snap for the browser's own scrolling.                   |
| `isSilent`           | No tick in the hand.                                                                                       |
| `isSelectable`       | A mouse selects text instead of pulling. Fingers and the wheel still pull.                                 |

## Controller

| Member                         | Behavior                                                               |
| ------------------------------ | ---------------------------------------------------------------------- |
| `position`                     | `"rest"`, `"full"` or `"back"`. Between two places it is the last one. |
| `go(position, { isInstant })`  | Moves there. Does not ask `onPositionChange`.                          |
| `toggle()`                     | What the title does. In flight it turns round at the speed it has.     |
| `refresh()`, `setRefreshing()` | Loads, or shows that something else loads.                             |
| `press(event)`                 | Hands over a `pointerdown` that came before the code.                  |
| `destroy()`                    | Removes listeners and attributes.                                      |

## Parts

- `[data-layer-view]` scrolls. `[data-layer-back]` is sticky and as high as the view. `[data-layer-card]` comes after it, pulled up by what shows at rest.
- `[data-layer-title]` is the row that sticks. `[data-layer-trigger]` in it is the button that opens and closes: the module keeps its `aria-expanded` and gives it the focus back. Other buttons can stand beside it. With `data-away="fold"` on the root it stays in sight when the card goes away.
- `[data-layer-ring]` lies above the edge of the card and appears with the pull. Optional.
- `[data-layer-bar]` lies over the top edge when the card is full. Its height is where full ends. Optional.
- `[data-layer-close]` gets the focus when the layer comes to the front. One in the bar does not. Optional.

While the layer is in front, the children of the card are `inert`. What you made inert yourself stays so afterwards.

On the back layer the module writes `--layered-card-pull` and `--layered-card-reveal`. On the root it sets `data-position`, `data-front`, `data-full`, `data-armed`, `data-refreshing` and `data-moving`. The progress of the scroll is best taken from a CSS scroll timeline; where there is none, the module writes `--layered-card-progress` to the root.

## The wheel

What a turn of the wheel does is decided when it begins. A scrolled card scrolls, also when it reaches its place on the way. A new turn at that place pulls. While the layer is in front, the wheel lifts the card.

`attachWheelPull` in [Gestures](/foundations/gestures/) does this for your own components.

## Styled component

[LayeredCard](https://ui.rivetjs.severyn.pro/components/layered-card/) in Rivet UI is built on this module.
