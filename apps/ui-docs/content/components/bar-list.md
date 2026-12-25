---
title: BarList
description: "A ranked list with a bar behind each row; rows move when the order changes."
template: reference
status: experimental
related: [components/animated-number, components/kpi, components/widget, components/activity-grid]
---

Use it for a ranking of about three to ten things: pages, countries, sources. Label, bar and value share one row, so nobody has to look up a legend. When the order changes the rows move to their new rank.

## Usage

::example{id=bar-list-basic}

## Anatomy

```tsx
import { BarList } from "@rivetjs/ui/bar-list";

export default () => (
  <BarList
    aria-label="Views by page"
    items={[
      { label: "Docs", value: 1240 },
      { label: "Blog", value: 610 },
    ]}
  />
);
```

Rows are sorted by value, largest first. Instead of `items` you can write `BarList.Item` parts; they stay in your order and need a `max`.

Additional exported parts: `BarList.Root`.

## Examples

### Period switch

When a filter changes the data, the moving rows show who overtook whom. `renderValue` draws the value, here with [AnimatedNumber](/components/animated-number/).

::example{id=bar-list-period}

### Links and icons

Rows with an `href` are links to the report behind them.

::example{id=bar-list-links}

## With other components

See the [dashboard with KpiGroup, Widget and ActivityGrid](/components/animated-number/#with-other-components).

## Styling Reference

### CSS Classes

- `.bar-list`, `.bar-list__item`, `.bar-list__row` - List, item and its link or box.
- `.bar-list__bar` - The bar behind the row.
- `.bar-list__label`, `.bar-list__text`, `.bar-list__value` - Icon and label, the label's text, the value.

### Data Attributes

- `[data-slot]`: `bar-list`, `bar-list-item`, `bar-list-row`, `bar-list-bar`, `bar-list-label`, `bar-list-value`.

### CSS Variables

- `--bar-list-color` - Colour the bars are a tint of. Default `var(--accent-soft-foreground)`.
- `--bar-list-share` on the bar - Its share of the full width, 0 to 1.

## API Reference

See the [full module API](/api/rivetjs/ui/bar-list/) for every named export and prop type.

### BarList

| Prop          | Type                                    | Default        | Description                                                                   |
| ------------- | --------------------------------------- | -------------- | ----------------------------------------------------------------------------- |
| `items`       | `BarListEntry[]`                        | -              | `label`, `value`, optional `href`, `icon`, and `id` when two labels are equal |
| `sort`        | `"descending" \| "ascending" \| "none"` | `"descending"` | Order of the rows                                                             |
| `max`         | `number`                                | largest value  | The value of a full bar                                                       |
| `format`      | `NumberValue` format props              | -              | Format of the values                                                          |
| `renderValue` | `(item: () => BarListEntry) => Content` | -              | Draws the value of a row                                                      |
| `isAnimated`  | `boolean`                               | `true`         | `false`: rows jump to their new place                                         |
| `children`    | `Content`                               | -              | `BarList.Item` parts, without `items`                                         |
| `class`       | `string`                                | -              | Additional CSS classes                                                        |

Also takes `ol` props.

### BarList.Item

| Prop       | Type      | Default               | Description          |
| ---------- | --------- | --------------------- | -------------------- |
| `label`    | `Content` | -                     | The label            |
| `value`    | `number`  | -                     | The value            |
| `href`     | `string`  | -                     | Makes the row a link |
| `icon`     | `Content` | -                     | Before the label     |
| `children` | `Content` | the formatted `value` | Draws the value      |

Also takes `li` props.

## Accessibility

- An ordered list with a name: a screen reader says the number of rows and reads label and value. The bars are hidden, they repeat the value.
- Rows keep their identity when they move, so focus stays on the same row.
- With reduced motion rows and bars change at once.

## Related Components

- [AnimatedNumber](/components/animated-number/): Values that roll.
- [ActivityGrid](/components/activity-grid/): Activity per day.
- [Kpi](/components/kpi/): One metric.
