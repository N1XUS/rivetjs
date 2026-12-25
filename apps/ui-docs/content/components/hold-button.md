---
title: HoldButton
description: "A button to press and hold for things that cannot be taken back. It fills while it is held."
template: reference
status: experimental
related: [components/slide-to-confirm, components/button, components/alert-dialog, components/toast]
---

Use it instead of a question in a dialog when people know what the button does and only have to mean it: delete, stop, send to everyone. The time to hold is the question. Letting go early takes it back.

## Usage

::example{id=hold-button-basic}

## Anatomy

```tsx
import { HoldButton } from "@rivetjs/ui/hold-button";

export default () => (
  <HoldButton hintLabel="Hold to delete" doneLabel="Deleted" onHold={() => fetch("/project", { method: "DELETE" })}>
    Delete project
  </HoldButton>
);
```

The label says what happens. `hintLabel` says how, and shows up when someone only presses. `doneLabel` is the answer.

## Examples

### Colours

::example{id=hold-button-colors}

When `onHold` returns a promise the button stays filled until it is settled. After a rejected promise it goes back and `errorLabel` is announced. Show what went wrong yourself, for example in a toast.

### Ring

::example{id=hold-button-ring}

`variant="ring"` is a round button for an icon. The time runs around it, so it can be seen beside a finger. Give it an `aria-label`.

## Decisions

- The time is 1.1 seconds. Make `duration` longer for something worse, not shorter than 600 ms: that is a slow press.
- Letting go before the end takes the fill back. Pressing again goes on from where it is.
- The finger may slide off the button by 24 pixels. Further away counts as letting go.
- After a short press the button says what to do for two seconds.

## With other components

- [Toast](/components/toast/): Undo, when there is a way back.
- [Card](/components/card/): Say in the text above what will be gone.
- [SlideToConfirm](/components/slide-to-confirm/): For the one large step on a screen.

## Styling Reference

### CSS Classes

- `.hold-button` - The button. Variants: `--fill`, `--ring`. Sizes: `--sm`, `--md`, `--lg`. Colours: `--default`, `--accent`, `--success`, `--warning`, `--danger`. `--full-width`.
- `.hold-button__label`, `.hold-button__hint`, `.hold-button__done` - The three labels, on top of each other.
- `.hold-button__fill` - The layer that comes in.
- `.hold-button__ring`, `.hold-button__arc` - The two halves of the ring.

### CSS Variables

- `--hold-button-height` - 36, 44 or 56 px. Of the ring: 44, 56 or 72 px.
- `--hold-button-background`, `--hold-button-foreground` - At rest.
- `--hold-button-fill`, `--hold-button-fill-foreground` - Fill, ring and the text on the fill.

### Data Attributes

- `[data-state="holding" | "hint" | "busy" | "done"]` - Absent at rest.
- `[data-active]` - While something moves.

## API Reference

See the [full module API](/api/rivetjs/ui/hold-button/) for every named export and prop type.

| Prop            | Type                                                          | Default               | Description                                         |
| --------------- | ------------------------------------------------------------- | --------------------- | --------------------------------------------------- |
| `children`      | `Content`                                                     | -                     | The label, or an icon with `variant="ring"`         |
| `icon`          | `Content`                                                     | -                     | Before the label                                    |
| `hintLabel`     | `string`                                                      | `"Press and hold"`    | Shown and announced after a short press             |
| `doneLabel`     | `string`                                                      | `"Done"`              | Shown and announced when it happened                |
| `errorLabel`    | `string`                                                      | `"That did not work"` | Announced after a rejected promise                  |
| `onHold`        | `() => unknown`                                               | -                     | Held long enough. A promise is waited for           |
| `onStateChange` | `(state: HoldButtonState, error?: unknown) => void`           | -                     | `"idle"`, `"holding"`, `"hint"`, `"busy"`, `"done"` |
| `duration`      | `number`                                                      | `1100`                | How long to hold, in milliseconds                   |
| `resetAfter`    | `number`                                                      | `1600`                | How long the answer stays. `Infinity` keeps it      |
| `variant`       | `"fill" \| "ring"`                                            | `"fill"`              | The time as a fill or as a ring                     |
| `color`         | `"default" \| "accent" \| "success" \| "warning" \| "danger"` | `"danger"`            | Colours                                             |
| `size`          | `"sm" \| "md" \| "lg"`                                        | `"md"`                | Height                                              |
| `isFullWidth`   | `boolean`                                                     | `false`               | As wide as the container                            |
| `isDisabled`    | `boolean`                                                     | `false`               | Cannot be pressed                                   |
| `isSilent`      | `boolean`                                                     | `false`               | No vibration at the end                             |

The other props go to the `button`. For your own markup, use [`attachHoldButton`](https://cdk.rivetjs.severyn.pro/foundations/hold-button/).

## Accessibility

- A real button. Space and Enter work held, the same way as a finger.
- `hintLabel` is the description of the button, so screen readers say it before the first try.
- A screen reader may click without holding. The button then says what to do. With VoiceOver, double tap and hold; if that is too much for your users, offer another way.
- The hint, the answer and an error are announced.
- With reduced motion the fill still runs, because it shows how long to hold. Going back is a jump.
- Right to left: the fill comes in from the right.

## Related Components

- [SlideToConfirm](/components/slide-to-confirm/): The same care with more room.
- [AlertDialog](/components/alert-dialog/): When the question needs an explanation.
- [Button](/components/button/): For everything that can be undone.
