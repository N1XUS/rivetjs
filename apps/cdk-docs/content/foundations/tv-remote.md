---
title: TV remote
description: "A pad for swipes with their speed, a volume bar, and rows of pictures whose focus follows the finger."
template: guide
status: experimental
related: [foundations/gestures, foundations/device, foundations/focus]
---

Three parts that do not know each other: a pad, a volume bar and shelves of pictures. For a finished remote, use [`TvRemote`](https://ui.rivetjs.severyn.pro/components/tv-remote/) from `@rivetjs/ui`.

```tsx check
import { attachTvPad, type TvDirection, type TvPadController } from "@rivetjs/cdk/tv-remote";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";

export function Pad(props: { send: (key: TvDirection | "ok" | "back", times: number) => void }) {
  const root = ref<HTMLDivElement>();
  let pad: TvPadController | undefined;
  const attach = () =>
    (pad ??= attachTvPad(root()!, {
      onMove: (direction, steps) => props.send(direction, steps),
      onSelect: () => props.send("ok", 1),
      onBack: () => props.send("back", 1),
    }));
  onCleanup(() => pad?.destroy());
  return (
    <div
      ref={root}
      role="group"
      aria-label="Touch pad"
      tabIndex={0}
      data-tv-pad=""
      style={{ touchAction: "none" }}
      onKeyDown={(event) => attach().key(event)}
      onPointerDown={(event) => attach().press(event)}
    >
      <span data-tv-knob="">
        <i data-tv-knob-face="" />
      </span>
    </div>
  );
}
```

## The pad

One step for every 54 px across and 46 px down. Letting go faster than 420 px a second is a step of its own, up to three across. `onLean` says how far the finger is on its way to the next step, from -1 to 1. Buttons inside the pad stay buttons. `data-tv-knob` follows the finger a little and `data-tv-knob-face` inside it gives way; both may be left out.

## The volume

`attachTvVolume(root, { volume, onChange })` moves `data-tv-level` by a transform: a finger moves the level from where it is, a tap on the upper or lower half is one step of 5. An `<input type="range" data-tv-input>` from 0 to 100 inside is for keys. Call `refresh()` when `volume` changed elsewhere. `tvLevelPlace(volume)` is the same transform for the server.

## The shelves

`attachTvShelves(root, { place, isOpen })` slides `data-tv-row` until the focused `data-tv-item` is in the middle, and lets `data-tv-full` grow out of its place and back.

- `next(direction, steps)` says where a step leads. Up and down go to the picture that is seen there, not to the one with the same number. Left is left also where rows are read from the right.
- `lean(x, y)` writes `--tv-lean-x` and `--tv-lean-y` on the focused picture, and `data-leaning`.
- `refresh()` after `place`, `isOpen` or the pictures themselves changed: write the first two as getters.
