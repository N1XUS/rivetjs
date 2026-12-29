---
title: MorphButton
description: "A button that becomes its own progress, then a tick, then a card, and says why when it fails."
template: reference
status: experimental
related: [components/button, components/morph, components/text-swap]
---

Use it for one action that takes a moment and ends in something worth showing: an upload, a payment, an item in the cart. The page around it never moves: the button keeps its room and everything else is laid over it.

Take `MorphButton` when a press starts work and the button tells how it goes; take [Morph](/components/morph/) when a press opens a panel. For the behavior in your own markup, use [`attachMorphButton`](site:cdk/foundations/morph-button/).

## Usage

```tsx
import { MorphButton } from "@rivetjs/ui/morph-button";
```

::example{id=morph-button-basic}

Return a promise from `onPress` and the button does the rest: progress until it settles, then the tick, then the card. Without a `card` it comes back as a button.

## Anatomy

```tsx
import { MorphButton } from "@rivetjs/ui/morph-button";

const send = async () => {
  const answer = await fetch("/api/send", { method: "POST" });
  if (!answer.ok) throw new Error(answer.statusText);
};

export default () => (
  <MorphButton
    labels={{ pending: "Sending", done: "Sent" }}
    error="No connection. Your photo is still here."
    onPress={send}
    card={() => (
      <>
        <MorphButton.Item>Sent to Maya</MorphButton.Item>
        <MorphButton.Item>
          <MorphButton.Close>Undo</MorphButton.Close>
        </MorphButton.Item>
      </>
    )}
  >
    Send
  </MorphButton>
);
```

What you give decides how it looks:

| Given                      | During the work                            | At the end                                 |
| -------------------------- | ------------------------------------------ | ------------------------------------------ |
| `thumbnail` and `progress` | Photo, word, percentage, bar               | Closes to a circle with the tick           |
| `thumbnail`                | The same without a number; the bar travels | The same                                   |
| `progress`                 | Word, percentage, bar                      | The same                                   |
| Neither                    | The word changes, a loader turns           | The line of the loader runs into the check |

An `icon` stands before the word at rest. Without a photo or a progress the loader takes its place, so the word stays where it is.

## Examples

### States

::example{id=morph-button-states}

`defaultStatus` is the first one. The server prints any of them complete.

### Failure

::example{id=morph-button-save}

When the promise is rejected, the button turns red, says `labels.failed`, and shows `error` under it, or beside it with `errorSide="end"`. The next press calls `onPress` again. `error` can be a function of what the promise was rejected with. `fetch` does not fail on a status like 500, so throw for it.

### Controlled

::example{id=morph-button-controlled}

Set `status` when the state lives somewhere else. A Signal is written as well. With a plain value, `onStatusChange` is called when the button wants another status: pressed, answered, closed.

### Progress in Words

::example{id=morph-button-progress}

`formatProgress` turns `0` to `100` into your text. The button keeps room for the text of `100`.

### In a Form

::example{id=morph-button-form}

`buttonProps` go to the button itself: `type`, `form`, `aria-label`, `ref`, `class`. The form checks its fields before anything happens, and a second press during the work does not send it again.

### Custom Label and Icons

::example{id=morph-button-custom-label}

Plain text changes letter by letter. A label with elements in it goes and comes as one piece. `renderError` draws something else in the place of `error`, whose words are still read out. `retryIcon={null}` and `doneIcon={null}` leave the icon out.

### Custom Card

::example{id=morph-button-custom-card}

`useMorphButton()` gives any component inside of the button its status and the ways to press and close it. `card` and `renderError` get the same object.

### Other Languages

::example{id=morph-button-words}

Every size comes from the text. Words that begin alike (Save, Saving) change only at the end. Words that do not (Save, Loading) hand over letter by letter.

`textAnimation={sharedLetters}`, imported from `@rivetjs/cdk/text-transition`, lets equal letters travel to their new places instead. The presets of [TextSwap](/components/text-swap/) and your own recipe work too.

### Adding to the Cart

::example{id=morph-button-cart}

Each `MorphButton.Item` in the card arrives on its own, from behind the photo; without items its children do. What does not fit beside the words gets its own row. `side` says where the card has room and `align` which edge of the button stays; the card never leaves the screen.

## Customization

### Tailwind CSS

::example{id=morph-button-custom-styles}

### Global CSS

```css
@layer components {
  .morph-button {
    --morph-button-height: 2.5rem;
    --morph-button-padding: 1rem;
    --morph-button-background: var(--color-violet-700);
  }

  .morph-button__error {
    font-weight: 500;
  }
}
```

The button sets these variables on itself, so a value on a parent does not reach it.

## Decisions

- The page around it never moves. The reason of a failure and the card lie over it, so leave room for them.
- People close the card with `MorphButton.Close`, with Escape, or by pulling it up or down.
- The card stays until they do. Do not take it away on a timer when it holds an Undo.
- Only the last press counts: `close()` during the work brings the button back, and the answer to that press is ignored.
- With a photo or a progress the shape is 56 px high during the work, whatever `--morph-button-height` says.
- Whether there is a `thumbnail`, a `progress` or an icon is read once: start with `progress={0}` when a number will come.

## Styling Reference

### CSS Classes

- `.morph-button` - The room of the button, the same in every status. Set alignment here: `--align-start`, `--align-center`, `--align-end`, `--side-top`, `--side-center`, `--side-bottom`.
- `.morph-button__idle` - The button, with `__icon` and `__label`.
- `.morph-button__shape` - The one shape, with the colour of the status.
- `.morph-button__word`, `__retry`, `__thumbnail`, `__bar` with `__fill`, `__amount`, `__disc`, `__loader`, `__done` - What lies in it.
- `.morph-button__card` - Around your card, with `__item`.
- `.morph-button__error` - The reason of a failure.

