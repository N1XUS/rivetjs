---
title: Morph button
description: "A button that becomes its own progress, then a tick, then a card, and a loader whose line draws the check."
template: guide
status: experimental
related: [foundations/scenes, foundations/text-transition, foundations/gestures]
---

You write how each status looks at rest, in CSS. `attachMorphButton` moves between them: it reads what is on screen, sets the status, reads the new rest and hands the way between the two to the browser. So the server can print any status complete, and sizes come from your words, whatever the language.

## Import and example

```tsx check
import { attachMorphButton, LOADER_REST } from "@rivetjs/cdk/morph-button";
import type { MorphButtonController } from "@rivetjs/cdk/morph-button";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function Save(props: { save: () => Promise<unknown> }) {
  const root = ref<HTMLDivElement>();
  let morph: MorphButtonController | undefined;
  clientEffect(
    () => {
      const element = root();
      if (!element) return;
      morph = attachMorphButton(element, { align: "start" });
      onCleanup(() => morph?.destroy());
    },
    { when: "interaction" },
  );
  const press = () => {
    if (morph?.status === "pending") return;
    morph?.go("pending");
    props.save().then(
      () => morph?.go("done"),
      () => morph?.go("failed"),
    );
  };
  return (
    <div ref={root} class="save" data-morph-button="" data-status="idle" data-look="word">
      <div class="save__place" data-morph-place="">
        <div class="save__shape" data-morph-shape="">
          <span class="save__size" data-morph-size="pending">
            Saving
          </span>
          <span class="save__size" data-morph-size="failed">
            Try again
          </span>
          <span class="save__size" data-morph-size="done">
            Saved
          </span>
          <div data-morph-words="" aria-hidden="true">
            <span class="save__word" data-morph-word="" />
          </div>
          <svg class="save__loader" data-morph-loader="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path {...LOADER_REST} />
          </svg>
          <div data-morph-card="" hidden />
        </div>
      </div>
      <button type="button" class="save__button" data-morph-press="" onClick={press}>
        <span data-morph-label="">Save</span>
      </button>
    </div>
  );
}
```

```css
.save {
  position: relative;
  display: inline-block;
}
.save__place {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template: 100% / 100%;
  align-items: center;
}
.save__shape {
  position: relative;
  width: max-content;
  height: 48px;
  border-radius: 24px;
  overflow: clip;
  translate: var(--morph-button-shift, 0px) 0;
}
.save[data-status="idle"] .save__shape {
  width: 100%;
}
.save__loader[data-loader-line="spin"] {
  animation: turn 720ms linear infinite;
}
@keyframes turn {
  to {
    rotate: -360deg;
  }
}
```

## Statuses

`"idle"`, `"pending"`, `"failed"`, `"done"`, `"card"`, in any order and at any moment. A change that comes half way goes on from the place and the speed everything has.

There are two looks, `data-look` on the root:

- `"bar"`: a photo, a bar, a percentage. It closes to a circle, a disc covers it and the check is drawn on it.
- `"word"`: the word changes, and the line of the loader runs off its circle and stops as the check.

## Options

They are read when they are needed, so a getter keeps them live.

| Option           | Behavior                                                                                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `align`          | The edge that stays: `"start"`, `"center"`, `"end"`. The same as in your CSS.                                                                                                |
| `side`           | Where a taller shape goes: `"top"`, `"center"`, `"bottom"`. The same as in your CSS.                                                                                         |
| `errorSide`      | `"bottom"` or `"end"`. Beside the button only while there is room; the root gets `data-error-side`.                                                                          |
| `textAnimation`  | How words change: a preset or a recipe of [Text transition](/foundations/text-transition/). By default letters hand over to letters, and three equal ones at the start stay. |
| `onStatusChange` | The card was pulled back, or Escape was pressed. Call `go("idle")`, now or later, or return `false` and it stays. Without this option the button comes back by itself.       |

`format(percent)` writes the percentage, for example with `Intl.NumberFormat`. By default it is `64%`.

## Controller

| Member            | Behavior                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `status`          | Where it is, or where it is going.                                                                                          |
| `isMoving`        | A change is on its way. The root has `data-moving` then.                                                                    |
| `go(status)`      | Changes the status. Returns the milliseconds until the answer can be seen, to time what comes after it.                     |
| `progress(value)` | `0` to `100`, or `undefined` when nobody knows. Rolls the digits and writes `--morph-button-progress` (0 to 1) on the fill. |
| `press(event)`    | Hands over a `pointerdown` that came before the code.                                                                       |
| `key(event)`      | Hands over a `keydown`: Escape closes the card.                                                                             |
| `destroy()`       | Ends the motion and removes listeners.                                                                                      |

## Parts

Every part is `data-morph-<name>`. Those in **bold** have to be there.

- **`press`**: the button, in the flow. It keeps the room of the whole in every status and is never taken out, so it does not lose the focus. **`label`**: its word. With elements in it, such as a bold price, it fades as one piece instead of letter by letter.
- **`place`**: lies over the root and aligns the shape. **`shape`**: the one shape, with colour and `overflow: clip`.
- **`size="pending"`**, **`size="failed"`**, **`size="done"`**: the words, invisible. They give the shape its width, and the module reads them.
- **`words`** with one **`word`**: what is drawn. Its place and font size per status are yours.
- **`card`**: any content. With `data-morph-item` parts in it, these arrive one after the other, without them its children do. An empty place for the photo is `data-morph-room`.
- The bar has `data-unknown` while nobody knows how much is done. Let a piece of it travel then, with a CSS animation on `fill` under `[data-status="pending"]`; when the answer or a number comes, the module takes it on from where it is.
- An icon of your own when it is done: mark no `data-morph-check` in the disc and it is shown as it is. Without a bar, set `data-morph-loader="wait"`, so the loader only fades, and put the icon in `done`.
- `photo`, `disc` (with an svg `data-morph-check` in it, which is drawn), `bar` with `fill`, `amount`, `retry`, `icon`, `loader`, `done`, `error`: optional.
- A morph button in the card of another one keeps its own parts. Write your CSS with child combinators, so the outer one does not reach them.

The module writes `--morph-button-shift` on the root, the way the shape has to go to stay on the screen. Use it as `translate`. Give the shape `touch-action: pan-x` while the card is open: up and down pulls it back into the button.

## Loader line

`attachLoaderLine(svg)` is the loader on its own. The line has one length on one track: round the circle, along a small arc that touches both the circle and the short side of the check, down that side, up the long one. The check is lucide's.

| Member         | Behavior                                                                                                        |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| `spin(delay?)` | Grows out of a point and goes round, counter-clockwise. The CSS above turns it; no script runs.                 |
| `land()`       | Goes on from the angle it has, leaves the circle, brakes evenly and stops as the check. Returns when it leaves. |
| `leave()`      | The end catches up with the head.                                                                               |
| `rest(check)`  | The check, or nothing, at once.                                                                                 |

`LOADER_REST` are the attributes of a waiting path for the server, `LOADER_CHECK` is the path of the check.

## Accessibility

- Name the button after the status: `aria-label` with the word that is shown, `aria-disabled` while it waits, `aria-describedby` with the reason of a failure. Say each status once in a `role="status"` element.
- When the card opens and the focus was on the button, its first control gets it; on the way back the button does. Focus elsewhere is left alone.
- With reduced motion only the colours take time.

## Styled component

[MorphButton](https://ui.rivetjs.severyn.pro/components/morph-button/) in Rivet UI is built on this module.
