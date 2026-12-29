---
title: ToggleButtonGroup
description: "Groups multiple ToggleButtons into a unified control, allowing users to select one or multiple options."
template: reference
status: experimental
related: [components/toggle-button, components/button-group, components/button]
---

`ToggleButtonGroup` manages the selection of the [ToggleButtons](toggle-button.md) inside it. With `selectionMode="single"` it is a radio group; with `"multiple"` a toolbar. Behaviour is the [cdk ToggleButtonGroup](site:cdk/components/toggle-button-group/): one Tab stop, arrow keys between buttons.

Notes:

- `class`, not `className`.
- `selectedKeys` may be a two-way signal.
- `isDisabled` and `orientation` are live: styles, ARIA and arrow keys follow. `selectionMode` is read once.

## Usage

```tsx
import { ToggleButtonGroup } from "@rivetjs/ui/toggle-button-group";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
```

::example{id=toggle-button-group-basic}

## Anatomy

```tsx
import { ToggleButtonGroup } from "@rivetjs/ui/toggle-button-group";
import { ToggleButton } from "@rivetjs/ui/toggle-button";

export default () => (
  <ToggleButtonGroup selectionMode="multiple">
    <ToggleButton id="first">First</ToggleButton>
    <ToggleButton id="second">
      <ToggleButtonGroup.Separator />
      Second
    </ToggleButton>
    <ToggleButton id="third">
      <ToggleButtonGroup.Separator />
      Third
    </ToggleButton>
  </ToggleButtonGroup>
);
```

Additional exported parts: `ToggleButtonGroup.Root`.

## Examples

### Sizes

::example{id=toggle-button-group-sizes}

### Orientation

::example{id=toggle-button-group-orientation}

### Full Width

::example{id=toggle-button-group-full-width}

### Disabled

::example{id=toggle-button-group-disabled}

### Without Separator

Simply omit the `<ToggleButtonGroup.Separator />` component from your buttons.

::example{id=toggle-button-group-without-separator}

### Detached

Use `isDetached` to separate buttons with gaps instead of connecting them.

::example{id=toggle-button-group-attached}

### Selection Mode

Use `selectionMode="single"` for mutually exclusive choices or `selectionMode="multiple"` for independent toggles.

::example{id=toggle-button-group-selection-mode}

### Motion

The buttons never move, what is chosen does:

- One choice: a mark glides from the old button to the new one, a word takes the chosen colour where the mark covers it.
- Several: chosen neighbours are one shape. It grows out of a neighbour, meets from both sides, parts in the middle, and turns round when you change your mind on the way.
- `isDetached`: every button grows and shrinks its own mark.

It works with your own styles: a chosen button is painted by its own `background-color`, frame and corners, and the motion reads them. A chosen button with a gradient, a picture or a shadow changes at once. `isAnimated={false}` or `prefers-reduced-motion`: everything changes at once.

### Controlled

::example{id=toggle-button-group-controlled}

### Note

- ToggleButtonGroup uses React Context to pass `size` to all child ToggleButton components
- Each ToggleButton must have a unique `id` prop that corresponds to the keys used in `selectedKeys` / `defaultSelectedKeys`
- `isDisabled` disables every ToggleButton in the group, `isDisabled={false}` on a button does not switch it back on; `isDisabled` on one button disables only that one
- An attached group paints one track and holds its chosen buttons 3 px inside; chosen neighbours lose the corners between them
- Heights of the group: 36 px (`sm` 32, `lg` 40), below the `md` breakpoint 40 (36, 44), under a finger 44 (40, 48), and at least 44 px of every button can be hit
- Add `<ToggleButtonGroup.Separator />` inside each ToggleButton (except the first) to show dividers between buttons
- Use `disallowEmptySelection` with `selectionMode="single"` to ensure one option is always selected

## Customization

### Tailwind CSS

::example{id=toggle-button-group-custom-styles}

### Global CSS

