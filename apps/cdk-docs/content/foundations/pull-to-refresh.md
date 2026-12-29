---
title: Pull to refresh
description: "Pull distance, the armed state and the wait for a promise, on any scroll container."
template: guide
status: experimental
related: [foundations/gestures, foundations/swipe-actions, foundations/index-rail]
---

`attachPullToRefresh` lets a finger pull a list down at its top, waits for your promise and brings the list back. It moves two elements you mark with attributes; the look is yours.

## Import and example

```tsx check
import { attachPullToRefresh, type PullToRefreshController } from "@rivetjs/cdk/pull-to-refresh";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function News(props: { load: () => Promise<void> }) {
  const list = ref<HTMLDivElement>();
  let pull: PullToRefreshController | undefined;
  const attach = () => (pull ??= list() ? attachPullToRefresh(list()!, { onRefresh: () => props.load() }) : undefined);
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => pull?.destroy());
  return (
    <div ref={list} data-pull-to-refresh="" class="news" onPointerDown={(event) => attach()?.press(event)}>
      <button type="button" onClick={() => attach()?.refresh()}>
        Refresh
      </button>
      <div data-pull-indicator="" class="news__ring" aria-hidden="true" />
      <div data-pull-content="">
        <ul>
          <li>Harbour bridge closed until noon</li>
        </ul>
      </div>
    </div>
  );
}
```

```css
.news {
  position: relative;
  height: 24rem;
  overflow-y: auto;
  overscroll-behavior-y: contain;
}
.news__ring {
  position: absolute;
  inset: 16px 0 auto;
  width: 28px;
  height: 28px;
  margin-inline: auto;
  border-radius: 50%;
  background: conic-gradient(currentColor calc(var(--pull-progress, 0) * 100%), transparent 0);
  opacity: 0;
}
[data-pull-content] {
  position: relative;
}
```

`press` takes the touch that woke the page, so the listener is attached and handed the same event. Keep the button: a pull has no keyboard equivalent of its own.

## Scroll container

The scroll container is the first element with `overflow-y: auto` or `scroll`, starting at the root and going outwards. Without one it is the page. Nothing has to be configured.

A pull starts where the list is at its top. A finger that lands further down, or scrolls down first, scrolls; when the list comes to its top under it, the rest of the way is a pull, and back up it scrolls again. A list that runs on to its top after the finger has left does not pull.

## Options

| Option               | Default | Behavior                                                                                                         |
| -------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| `onRefresh`          | -       | Called when the list is let go past the mark, and by `refresh()`. The indicator stays until its promise settles. |
| `isRefreshing`       | -       | For state the app keeps: the indicator stays after the promise as long as this is true.                          |
| `isDisabled`         | `false` | No pull, and `refresh()` does nothing.                                                                           |
| `isSilent`           | `false` | No vibration at the mark.                                                                                        |
| `isSelectable`       | `false` | A mouse selects text instead of pulling. Fingers and the wheel still pull.                                       |
| `onRefreshingChange` | -       | Loading started or ended.                                                                                        |
| `onArmedChange`      | -       | Letting go loads, or not any more.                                                                               |
| `onProgress`         | -       | `0` at rest, `1` at the mark, more beyond. Called on every frame while the list moves.                           |

Options are read when they are needed: pass getters to keep them live. A rejected promise ends the wait and stays unhandled, so you see it.

## Controller

| Member                                  | Behavior                                                  |
| --------------------------------------- | --------------------------------------------------------- |
| `isRefreshing`                          | The list waits right now.                                 |
| `refresh()`                             | The same as a pull.                                       |
| `setRefreshing(isOn)`                   | Shows or hides the indicator without calling `onRefresh`. |
| `press(event)`, `cancel()`, `destroy()` | See [Gestures](/foundations/gestures/).                   |

## Numbers

The list moves 0.6 px for every pixel of the finger, and less and less after 60 px. Letting go loads from 56 px on. Once armed, the finger has to come back to 46 px to change its mind. While it loads, the list rests at 60 px.

## New rows

Rows added on top while the list waits take the place of the indicator. The rows that were there stay where they are, and the list slides on from there. It looks at the first `li`, `article`, or element with the role `listitem` or `row`.

## Attributes and variables

- `data-pulling` on the root while anything moves. Put `will-change` there.
- `data-armed` on the root: letting go loads.
- `data-refreshing` on the root. Render it on the server for a list that is loading already.
- `--pull-progress` on `[data-pull-indicator]`. It is not on the root, because the list would be restyled on every frame.

## First touch

On a page that has not run any script yet, the browser decides who gets the first touch. Chrome 133 and later can be told in CSS, as [PullToRefresh](https://ui.rivetjs.severyn.pro/components/pull-to-refresh/) does with `touch-action: pan-down` in a `scroll-state` query. In Safari and Firefox the very first pull only loads the code; the next one works.

## Styled component

[PullToRefresh](https://ui.rivetjs.severyn.pro/components/pull-to-refresh/) in Rivet UI is built on this module.
