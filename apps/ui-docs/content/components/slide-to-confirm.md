---
title: SlideToConfirm
description: "A thumb to slide to the end before something important happens, with a waiting state and an answer."
template: reference
status: experimental
related: [components/hold-button, components/swipe-actions, components/sheet, components/alert-dialog]
---

Use it once on a screen, for a step that must not happen by accident and that people do with the phone in one hand: pay, unlock, start a ride. The slide is the question and the answer, so no dialog is needed after it. For small actions in a list or a toolbar, use [HoldButton](/components/hold-button/). For the behavior in your own markup, use [`attachSlideToConfirm`](site:cdk/foundations/slide-to-confirm/).

## Usage

```tsx
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";
```

::example{id=slide-to-confirm-basic}

`label` says what to do. `labels.action` is one or two words that appear behind the thumb. `labels.done` is the answer.

## Anatomy

```tsx
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export default () => (
  <SlideToConfirm label="Slide to unlock" onConfirm={() => fetch("/unlock", { method: "POST" })}>
    <SlideToConfirm.Content>
      <SlideToConfirm.Label />
      <SlideToConfirm.Action>Unlock</SlideToConfirm.Action>
      <SlideToConfirm.Thumb />
    </SlideToConfirm.Content>
    <SlideToConfirm.Result>Unlocked</SlideToConfirm.Result>
  </SlideToConfirm>
);
```

Without children all parts are there, with the words from `label` and `labels`. The thumb has to stay, the others can be left out.

## Examples

### Colours

::example{id=slide-to-confirm-colors}

Take `danger` for what cannot be undone and `success` for answering or starting. The neutral bar fits everything else.

### Controlled

::example{id=slide-to-confirm-controlled}

Set `state` to `"idle"` to start again, and to `"waiting"` or `"done"` when something else decides. `onConfirm` runs only for the thumb and the keys.

### Progress

::example{id=slide-to-confirm-progress}

`onProgress` also writes `--slide-progress` on the bar. `useSlideToConfirm()` gives any component inside of it the same number, the state, `confirm()` and `reset()`.

### Custom Label

::example{id=slide-to-confirm-custom-label}

`hintIcon`, `icon`, `waitingIcon` and `doneIcon` take your own icon, or `null` for none. `label` stays the name of the slider, so write there what can be seen.

### Other Languages

::example{id=slide-to-confirm-languages}

### Paying a Bill

::example{id=slide-to-confirm-payment}

`onConfirm` returns a promise. While it is open the bar is a small circle with a spinner. When it is fulfilled the circle opens into `labels.done`. When it is rejected the bar comes back with `labels.error` in the place of the label, and people can slide again. Write both there: what went wrong and that they can try again.

`labels.error` can be a function of the error:

```tsx
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export default (props: { pay: () => Promise<void> }) => (
  <SlideToConfirm
    label="Slide to pay $12"
    labels={{
      action: "Pay $12",
      error: (error) => (navigator.onLine ? `${(error as Error).message}. Retry` : "No connection. Retry"),
    }}
    onConfirm={props.pay}
  />
);
```

`fetch` is only rejected when there is no connection. Throw on a bad status yourself.

## Customization

### Tailwind CSS

::example{id=slide-to-confirm-custom-styles}

### Global CSS

```css
@layer components {
  .slide-to-confirm {
    --slide-to-confirm-height: 52px;
  }

  .slide-to-confirm--accent {
    --slide-to-confirm-track: var(--color-violet-100);
    --slide-to-confirm-pill: var(--color-violet-700);
  }
}
```

The bar sets these variables on itself, so a value on a parent does not reach it.

## Decisions

- Letting go past 92 % confirms. Before that the thumb goes back and nothing happens.
- A tap on the thumb makes it hop to the side. It shows the way and confirms nothing.
- `resetAfter` brings the bar back after the answer. Without it the answer stays, which is right when the screen changes next.
- Plain words go under the thumb letter by letter. Your own content in `SlideToConfirm.Label` fades as one piece.
- After a failure the words for it stand in place of your label until the next slide. A function in `SlideToConfirm.Label` gets them as `error()` and shows what it likes.
- The hand feels a tick at the end, where the device can do that. `isSilent` turns it off.

## Styling Reference

### CSS Classes

- `.slide-to-confirm` - The root, 60 px high and as wide as its container. Colours: `--default`, `--accent`, `--success`, `--danger`.
- `.slide-to-confirm__label`, `.slide-to-confirm__hint` - The text and the arrows on the bar.
- `.slide-to-confirm__fill`, `.slide-to-confirm__action-label` - The part already slid over and its text.
- `.slide-to-confirm__thumb` - The thumb.
- `.slide-to-confirm__spinner`, `.slide-to-confirm__result` - Waiting and the answer.
- `.slide-to-confirm__check`, `.slide-to-confirm__done-icon` - Our check, or your icon.

### CSS Variables

- `--slide-to-confirm-height`, `--slide-to-confirm-inset` - 60 px and 4 px. The thumb follows from them.
- `--slide-to-confirm-track`, `--slide-to-confirm-track-foreground` - The bar and its text.
- `--slide-to-confirm-pill`, `--slide-to-confirm-pill-foreground` - The thumb and the part slid over.
- `--slide-to-confirm-end`, `--slide-to-confirm-end-foreground` - Waiting and the answer.
- `--slide-progress` - `0` to `1`. Set while the thumb moves when `onProgress` is given.

