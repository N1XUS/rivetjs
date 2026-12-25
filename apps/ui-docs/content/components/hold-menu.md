---
title: HoldMenu
description: "Hold an item: it lifts out of its place, grows and drops a menu. Slide to an action and let go."
template: reference
status: experimental
related: [components/hold-fan, components/context-menu, components/swipe-actions, components/toast]
---

Use it for the actions of one thing among many: a photo, a file, a message. The item itself comes forward, so nobody wonders which one the menu is about. For a menu behind a button, use [Menu](/components/menu/).

## Usage

::example{id=hold-menu-basic}

Hold for a third of a second. Then slide to an action and let go, or let go first and tap.

## Anatomy

```tsx
import { HoldMenu } from "@rivetjs/ui/hold-menu";

export default () => (
  <HoldMenu>
    <HoldMenu.Trigger>The item</HoldMenu.Trigger>
    <HoldMenu.Menu>
      <HoldMenu.Item>Share</HoldMenu.Item>
      <HoldMenu.Item color="danger" isDismissing>
        Delete
      </HoldMenu.Item>
    </HoldMenu.Menu>
  </HoldMenu>
);
```

The trigger is a button, so put no links or buttons inside of it. Give it the shape of the item with your own classes: the lifted copy keeps them.

## Examples

### Photo album

::example{id=hold-menu-photos}

An action with `isDismissing` makes the lifted item disappear before `onAction` runs. Remove the item from your data there: the others close the gap. An item that is still in the list afterwards comes back, so a failed request needs no extra code. There is no question before a delete, so offer the way back in a toast.

### A press opens, a hold offers

::example{id=hold-menu-files}

Without `onClick` a short press opens the menu too. With `onClick` the press is yours, for example to open the file, and the menu stays on the hold, the right mouse button and the context menu key. Then show the same actions somewhere visible as well, such as on the page of the file.

## With other components

- [Toast](/components/toast/): Undo after a dismissal.
- [SelectGrid](/components/select-grid/): The same action for many photos at once.
- [HoldFan](/components/hold-fan/): Three to five actions that an icon can say.

## Styling Reference

### CSS Classes

- `.hold-menu__trigger` - The item in its place.
- `.hold-menu__layer` - Over the page while the menu is needed.
- `.hold-menu__backdrop` - Blurs the page.
- `.hold-menu` - The menu.
- `.hold-menu__item` - One action. Colours: `--default`, `--danger`.
- `.hold-menu__item-label` - The words of an action.

### CSS Variables

- `--hold-menu-radius` - Corners of the menu. The actions follow it.

### Data Attributes

- `[data-open]` on the layer - The item is lifted.
- `[data-side="top" | "bottom"]` on the menu - Where it is, seen from the item.
- `[data-marked]` on an action - Under the finger, or focused.
- `[data-hold-lift]`, `[data-hold-body]` - Around the lifted copy.
- `[data-slot]`: `hold-menu-trigger`, `hold-menu-layer`, `hold-menu`, `hold-menu-item`.

## API Reference

See the [full module API](/api/rivetjs/ui/hold-menu/) for every named export and prop type.

### HoldMenu

| Prop           | Type                        | Default | Description                                                  |
| -------------- | --------------------------- | ------- | ------------------------------------------------------------ |
| `isDisabled`   | `boolean`                   | `false` | Nothing opens                                                |
| `isSilent`     | `boolean`                   | `false` | No vibration when it opens and when the finger reaches a row |
| `onOpenChange` | `(isOpen: boolean) => void` | -       | The menu opened or closed                                    |

### HoldMenu.Trigger

| Prop      | Type                          | Default | Description                                                |
| --------- | ----------------------------- | ------- | ---------------------------------------------------------- |
| `onClick` | `(event: MouseEvent) => void` | -       | What a short press does. Without it a press opens the menu |

### HoldMenu.Item

| Prop           | Type                    | Default     | Description                                |
| -------------- | ----------------------- | ----------- | ------------------------------------------ |
| `children`     | `Content`               | -           | One or two words                           |
| `icon`         | `Content`               | -           | At the end of the row                      |
| `color`        | `"default" \| "danger"` | `"default"` | Text and icon                              |
| `isDismissing` | `boolean`               | `false`     | The item disappears before `onAction` runs |
| `isDisabled`   | `boolean`               | `false`     | The action does nothing                    |
| `onAction`     | `() => void`            | -           | The finger let go on it, or it was pressed |

`Menu` takes the props of a `div`. It is named after the trigger; give `aria-label` for another name. For your own markup, use [`attachHoldMenu`](https://cdk.rivetjs.severyn.pro/foundations/hold-menu/).

## Accessibility

- The trigger is a button that says it has a menu. Enter, Space, Shift + F10 and the context menu key open it. With your own `onClick`, Enter and Space do what a press does.
- Focus moves into the menu and comes back to the trigger. Arrow keys, Home, End and the first letter move between actions; Escape closes.
- After a dismissal focus goes to the item that took the place.
- Holding neither selects text nor opens the preview of the system.
- With reduced motion the item is at its new place at once.
- Holding is hidden. Do not make it the only way to something people need.

## Related Components

- [ContextMenu](/components/context-menu/): A menu at the mouse, for areas.
- [SwipeActions](/components/swipe-actions/): One or two actions of a list row.
- [HoldFan](/components/hold-fan/): Actions around the finger.