### CSS Variables

- `--morph-button-background`, `--morph-button-foreground` - Colours of the button.
- `--morph-button-height`, `--morph-button-padding` - `3rem` and `1.5rem`. Words, icons and loader follow from them.
- `--morph-button-corner` - Corners of the button, `1.75rem`.
- `--morph-button-radius` - Corners of the card, `1.5rem`.

### Data Attributes

- `[data-status="idle" | "pending" | "failed" | "done" | "card"]` on the root.
- `[data-look="bar" | "word"]` on the root.
- `[data-retry="own" | "none"]`, `[data-done="own" | "none"]` on the root - Your icons, or none.
- `[data-moving]` on the root - A change is on its way.
- `[data-slot]`: `morph-button`, `morph-button-idle`, `morph-button-shape`, `morph-button-thumbnail`, `morph-button-error`, `morph-button-card`, `morph-button-item`.

## API Reference

See the [full module API](/api/rivetjs/ui/morph-button/) for every named export and prop type.

### MorphButton

| Prop             | Type                                                       | Default       | Description                                                               |
| ---------------- | ---------------------------------------------------------- | ------------- | ------------------------------------------------------------------------- |
| `children`       | `Content`                                                  | -             | The word on the button                                                    |
| `icon`           | `Content`                                                  | -             | Before the word                                                           |
| `thumbnail`      | `string \| Content`                                        | -             | A picture for the progress and the card: its address, or your own element |
| `card`           | `(button: MorphButtonState) => Content`                    | -             | Renders what the button turns into. Without it, the button comes back     |
| `onPress`        | `() => unknown`                                            | -             | Return a promise and the button follows it                                |
| `status`         | `MorphButtonStatus \| Signal \| (() => MorphButtonStatus)` | -             | `"idle"`, `"pending"`, `"failed"`, `"done"` or `"card"` (controlled)      |
| `defaultStatus`  | `MorphButtonStatus`                                        | `"idle"`      | The first one (uncontrolled)                                              |
| `onStatusChange` | `(status: MorphButtonStatus) => void`                      | -             | It wants to show something else                                           |
| `progress`       | `number`                                                   | -             | `0` to `100`                                                              |
| `formatProgress` | `(percent: number) => string`                              | `"42%"`       | The number as text                                                        |
| `labels`         | `Partial<MorphButtonLabels>`                               | in English    | Every word but the one on the button, see below                           |
| `error`          | `string \| ((error: unknown) => string)`                   | -             | Why it failed                                                             |
| `renderError`    | `(button: MorphButtonState) => Content`                    | -             | Drawn in the place of that text                                           |
| `errorSide`      | `"bottom" \| "end"`                                        | `"bottom"`    | Where that text goes. Under the button when there is no room beside it    |
| `retryIcon`      | `Content \| null`                                          | an arrow back | Before the word after a failure                                           |
| `doneIcon`       | `Content \| null`                                          | a check       | The answer                                                                |
| `buttonProps`    | props of a button                                          | -             | For the button itself: `type`, `form`, `aria-label`, `ref`, `class`       |
| `textAnimation`  | `TextAnimationName \| TextAnimation`                       | -             | How words change                                                          |
| `align`          | `"start" \| "center" \| "end"`                             | `"center"`    | The edge that stays                                                       |
| `side`           | `"top" \| "center" \| "bottom"`                            | `"center"`    | Where a card has room                                                     |
| `isDisabled`     | `boolean`                                                  | `false`       | The button cannot be pressed                                              |

The other props go to the element around the button, `ref` included.

### MorphButton.Item

A part of the card that arrives on its own. Takes the props of a `div`.

### MorphButton.Close

A [Button](/components/button/) in the card that brings the first button back. It takes the props of a Button.

### useMorphButton

For any component inside of `MorphButton`.

| Member       | Type                  | Description                                                                                  |
| ------------ | --------------------- | -------------------------------------------------------------------------------------------- |
| `status()`   | `MorphButtonStatus`   | What it shows                                                                                |
| `progress()` | `number \| undefined` | What `progress` says                                                                         |
| `error()`    | `string`              | The words for the last failure, or an empty string                                           |
| `press()`    | -                     | As a press on the button, also from the card. Nothing while it waits or while it is disabled |
| `close()`    | -                     | Brings the button back, also while it waits                                                  |

### labels

| Label     | Default           | Used for                                                             |
| --------- | ----------------- | -------------------------------------------------------------------- |
| `pending` | `"Working"`       | Shown and read out during the work                                   |
| `done`    | `"Done"`          | Read out with the tick; shown without a photo and without a progress |
| `failed`  | `"Try again"`     | On the button after a failure                                        |
| `card`    | the one of `done` | Read out when the card opens, and its name                           |

## Accessibility

- It is one real button. It keeps the focus and carries the name of what it shows.
- Progress, failure, tick and card are read out politely, each once. The bar is a `progressbar` with its value.
- Focus goes to the first control of the card and back to the button.
- A second press during the work does nothing. Only the last press counts.
- With reduced motion only colours and words change.

## Related Components

- [TextSwap](/components/text-swap/): The change of words on its own.
- [Morph](/components/morph/): A pill that opens a panel.
- [LivePill](/components/live-pill/): Scenes of your own.
- [AnimatedNumber](/components/animated-number/): A price in the card. Give it a small `delay`, so it follows the count that changed it.
- [Toast](/components/toast/): When people have left the page before the work is done.
- [Button](/components/button/): `isPending`, calmer for work that takes less than half a second.