### Data Attributes

- `[data-state="waiting" | "done"]` - Absent while the bar can be slid.
- `[data-active]` - From the first move until the thumb rests.
- `[data-near]` - Letting go confirms.
- `[data-failed]` - The last try failed.
- `[data-slot]`: `slide-to-confirm`, `slide-to-confirm-content`, `slide-to-confirm-label`, `slide-to-confirm-action`, `slide-to-confirm-thumb`, `slide-to-confirm-result`, `slide-to-confirm-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/slide-to-confirm/) for every named export and prop type.

### SlideToConfirm

| Prop            | Type                                                                                | Default                                              | Description                                                           |
| --------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------- |
| `label`         | `string`                                                                            | -                                                    | What to do. Also the name of the slider                               |
| `labels`        | `Partial<SlideToConfirmLabels>`                                                     | in English                                           | Every other word, see below                                           |
| `children`      | `Content`                                                                           | `SlideToConfirm.Content` and `SlideToConfirm.Result` | Your own layout                                                       |
| `state`         | `SlideToConfirmState \| Signal<SlideToConfirmState> \| (() => SlideToConfirmState)` | -                                                    | `"idle"`, `"waiting"` or `"done"` (controlled)                        |
| `onConfirm`     | `() => unknown`                                                                     | -                                                    | Runs at the end. A promise is waited for                              |
| `onStateChange` | `(state: SlideToConfirmState, error?) => void`                                      | -                                                    | The bar has gone to a state. After a failure `"idle"`, with the error |
| `onProgress`    | `(progress: number) => void`                                                        | -                                                    | Called while the thumb moves, `0` to `1`                              |
| `resetAfter`    | `number`                                                                            | -                                                    | Milliseconds after which the bar comes back from the answer           |
| `icon`          | `Content \| null`                                                                   | an arrow                                             | On the thumb                                                          |
| `hintIcon`      | `Content \| null`                                                                   | three small arrows                                   | Behind the label                                                      |
| `waitingIcon`   | `Content \| null`                                                                   | a spinner                                            | While it waits                                                        |
| `doneIcon`      | `Content \| null`                                                                   | a check that draws itself                            | Before the answer                                                     |
| `color`         | `"default" \| "accent" \| "success" \| "danger"`                                    | `"accent"`                                           | Bar and thumb                                                         |
| `isDisabled`    | `boolean`                                                                           | `false`                                              | The thumb does not move                                               |
| `isSilent`      | `boolean`                                                                           | `false`                                              | No vibration at the end                                               |

The other props go to the root `div`, `ref` included.

### SlideToConfirm.Label, Action, Thumb and Result

`children` is content, or a function that gets what `useSlideToConfirm()` gives. `SlideToConfirm.Content` holds the first three.

| Part     | Without children                    |
| -------- | ----------------------------------- |
| `Label`  | `label`, or the words for a failure |
| `Action` | `labels.action`, behind the thumb   |
| `Thumb`  | `icon`                              |
| `Result` | `labels.done`, beside the check     |

All of them take the props of their element. Role, name and keys of the slider stay, whatever you draw on the thumb.

### useSlideToConfirm

For any component inside of `SlideToConfirm`.

| Member       | Type                  | Description                                 |
| ------------ | --------------------- | ------------------------------------------- |
| `state()`    | `SlideToConfirmState` | `"idle"`, `"waiting"` or `"done"`           |
| `progress()` | `number`              | How far the thumb is, `0` to `1`            |
| `error()`    | `string`              | The words for a failure, or an empty string |
| `confirm()`  | -                     | As if the thumb had reached the end         |
| `reset()`    | -                     | Back to the start, also while it waits      |

### labels

| Label                     | Default                                  | Used for                                                                           |
| ------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------- |
| `action`                  | `"Confirm"`                              | Behind the thumb                                                                   |
| `done`                    | `"Done"`                                 | The answer, shown and said                                                         |
| `error`                   | `"Failed. Slide to retry"`               | In place of `label` after a rejected promise. A string, or a function of the error |
| `waiting`                 | `"Please wait"`                          | Said while the promise is open                                                     |
| `value(percent, isReady)` | `"40%"`, then `"Press Enter to confirm"` | Said while the keys move the thumb                                                 |

## Accessibility

- The thumb is a slider with `label` as its name. Arrow keys move it, Home and End jump, and at the end Enter or Space confirms. It never confirms by moving alone.
- Leaving it with Tab before that takes the thumb back.
- Waiting, the answer and an error are announced.
- With reduced motion the thumb and the bar jump to where they end.
- Right to left: the thumb starts on the right.
- Sliding is hard for some people. Everything works with the keyboard and with a switch, but do not use this component for steps people repeat all day.

## Related Components

- [HoldButton](/components/hold-button/): Less space, the same care.
- [AlertDialog](/components/alert-dialog/): When the question needs an explanation.
- [Sheet](/components/sheet/): Put the bar in the footer. The sheet is closed by a vertical drag, the bar by a horizontal one.
- [AnimatedNumber](/components/animated-number/): A total that changes before it is paid.
- [Toast](/components/toast/): Undo afterwards, when that is possible.
