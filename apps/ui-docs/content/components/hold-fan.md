---
title: HoldFan
description: "Hold anywhere on an item and three to five actions open around the finger."
template: reference
status: experimental
related: [components/hold-menu, components/context-menu, components/swipe-reply, components/toast]
---

Use it for three to five quick actions on something large, such as a photo or a card, when an icon says enough. The actions open where the finger is, so after a few times the hand knows the way. For more actions, or for ones that need words, use [HoldMenu](/components/hold-menu/). For your own markup, use [`attachHoldFan`](site:cdk/foundations/hold-menu/).

## Usage

```tsx
import { HoldFan } from "@rivetjs/ui/hold-fan";
```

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

The text of an action is its name: it is shown above the fan and read by a screen reader. When the name is longer than a word or two, give `textValue` for the word above the fan.

The trigger is a button, so put no links or buttons inside of it. For an item that has some, use `HoldFan.Area` and a `HoldFan.Button`:

```tsx
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Icon } from "@rivetjs/kit/icon";
import { Heart } from "lucide";

export default () => (
  <HoldFan>
    <HoldFan.Area>
      The item, with <a href="/recipe">a link</a>
      <HoldFan.Button aria-label="Actions" />
    </HoldFan.Area>
    <HoldFan.Menu aria-label="Item">
      <HoldFan.Item icon={<Icon icon={Heart} />}>Like</HoldFan.Item>
    </HoldFan.Menu>
  </HoldFan>
);
```

## Examples

### Disabled

::example{id=hold-fan-disabled}

### Links and Buttons Inside

::example{id=hold-fan-card}

In a `HoldFan.Area` a short press belongs to what is under the finger, and a hold opens the fan, also on a link. An area is no button, so keyboards need the `HoldFan.Button`.

### A Press Opens, a Hold Offers

::example{id=hold-fan-press}

Without `onClick` a short press opens the fan too. With it, keyboards open the fan with Shift + F10 or the context menu key.

### Places Nearby

::example{id=hold-fan-places}

Keep every action at the same place, also when it changes its meaning: here Save becomes Remove. An action that comes and goes moves all the others.

### Custom Action

::example{id=hold-fan-custom-item}

`icon` takes any content, here a face for each person.

## Customization

### Tailwind CSS

::example{id=hold-fan-custom-styles}

### Global CSS

```css
@layer components {
  .hold-fan__item {
    @apply rounded-xl border border-border shadow-none;
  }

  .hold-fan__backdrop {
    @apply bg-transparent;
  }
}
```

## Decisions

- The arc turns towards the middle of the screen and stays away from the edges and from under the hand. In a corner it gets wider, so the actions never overlap. They are always in reading order from left to right.
- Your `onClick`, `onKeyDown` and `onContextMenu` run first, and `preventDefault()` in the last two keeps the fan closed. A hold is not a click: turn it off with `isDisabled`.
- With `render` the trigger or an action is your own element, and `href` makes an action a link, as in [HoldMenu](/components/hold-menu/#links).

## Styling Reference

### CSS Classes

- `.hold-fan__trigger`, `.hold-fan__area` - The item in its place.
- `.hold-fan__button` - The three dots.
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
- `[data-slot]`: `hold-fan-trigger`, `hold-fan-area`, `hold-fan-button`, `hold-fan-layer`, `hold-fan`, `hold-fan-item`.

## API Reference

See the [full module API](/api/rivetjs/ui/hold-fan/) for every named export and prop type.

### HoldFan

| Prop           | Type                        | Default | Description                                                      |
| -------------- | --------------------------- | ------- | ---------------------------------------------------------------- |
| `isDisabled`   | `boolean`                   | `false` | Nothing opens                                                    |
| `isSilent`     | `boolean`                   | `false` | No vibration when it opens and when the finger reaches an action |
| `onOpenChange` | `(isOpen: boolean) => void` | -       | The fan opened or closed                                         |

### HoldFan.Trigger

| Prop      | Type                          | Default    | Description                                               |
| --------- | ----------------------------- | ---------- | --------------------------------------------------------- |
| `onClick` | `(event: MouseEvent) => void` | -          | What a short press does. Without it a press opens the fan |
| `render`  | `(props, state) => Element`   | a `button` | Your own element, for example a link                      |

### HoldFan.Area

Takes `div` props. Give it to an item with links, buttons or fields in it, in place of the trigger.

### HoldFan.Button

| Prop         | Type                        | Default     | Description                    |
| ------------ | --------------------------- | ----------- | ------------------------------ |
| `children`   | `Content`                   | three dots  | An icon or words               |
| `aria-label` | `string`                    | `"Actions"` | Its name, when it has no words |
| `render`     | `(props, state) => Element` | a `button`  | Your own element               |

### HoldFan.Menu

| Prop            | Type     | Default     | Description            |
| --------------- | -------- | ----------- | ---------------------- |
| `aria-label`    | `string` | the trigger | Name of the fan        |
| `backdropClass` | `string` | -           | For the page behind it |

Also takes `div` props.

### HoldFan.Item

| Prop         | Type                        | Default    | Description                                              |
| ------------ | --------------------------- | ---------- | -------------------------------------------------------- |
| `icon`       | `Content`                   | -          | What is seen                                             |
| `children`   | `Content`                   | -          | The name, one or two words                               |
| `isDisabled` | `boolean`                   | `false`    | The action does nothing                                  |
| `onAction`   | `() => void`                | -          | The finger let go on it, or it was pressed               |
| `textValue`  | `string`                    | its text   | The word above the fan, and the name for the letter keys |
| `href`       | `string`                    | -          | The action is a link                                     |
| `render`     | `(props, state) => Element` | a `button` | Your own element                                         |

`state`, and what `useHoldFan()` returns inside of `HoldFan`, has `isOpen()`, `open()` and `close()`. Every part takes `ref` and the props of its element.

## Accessibility

- The trigger is a button that says it has a menu. Enter, Space, Shift + F10 and the context menu key open the fan around its middle.
- `HoldFan.Area` is no button. Put a `HoldFan.Button` in or beside it, and give `HoldFan.Menu` an `aria-label`.
- Focus moves to the first action. Arrow keys, Home, End and the first letter move between them and show the name; Escape closes and focus comes back.
- With reduced motion the actions are in their places at once.
- Holding is hidden. Show the same actions somewhere visible too, such as on the opened item.

## Related Components

- [HoldMenu](/components/hold-menu/): The item lifts and drops a menu, for more actions or ones that need words.
- [Toast](/components/toast/): Says what happened, when nothing on the item shows it.
- [SwipeReply](/components/swipe-reply/): Reactions for chat messages.
- [ContextMenu](/components/context-menu/): A menu at the mouse.
