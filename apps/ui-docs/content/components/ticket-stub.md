---
title: TicketStub
description: "A ticket whose lower part is torn off by hand, hole by hole. Then the stamp lands."
template: reference
status: experimental
related: [components/slide-to-confirm, components/hold-button, components/qr-code]
---

For something that is used up once: a concert ticket, a voucher, a coffee on the house. The stub follows the finger, gives way at one hole after another and falls. Let go early and it goes back, so nobody uses a ticket by accident.

The behaviour alone, for your own markup: [`@rivetjs/cdk/ticket-stub`](site:cdk/foundations/ticket-stub/).

## Usage

```tsx
import { TicketStub } from "@rivetjs/ui/ticket-stub";
```

::example{id=ticket-stub-gate}

## Anatomy

```tsx
<TicketStub onTear={use}>
  <TicketStub.Main>
    Low Tide, live
    <TicketStub.Spinner />
    <TicketStub.Stamp />
  </TicketStub.Main>
  <TicketStub.Stub>Tear to enter</TicketStub.Stub>
</TicketStub>
```

`Main` draws `Spinner` and `Stamp` itself, so write them only to change them. `Stub` is one button, so it holds text and pictures only. Leave the lower corner of `Main` free: the stamp lands there.

## Examples

### Disabled

::example{id=ticket-stub-disabled}

### Controlled

::example{id=ticket-stub-controlled}

`isTorn` takes a signal, which the ticket writes too. Set it to `true` and the ticket tears by itself, without `onTear`: it was used somewhere else.

### Custom Stamp

::example{id=ticket-stub-custom-stamp}

### Ask before the stamp

::example{id=ticket-stub-ferry}

Return a promise from `onTear`. The stub is off at once, the stamp waits for the answer. When the promise is rejected the stub comes back and `labels.failed` says why. As a function it gets the error.

### The state outside

::example{id=ticket-stub-custom-state}

`onStateChange` tells the app, `useTicketStub` a component of yours in the ticket.

### Several in a row

::example{id=ticket-stub-wallet}

A ticket that was used before is drawn that way by the server: set `isTorn`.

## Customization

### Tailwind CSS

::example{id=ticket-stub-custom-styles}

### Global CSS

```css
@layer components {
  .ticket-stub {
    --ticket-stub-background: var(--surface-secondary);
    --ticket-stub-radius: 12px;
  }

  .ticket-stub__stamp {
    @apply text-danger-soft-foreground;
  }
}
```

The variables are set on the root, so give them to `.ticket-stub` itself, not to a parent.

## Decisions

- `onTear` runs once, when the last hole has gone.
- `isDisabled` stops whoever holds the ticket, not `isTorn`: what was used somewhere else is used.
- The stub takes every touch that begins on it, so a page does not scroll from there. Keep it out of the middle of a long list.
- `isTorn={false}` gives a new ticket.
- `isSilent` turns off the ticks in the hand, which only a phone has.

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

| Prop            | Type                                          | Default | Description                                                   |
| --------------- | --------------------------------------------- | ------- | ------------------------------------------------------------- |
| `isTorn`        | `boolean \| Signal<boolean> \| () => boolean` | -       | It has been used. A signal is written too                     |
| `onTornChange`  | `(isTorn: boolean) => void`                   | -       | The stamp lands, or `reset()` gave a new ticket               |
| `onTear`        | `() => unknown`                               | -       | The stub is off. A rejected promise brings it back            |
| `onStateChange` | `(state, error?) => void`                     | -       | `"whole"`, `"waiting"`, `"used"` or `"failed"` with its error |
| `isDisabled`    | `boolean`                                     | `false` | Nobody can tear the stub off                                  |
| `isSilent`      | `boolean`                                     | `false` | No ticks in the hand                                          |
| `labels`        | `Partial<TicketStubLabels>`                   | English | Every word, see below                                         |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. `event.preventDefault()` in a click handler of `Stub` keeps a key from tearing it.

| Part                 | `children`                 | Default       |
| -------------------- | -------------------------- | ------------- |
| `TicketStub.Main`    | What stays                 | -             |
| `TicketStub.Stamp`   | `Content`, in `Main`       | `labels.used` |
| `TicketStub.Spinner` | `Content`, in `Main`       | A spinner     |
| `TicketStub.Stub`    | What comes off, a `button` | -             |

### useTicketStub

For a component of yours inside.

| State or action         | Type              | Description                                                                  |
| ----------------------- | ----------------- | ---------------------------------------------------------------------------- |
| `state()`               | `TicketStubState` | As in `onStateChange`                                                        |
| `tear({ isConfirmed })` |                   | Tears it as a key does. `isConfirmed`: used somewhere else, without `onTear` |
| `reset()`               |                   | A new ticket                                                                 |

### Labels

| Label     | Default                                   |
| --------- | ----------------------------------------- |
| `used`    | "Used"                                    |
| `waiting` | "Checking the ticket"                     |
| `failed`  | "That did not go through. Tear it again." |

## Accessibility

- The stub is a button. Enter or Space tears it.
- Whoever cannot pull rests a finger on the stub: it tears slowly, and letting go early puts it back (WCAG 2.5.7).
- The state is said once: waiting, used or failed. When the stub is gone the focus goes to what is left of the ticket.
- With reduced motion the stub leaves and the stamp is there without falling and landing.

## Related Components

- [SlideToConfirm](/components/slide-to-confirm/): A thumb pulled along a track.
- [HoldButton](/components/hold-button/): Confirms by holding.
- [QRCode](/components/qr-code/): A code somebody else reads.
