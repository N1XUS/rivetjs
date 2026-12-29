---
title: App shell
description: "Moves the frame of an app between the layouts of your stylesheet: menu, bar, page, side panel."
template: guide
status: experimental
related: [foundations/gestures, components/sidebar]
---

An app frame has many states: a menu that is open, folded to icons or gone, links on top, a side panel, a phone. Your stylesheet lays out each of them. `attachAppShell` plays the way from one to the next: it compares the places of the marked parts before and after, and moves them with springs. Without it everything works, only without a way.

## Import and example

```tsx check
import { attachAppShell } from "@rivetjs/cdk/app-shell";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Frame(props: { children: Content }) {
  const root = ref<HTMLElement>();
  clientEffect(
    () => {
      const element = root();
      if (!element) return;
      const shell = attachAppShell(element);
      onCleanup(() => shell.destroy());
    },
    { when: "interaction" },
  );
  return (
    <div ref={root} class="frame" data-open="">
      <aside data-shell-menu="" data-shell-follow="x">
        <nav data-shell-nav="">
          <a data-shell-row="" href="/" aria-current="page">
            Orders
          </a>
        </nav>
      </aside>
      <main data-shell-page="" data-shell-follow="x">
        {props.children}
      </main>
    </div>
  );
}
```

```css
.frame [data-shell-menu] {
  position: fixed;
  inset: 0 auto 0 0;
  width: 240px;
}
.frame:not([data-open]) [data-shell-menu] {
  left: -240px;
}
.frame [data-shell-page] {
  margin-left: 0;
}
.frame[data-open] [data-shell-page] {
  margin-left: 240px;
}
```

## State on the root

| Attribute                             | Meaning                                          |
| ------------------------------------- | ------------------------------------------------ |
| `data-open`, `data-aside`             | A panel stands open beside the page              |
| `data-phone-open`, `data-phone-aside` | A panel lies open over the page                  |
| `data-links="top"`                    | The links stand in the bar                       |
| `data-collapsible`                    | `icon`, `offcanvas` or `none`: what is left shut |
| `data-side="right"`                   | The menu stands on the right                     |

Change them yourself or call the controller: both ways move. The menu lies over the page below 768 px of the root, the side panel below 932 px. Write the same widths in your container queries.

## Parts

| Attribute                                    | Part                                                                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `data-shell-follow="x y width height"`       | Goes from its old box to the new one, in the ways it names                                                 |
| `data-shell-menu`, `-aside`, `-page`         | The two panels and the page                                                                                |
| `data-shell-strip`                           | The bar; `data-when-scrolled` is `stay`, `hide`, `float` or `dock`                                         |
| `data-shell-nav`, `-item`, `-row`, `-branch` | The links, and the pages that unfold below one                                                             |
| `data-shell-fade`                            | Gets clear or pale with a panel: `words`, `ends`, `hover` (an end that waits for a pointer), `rail`, `dim` |
| `data-shell-corner="menu"`                   | Stays in the bar while that panel lies over it; the rest fades                                             |
| `data-shell-edge="menu"`                     | The edge people pull                                                                                       |
| `data-shell-trigger="menu"`                  | Gets the focus back; its click is yours: call `toggle`                                                     |
| `data-shell-scroller`                        | What scrolls below the bar, else the document                                                              |
| `data-shell-room`                            | Free room in the bar. It never travels, so links may be placed by it                                       |
| `data-shell-aside-inner`                     | Content of the side panel. Arrives anew when its heading changes                                           |
| `data-shell-scrollbar`                       | An empty element with one child: a scrollbar over the menu, the page or the panel                          |

## Options

| Option                                | Behavior                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `onOpenChange(panel, isOpen, isOver)` | A person opened or shut a panel. `isOver`: it lies over the page.                                      |
| `onWidthChange(panel, width, isEnd)`  | The edge is pulled, `isEnd` when it was let go.                                                        |
| `onName(item, name)`                  | The name of an item should be read beside its icon; `undefined`: it should go. Show it with a tooltip. |
| `scroller()`                          | What scrolls below the bar.                                                                            |

## Controller

| Member                   | Behavior                                                      |
| ------------------------ | ------------------------------------------------------------- |
| `isOpen(panel)`          | Whether a panel is open at this width                         |
| `isOver(panel)`          | Whether it lies over the page at this width                   |
| `setOpen(panel, isOpen)` | Opens or shuts it, with its way                               |
| `toggle(panel)`          | Turns it over                                                 |
| `take(event)`            | Answers a press, key or scroll that came before this code did |
| `update()`               | Takes the page as it is now, without a way                    |
| `destroy()`              | Stops everything                                              |

## What it takes care of

- Fingers on a phone pull panels in and out; a pulled edge moves everything with the hand, and keys do the same.
- One mark glides to the current row, one follows the pointer.
- Links that go up into the bar leave one after another; words, counts and arrows glide to their other place in the link.
- A panel over the page of a phone keeps the focus and locks the page. `Escape` shuts it.
- With reduced motion, or `data-reduce-motion` on the root, parts take their places at once.
- At rest nothing runs and no inline style is left.

## Styled component

[AppLayout](site:ui/components/app-layout/), [Sidebar](site:ui/components/sidebar/), [Navbar](site:ui/components/navbar/) and [Aside](site:ui/components/aside/) in Rivet UI are built on this module.
