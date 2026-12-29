---
title: BarList
description: "A ranked list with a bar behind each row; rows move when the order changes."
template: reference
status: experimental
related: [components/animated-number, components/kpi, components/widget, components/activity-grid]
---

Use it for a ranking of about three to ten things: pages, countries, sources. Label, bar and value share one row, so nobody has to look up a legend. When the order changes the rows move to their new rank.

## Usage

```tsx
import { BarList } from "@rivetjs/ui/bar-list";
```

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

Rows are sorted by value, largest first. Instead of `items` you can write `BarList.Item` parts; they stay in your order and need a `max`, the value of a full bar. A function as the child draws one row of `items`; order and motion stay.

Additional exported parts: `BarList.Root`.

## Examples

### Period switch

When a filter changes the data, the moving rows show who overtook whom. `renderValue` draws the value, here with [AnimatedNumber](/components/animated-number/).

::example{id=bar-list-period}

### Order

::example{id=bar-list-sort}

### Press a row

::example{id=bar-list-filter}

### Custom row

::example{id=bar-list-custom-row}

### Links and icons

Rows with an `href` are links to the report behind them.

::example{id=bar-list-links}

## Customization

### Tailwind CSS

::example{id=bar-list-custom-styles}

### Global CSS

```css
@layer components {
  .bar-list {
    --bar-list-color: var(--success);
  }

  .bar-list__bar,
  .bar-list__row {
    @apply rounded-sm;
  }
}
```

`--bar-list-color` is set on the list, so give it to `.bar-list` itself, not to a parent.

### Router links

`render` on `BarList.Item` draws the element of the row. Spread what it gets on one element.

```tsx
import { BarList } from "@rivetjs/ui/bar-list";

export default () => (
  <BarList aria-label="Reports" max={20}>
    <BarList.Item label="Orders" value={12} href="/orders" render={(props) => <a {...props} data-prefetch="" />} />
  </BarList>
);
```

## Decisions

- A row with `href` is a link, also when it has `onPress`. For both use `linkProps={{ onClick }}`.
- Two rows with the same label need an `id`, or they count as one.
- Without `max` the longest bar belongs to the largest value, so all bars change when it does.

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

| Prop          | Type                                     | Default        | Description                                                                                           |
| ------------- | ---------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------- |
| `items`       | `BarListEntry[]`                         | -              | `label`, `value`, optional `href`, `linkProps`, `onPress`, `icon`, and `id` when two labels are equal |
| `sort`        | `"descending" \| "ascending" \| "none"`  | `"descending"` | Order of the rows                                                                                     |
| `max`         | `number`                                 | largest value  | The value of a full bar                                                                               |
| `format`      | `NumberValue` format props               | -              | Format of the values                                                                                  |
| `renderValue` | `(item: () => BarListEntry) => Content`  | -              | Draws the value of a row                                                                              |
| `isAnimated`  | `boolean`                                | `true`         | `false`: rows jump to their new place                                                                 |
| `children`    | `Content`, or `(item, index) => Content` | -              | `BarList.Item` parts without `items`, or what draws one row of them                                   |
| `class`       | `string`                                 | -              | Additional CSS classes                                                                                |

Also takes `ol` props.

### BarList.Item

| Prop        | Type                     | Default               | Description                         |
| ----------- | ------------------------ | --------------------- | ----------------------------------- |
| `label`     | `Content`                | -                     | The label                           |
| `value`     | `number`                 | -                     | The value                           |
| `href`      | `string`                 | -                     | Makes the row a link                |
| `linkProps` | attributes of `a`        | -                     | Of that link: `target`, `rel`, …    |
| `onPress`   | `() => void`             | -                     | Makes a row without `href` a button |
| `render`    | `(props) => JSX.Element` | -                     | Draws the element of the row        |
| `icon`      | `Content`                | -                     | Before the label                    |
| `children`  | `Content`                | the formatted `value` | Draws the value                     |

Also takes `li` props.

## Accessibility

- An ordered list with a name: a screen reader says the number of rows and reads label and value. The bars are hidden, they repeat the value.
- Rows keep their identity when they move, so focus stays on the same row.
- With reduced motion rows and bars change at once.

## Related Components

- [AnimatedNumber](/components/animated-number/): Values that roll.
- [ActivityGrid](/components/activity-grid/): Activity per day.
- [Kpi](/components/kpi/): One metric. All of them together: [dashboard](/components/animated-number/#with-other-components).
