---
title: Scenes
description: "Named scenes of shapes and contents that spring from any one to any other, also under a finger."
template: guide
status: experimental
related: [foundations/gestures, foundations/swipe-back, foundations/audio-player]
---

`attachScenes` moves your own markup between named layouts. For a styled pill, use [`LivePill`](https://ui.rivetjs.severyn.pro/components/live-pill/) from `@rivetjs/ui`; for a button that shows its progress, [Morph button](/foundations/morph-button/).

## Markup

Every scene is laid out by you as it looks at rest. All but the current ones have `hidden`.

```html
<div data-scenes data-scene="small" class="stage">
  <div data-scenes-shapes class="shapes" aria-hidden="true"></div>
  <div data-scene-part data-scene-pull="small open" class="part">
    <div data-scenes-clip>
      <div data-scenes-clip>
        <div data-scene-name="small" data-scene-label="Playing Low Sun" class="scene">
          <img data-scene-item="cover" src="/cover.jpg" alt="" />
        </div>
        <div data-scene-name="open" data-scene-label="Playing Low Sun by Field Notes" class="scene open" hidden>
          <img data-scene-item="cover" src="/cover.jpg" alt="" />
          <button data-scene-item="main" data-scene-box class="button">
            <span data-scene-surface class="surface"></span>
            <span data-scene-item="label">Pause</span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <span data-scenes-status role="status"></span>
</div>
```

```css
.stage {
  position: relative;
  isolation: isolate;
  display: flex;
  justify-content: center;
}
.shapes {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.part {
  position: relative;
  /* With data-scene-pull: the page stays still on the first pull. */
  touch-action: pan-x;
}
/* One opaque colour: the moving shape is drawn from it. */
.scene {
  position: relative;
  width: max-content;
  border-radius: 28px;
  background: black;
  color: white;
}
.scene[hidden] {
  display: none;
}
.button {
  position: relative;
  isolation: isolate;
}
.surface {
  position: absolute;
  inset: 0;
  z-index: -1;
}
```

| Attribute          | Behavior                                                                                                             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `data-scene-part`  | One shape. Two of them split and join like drops: a part without a scene for the current name goes into the other.   |
| `data-scene-name`  | Name of a scene, or several separated by spaces when the part looks the same in them.                                |
| `data-scene-item`  | The same name in two scenes is one thing. It travels, and turns into what the other scene shows.                     |
| `data-scene-box`   | An item with a background that changes its width, radius and colour. Needs a `data-scene-surface` and its own items. |
| `data-scene-press` | A button over a whole scene. It gets the focus when nothing else can.                                                |
| `data-scene-pull`  | Two scenes a finger can pull between, up and down.                                                                   |
| `data-scene-label` | Written into `data-scenes-status` when the scene comes in, and when it changes while the scene is on show.           |

## Attach

```tsx check
import { attachScenes, type ScenesController } from "@rivetjs/cdk/scenes";
import { onCleanup } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Stage(props: { scene: Signal<string>; first: string; children?: Content }) {
  const root = ref<HTMLDivElement>();
  let scenes: ScenesController | undefined;
  const attach = () => (scenes ??= attachScenes(root()!, { onSceneChange: (scene) => props.scene.set(scene) }));
  clientEffect(() => attach().go(props.scene()), { when: "interaction" });
  onCleanup(() => scenes?.destroy());
  return (
    <div ref={root} data-scenes="" data-scene={props.first} onPointerDown={(event) => attach().press(event)}>
      <div data-scenes-shapes="" aria-hidden="true" />
      {props.children}
    </div>
  );
}
```

Scenes, parts and items may come and go later, there is nothing to attach again. When `go` names a scene that is not in the page yet, it comes in as soon as it arrives. Render a scene that comes later with `hidden`.

The handler makes the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                       | Default | Behavior                                                                                         |
| ---------------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `onSceneChange(scene)`       | -       | A finger pulled to another scene. Return `false` to refuse: it goes back.                        |
| `onProgress(progress, part)` | -       | Called during a pull and until it rests, `0` to `1`. Also writes `--scene-progress` on the part. |
| `onRest(scene)`              | -       | A change has ended.                                                                              |
| `isDisabled`                 | `false` | No pulling.                                                                                      |
| `isSilent`                   | `false` | No vibration when a pull changes the scene.                                                      |

## Controller

| Member         | Behavior                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `scene`        | The current scene, or the one it is going to.                                                              |
| `isMoving`     | Between two scenes, or under a finger.                                                                     |
| `go(scene)`    | Goes there from what is on the screen now, with the speed it has. Waits for a scene that is not there yet. |
| `press(event)` | For the handler above.                                                                                     |
| `destroy()`    | Ends the change at once and removes listeners and styles.                                                  |

## How it moves

- A change measures the new layout once and computes a spring for every width, height, radius, place, size and opacity. Then the browser plays it as `transform` and `opacity`, so a busy page does not stop it.
- Shapes open loose and close tight. Each property has a spring of its own.
- Text and round corners are not stretched: the shape is drawn from discs and bands, and what is inside is cut off at its edges.
- Content that changes its size in a scene on show makes the shape spring too, from where it was, also in the middle of a page. When it changes again on the way, the shape goes on from what is on the screen. Words are never scaled for that.
- A text that animates its own width has to stop that inside a scene, or the shape would chase it. For [`swapText` and `rollNumber`](/foundations/text-transition/): `.scene :has(> [data-text-stage]) { width: auto !important; }`.
- At rest nothing is left on your elements. `data-moving` is on the root in between.

A change of colour is the exception: it repaints for a third of a second. A drop that splits off uses a filter and repaints as well, so split small shapes.

## Accessibility

- Scenes that do not show are `hidden`, and `inert` while they leave.
- Focus on something that leaves moves to the item with the same name, then to the press area, then to the scene.
- Say what a scene means in `data-scene-label`.
- With reduced motion scenes change at once.
