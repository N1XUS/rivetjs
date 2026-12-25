---
title: Tour
description: "A soft light walks from control to control with a short note beside it."
template: reference
status: experimental
related: [components/popover, components/spotlight, components/modal]
---

Shows somebody around: what is new, or where things are. One light and one note walk over the page, so the eye sees where the next control is instead of looking for it. Keep it to four or five steps and never open it unasked twice.

## Usage

::example{id=tour-trips}

## Anatomy

```tsx
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Tour } from "@rivetjs/ui/tour";

const STEPS = [
  { target: "#search", title: "Find a trip", text: "By place, by month or by who came along." },
  { target: "#share", title: "Plan together", text: "Send it, and friends can add to it." },
];

export default () => {
  const isOpen = signal(false);
  return (
    <>
      <Button onPress={() => isOpen.set(true)}>Show me around</Button>
      <Tour steps={STEPS} isOpen={isOpen} />
    </>
  );
};
```

## Examples

### A long page

::example{id=tour-settings}

What is out of sight is scrolled into view while the light is on its way. `onEnd` tells you if somebody saw all of it.

### One step for each question

::example{id=tour-editor}

Keep `step` in a signal of your own to begin in the middle, or to remember where somebody stopped.

## Decisions

- A step whose target is not on the page, or is hidden, is left out, and the dots count without it.
- While a tour is open the page cannot be used. A press anywhere goes on to the next step.
- The light follows its target when the page scrolls or the window changes.
- `target` is a selector or a function that returns the element.

## With other components

- [Popover](/components/popover/): For one hint about one control.
- [Modal](/components/modal/): For news that belong to no control.

## Styling Reference

### CSS Classes

- `.tour` - The layer.
- `.tour__light` - The dark with the hole.
- `.tour__note`, `.tour__title`, `.tour__text` - The note.
- `.tour__actions`, `.tour__dots`, `.tour__dot`, `.tour__back`, `.tour__next`, `.tour__close` - Its controls.

### CSS Variables

- `--tour-dim` - What is not lit.
- `--tour-glow` - What the light adds. Only used in dark themes.

### Data Attributes

- `[data-open]` - On the layer.
- `[data-current]` - On the dot of the step.
- `[data-slot]`: `tour`, `tour-note`, `tour-title`, `tour-text`, `tour-back`, `tour-next`, `tour-close`.

## API Reference

See the [full module API](/api/rivetjs/ui/tour/) for every named export and prop type.

### Tour

| Prop           | Type                                          | Default          | Description                                                                 |
| -------------- | --------------------------------------------- | ---------------- | --------------------------------------------------------------------------- |
| `steps`        | `TourStep[]`                                  | -                | `{ target, title, text }` for each step                                     |
| `isOpen`       | `boolean \| Signal<boolean> \| () => boolean` | -                | The tour is on. A signal is written too                                     |
| `onOpenChange` | `(isOpen: boolean) => void`                   | -                | It begins or ends                                                           |
| `step`         | `number \| Signal<number> \| () => number`    | -                | The step, from 0. Without it a tour begins with the first step each time    |
| `onStepChange` | `(step: number) => void`                      | -                | Another step                                                                |
| `onEnd`        | `(reason: "done" \| "closed") => void`        | -                | Went through, or left before the end                                        |
| `nextLabel`    | `string`                                      | `"Next"`         | -                                                                           |
| `backLabel`    | `string`                                      | `"Back"`         | -                                                                           |
| `doneLabel`    | `string`                                      | `"Done"`         | On the last step                                                            |
| `closeLabel`   | `string`                                      | `"End the tour"` | Name of the button with the cross                                           |
| `stepLabel`    | `(step: number, count: number) => string`     | `"Step 2 of 4"`  | Said before the title                                                       |
| `class`        | `string`                                      | -                | Class of the note                                                           |

For your own markup, use [`attachTour`](https://cdk.rivetjs.severyn.pro/foundations/tour/).

## Accessibility

- The note is a dialog. The focus is on Next, stays in the note, and goes back to where it was when the tour ends.
- Arrow keys walk, in the direction the page is read. Escape ends the tour.
- Each step is said once: its number, title and text.
- With reduced motion light and note are at the next place without walking there, and the page jumps instead of scrolling.

## Related Components

- [Popover](/components/popover/): One note at one control.
- [Spotlight](/components/spotlight/): A light that follows the pointer.
- [Modal](/components/modal/): A dialog in the middle.
