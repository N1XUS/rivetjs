---
title: TicketStub
description: "A ticket whose lower part is torn off by hand, hole by hole. Then the stamp lands."
template: reference
status: experimental
related: [components/slide-to-confirm, components/hold-button, components/qr-code]
---

For something that is used up once: a concert ticket, a voucher, a coffee on the house. The stub follows the finger, gives way at one hole after another and falls. Let go early and it goes back, so nobody uses a ticket by accident.

## Usage

::example{id=ticket-stub-gate}

## Anatomy

```tsx
import { TicketStub } from "@rivetjs/ui/ticket-stub";

export default () => (
  <TicketStub onTear={() => fetch("/tickets/42/use", { method: "POST" })}>
    <TicketStub.Main>Low Tide, live</TicketStub.Main>
    <TicketStub.Stub>Tear to enter</TicketStub.Stub>
  </TicketStub>
);
```

`TicketStub.Stub` is one button, so it holds text and pictures only. Leave the lower corner of `TicketStub.Main` free: the stamp lands there.

## Examples

### Ask before the stamp

::example{id=ticket-stub-ferry}

Return a promise from `onTear`. The stub is off at once, the stamp waits for the answer. When the promise is rejected the stub comes back and `errorLabel` says why.

### Several in a row

::example{id=ticket-stub-wallet}

A ticket that was used before is drawn that way by the server: set `isTorn`.

## Decisions

- `onTear` runs once, when the last hole has gone. Setting `isTorn` to `true` from outside tears the ticket too, without calling `onTear`: it was used somewhere else.
- The stub takes every touch that begins on it, so a page does not scroll from there. Keep it out of the middle of a long list.
- `isTorn={false}` gives a new ticket.

## With other components

- [SlideToConfirm](/components/slide-to-confirm/): Confirms something that can be done again.
- [QRCode](/components/qr-code/): Put it in `TicketStub.Main`, where it stays.

## Styling Reference

### CSS Classes

- `.ticket-stub` - The root.
- `.ticket-stub__main` - What stays.
- `.ticket-stub__stub` - What comes off.
- `.ticket-stub__stamp`, `.ticket-stub__spinner` - The stamp and what is there while it waits.
- `.ticket-stub__status` - What a screen reader hears; visible after a failure.

### CSS Variables

- `--ticket-stub-background` - Paper.
- `--ticket-stub-radius` - Outer corners.
- `--ticket-stub-hole`, `--ticket-stub-pitch` - Radius of a hole and the way from one to the next.
- `--ticket-stub-shift` - How far the rest moves into the middle.

### Data Attributes

- `[data-state]` - `whole`, `waiting`, `used` or `failed`.
- `[data-torn]` - The stub has fallen.
- `[data-slot]`: `ticket-stub`, `ticket-stub-main`, `ticket-stub-stub`, `ticket-stub-stamp`, `ticket-stub-spinner`, `ticket-stub-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/ticket-stub/) for every named export and prop type.

### TicketStub

| Prop           | Type                                          | Default                                      | Description                                                     |
| -------------- | --------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- |
| `isTorn`       | `boolean \| Signal<boolean> \| () => boolean` | -                                            | It has been used. A signal is written too                       |
| `onTornChange` | `(isTorn: boolean) => void`                   | -                                            | The stamp lands                                                 |
| `onTear`       | `() => unknown`                               | -                                            | The stub is off. A rejected promise brings it back              |
| `isDisabled`   | `boolean`                                     | `false`                                      | The stub stays on                                               |
| `isSilent`     | `boolean`                                     | `false`                                      | No ticks in the hand                                            |
| `stampLabel`   | `string`                                      | `"Used"`                                     | Text of the stamp, also said                                    |
| `waitingLabel` | `string`                                      | `"Checking the ticket"`                      | Said while `onTear` is on its way                               |
| `errorLabel`   | `string`                                      | `"That did not go through. Tear it again."`  | Shown under the ticket and said when `onTear` failed            |

### TicketStub.Main

What stays. It takes `div` attributes.

### TicketStub.Stub

What comes off. It takes `button` attributes.

For your own markup, use [`attachTicketStub`](https://cdk.rivetjs.severyn.pro/foundations/ticket-stub/).

## Accessibility

- The stub is a button. Enter or Space tears it.
- Whoever cannot pull rests a finger on the stub: it tears slowly, and letting go early puts it back (WCAG 2.5.7).
- The state is said once: waiting, used or failed. When the stub is gone the focus goes to what is left of the ticket.
- With reduced motion the stub leaves and the stamp is there without falling and landing.

## Related Components

- [SlideToConfirm](/components/slide-to-confirm/): A thumb pulled along a track.
- [HoldButton](/components/hold-button/): Confirms by holding.
- [QRCode](/components/qr-code/): A code somebody else reads.
