---
title: FloatingToc
description: "A floating table of contents: compact section bars that open a list of sections on hover or press."
template: reference
status: experimental
related: [components/hover-card, components/popover]
---

`FloatingToc` shows one short bar per section and opens a floating list of sections on hover (or on press). Which section is active is your state: pass `active` to the bars and items, for example from an `IntersectionObserver` (see [In Page Context](#in-page-context)).

## Usage

```tsx
import { FloatingToc } from "@rivetjs/ui/floating-toc";
```

::example{id=floating-toc-basic}

## Anatomy

```tsx
import { FloatingToc } from "@rivetjs/ui/floating-toc";

export default function Anatomy() {
  return (
    <FloatingToc>
      <FloatingToc.Trigger>
        <FloatingToc.Bar active />
        <FloatingToc.Bar />
      </FloatingToc.Trigger>
      <FloatingToc.Content aria-label="On this page">
        <FloatingToc.Item active>Overview</FloatingToc.Item>
        <FloatingToc.Item>Installation</FloatingToc.Item>
      </FloatingToc.Content>
    </FloatingToc>
  );
}
```

Additional exported parts: `FloatingToc.Root`.

## Examples

### Hierarchical

::example{id=floating-toc-hierarchical}

### Press Mode

::example{id=floating-toc-press-mode}

### Press Mode In Page

::example{id=floating-toc-press-mode-in-page}

`triggerMode="press"` with the [In Page Context](#in-page-context) wiring: the list opens on press (touch friendly) and an item scrolls to its section.

### Left Placement

::example{id=floating-toc-left}

### Left Aligned Bars

::example{id=floating-toc-left-bars}

`data-placement="left"` on `FloatingToc.Trigger` grows the bars from the left edge while the TOC stays on the right (the list still opens to the left). The root `placement` sets both.

### Custom Delays

::example{id=floating-toc-delays}

### Controlled

::example{id=floating-toc-controlled}

### In Page Context

::example{id=floating-toc-in-page}

### Virtualized

::example{id=floating-toc-virtualized}

For hundreds of sections, render a fixed window of bars around the active one and put a [virtualized ListBox](/components/list-box/) in `FloatingToc.Content`: only the rows in view are rendered. Its selection is the active section; close the list from `onSelectionChange` through a controlled `isOpen` signal.

## Styling Reference

The component’s parts emit these additional `data-slot` values: `floating-toc-trigger`, `floating-toc-content`, `floating-toc-list`.

### CSS Classes

- `.floating-toc__trigger` - The bar stack; hover / press target.
- `.floating-toc__bar` - One section bar (the line is `::after`).
- `.floating-toc__content` - The floating box: corner, shadow and width of a [Dropdown](/components/dropdown/).
- `.floating-toc__list` - The rows inside it; scrolls.
- `.floating-toc__item` - One section entry.

### Data Attributes

- `[data-placement="left|right"]` on the trigger.
- `[data-active="true"]` on the active bar and item (`aria-current="location"` on the item).
- `[data-hovered="true"]`, `[data-pressed="true"]`, `[data-focus-visible="true"]` on items and the trigger.
- `[data-entering="true"]`, `[data-exiting="true"]`, `[data-placement]` on the content.

### CSS Variables

- `--floating-toc-bar-width` (16px), `--floating-toc-bar-active-width` (24px), `--floating-toc-bar-height` (2px), `--floating-toc-bar-level-step` (3px), `--floating-toc-bar-gap` (12px) on the trigger.
- `--floating-toc-item-indent` (0.75rem) on the content; `--floating-toc-level` on each bar and item (set from `level`).
- `--floating-toc-inner` on the content - Corner of the rows: the corner of the box minus its padding.

## API Reference

See the [full module API](/api/rivetjs/ui/floating-toc/) for every named export and part prop type.

### FloatingToc

The cdk `DialogTrigger`.

| Prop           | Type                         | Default   | Description                                     |
| -------------- | ---------------------------- | --------- | ----------------------------------------------- |
| `placement`    | `"left" \| "right"`          | `"right"` | Side of the page                                |
| `triggerMode`  | `"hover" \| "press"`         | `"hover"` | What opens the list                             |
| `isOpen`       | `boolean \| Signal<boolean>` | -         | Controlled open state (a signal is two-way)     |
| `defaultOpen`  | `boolean`                    | -         | Initial open state                              |
| `onOpenChange` | `(open: boolean) => void`    | -         | Open state changed                              |
| `openDelay`    | `number`                     | `200`     | Hover delay before opening (ms)                 |
| `closeDelay`   | `number`                     | `300`     | Delay before closing once the pointer left (ms) |

### FloatingToc.Trigger

A cdk `Button` (`aria-label` defaults to "Table of contents"). `data-placement` defaults to the root `placement`; pass it to align the bars independently.

### FloatingToc.Bar

| Prop     | Type      | Default | Description                            |
| -------- | --------- | ------- | -------------------------------------- |
| `active` | `boolean` | -       | The current section                    |
| `level`  | `number`  | `1`     | Nesting depth; deeper bars are shorter |

### FloatingToc.Content

The cdk `Popover` (`offset` 8, placement from the root: `"left top"` for a right TOC, `"right top"` for a left one; flips when there is no room). Hover mode: a non-modal popover (no dialog role, so `id` is not rendered); press mode: a dialog.

| Prop         | Type      | Default | Description                                                                                                             |
| ------------ | --------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| `isAnimated` | `boolean` | `true`  | The panel comes out of the bars and goes back into them, one mark follows the pointer. `false`: a short fade. Read once |

### FloatingToc.Item

A cdk `Button`; a press also closes the list (both modes).

| Prop     | Type      | Default | Description                              |
| -------- | --------- | ------- | ---------------------------------------- |
| `active` | `boolean` | -       | The current section                      |
| `level`  | `number`  | `1`     | Nesting depth; deeper items are indented |

## Accessibility

The trigger is a button named “Table of contents” by default. Items are buttons; pressing an item closes the popover. Supply an `onPress` handler to navigate to the section and meaningful item text. Hover-mode content is non-modal.

## Related Components

- [HoverCard](/components/hover-card/)
- [Popover](/components/popover/)
