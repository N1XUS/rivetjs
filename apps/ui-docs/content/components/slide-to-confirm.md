---
title: SlideToConfirm
description: "A thumb to slide to the end before something important happens, with a waiting state and an answer."
template: reference
status: experimental
related: [components/hold-button, components/swipe-actions, components/sheet, components/alert-dialog]
---

Use it once on a screen, for a step that must not happen by accident and that people do with the phone in one hand: pay, unlock, start a ride. The slide is the question and the answer, so no dialog is needed after it. For small actions in a list or a toolbar, use [HoldButton](/components/hold-button/).

## Usage

::example{id=slide-to-confirm-basic}

## Anatomy

```tsx
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export default () => (
  <SlideToConfirm label="Slide to unlock" actionLabel="Unlock" doneLabel="Unlocked" onConfirm={() => fetch("/unlock", { method: "POST" })} />
);
```

`label` says what to do. `actionLabel` is one or two words that appear behind the thumb. `doneLabel` is the answer.

## Examples

### Paying a bill

::example{id=slide-to-confirm-payment}

`onConfirm` returns a promise. While it is open the bar is a small circle with a spinner. When it is fulfilled the circle opens into `doneLabel`. When it is rejected the bar comes back with `errorLabel` in the place of the label, and people can slide again. Write both in `errorLabel`: what went wrong and that they can try again.

`errorLabel` can be a function of the error:

```tsx
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export default (props: { pay: () => Promise<void> }) => (
  <SlideToConfirm
    label="Slide to pay $12"
    actionLabel="Pay $12"
    errorLabel={(error) => (navigator.onLine ? `${(error as Error).message}. Retry` : "No connection. Retry")}
    onConfirm={props.pay}
  />
);
```

`fetch` is only rejected when there is no connection. Throw on a bad status yourself.

### Colours

::example{id=slide-to-confirm-colors}

Take `danger` for what cannot be undone and `success` for answering or starting. The neutral bar fits everything else.

## Decisions

- Letting go past 92 % confirms. Before that the thumb goes back and nothing happens.
- A tap on the thumb makes it hop to the side. It shows the way and confirms nothing.
- `resetAfter` brings the bar back after the answer. Without it the answer stays, which is right when the screen changes next.

## With other components

- [Sheet](/components/sheet/): Put it in the footer. The sheet is closed by a vertical drag, the bar by a horizontal one.
- [AnimatedNumber](/components/animated-number/): A total that changes before it is paid.
- [Toast](/components/toast/): Undo afterwards, when that is possible.

## Styling Reference

### CSS Classes

- `.slide-to-confirm` - The root, 60 px high and as wide as its container. Colours: `--default`, `--accent`, `--success`, `--danger`.
- `.slide-to-confirm__label`, `.slide-to-confirm__hint` - The text and the arrows on the bar.
- `.slide-to-confirm__fill`, `.slide-to-confirm__action-label` - The part already slid over and its text.
- `.slide-to-confirm__thumb` - The thumb.
- `.slide-to-confirm__spinner`, `.slide-to-confirm__result` - Waiting and the answer.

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

## API Reference

See the [full module API](/api/rivetjs/ui/slide-to-confirm/) for every named export and prop type.

| Prop            | Type                                             | Default                    | Description                                                 |
| --------------- | ------------------------------------------------ | -------------------------- | ----------------------------------------------------------- |
| `label`         | `string`                                         | -                          | What to do. Also the name of the slider                     |
| `actionLabel`   | `string`                                         | -                          | One or two words behind the thumb                           |
| `doneLabel`     | `string`                                         | `"Done"`                   | The answer                                                  |
| `errorLabel`    | `string \| ((error: unknown) => string)`         | `"Failed. Slide to retry"` | Takes the place of `label` after a rejected promise         |
| `waitingLabel`  | `string`                                         | `"Please wait"`            | Said by screen readers while the promise is open            |
| `onConfirm`     | `() => unknown`                                  | -                          | Runs at the end. A promise is waited for                    |
| `onStateChange` | `(state: SlideToConfirmState, error?) => void`   | -                          | `"idle"`, `"waiting"` or `"done"`                           |
| `onProgress`    | `(progress: number) => void`                     | -                          | Called while the thumb moves, `0` to `1`                    |
| `resetAfter`    | `number`                                         | -                          | Milliseconds after which the bar comes back from the answer |
| `icon`          | `Content`                                        | an arrow                   | On the thumb                                                |
| `color`         | `"default" \| "accent" \| "success" \| "danger"` | `"accent"`                 | Bar and thumb                                               |
| `isDisabled`    | `boolean`                                        | `false`                    | The thumb does not move                                     |
| `isSilent`      | `boolean`                                        | `false`                    | No vibration at the end                                     |

The other props go to the root `div`. For your own markup, use [`attachSlideToConfirm`](https://cdk.rivetjs.severyn.pro/foundations/slide-to-confirm/).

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
