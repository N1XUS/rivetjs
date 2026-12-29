---
title: ActivityGrid
description: "A year of daily activity as a grid of squares, rendered on the server, with a tooltip per day."
template: reference
status: experimental
related: [components/bar-list, components/kpi, components/calendar, components/widget]
---

Use it to show rhythm: how often something happened over months. One square per day, one column per week, five levels. It answers "how regular" at a glance; for exact comparisons take a chart.

## Usage

```tsx
import { ActivityGrid } from "@rivetjs/ui/activity-grid";
```

::example{id=activity-grid-basic}

## Anatomy

```tsx
import { ActivityGrid } from "@rivetjs/ui/activity-grid";

export default () => (
  <ActivityGrid aria-label="Commits per day" data={[{ date: "2026-12-23", count: 3 }]}>
    <ActivityGrid.Legend />
  </ActivityGrid>
);
```

`date` is a calendar day, `YYYY-MM-DD`, in the time zone your app counts in. Days you leave out count 0; two entries of one day are added up. Without `from` and `to` the grid ends on the last day in `data` and shows a year.

Additional exported parts: `ActivityGrid.Root`.

## Examples

### Profile Card

In a narrow place the grid scrolls sideways and starts at the last day, without a script and without a jump.

::example{id=activity-grid-profile}

### Weekdays, Colour and Language

The locale names months and weekdays and decides whether a week starts on Monday, Sunday or Saturday. `--activity-grid-color` sets the colour, `thresholds` your own levels.

::example{id=activity-grid-locale}

### Day Details

::example{id=activity-grid-day-details}

`onDayPress` runs on a press, Enter and Space. `selectedDate` outlines a day and makes it the first stop of the Tab key.

### Custom Tooltip

::example{id=activity-grid-custom-tooltip}

The function gets an accessor with the day that is pointed at. `tooltip={null}` turns the tooltip off. Screen readers hear `dayLabel`, not the tooltip.

## Customization

### Tailwind CSS

::example{id=activity-grid-custom-styles}

### Global CSS

```css
@layer components {
  .activity-grid {
    --activity-grid-color: var(--color-violet-600);
  }

  .activity-grid__month {
    font-weight: 600;
  }
}
```

## Levels

Without `thresholds` the days with a count are split into four equal groups, so one record day does not wash out the rest. `thresholds={[2, 5, 8]}` makes 1 level one, 2 to 4 level two, 5 to 7 level three and 8 or more level four. Set them when two grids must be comparable.

## Styling Reference

### CSS Classes

- `.activity-grid` - The column of grid and legend.
- `.activity-grid__scroller`, `.activity-grid__grid` - Sideways scroller and the squares.
- `.activity-grid__month`, `.activity-grid__weekday` - Names.
- `.activity-grid__day` - One square.
- `.activity-grid__tooltip` - Added to `.tooltip`.
- `.activity-grid__legend`, `.activity-grid__scale`, `.activity-grid__swatches` - The scale.

### Data Attributes

- `[data-level="0".."4"]` and `[data-date]` on a day.
- `[aria-selected="true"]` on the day of `selectedDate`.
- `[data-pressable]` on the scroller - With `onDayPress`.
- `[data-weekdays="true"]` on the grid - Weekday names are shown.
- `[data-slot]`: `activity-grid`, `activity-grid-scroller`, `activity-grid-days`, `activity-grid-months`, `activity-grid-tooltip`, `activity-grid-legend`, `activity-grid-scale`.

### CSS Variables

- `--activity-grid-color` - Colour of level 4; the others are mixed with the surface. Default `var(--accent)`.
- `--activity-grid-day-size` - Largest size of a square. Default `16px`, never below 12px.
- `--activity-grid-day-radius` - Corners of a square. Default `3px`.

## API Reference

See the [full module API](/api/rivetjs/ui/activity-grid/) for every named export and prop type.

### ActivityGrid

| Prop           | Type                                                   | Default              | Description                                                                                      |
| -------------- | ------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------------ |
| `data`         | `{ date: string; count: number }[]`                    | -                    | Counts per day, in any order                                                                     |
| `from`         | `string`                                               | 52 weeks before `to` | First day                                                                                        |
| `to`           | `string`                                               | last day in `data`   | Last day                                                                                         |
| `thresholds`   | `[number, number, number]`                             | quartiles            | Smallest counts of levels 2, 3 and 4                                                             |
| `dayLabel`     | `(count, date, iso) => string`                         | `"Mar 4, 2026: 3"`   | Name of a day, in the tooltip and for screen readers; `date` is formatted, `iso` is `YYYY-MM-DD` |
| `onDayPress`   | `(day: ActivityGridDay) => void`                       | -                    | A day was pressed: its `date` and `count`                                                        |
| `selectedDate` | `string \| null`                                       | -                    | The day your page is about                                                                       |
| `tooltip`      | `null \| (day: () => ActivityGridDayState) => Content` | the name of the day  | Content of the tooltip: `date`, `count`, `level`, `label`                                        |
| `showWeekdays` | `boolean`                                              | `false`              | Shows every second weekday name                                                                  |
| `locale`       | `string`                                               | -                    | Overrides the `I18nProvider` locale                                                              |
| `aria-label`   | `string`                                               | `"Activity"`         | Name of the grid                                                                                 |
| `class`        | `string`                                               | -                    | Additional CSS classes                                                                           |

Also takes `div` props.

### ActivityGrid.Legend

| Prop            | Type      | Default             | Description                    |
| --------------- | --------- | ------------------- | ------------------------------ |
| `less` / `more` | `Content` | `"Less"` / `"More"` | Words at the ends of the scale |
| `children`      | `Content` | -                   | Before the scale, e.g. a total |

Also takes `div` props.

## Accessibility

- A `role="grid"` with a row per weekday and a named cell per day: screen readers can walk it as a table.
- One tab stop, on the last day. Arrow keys move by day and week, Page Up and Page Down by four weeks, Home and End to the ends of the row, with Ctrl (Cmd) to the first and last day.
- The tooltip opens on hover and on focus and closes with Escape. It moves as [Tooltip](/components/tooltip/) does; from day to day the words change at once and the box glides. It repeats the name of the day, so it is hidden from screen readers.
- With `selectedDate`, that day is the tab stop and is announced as selected.
- Write `dayLabel` as a sentence ("3 commits on Mar 4, 2026"): the levels are a colour scale only.

## Related Components

- [BarList](/components/bar-list/): Ranked values.
- [AnimatedNumber](/components/animated-number/#with-other-components): A dashboard with this grid.
- [Calendar](/components/calendar/): Picking a day.
- [Widget](/components/widget/): Frame for a dashboard tile.
