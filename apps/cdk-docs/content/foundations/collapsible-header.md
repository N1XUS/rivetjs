---
title: Collapsible header
description: "A header that folds with the scroll, rests open or folded, and stretches when pulled."
template: guide
status: experimental
related: [foundations/gestures, foundations/pull-to-refresh]
---

The folding of a header belongs in CSS: a scroll timeline plays keyframes with the scroll, before any code is there. `attachCollapsibleHeader` adds the rest. The header never stops halfway, it stretches when the list is pulled past its top, and your code hears the progress.

## Import and example

```tsx check
import { attachCollapsibleHeader } from "@rivetjs/cdk/collapsible-header";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Page(props: { picture: string; children: Content }) {
  const root = ref<HTMLElement>();
  clientEffect(
    () => {
      const element = root();
      if (!element) return;
      const header = attachCollapsibleHeader(element);
      onCleanup(() => header.destroy());
    },
    { when: "visible" },
  );
  return (
    <div class="scroller">
      <header ref={root} data-collapsible-header="" class="header">
        <div data-header-cover="" class="header__cover">
          <img src={props.picture} alt="" />
        </div>
      </header>
      {props.children}
    </div>
  );
}
```

```css
.scroller {
  height: 100dvh;
  overflow-y: auto;
  isolation: isolate;
}
.header {
  --collapsible-header-length: 120px;
  position: sticky;
  top: 0;
  z-index: 1;
  height: 0;
  margin-bottom: 176px;
}
.header__cover {
  position: absolute;
  inset: 0 0 auto;
  height: 176px;
  overflow: clip;
  transform-origin: 50% 100%;
  animation: fold linear both;
  animation-timeline: scroll(nearest block);
  animation-range: 0px var(--collapsible-header-length);
}
@keyframes fold {
  to {
    transform: translateY(-120px);
  }
}
```

A length that is a formula, `calc(var(--height) - 56px)`, has to be registered with `@property` and `syntax: "<length>"`: the script reads it in pixels.

## Where the header goes

Make it the first child of what scrolls, sticky and without a height. The margin keeps its open height free. As an overlay above the scroll container it would swallow drags that begin on it, and leave a gap when the list is pulled.

Give the scroll container `isolation: isolate`. Avoid a dark gradient at the top edge of the header, because Safari takes the colour of its status bar from there.

## Browsers without a scroll timeline

There the module writes `--collapsible-header-progress` to the header. Stop the same keyframes at that moment:

```css
@supports not (animation-timeline: scroll()) {
  .header__cover {
    animation-duration: 1s;
    animation-play-state: paused;
    animation-delay: calc(var(--collapsible-header-progress, 0) * -1s);
  }
}
```

## Options

| Option       | Default | Behavior                                                                                                                                                                 |
| ------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `isSettling` | `true`  | 110 ms after the scroll the header comes to rest: after a finger at the nearer end, after a wheel or a key at the end it was moving to. It waits while a finger is down. |
| `onProgress` | -       | `0` open to `1` folded, on every frame of the scroll. Read once.                                                                                                         |

## Controller

| Member      | Behavior                      |
| ----------- | ----------------------------- |
| `progress`  | `0` open, `1` folded.         |
| `expand()`  | Scrolls to the top.           |
| `destroy()` | Removes listeners and styles. |

## Parts

- `[data-header-cover]` grows from its bottom edge while the list is pulled past its top.
- `[data-header-title]` grows a little instead when there is no cover.
- `[data-header-fold]` is hidden while folded. The focus in it opens the header.
- `[data-folded]` is on the header while it is folded.

## Styled component

[CollapsibleHeader](https://ui.rivetjs.severyn.pro/components/collapsible-header/) in Rivet UI is built on this module.
