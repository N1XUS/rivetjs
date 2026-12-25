---
title: Camera tile
description: "The last day of a camera under a finger, stops at its events, a lid, and a button that is held to talk."
template: guide
status: experimental
related: [foundations/day-axis, foundations/device, foundations/gestures]
---

`attachCameraTile` moves a needle, not a video. It says which moment is wanted; you show the picture. For a finished one, use [`CameraTile`](https://ui.rivetjs.severyn.pro/components/camera-tile/) from `@rivetjs/ui`.

```tsx check
import { attachCameraTile, cameraMarks, cameraMotion, type CameraEvent, type CameraTileController } from "@rivetjs/cdk/camera-tile";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";

const DAY = 86_400_000;

export function Camera(props: { now: number; events: readonly CameraEvent[]; pictureAt: (at: number | null) => string }) {
  const root = ref<HTMLDivElement>();
  const at = signal<number | null>(null);
  const marks = cameraMarks(cameraMotion(undefined, props.events, props.now - DAY, props.now));
  let camera: CameraTileController | undefined;
  const attach = () =>
    untrack(
      () =>
        (camera ??= attachCameraTile(root()!, {
          now: props.now,
          span: DAY,
          events: props.events,
          marks: marks.map(({ height }) => height),
          words: (moment, event) => ({ tag: new Date(moment).toISOString().slice(11, 16), text: event?.text ?? "" }),
          rest: () => ({ tag: "Live", text: "Live" }),
          onSeek: (next) => at.set(next),
        })),
    );
  onCleanup(() => camera?.destroy());
  return (
    <div ref={root} data-camera-tile="" onKeyDown={(event) => attach().key(event)} onPointerDown={(event) => attach().press(event)}>
      <div data-camera-view="">
        <div data-camera-picture="">
          <img alt="" src={props.pictureAt(at())} />
          <span data-camera-frame="" />
        </div>
        <div data-camera-cover-hides="">
          <span data-camera-tag="">Live</span>
          <span data-camera-caption="" />
        </div>
        <div data-camera-lid="" style={{ visibility: "hidden" }} />
      </div>
      <div data-camera-track="">
        <span data-camera-marks="">
          {marks.map(({ height }) => (
            <i style={{ height: `${height}px` }} />
          ))}
        </span>
        <span style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
          <span data-camera-needle="" />
        </span>
        <input type="range" min={0} max={96} value={96} aria-label="Look back" onInput={() => attach().input()} />
      </div>
    </div>
  );
}
```

## Parts

| Attribute                                 | What it is                                                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `data-camera-tile`                        | Gets `data-away` while an earlier moment is seen, `data-held` under a finger                                   |
| `data-camera-view`                        | What is dragged, and what cuts the picture. `overflow: hidden`, `touch-action: pan-y`                          |
| `data-camera-picture`                     | Leans in to an event, `transform-origin: 0 0`. Hidden and `inert` when covered                                 |
| `data-camera-frame`                       | Stands around `box` of the event                                                                               |
| `data-camera-cover-hides`                 | Everything else that tells about the picture                                                                   |
| `data-camera-tag`, `data-camera-caption`  | The time, and what happened. The caption has `data-shown`                                                      |
| `data-camera-lid`                         | Grows out of `data-camera-cover`                                                                               |
| `data-camera-track`                       | The day. It runs from left to right in every language: `direction: ltr`                                        |
| `data-camera-marks`, `data-camera-needle` | One element per mark. The needle is as wide as the track, in an element that cuts it. Draw it at its left edge |
| `data-camera-talk`, `data-camera-bars`    | The button to hold, and bars for the voice                                                                     |

## Options that change

`now`, `events`, `at`, `isCovered`, `isLidDown` and `isIdle` are read when you call `refresh()`: write them as getters. `isLidDown` moves the lid, `isCovered` hides the picture once the lid is down. Uncovered, the picture is there again before the lid leaves.

`onSeek` runs on every frame that changes the moment, `onSeekEnd` once it rests. `level` is read about 16 times a second while somebody talks.

## Marks

`cameraMotion(motion, events, from, to)` gives 72 numbers from 0 to 1: your own movement data, or a hill at every event. `cameraMarks` makes heights in pixels of them. Both are plain functions, so the server draws the same track.
