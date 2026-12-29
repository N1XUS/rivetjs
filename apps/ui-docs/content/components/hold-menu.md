---
title: HoldMenu
description: "Hold an item: it lifts out of its place, grows and drops a menu. Slide to an action and let go."
template: reference
status: experimental
related: [components/hold-fan, components/context-menu, components/swipe-actions, components/toast]
---

Use it for the actions of one thing among many: a photo, a file, a message. The item itself comes forward, so nobody wonders which one the menu is about. For a menu behind a button, use [Menu](/components/menu/). For your own markup, use [`attachHoldMenu`](site:cdk/foundations/hold-menu/).

## Usage

```tsx
import { HoldMenu } from "@rivetjs/ui/hold-menu";
```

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

Give the trigger the shape of the item with your own classes: the lifted copy keeps them. It is a button, so put no links or buttons inside of it. For an item that has some, use `HoldMenu.Area` and a `HoldMenu.Button`:

```tsx
import { HoldMenu } from "@rivetjs/ui/hold-menu";

export default () => (
  <HoldMenu>
    <HoldMenu.Area>
      The item, with <a href="/map">a link</a>
    </HoldMenu.Area>
    <HoldMenu.Button aria-label="Actions" />
    <HoldMenu.Menu aria-label="Item">
      <HoldMenu.Item href="/item">Open</HoldMenu.Item>
    </HoldMenu.Menu>
  </HoldMenu>
);
```

## Examples

### Disabled

::example{id=hold-menu-disabled}

### Links and Buttons Inside

::example{id=hold-menu-message}

In a `HoldMenu.Area` a short press belongs to what is under the finger, and a hold opens the menu, also on a link. An area is no button, so keyboards need the `HoldMenu.Button`. It may stand in the area or beside it.

### Links

::example{id=hold-menu-links}

With `render` the trigger is your own element. A link is followed by a short press. `href` makes an action a link; `render` does it for the link of your router.

### A Press Opens, a Hold Offers

::example{id=hold-menu-files}

Without `onClick` a short press opens the menu too. With `onClick` the press is yours, for example to open the file, and the menu stays on the hold, the right mouse button and the context menu key. Then show the same actions somewhere visible as well, such as on the page of the file.

### Photo Album

::example{id=hold-menu-photos}

An action with `isDismissing` makes the lifted item disappear before `onAction` runs. Remove the item from your data there: the others close the gap. An item that is still in the list afterwards comes back, so a failed request needs no extra code. There is no question before a delete, so offer the way back in a toast.

### Open State

::example{id=hold-menu-open-state}

`onOpenChange` tells the outside, `useHoldMenu()` anything inside of `HoldMenu`. It can also `open()` and `close()` it.

### Custom Action

::example{id=hold-menu-custom-item}

`children` takes any content. With more than one or two words in it, give `textValue` for the letter keys.

## Customization

### Tailwind CSS

::example{id=hold-menu-custom-styles}

### Global CSS

```css
@layer components {
  .hold-menu {
    @apply border border-border shadow-none;

    --hold-menu-radius: var(--radius-lg);
  }

  .hold-menu__backdrop {
    @apply bg-backdrop backdrop-blur-none;
  }
}
```

## Decisions

- The lifted item is a copy. It looks the same as the item, a canvas and styles that come from around the item included, but nothing in it can be pressed, and a video in it stands at its start.
- Your `onClick`, `onKeyDown` and `onContextMenu` run first, and `preventDefault()` in the last two keeps the menu closed. A hold is not a click: turn it off with `isDisabled`.
- An action with `href` calls `onAction` too.

## Styling Reference

### CSS Classes

- `.hold-menu__trigger`, `.hold-menu__area` - The item in its place.
- `.hold-menu__button` - The three dots.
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
- `[data-slot]`: `hold-menu-trigger`, `hold-menu-area`, `hold-menu-button`, `hold-menu-layer`, `hold-menu`, `hold-menu-item`.

## API Reference

See the [full module API](/api/rivetjs/ui/hold-menu/) for every named export and prop type.

### HoldMenu

| Prop           | Type                        | Default | Description                                                  |
| -------------- | --------------------------- | ------- | ------------------------------------------------------------ |
| `isDisabled`   | `boolean`                   | `false` | Nothing opens                                                |
| `isSilent`     | `boolean`                   | `false` | No vibration when it opens and when the finger reaches a row |
| `onOpenChange` | `(isOpen: boolean) => void` | -       | The menu opened or closed                                    |

### HoldMenu.Trigger

| Prop      | Type                          | Default    | Description                                                |
| --------- | ----------------------------- | ---------- | ---------------------------------------------------------- |
| `onClick` | `(event: MouseEvent) => void` | -          | What a short press does. Without it a press opens the menu |
| `render`  | `(props, state) => Element`   | a `button` | Your own element, for example a link                       |

### HoldMenu.Area

Takes `div` props. Give it to an item with links, buttons or fields in it, in place of the trigger.

### HoldMenu.Button

| Prop         | Type                        | Default     | Description                    |
| ------------ | --------------------------- | ----------- | ------------------------------ |
| `children`   | `Content`                   | three dots  | An icon or words               |
| `aria-label` | `string`                    | `"Actions"` | Its name, when it has no words |
| `render`     | `(props, state) => Element` | a `button`  | Your own element               |

### HoldMenu.Menu

| Prop            | Type     | Default     | Description            |
| --------------- | -------- | ----------- | ---------------------- |
| `aria-label`    | `string` | the trigger | Name of the menu       |
| `backdropClass` | `string` | -           | For the page behind it |

Also takes `div` props.

### HoldMenu.Item

| Prop           | Type                        | Default     | Description                                |
| -------------- | --------------------------- | ----------- | ------------------------------------------ |
| `children`     | `Content`                   | -           | One or two words                           |
| `icon`         | `Content`                   | -           | At the end of the row                      |
| `color`        | `"default" \| "danger"`     | `"default"` | Text and icon                              |
| `isDismissing` | `boolean`                   | `false`     | The item disappears before `onAction` runs |
| `isDisabled`   | `boolean`                   | `false`     | The action does nothing                    |
| `onAction`     | `() => void`                | -           | The finger let go on it, or it was pressed |
| `href`         | `string`                    | -           | The action is a link                       |
| `textValue`    | `string`                    | its text    | Name for the letter keys                   |
| `render`       | `(props, state) => Element` | a `button`  | Your own element                           |

`state`, and what `useHoldMenu()` returns, has `isOpen()`, `open()` and `close()`. Every part takes `ref` and the props of its element.

## Accessibility

- The trigger is a button that says it has a menu. Enter, Space, Shift + F10 and the context menu key open it. With your own `onClick`, Enter and Space do what a press does.
- `HoldMenu.Area` is no button. Put a `HoldMenu.Button` in or beside it, and give `HoldMenu.Menu` an `aria-label`.
- Focus moves into the menu and comes back to where it was. Arrow keys, Home, End and the first letter move between actions; Escape closes.
- After a dismissal focus goes to the item that took the place.
- Holding neither selects text nor opens the preview of the system.
- With reduced motion the item is at its new place at once.
- Holding is hidden. Do not make it the only way to something people need.

## Related Components

- [ContextMenu](/components/context-menu/): A menu at the mouse, for areas.
- [SwipeActions](/components/swipe-actions/): One or two actions of a list row.
- [HoldFan](/components/hold-fan/): Three to five actions around the finger, when an icon says enough.
- [SelectGrid](/components/select-grid/): The same action for many photos at once.
- [Toast](/components/toast/): Undo after a dismissal.
