---
title: HoldFan
description: "Hold anywhere on an item and three to five actions open around the finger."
template: reference
status: experimental
related: [components/hold-menu, components/context-menu, components/swipe-reply, components/toast]
---

Use it for three to five quick actions on something large, such as a photo or a card, when an icon says enough. The actions open where the finger is, so after a few times the hand knows the way. For more actions, or for ones that need words, use [HoldMenu](/components/hold-menu/).

## Usage

::example{id=hold-fan-basic}

Hold for a third of a second, move towards an action and let go. It comes to meet the finger and says its name. Letting go without moving leaves the fan open for a tap.

## Anatomy

```tsx
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Icon } from "@rivetjs/kit/icon";
import { Heart, Share } from "lucide";

export default () => (
  <HoldFan>
    <HoldFan.Trigger>The item</HoldFan.Trigger>
    <HoldFan.Menu>
      <HoldFan.Item icon={<Icon icon={Heart} />}>Like</HoldFan.Item>
      <HoldFan.Item icon={<Icon icon={Share} />}>Share</HoldFan.Item>
    </HoldFan.Menu>
  </HoldFan>
);
```

The text of an action is its name: it is shown above the fan and read by a screen reader. The trigger is a button, so put no links or buttons inside of it.

## Examples

### Places nearby

::example{id=hold-fan-places}

Keep every action at the same place, also when it changes its meaning: here Save becomes Remove. An action that comes and goes moves all the others.

## Where the actions open

The arc turns towards the middle of the screen and stays away from the edges and from under the hand. In a corner it gets wider, so the actions never overlap. They are always in reading order from left to right.

## With other components

- [Toast](/components/toast/): Say what happened, when nothing on the item shows it.
- [HoldMenu](/components/hold-menu/): More actions, or ones that need words.

## Styling Reference

### CSS Classes

- `.hold-fan__trigger` - The item in its place.
- `.hold-fan__layer` - Over the page while the fan is needed.
- `.hold-fan__backdrop` - Dims the page.
- `.hold-fan` - Around the actions.
- `.hold-fan__item` - One round action.
- `.hold-fan__item-label` - Its name, for screen readers.
- `.hold-fan__dot` - The ring under the finger.
- `.hold-fan__word` - The name of the marked action.

### Data Attributes

- `[data-waiting]` on the layer - The finger rests and the fan is about to open.
- `[data-open]` on the layer - The fan is open.
- `[data-marking]` on the layer - One action is marked.
- `[data-marked]` on an action - Near the finger, or focused.
- `[data-picked]` on an action - It was chosen and is on its way out.
- `[data-slot]`: `hold-fan-trigger`, `hold-fan-layer`, `hold-fan`, `hold-fan-item`.

## API Reference

See the [full module API](/api/rivetjs/ui/hold-fan/) for every named export and prop type.

### HoldFan

| Prop           | Type                        | Default | Description                                                      |
| -------------- | --------------------------- | ------- | ---------------------------------------------------------------- |
| `isDisabled`   | `boolean`                   | `false` | Nothing opens                                                    |
| `isSilent`     | `boolean`                   | `false` | No vibration when it opens and when the finger reaches an action |
| `onOpenChange` | `(isOpen: boolean) => void` | -       | The fan opened or closed                                         |

### HoldFan.Trigger

| Prop      | Type                          | Default | Description                                               |
| --------- | ----------------------------- | ------- | --------------------------------------------------------- |
| `onClick` | `(event: MouseEvent) => void` | -       | What a short press does. Without it a press opens the fan |

### HoldFan.Item

| Prop         | Type         | Default | Description                                |
| ------------ | ------------ | ------- | ------------------------------------------ |
| `icon`       | `Content`    | -       | What is seen                               |
| `children`   | `Content`    | -       | The name, one or two words                 |
| `isDisabled` | `boolean`    | `false` | The action does nothing                    |
| `onAction`   | `() => void` | -       | The finger let go on it, or it was pressed |

`Menu` takes the props of a `div`. For your own markup, use [`attachHoldFan`](https://cdk.rivetjs.severyn.pro/foundations/hold-menu/).

## Accessibility

- The trigger is a button that says it has a menu. Enter, Space, Shift + F10 and the context menu key open the fan around its middle.
- Focus moves to the first action. Arrow keys, Home, End and the first letter move between them and show the name; Escape closes and focus comes back.
- With reduced motion the actions are in their places at once.
- Holding is hidden. Show the same actions somewhere visible too, such as on the opened item.

## Related Components

- [HoldMenu](/components/hold-menu/): The item lifts and drops a menu.
- [SwipeReply](/components/swipe-reply/): Reactions for chat messages.
- [ContextMenu](/components/context-menu/): A menu at the mouse.
