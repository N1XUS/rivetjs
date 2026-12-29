---
title: Ruler slider
description: "A ruler that glides after a flick, stops on a mark and turns the digits of a number."
template: guide
status: experimental
related: [foundations/gestures, foundations/text-transition, foundations/scrub-chart]
---

`attachRulerSlider` moves a ruler of your own markup under a needle. For a styled one, use [`RulerSlider`](https://ui.rivetjs.severyn.pro/components/ruler-slider/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute.

```html
<div data-ruler-slider class="ruler">
  <div data-ruler-value class="value"><span data-ruler-number class="number">50</span> kg</div>
  <div data-ruler-scale class="scale">
    <div data-ruler-tape data-base="50" class="tape">
      <div data-ruler-minor data-from="10" data-to="90" class="marks" style="--from: -40; --marks: 80"></div>
      <div data-ruler-major data-from="10" data-to="90" class="marks major" style="--from: -40; --marks: 80"></div>
      <span data-ruler-label class="label" style="--at: 0">50</span>
    </div>
    <div class="needle"></div>
  </div>
  <input type="range" data-ruler-input min="0" max="100" step="1" value="50" aria-label="Weight" />
</div>
```

Everything on the tape is placed in marks from `data-base`, the mark under the needle. CSS makes pixels of it, so the distance between two marks is a matter of style:

```css
.ruler {
  --gap: 20px;
}
.scale {
  position: relative;
  height: 80px;
  overflow: hidden;
  /* Up and down still scrolls the page. */
  touch-action: pan-y;
}
.tape {
  position: absolute;
  inset-inline-start: 50%;
  width: 0;
}
.marks {
  /* The controller reads the distance from the width of the strip without this line. */
  --ruler-line: 2px;
  position: absolute;
  height: 24px;
  inset-inline-start: calc(var(--from) * var(--gap) - 1px);
  width: calc(var(--marks) * var(--gap) + 2px);
  background: linear-gradient(90deg, gray 2px, transparent 2px) 0 0 / var(--gap) 100% repeat-x;
}
.major {
  height: 40px;
  background-size: calc(var(--gap) * 5) 100%;
}
.label {
  position: absolute;
  top: 48px;
  width: 0;
  display: flex;
  justify-content: center;
  inset-inline-start: calc(var(--at) * var(--gap));
}
.marks[hidden],
.label[hidden] {
  display: none;
}
.value {
  display: flex;
  justify-content: center;
  font-variant-numeric: tabular-nums;
}
.number {
  position: relative;
  display: inline-block;
}
```

Marks are gradients, and only the part of the ruler that can be seen or passed is on the tape. A ruler with a hundred thousand marks costs as much as one with a hundred.

The number may stand anywhere in the root, and may come later or be replaced. Marks of your own go on the tape at `calc((var(--at) - var(--base, 50)) * var(--gap))`: `--at` counts from the first mark of the ruler, `--base` is on the tape as soon as it has another base than its first, here 50.

## Attach

```tsx check
import { attachRulerSlider, type RulerSliderController } from "@rivetjs/cdk/ruler-slider";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Ruler(props: { children: Content; onSave: (value: number) => void }) {
  const root = ref<HTMLDivElement>();
  let ruler: RulerSliderController | undefined;
  const attach = () => (ruler ??= attachRulerSlider(root()!, { min: 0, max: 100, step: 1, formatValue: String, onChangeEnd: (value) => props.onSave(value) }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => ruler?.destroy());
  return (
    <div ref={root} data-ruler-slider="" onPointerDown={(event) => attach().press(event)} onInput={(event) => attach().input(event)}>
      {props.children}
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Marks on the server

`rulerSpan(first, last, every, { min, max, step })` says which marks, long marks and labels belong between two places, and `rulerValue(index, range)` which value a mark has. Use them to write the markup above for any value.

## Options

| Option               | Default       | Behavior                                          |
| -------------------- | ------------- | ------------------------------------------------- |
| `min`, `max`, `step` | -             | The ruler. After a change call `refresh()`.       |
| `labelEvery`         | `5`           | Every how many marks one is long and has a label. |
| `formatValue(value)` | -             | The text of the number.                           |
| `formatLabel(value)` | `formatValue` | The labels.                                       |
| `valueText(value)`   | `formatValue` | The `aria-valuetext` of the range input.          |
| `onChange(value)`    | -             | With every mark that passes the needle.           |
| `onChangeEnd(value)` | -             | The ruler has stopped.                            |
| `isDisabled`         | `false`       | The ruler does not move.                          |
| `isSilent`           | `false`       | No ticks in the hand.                             |

## Controller

| Member                         | Behavior                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| `value`                        | The value under the needle.                                                          |
| `show(value)`                  | Moves the ruler without a report. Ignored while a finger, a glide or a key moves it. |
| `refresh()`                    | The range or a format changed.                                                       |
| `press(event)`, `input(event)` | For the handlers above.                                                              |
| `destroy()`                    | Removes listeners and styles.                                                        |

`data-active` is on the root while the ruler moves. Put `will-change` on the tape then.

## The number

Between two marks each digit that differs is as far on as the finger is. It stands still near a mark, so the number can be read while the ruler moves slowly. [`rollNumber`](/foundations/text-transition/) is the one to use everywhere else: it turns to a new number in its own time and cannot be held by a finger.

## Accessibility

- The range input is the slider: role, keys, form value and screen reader gestures come from the browser. Give it a name.
- With reduced motion the ruler follows the finger and jumps to the mark.