To customize the ToggleButtonGroup component classes, you can use the `@layer components` directive.
[Learn more](https://tailwindcss.com/docs/adding-custom-styles#adding-component-classes).

```css
@layer components {
  .toggle-button-group {
    /* corners of the group; those of the buttons follow */
    --toggle-button-group-radius: var(--radius-lg);
    /* how far a chosen button stays inside */
    --toggle-button-group-padding: 2px;
  }

  .toggle-button-group__separator {
    @apply opacity-25;
  }

  .toggle-button-group--full-width {
    @apply w-full;
  }
}
```

## Styling Reference

The component’s parts emit these additional `data-slot` values: `toggle-button-group-separator`.

Rivet UI follows the [BEM](https://getbem.com/) methodology to ensure component variants and states are reusable and easy to customize.

### CSS Classes

The ToggleButtonGroup component uses these CSS classes ([View source styles](https://github.com/N1XUS/rivetjs/blob/main/libs/ui/styles/components/toggle-button-group.css)):

#### Base & Layout Classes

- `.toggle-button-group` - Base container styles
- `.toggle-button-group--horizontal` - Horizontal orientation
- `.toggle-button-group--vertical` - Vertical orientation
- `.toggle-button-group--full-width` - Full width modifier
- `.toggle-button-group__separator` - Separator element between buttons

#### Modifier Classes

- `.toggle-button-group--detached` - Detached mode (separated buttons with gaps)

#### CSS Variables

- `--toggle-button-group-radius` - Corners of the group (default `var(--radius-3xl)`); buttons take this minus the padding
- `--toggle-button-group-padding` - Room between the group and a chosen button (default `3px`)

An attached group paints the track itself, its buttons that are not chosen are transparent. For another track give the group a background (`class="bg-surface"`).

## API Reference

See the [full module API](/api/rivetjs/ui/toggle-button-group/) for every named export and part prop type.

### ToggleButtonGroup

Inherits from [React Aria ToggleButtonGroup](https://react-aria.adobe.com/ToggleButtonGroup).

| Prop                     | Type                         | Default        | Description                                      |
| ------------------------ | ---------------------------- | -------------- | ------------------------------------------------ |
| `selectionMode`          | `"single" \| "multiple"`     | `"single"`     | Whether one or multiple buttons can be selected  |
| `selectedKeys`           | `Iterable<Key>`              | -              | Controlled selection state                       |
| `defaultSelectedKeys`    | `Iterable<Key>`              | -              | Default selected keys (uncontrolled)             |
| `onSelectionChange`      | `(keys: Set<Key>) => void`   | -              | Called when selection changes                    |
| `disallowEmptySelection` | `boolean`                    | `false`        | Prevents clearing all selections                 |
| `orientation`            | `"horizontal" \| "vertical"` | `"horizontal"` | Layout direction                                 |
| `size`                   | `"sm" \| "md" \| "lg"`       | `"md"`         | Size propagated to child ToggleButtons           |
| `isDetached`             | `boolean`                    | `false`        | Whether buttons are visually separated with gaps |
| `fullWidth`              | `boolean`                    | `false`        | Whether the group fills available width          |
| `isDisabled`             | `boolean`                    | `false`        | Disables all buttons in the group                |
| `isAnimated`             | `boolean`                    | `true`         | What is chosen moves; `false`: at once           |
| `class`                  | `string`                     | -              | Additional CSS classes                           |

### ToggleButtonGroup.Separator

| Prop    | Type     | Default | Description            |
| ------- | -------- | ------- | ---------------------- |
| `class` | `string` | -       | Additional CSS classes |

::api{symbol="@rivetjs/ui/toggle-button-group#ToggleButtonGroupRootProps"}

## Accessibility

| Key                                | Action                                            |
| ---------------------------------- | ------------------------------------------------- |
| :kbd[Tab]                          | Moves focus into and out of the group (one stop). |
| :kbd[ArrowLeft] / :kbd[ArrowRight] | Previous / next button (horizontal).              |
| :kbd[ArrowUp] / :kbd[ArrowDown]    | Previous / next button (vertical).                |
| :kbd[Space] / :kbd[Enter]          | Toggle the focused button.                        |

Name the group with `aria-label`.

## Related Components

- [ToggleButton](/components/toggle-button/): Interactive toggle control for on/off states.
- [ButtonGroup](/components/button-group/): Group related buttons together.
- [Button](/components/button/): Allows a user to perform an action.
