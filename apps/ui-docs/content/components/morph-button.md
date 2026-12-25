---
title: MorphButton
description: "A button that becomes its own progress, then a tick, then a card, and says why when it fails."
template: reference
status: experimental
related: [components/button, components/morph, components/text-swap]
---

Use it for one action that takes a moment and ends in something worth showing: an upload, a payment, an item in the cart. The page around it never moves: the button keeps its room and everything else is laid over it.

Take `MorphButton` when a press starts work and the button tells how it goes; take [Morph](/components/morph/) when a press opens a panel.

## Usage

::example{id=morph-button-basic}

## Anatomy

```tsx
import { MorphButton } from "@rivetjs/ui/morph-button";

const send = async () => {
  const answer = await fetch("/api/send", { method: "POST" });
  if (!answer.ok) throw new Error(answer.statusText);
};

export default () => (
  <MorphButton
    pendingLabel="Sending"
    doneLabel="Sent"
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

Return a promise from `onPress` and the button does the rest: progress until it settles, then the tick, then the card. Without a `card` it comes back as a button.

## Two looks

What you give decides.

| Given                      | During the work                            | At the end                                 |
| -------------------------- | ------------------------------------------ | ------------------------------------------ |
| `thumbnail` and `progress` | Photo, word, percentage, bar               | Closes to a circle with the tick           |
| `thumbnail`                | The same without a number; the bar travels | The same                                   |
| `progress`                 | Word, percentage, bar                      | The same                                   |
| Neither                    | The word changes, a loader turns           | The line of the loader runs into the check |

An `icon` stands before the word at rest. Without a photo or a progress the loader takes its place, so the word stays where it is.

## Examples

### Save, and a failure

When the promise is rejected, the button turns red, says `failedLabel`, and shows `error` under it, or beside it with `errorSide="end"`. The next press calls `onPress` again. `error` can be a function of what the promise was rejected with. `fetch` does not fail on a status like 500, so throw for it.

::example{id=morph-button-save}

### Opens into a card

::example{id=morph-button-cart}

`card` renders anything. Each `MorphButton.Item` in it arrives on its own, from behind the photo; without items its children do. What does not fit beside the words gets its own row. `side` says where the card has room and `align` which edge of the button stays; the card never leaves the screen.

People close it with `MorphButton.Close`, with Escape, or by pulling it up or down.

### Other words, other languages

Every text is a prop, so translations come from your app, and every size comes from the text. Words that begin alike (Save, Saving) change only at the end. Words that do not (Save, Loading) hand over letter by letter.

`textAnimation={sharedLetters}`, imported from `@rivetjs/cdk/text-transition`, lets equal letters travel to their new places instead. The presets of [TextSwap](/components/text-swap/) and your own recipe work too.

::example{id=morph-button-words}

### Your own status

Set `status` yourself when the state lives somewhere else.

::example{id=morph-button-status}

## With other components

- [AnimatedNumber](/components/animated-number/): A price in the card. With `motion="step"` a digit goes straight to the next one; give the price a small `delay`, so it follows the count that changed it.
- [Toast](/components/toast/): When people have left the page before the work is done.
- [Button](/components/button/): For work that takes less than half a second it is calmer.

## Styling Reference

### CSS Classes

- `.morph-button` - The room of the button, the same in every status. Set alignment here: `--align-start`, `--align-center`, `--align-end`, `--side-top`, `--side-center`, `--side-bottom`.
- `.morph-button__idle` - The button, with `__icon` and `__label`.
- `.morph-button__shape` - The one shape, with the colour of the status.
- `.morph-button__word`, `__retry`, `__thumbnail`, `__bar` with `__fill`, `__amount`, `__disc`, `__loader` - What lies in it.
- `.morph-button__card` - Around your card, with `__item`.
- `.morph-button__error` - The reason of a failure.

### CSS Variables

- `--morph-button-background`, `--morph-button-foreground` - Colours of the button.
- `--morph-button-radius` - Radius of the card. Default `1.5rem`.

### Data Attributes

- `[data-status="idle" | "pending" | "failed" | "done" | "card"]` on the root.
- `[data-look="bar" | "word"]` on the root.
- `[data-moving]` on the root - A change is on its way.
- `[data-slot]`: `morph-button`, `morph-button-idle`, `morph-button-shape`, `morph-button-thumbnail`, `morph-button-error`, `morph-button-card`, `morph-button-item`.

## API Reference

See the [full module API](/api/rivetjs/ui/morph-button/) for every named export and prop type.

### MorphButton

| Prop             | Type                                                  | Default       | Description                                                               |
| ---------------- | ----------------------------------------------------- | ------------- | ------------------------------------------------------------------------- |
| `children`       | `Content`                                             | -             | The word on the button                                                    |
| `icon`           | `Content`                                             | -             | Before the word                                                           |
| `thumbnail`      | `string \| Content`                                   | -             | A picture for the progress and the card: its address, or your own element |
| `card`           | `() => Content`                                       | -             | Renders what the button turns into. Without it, the button comes back     |
| `onPress`        | `() => unknown`                                       | -             | Return a promise and the button follows it                                |
| `status`         | `"idle" \| "pending" \| "failed" \| "done" \| "card"` | -             | What it shows (controlled). A Signal is written as well                   |
| `defaultStatus`  | `MorphButtonStatus`                                   | `"idle"`      | The first one (uncontrolled)                                              |
| `onStatusChange` | `(status: MorphButtonStatus) => void`                 | -             | It wants to show something else                                           |
| `progress`       | `number`                                              | -             | `0` to `100`                                                              |
| `pendingLabel`   | `string`                                              | `"Working"`   | Shown and read out during the work                                        |
| `doneLabel`      | `string`                                              | `"Done"`      | Read out with the tick; shown without photo and progress                  |
| `failedLabel`    | `string`                                              | `"Try again"` | On the button after a failure                                             |
| `cardLabel`      | `string`                                              | `doneLabel`   | Read out when the card opens, and its name                                |
| `error`          | `string \| ((error: unknown) => string)`              | -             | Why it failed                                                             |
| `errorSide`      | `"bottom" \| "end"`                                   | `"bottom"`    | Where that text goes. Under the button when there is no room beside it    |
| `textAnimation`  | `TextAnimationName \| TextAnimation`                  | -             | How words change                                                          |
| `align`          | `"start" \| "center" \| "end"`                        | `"center"`    | The edge that stays                                                       |
| `side`           | `"top" \| "center" \| "bottom"`                       | `"center"`    | Where a card has room                                                     |
| `isDisabled`     | `boolean`                                             | `false`       | The button cannot be pressed                                              |

Whether there is a `thumbnail` or a `progress` is read once: start with `progress={0}` when a number will come.

### MorphButton.Item

A part of the card that arrives on its own. Takes the props of a `div`.

### MorphButton.Close

A [Button](/components/button/) in the card that brings the first button back. It takes the props of a Button.

## Accessibility

- It is one real button. It keeps the focus and carries the name of what it shows.
- Progress, failure, tick and card are read out politely, each once. The bar is a `progressbar` with its value.
- Focus goes to the first control of the card and back to the button.
- A second press during the work does nothing. Only the last press counts.
- Leave room under the button for the reason of a failure: it lies over the page and moves nothing.
- The card stays until people close it. Do not take it away on a timer when it holds an Undo.
- With reduced motion only colours and words change.

## Related Components

- [TextSwap](/components/text-swap/): The change of words on its own.
- [Morph](/components/morph/): A pill that opens a panel.
- [LivePill](/components/live-pill/): Scenes of your own.
- [Button](/components/button/): `isPending` for short work.
