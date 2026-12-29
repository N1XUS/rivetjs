---
title: Tour
description: "A soft light walks from control to control with a short note beside it."
template: reference
status: experimental
related: [components/popover, components/spotlight, components/modal]
---

Shows somebody around: what is new, or where things are. One light and one note walk over the page, so the eye sees where the next control is instead of looking for it. Keep it to four or five steps and never open it unasked twice. For one hint about one control, use [Popover](/components/popover/). For your own markup, use [`attachTour`](site:cdk/foundations/tour/).

## Usage

```tsx
import { Tour } from "@rivetjs/ui/tour";
```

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

The inside of the note is made of parts. Write them yourself to leave one out, add your own or change the order. This is what stands in it by default:

```tsx
import { Tour, type TourStep } from "@rivetjs/ui/tour";

export default (props: { steps: TourStep[]; isOpen: () => boolean }) => (
  <Tour steps={props.steps} isOpen={props.isOpen}>
    <Tour.Step>
      <Tour.Title />
      <Tour.Text />
    </Tour.Step>
    <Tour.Content />
    <Tour.Actions>
      <Tour.Dots />
      <Tour.Back />
      <Tour.Next />
    </Tour.Actions>
    <Tour.Close />
  </Tour>
);
```

## Examples

### Pictures, Links and Fields

::example{id=tour-media}

`children` of a step stand below its text. Write a function: it runs when the step comes, and gets the tour. `title` and `text` take markup too.

### Steps That Ask

::example{id=tour-task}

The page cannot be used during a tour, so what a step asks for belongs in the note. With `isAdvancingOutside={false}` a press beside it does nothing. `isDisabled` on `Tour.Next` holds the step: the arrow key and a press beside the note wait too. `data-tour-focus` on a field in the first step gives it the focus.

### A Long Page

::example{id=tour-settings}

What is out of sight is scrolled into view while the light is on its way. `onEnd` tells you if somebody saw all of it.

### Controlled Step

::example{id=tour-editor}

Keep `step` in a signal of your own to begin in the middle, or to remember where somebody stopped.

### Other Languages

::example{id=tour-languages}

`labels` has every word that is not in your steps. The note stands at the end of the page, so give it `dir` and `lang` when only a part of the page has them.

## Customization

### Your Own Note

::example{id=tour-custom-note}

`useTour()` works in anything inside of the note. `Tour.Next` has the focus from step to step. Without one the note itself has it.

### Tailwind CSS

::example{id=tour-custom-styles}

### Global CSS

```css
@layer components {
  .tour {
    --tour-dim: #000;
    --tour-strength: 0.5;
  }

  .tour__note {
    @apply w-80 rounded-lg;
  }
}
```

## Decisions

- A step whose target is not on the page, or is hidden, is left out, and the dots count without it.
- While a tour is open the page cannot be used. A press anywhere goes on to the next step.
- The light has the shape of its target: a row, a round button, a card with its corners.
- The light follows its target when the page scrolls or the window changes. The note makes room when a picture in it arrives.
- Words that change turn into the next ones. Markup in `title` or `text` is replaced at once.

## Styling Reference

### CSS Classes

- `.tour` - The layer.
- `.tour__light` - The dark with the hole.
- `.tour__note`, `.tour__title`, `.tour__text`, `.tour__content` - The note.
- `.tour__actions`, `.tour__dots`, `.tour__dot`, `.tour__back`, `.tour__next`, `.tour__close` - Its controls.

### CSS Variables

- `--tour-dim` - Color of what is not lit, without transparency.
- `--tour-strength` - How dark that is, 0 to 1. `0.6`, in dark themes `0.73`.
- `--tour-glow` - What the light adds. Only used in dark themes.

### Data Attributes

- `[data-open]` - On the layer.
- `[data-current]` - On the dot of the step.
- `[data-slot]`: `tour`, `tour-light`, `tour-note`, `tour-title`, `tour-text`, `tour-content`, `tour-actions`, `tour-dots`, `tour-back`, `tour-next`, `tour-close`.

## API Reference

See the [full module API](/api/rivetjs/ui/tour/) for every named export and prop type.

### Tour

| Prop                 | Type                                          | Default   | Description                                                                     |
| -------------------- | --------------------------------------------- | --------- | ------------------------------------------------------------------------------- |
| `steps`              | `TourStep[]`                                  | -         | See below                                                                       |
| `isOpen`             | `boolean \| Signal<boolean> \| () => boolean` | -         | The tour is on. A signal is written too                                         |
| `onOpenChange`       | `(isOpen: boolean) => void`                   | -         | It begins or ends                                                               |
| `step`               | `number \| Signal<number> \| () => number`    | -         | The step, from 0. Without it a tour begins with the first step each time        |
| `onStepChange`       | `(step: number) => void`                      | -         | Another step                                                                    |
| `onEnd`              | `(reason: "done" \| "closed") => void`        | -         | Went through, or left before the end                                            |
| `isAdvancingOutside` | `boolean`                                     | `true`    | A press beside the note goes on                                                 |
| `labels`             | `Partial<TourLabels>`                         | English   | `next`, `back`, `done`, `close`, and `step(step, count)`, said before the title |
| `children`           | `Content \| (tour) => Content`                | the parts | The inside of the note                                                          |

`class`, `style`, `ref` and the other props of a `div` go to the note.

### TourStep

| Prop       | Type                              | Description                                      |
| ---------- | --------------------------------- | ------------------------------------------------ |
| `target`   | `string \| () => Element \| null` | A selector, or a function that finds the element |
| `title`    | `Content \| (tour) => Content`    | Two or three words                               |
| `text`     | `Content \| (tour) => Content`    | One sentence. Optional                           |
| `children` | `Content \| (tour) => Content`    | Below the text. Optional                         |

### Parts

| Part                                   | Props of                      | Description                                      |
| -------------------------------------- | ----------------------------- | ------------------------------------------------ |
| `Tour.Step`                            | `div`                         | Says each step once. Holds title and text        |
| `Tour.Title`, `Tour.Text`              | `h2`, `p`                     | The words of the step, or your `children`        |
| `Tour.Content`                         | `div`                         | `children` of the step, if it has some           |
| `Tour.Actions`                         | `div`                         | The row of dots and buttons                      |
| `Tour.Dots`                            | `span`                        | One for each step                                |
| `Tour.Back`, `Tour.Next`, `Tour.Close` | [Button](/components/button/) | Your `onPress` runs first, then the step changes |

### useTour()

What functions in the note get as `tour` too.

| Member                        | Type       | Description                                              |
| ----------------------------- | ---------- | -------------------------------------------------------- |
| `step()`                      | `TourStep` | The step that is shown                                   |
| `index()`, `count()`          | `number`   | Its place from 0, and how many have a target on the page |
| `isFirst()`, `isLast()`       | `boolean`  | -                                                        |
| `next()`, `back()`, `close()` | `void`     | `next()` on the last step ends the tour                  |

## Accessibility

- The note is a dialog, named by its title. Keep `Tour.Title`, or give `Tour` an `aria-label`. The focus is on Next, stays in the note, and goes back to where it was when the tour ends.
- Arrow keys walk, in the direction the page is read. In a field they move the cursor. Escape ends the tour.
- Each step is said once: its number, title and text.
- With reduced motion light and note are at the next place without walking there, and the page jumps instead of scrolling.

## Related Components

- [Popover](/components/popover/): One note at one control.
- [Spotlight](/components/spotlight/): A light that follows the pointer.
- [Modal](/components/modal/): News that belong to no control.
