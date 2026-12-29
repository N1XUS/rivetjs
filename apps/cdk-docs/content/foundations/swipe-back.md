---
title: Swipe back
description: "A page that follows the finger back, with its progress."
template: guide
status: experimental
related: [foundations/gestures, foundations/scenes, foundations/swipe-actions]
---

`attachSwipeBack` gives two pages of your own markup the gesture. For styled parts, use [`SwipeBack`](https://ui.rivetjs.severyn.pro/components/swipe-back/) from `@rivetjs/ui`; its page also shows how to connect a router.

## Markup

The parts are found by attribute.

```html
<div data-swipe-back data-open class="pages">
  <div data-swipe-back-under class="page" inert>The list</div>
  <div data-swipe-back-dim class="dim"></div>
  <div data-swipe-back-page class="page">
    <button data-swipe-back-button>Back</button>
    <img data-swipe-back-layer data-shift="-38%" data-grow="1.12" src="/dune.jpg" alt="Dunes" />
  </div>
</div>
```

```css
.pages {
  position: relative;
  overflow: clip;
  height: 100dvh;
}
.page {
  position: absolute;
  inset: 0;
  overflow: hidden auto;
  background: white;
}
/* The page stays still on the very first swipe. */
[data-swipe-back-page] {
  touch-action: pan-y;
}
.dim {
  position: absolute;
  inset: 0;
  background: black;
  opacity: 0;
  pointer-events: none;
}
.pages:not([data-open], [data-swiping]) > [data-swipe-back-page] {
  visibility: hidden;
}
```

Closed is the same without `data-open`, and with `inert` on the page instead of the one below. `data-swipe-back-under` and `data-swipe-back-dim` are optional.

## Attach

```tsx check
import { attachSwipeBack, type SwipeBackController } from "@rivetjs/cdk/swipe-back";
import { onCleanup } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Pages(props: { isOpen: Signal<boolean>; list: Content; children?: Content }) {
  const root = ref<HTMLDivElement>();
  let swipe: SwipeBackController | undefined;
  const attach = () => (swipe ??= attachSwipeBack(root()!, { isOpen: () => props.isOpen(), onBack: () => props.isOpen.set(false) }));
  clientEffect(
    () => {
      if (props.isOpen()) attach().open();
      else attach().close();
    },
    { when: "interaction" },
  );
  onCleanup(() => swipe?.destroy());
  return (
    <div ref={root} data-swipe-back="" onPointerDown={(event) => attach().press(event)}>
      <div data-swipe-back-under="">{props.list}</div>
      <div data-swipe-back-page="" inert>
        <button type="button" data-swipe-back-button="" onClick={() => attach().back()}>
          Back
        </button>
        {props.children}
      </div>
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                 | Default | Behavior                                                                                                                                               |
| ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `onBack()`             | -       | The page has left, or something below it is pressed on its way out. May return a promise; nothing moves until it settles.                              |
| `isOpen()`             | -       | Is the page still wanted after `onBack`? `true` brings it back. Without this option the page is put back at once: your app shows something else in it. |
| `startArea`            | `0.5`   | Where a swipe may start, as a share of the width. `1` is anywhere.                                                                                     |
| `isDisabled`           | `false` | No swiping. `open()`, `close()` and `back()` still work.                                                                                               |
| `isSelectable`         | `false` | A mouse selects text instead of swiping. Fingers still swipe.                                                                                          |
| `onProgress(progress)` | -       | Every step, `0` the page covers all, `1` it is gone.                                                                                                   |

A swipe does not start on a `role="slider"`, in a `[data-swipe-actions]` row, in a scroller that is not at its start, or on anything with `touch-action: none` or `pan-y` of its own. `data-no-drag` keeps it off any other element.

## Controller

| Member               | Behavior                                             |
| -------------------- | ---------------------------------------------------- |
| `isOpen`, `progress` | Now.                                                 |
| `open()`             | The page comes in from the side and takes the focus. |
| `close()`            | The page leaves. `onBack` is not called.             |
| `back()`             | What a back button does: the page leaves, `onBack`.  |
| `press(event)`       | For the handler above.                               |
| `destroy()`          | Removes listeners and styles.                        |

## Layers

An element with `data-swipe-back-layer` moves inside the page. Its attributes say where it is when the page is gone: `data-shift` (`"24px"`, or `"-38%"` of its own width), `data-grow` and `data-fade`. After the finger lets go, layers run off the main thread with the page.

For everything else there is `--swipe-back-progress` on the root.

## Pages on pages

A page may be a `data-swipe-back` itself: what it shows goes into its `data-swipe-back-under`, the next page into its `data-swipe-back-page`. Attach each of them. A finger moves the uppermost page that is open, and every page moves only its own layers. A back button in the inner `data-swipe-back-under` stands on the outer page, so let it call `back()` of the outer controller.

## State

| Attribute      | Behavior                                                                    |
| -------------- | --------------------------------------------------------------------------- |
| `data-open`    | The page is shown.                                                          |
| `data-swiping` | From the first movement until it rests. Put `will-change` and shadows here. |

At rest no transform is left on the page, so `position: fixed` and `sticky` inside it work as usual.

## Accessibility

- The covered page, or the one that is gone, is `inert`.
- `open()` moves focus to `data-swipe-back-button`; going back returns it to what opened the page.
- Always offer a visible back button.
- With reduced motion the page appears and goes at once.
