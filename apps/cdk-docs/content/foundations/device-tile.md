---
title: Device tile
description: "A tile that grows into its details and back, one element all the way."
template: guide
status: experimental
related: [foundations/device, foundations/sensor-tile, foundations/gestures]
---

`attachDeviceTile` opens a tile over its group. Nothing is copied: the switch, the focus and the words are the same before, on the way and after. For a finished one, use [`DeviceTile`](https://ui.rivetjs.severyn.pro/components/device-tile/) from `@rivetjs/ui`.

```tsx check
import { attachDeviceTile, type DeviceTileController } from "@rivetjs/cdk/device-tile";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function Tile(props: { name: string; status: string }) {
  const root = ref<HTMLDivElement>();
  const isOpen = signal(false);
  let tile: DeviceTileController | undefined;
  let latest = false;
  clientEffect(
    () => {
      const next = isOpen();
      untrack(() => {
        latest = next;
        // It takes the state it starts with from the markup, and moves to this one.
        tile ??= attachDeviceTile(root()!, {
          get isOpen() {
            return latest;
          },
          onClose: () => isOpen.set(false),
        });
        tile.refresh();
      });
    },
    { when: "interaction" },
  );
  onCleanup(() => tile?.destroy());
  return (
    <div ref={root} data-device-tile="" onKeyDown={(event) => tile?.key(event)}>
      <div data-device-face="">
        <button type="button" data-device-expand="" aria-expanded={isOpen()} aria-label={props.name} onClick={() => isOpen.set(true)} />
        <span data-device-name="">{props.name}</span>
        <span data-device-status="">{props.status}</span>
        <button type="button" data-device-close="" onClick={() => isOpen.set(false)}>
          Close
        </button>
        <div data-device-panel="">Details</div>
      </div>
    </div>
  );
}
```

## Parts

| Attribute                                                   | What it is                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `data-device-group`                                         | `position: relative`. An open tile lies over it. Without a group a tile does not open       |
| `data-device-tile`                                          | Keeps its place in the group. `data-open` makes it `position: static`                       |
| `data-device-face`                                          | The tile. `position: absolute; inset: 0` in both states, `top: var(--device-tile-top)` open |
| `data-device-icon`, `data-device-name`, `data-device-power` | Slide to their places. `data-device-icon-face` in the icon hops when the work is done       |
| `data-device-extra`                                         | Any number of your own pieces. They slide along                                             |
| `data-device-status`                                        | Slides and grows. Font size and line height have to change by the same factor               |
| `data-device-level`                                         | A fill as high as the face                                                                  |
| `data-device-panel`                                         | The details. Hidden unless `data-open` or `data-closing`                                    |
| `data-device-expand`, `data-device-close`                   | The buttons. The focus goes from one to the other                                           |

Only the face has to be there. The others may be missing or come later.

`--device-tile-seen` on the details is their opacity when somebody turns the tile round: start your fade from it. `data-opened` is there once a tile was opened by hand: let the details move in only then, not in the first picture. Set `isFinished` and the icon hops once.
