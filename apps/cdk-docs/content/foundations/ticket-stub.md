---
title: Ticket stub
description: "A part that is torn off hole by hole, falls, and comes back when it was refused."
template: guide
status: experimental
related: [foundations/gestures, foundations/undo-bar]
---

`attachTicketStub` tears the lower part off a ticket of your own markup. For a styled one, use [`TicketStub`](https://ui.rivetjs.severyn.pro/components/ticket-stub/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute.

```html
<div data-ticket-stub data-state="whole" class="ticket">
  <div data-ticket-main tabindex="-1">Low Tide, live <span data-ticket-stamp aria-hidden="true">Used</span></div>
  <button data-ticket-part type="button">Tear to enter</button>
  <p data-ticket-status role="status"></p>
</div>
```

The controller sets `data-state` and `data-torn` and plays the way between two states. What a state looks like at rest is CSS:

```css
.ticket [data-ticket-part] {
  touch-action: none;
}
.ticket:is([data-state="waiting"], [data-state="used"]) [data-ticket-main] {
  transform: translateY(36px);
}
.ticket[data-torn] [data-ticket-part] {
  visibility: hidden;
}
.ticket [data-ticket-stamp] {
  visibility: hidden;
}
.ticket[data-state="used"] [data-ticket-stamp] {
  visibility: visible;
}
```

## Attach

```tsx check
import { attachTicketStub, type TicketStubController } from "@rivetjs/cdk/ticket-stub";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";

export function Voucher(props: { onUse: () => Promise<unknown> }) {
  const root = ref<HTMLDivElement>();
  let ticket: TicketStubController | undefined;
  const attach = () => (ticket ??= attachTicketStub(root()!, { onTear: () => props.onUse(), errorMessage: "Tear it again." }));
  onCleanup(() => ticket?.destroy());
  return (
    <div ref={root} data-ticket-stub="" data-state="whole">
      <div data-ticket-main="" tabIndex={-1}>
        One coffee
      </div>
      <button
        type="button"
        data-ticket-part=""
        style={{ "touch-action": "none" }}
        onPointerDown={(event) => attach().press(event)}
        onClick={(event) => {
          if (event.detail === 0) attach().tear();
        }}
      >
        Tear here
      </button>
      <p data-ticket-status="" role="status" />
    </div>
  );
}
```

## Options

| Option                                          | Default | Behavior                                                                                               |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `onTear()`                                      | -       | The last hole went. Return a promise: the stamp waits for it, and a rejected one brings the part back. |
| `onStateChange(state, error)`                   | -       | `"whole"`, `"waiting"`, `"used"` or `"failed"`, then with what `onTear` was rejected with.             |
| `isDisabled`                                    | `false` | Nobody can tear it.                                                                                    |
| `isSilent`                                      | `false` | No ticks in the hand.                                                                                  |
| `waitingMessage`, `usedMessage`, `errorMessage` | -       | Written into the status. `errorMessage` can be a function of the error.                                |

## Controller

| Member                  | Behavior                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `state`                 | Where the ticket is.                                                                                       |
| `press(event)`          | Hands over the `pointerdown` that attached it.                                                             |
| `cancel()`              | Lets go; the part goes back.                                                                               |
| `tear({ isConfirmed })` | Tears it without a finger. `isConfirmed`: used somewhere else: no `onTear`, and also while it is disabled. |
| `reset()`               | A new ticket. What the old one was waiting for does not count any more.                                    |
| `destroy()`             | Removes listeners and styles.                                                                              |

## Where it comes off

Pulled on its left half the part opens from the left and the right corner is the hinge, and the other way round. One hole after another gives way; beyond 62 % of them, or with a flick, it tears on alone. Once it is loose it is fixed to the window, so a scrolling box around the ticket does not cut it and the page does not get longer when it falls.

## Accessibility

- The part is a button. Call `tear()` for a click that did not come from a pointer.
- A finger that rests on the part for 420 ms tears it slowly, for people who cannot pull.
- When the part has gone the focus moves to `[data-ticket-main]`, so give it `tabindex="-1"`.
