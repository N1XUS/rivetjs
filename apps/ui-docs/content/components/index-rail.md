---
title: IndexRail
description: "Letters beside a long list. Run a thumb along them to reach a section."
template: reference
status: experimental
related: [components/list-view, components/search-field, components/floating-toc, components/swipe-actions]
---

Use it for long sorted lists that people know by the first letter, like contacts or towns. A list of two or three screens does not need it. For headings of an article use [FloatingToc](/components/floating-toc/).

## Usage

::example{id=index-rail-basic}

## Anatomy

```tsx
import { IndexRail } from "@rivetjs/ui/index-rail";

export default () => (
  <div class="relative">
    <div id="names" class="h-96 overflow-y-auto pe-11">
      <section data-index-section="A">Ada, Amir, Anna</section>
      <section data-index-section="B">Bea, Boris</section>
    </div>
    <IndexRail target="names" sections={["A", "B"]} />
  </div>
);
```

- Mark each section with `data-index-section`. Mark the whole section, not a sticky heading.
- `target` is the id of the scroll container. Without it the page scrolls.
- The rail lies on the end edge of the nearest positioned box, 44 px wide. Leave that space free in the list with `pe-11`.

## Examples

### Contacts

::example{id=index-rail-contacts}

Build `sections` from what the list shows. When a search leaves out a letter, it leaves the rail too.

### Months of a page

::example{id=index-rail-months}

`label` is what the rail shows, `name` is what a screen reader says, and `value` ties both to the section. Several letters may look the same. `class="fixed"` keeps the rail in place while the page scrolls. A heading that sticks to the top needs `scroll-padding-top` on what scrolls.

## Letters and dots

Letters are at least 26 px apart. When there is no room for all, the rail shows every second or third one and dots between them. The first and the last letter are always there. Under a thumb the letters around it open, so every section can be reached, also in a low list. This is CSS, so it is right from the first paint and after every resize.

## Lists that render only what is visible

A section that is not in the page cannot be found. Leave out `data-index-section` and scroll in `onSectionChange` with the method of your list.

## With other components

- [SearchField](/components/search-field/): The shorter way when people know the name.
- [SwipeActions](/components/swipe-actions/): For the rows. The rail lies outside of them.
- [CollapsibleHeader](/components/collapsible-header/): Set `scroll-padding-top` to the height of its folded bar, 56 px.

## Styling Reference

### CSS Classes

- `.index-rail` - The rail.
- `.index-rail__letter` - One button.
- `.index-rail__label`, `.index-rail__dot` - What the button shows.

### CSS Variables

- `--index-rail-count` on the rail and `--index-rail-index` on a letter are written by the component.

### Data Attributes

- `[data-open]` on the rail - A thumb or the keyboard focus is on it.
- `[data-active]` on the rail - A thumb or a spring moves the letters.
- `[data-shown]` on a letter - While the rail is open: `true` is a letter, `false` a dot, `none` neither.
- `[data-disabled]` on the rail.
- `[data-slot]`: `index-rail`, `index-rail-letter`.

## API Reference

See the [full module API](/api/rivetjs/ui/index-rail/) for every named export and prop type.

### IndexRail

| Prop              | Type                                    | Default      | Description                                  |
| ----------------- | --------------------------------------- | ------------ | -------------------------------------------- |
| `sections`        | `(string \| IndexRailSection)[]`        | -            | One letter each. A string is value and label |
| `target`          | `string \| (() => HTMLElement \| null)` | the page     | Id of the scroll container, or a function    |
| `onSectionChange` | `(section: string) => void`             | -            | Another letter was reached                   |
| `isDisabled`      | `boolean`                               | `false`      | Dimmed, no gestures and keys                 |
| `isSilent`        | `boolean`                               | `false`      | No vibration                                 |
| `aria-label`      | `string`                                | `"Sections"` | Name of the group                            |

### IndexRailSection

| Field   | Type     | Default | Description                          |
| ------- | -------- | ------- | ------------------------------------ |
| `value` | `string` | -       | `data-index-section` of the section  |
| `label` | `string` | `value` | What the rail shows, a letter or two |
| `name`  | `string` | `label` | Name for screen readers              |

It takes the props of a `div` too. For your own markup, use [`attachIndexRail`](https://cdk.rivetjs.severyn.pro/foundations/index-rail/).

## Accessibility

- The rail is one tab stop. The arrow keys, Home and End move along the letters and take the list with them.
- Enter moves the focus into the section. Give the section an `aria-label`, so a screen reader says where it is.
- A screen reader reaches every letter as a button, also those that are dots.
- With reduced motion the letters open at once.
- Right to left: the rail is on the left.

## Related Components

- [FloatingToc](/components/floating-toc/): Headings of a page.
- [ListView](/components/list-view/): Rows that can be selected.
- [ScrollShadow](/components/scroll-shadow/): Shows that a list goes on.
