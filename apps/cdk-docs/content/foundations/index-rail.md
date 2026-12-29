---
title: Index rail
description: "Letters beside a long list that open under a thumb and take the list to a section."
template: guide
status: experimental
related: [foundations/gestures, foundations/collapsible-header]
---

`attachIndexRail` turns a column of buttons into a rail for the thumb. The letters part around the finger like under a lens, and the list jumps to the section.

## Import and example

```tsx check
import { attachIndexRail, type IndexRailController } from "@rivetjs/cdk/index-rail";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, For, ref } from "@rivetjs/runtime/dom";

export function Rail(props: { letters: string[]; list: () => HTMLElement | null }) {
  const root = ref<HTMLDivElement>();
  let rail: IndexRailController | undefined;
  const attach = () => (rail ??= root() ? attachIndexRail(root()!, { target: () => props.list() }) : undefined);
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => rail?.destroy());
  return (
    <div
      ref={root}
      data-index-rail=""
      class="rail"
      role="group"
      aria-label="Sections"
      onPointerDown={(event) => attach()?.press(event)}
      onKeyDown={(event) => attach()?.key(event)}
    >
      <For each={props.letters} by={(letter) => letter}>
        {(letter, index) => (
          <button type="button" data-index-letter={letter()} tabIndex={index() ? -1 : 0} onClick={() => attach()?.go(letter())}>
            <span data-index-label="">{letter()}</span>
          </button>
        )}
      </For>
    </div>
  );
}
```

```css
.rail {
  position: absolute;
  inset-block: 16px;
  inset-inline-end: 0;
  width: 44px;
  display: flex;
  flex-direction: column;
  touch-action: none;
}
.rail button {
  flex: 1;
  min-height: 0;
}
.rail [data-index-label] {
  transition: opacity 0.12s;
}
.rail :is([data-shown="false"], [data-shown="none"]) [data-index-label] {
  opacity: 0;
}
```

Mark each section of the list with `data-index-section` and the same value as its letter. Mark the whole section, not a heading that sticks to the top.

## Options

| Option                   | Default  | Behavior                                                                                                                                  |
| ------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `target`                 | the page | Returns what scrolls. Its `scroll-padding-top` is respected.                                                                              |
| `onSectionChange`        | -        | Another letter was reached.                                                                                                               |
| `isDisabled`, `isSilent` | `false`  | No gestures and keys; no vibration.                                                                                                       |
| `onRove`                 | none     | `(section) => void`. The Tab key reaches another letter now. Give it when your framework writes the `tabindex`; without it the rail does. |

For a list that only renders what is visible, leave the sections unmarked and scroll in `onSectionChange`.

## Controller

| Member                                  | Behavior                                    |
| --------------------------------------- | ------------------------------------------- |
| `go(section)`                           | Jumps and moves the focus into the section. |
| `key(event)`                            | Arrow keys, Home and End.                   |
| `press(event)`, `cancel()`, `destroy()` | See [Gestures](/foundations/gestures/).     |

## Which section is read

`watchSections(document, onChange, target)` calls `onChange(section)` when another section gets to the top of the list, however it was scrolled. It works without the rail.

| Member           | Behavior                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| `reach(section)` | The rail went there. At the end of the list this section stays, also when it cannot get to the top. |
| `refresh()`      | The list has other sections now.                                                                    |
| `destroy()`      | Removes the listener.                                                                               |

## State

- `[data-open]` on the rail: a thumb or the keyboard focus is on it.
- `[data-active]` on the rail: a thumb or a spring moves the letters.
- `[data-shown]` on a letter while the rail is open: `true` when there is room for it, `false` when it should be a dot, `none` when a dot has no room either.

## Accessibility

- The rail is one tab stop. The arrow keys move along the letters and take the list with them. Enter moves the focus into the section.
- A screen reader reaches every letter as a button.
- With reduced motion the letters open at once.

## Styled component

[IndexRail](https://ui.rivetjs.severyn.pro/components/index-rail/) in Rivet UI is built on this module. It also shows dots where letters do not fit at rest.
