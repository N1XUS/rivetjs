---
title: ContextMeter
description: "How much of a conversation's memory is used, by what, and how to make room."
template: reference
status: experimental
related: [components/model-picker, components/prompt-input, components/progress-circle, components/meter]
---

A ring with a percentage. Its panel shows what takes the space, lets people take out files they no longer need, and says when old messages will be tidied up.

## Usage

```tsx
import { ContextMeter } from "@rivetjs/ui/context-meter";
```

::example{id=context-meter-basic}

You give the parts and the limit; sums, shares and what is left are worked out.

## Anatomy

```tsx
import { ContextMeter } from "@rivetjs/ui/context-meter";

export default () => (
  <ContextMeter parts={[{ id: "talk", name: "Conversation", tokens: 30_000 }]} limit={200_000}>
    <ContextMeter.Trigger>
      <ContextMeter.Ring />
      <ContextMeter.Percent />
    </ContextMeter.Trigger>
    <ContextMeter.Popover>
      <ContextMeter.Header />
      <ContextMeter.Bar />
      <ContextMeter.List />
      <ContextMeter.Footer />
    </ContextMeter.Popover>
  </ContextMeter>
);
```

## Examples

### Nearly full

::example{id=context-meter-nearly-full}

`warnAt` is a share from 0 to 1. Return a promise from `onCleanup`: the panel says "Cleaning up" until it is done, and then how much came back.

### In a card

::example{id=context-meter-in-a-card}

The parts need the root around them, not the popover. `formatTokens` makes it a meter for anything else that fills up.

### Files to take out

An item with `isRemovable` gets a button when `onRemoveItem` is set. Remove it from your data in the handler; row, bar and sums follow.

## Decisions

- The title is a sentence about the state, "Plenty of room" or "Nearly full". The numbers stand beside it.
- A line on the bar shows where cleanup starts, and the footer says how far away it is.
- A `note` goes under the items of a part, for what is there without taking space.

## Styling Reference

- `.context-meter__trigger`, `.context-meter__percent`, `.context-meter__popover`
- `.context-meter__header`, `.context-meter__title`, `.context-meter__used`, `.context-meter__bar`
- `.context-meter__list`, `.context-meter__row`, `.context-meter__items`, `.context-meter__footer`, `.context-meter__remaining`, `.context-meter__cleanup`
- `[data-full="true"]` on the trigger - `warnAt` is reached.
- `--context-meter-ground` - What the bar lies on, for a surface other than the popover.

## API Reference

See the [full module API](/api/rivetjs/ui/context-meter/) for every named export.

### ContextMeter

::api{symbol="@rivetjs/ui/context-meter#ContextMeterRootProps"}

### ContextPart, ContextItem

::api{symbol="@rivetjs/ui/context-meter#ContextPart"}

::api{symbol="@rivetjs/ui/context-meter#ContextItem"}

### Labels

::api{symbol="@rivetjs/ui/context-meter#ContextMeterLabels"}

### useContextMeter

For a component of yours inside: `used()`, `limit()`, `percent()`, `left()`, `isNearlyFull()`, `isCleaning()`, `cleanup()`.

## Accessibility

- The button's name says the share: "Space used: 62%". Colour is never the only sign: the title changes with it.
- A part with items is a button with `aria-expanded`.

## Related Components

- [ProgressCircle](/components/progress-circle/): The ring.
- [Meter](/components/meter/): One value without parts.
