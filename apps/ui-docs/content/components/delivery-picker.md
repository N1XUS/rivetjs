---
title: DeliveryPicker
description: "A delivery day on columns as high as the day is dear, with a time or a place under it, and a goal from which it is free."
template: reference
status: experimental
related: [components/price-range, components/promo-code, components/order-tracker, components/calendar, components/segment]
---

Use it in a checkout when the days cost different amounts. Somebody sees at once which day is cheap, slides along the days, and picks a time or a place. The behaviour alone, for your own markup: [`@rivetjs/cdk/delivery-picker`](site:cdk/foundations/delivery-picker/).

## Usage

```tsx
import { DeliveryPicker } from "@rivetjs/ui/delivery-picker";
```

::example{id=delivery-picker-basic}

## Anatomy

```tsx
<DeliveryPicker ways={ways} currency="EUR" goal={12000} spent={10800}>
  <DeliveryPicker.Goal>
    <DeliveryPicker.GoalText />
    <DeliveryPicker.GoalBar />
  </DeliveryPicker.Goal>
  <DeliveryPicker.Ways />
  <DeliveryPicker.Days>
    {(day) => (
      <DeliveryPicker.Day day={day()}>
        <DeliveryPicker.DayPrice />
        <DeliveryPicker.DayWeekday />
        <DeliveryPicker.DayNumber />
      </DeliveryPicker.Day>
    )}
  </DeliveryPicker.Days>
  <DeliveryPicker.Options>
    {(option) => (
      <DeliveryPicker.Option option={option()}>
        <DeliveryPicker.OptionName />
        <DeliveryPicker.OptionDetail />
      </DeliveryPicker.Option>
    )}
  </DeliveryPicker.Options>
  <DeliveryPicker.Summary>
    <DeliveryPicker.Chosen />
    <DeliveryPicker.Cost />
  </DeliveryPicker.Summary>
</DeliveryPicker>
```

Without children all parts are there: `Goal` when `goal` is given, `Ways` when there is more than one way, `Options` when a way has some.

A way is an address: to the door, to a shop, to a locker. Each has its own days, prices and options.

| Field              | Says                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| `days[].price`     | What the day costs, in the smallest unit: `490` is €4.90                           |
| `days[].isClosed`  | Nothing is delivered. The day stays in its place, with a dash                      |
| `days[].full`      | The options that are taken on this day. When all of them are, the day is closed    |
| `options[].extra`  | What the option costs on top of the day. It is paid also when the delivery is free |
| `options[].detail` | The small line: "4 min walk". Without it, what the option costs                    |

## Examples

### Until it is free

::example{id=delivery-picker-goal}

### Disabled

::example{id=delivery-picker-disabled}

### Controlled

::example{id=delivery-picker-controlled}

### More than a week

::example{id=delivery-picker-weeks}

Up to seven days a finger slides along them. From eight on the list scrolls, and a scroll never chooses a day.

### Custom Day

::example{id=delivery-picker-custom-day}

Keep `DayNumber` at the bottom, because the circle goes there. When no day has it there is no circle, and the chosen day gets a background. `formatDay` writes "Today".

### Custom Option

::example{id=delivery-picker-custom-option}

What you write in an option is also its name for a screen reader. A button or a link in it keeps its press.

### Custom Layout

::example{id=delivery-picker-custom-layout}

### In a form

::example{id=delivery-picker-form}

`name="delivery"` sends `delivery.way`, `delivery.date` and `delivery.option`. When all days cost the same there are no columns.

### Another language

::example{id=delivery-picker-local}

Dates and prices follow `locale`, all other words are `labels`. `labels.freeDay` stands on a column, where there is room for about six letters.

### The total

`onChange` gives the choice and its price. For a bill that also follows the bag, work it out with the same function the picker uses:

```tsx
import { deliveryPrice, type DeliveryValue, type DeliveryWay } from "@rivetjs/ui/delivery-picker";

export const total = (ways: DeliveryWay[], goods: number, delivery: DeliveryValue) => goods + deliveryPrice({ ways, goal: 12000, spent: goods }, delivery);
```

## Customization

### Tailwind CSS

::example{id=delivery-picker-custom-styles}

### Global CSS

```css
@layer components {
  .delivery-picker {
    --delivery-color: var(--success);
    --delivery-height: 72px;
    --delivery-radius: 8px;
  }

  .delivery-picker__chosen {
    @apply font-normal;
  }
}
```

The variables are set on the root, so give them to `.delivery-picker` itself, not to a parent.

## Decisions

- A wished option is remembered for each way. When the next day has it again, it comes back.
- Another way keeps the day, if something is delivered then.
- When the chosen day or option disappears from `ways`, the first one that can be had takes its place, and `onChange` says so.
- A free delivery keeps the old prices behind the days, crossed out. The bar reaches the goal first, then the columns sink.
- The dates are days of a calendar, without a time zone.
- The options take as many rows as the chosen way needs. When another way needs more or fewer, what is below moves along.
- `isSilent` turns off the ticks in the hand, which only a phone has.

## Styling Reference

### CSS Classes

- `.delivery-picker` - The root.
- `.delivery-picker__goal`, `.delivery-picker__goal-text`, `.delivery-picker__goal-track`, `.delivery-picker__goal-bar` - How much is missing until it is free.
- `.delivery-picker__ways`, `.delivery-picker__segment`, `.delivery-picker__way` - The ways.
- `.delivery-picker__days`, `.delivery-picker__track`, `.delivery-picker__day` - The days. `__days` scrolls.
- `.delivery-picker__well`, `.delivery-picker__column`, `.delivery-picker__old-column`, `.delivery-picker__price` - The columns and their prices.
- `.delivery-picker__weekday`, `.delivery-picker__date` - The weekday and the date.
- `.delivery-picker__lit`, `.delivery-picker__lit-way`, `.delivery-picker__circle`, `.delivery-picker__lit-dates` - The circle, and all dates once more as they look inside it.
- `.delivery-picker__options`, `.delivery-picker__option`, `.delivery-picker__name`, `.delivery-picker__detail`, `.delivery-picker__mark` - The options, and the ring around the chosen one.
- `.delivery-picker__summary`, `.delivery-picker__chosen`, `.delivery-picker__cost` - The choice in words, and its price.
- `.delivery-picker__radio` - The native fields. They cover the days and options and cannot be seen.
- `.delivery-picker__status` - What a screen reader hears.

### CSS Variables

- `--delivery-color` - The circle, the ring, the bar and the chosen column.
- `--delivery-column-color`, `--delivery-chosen-color`, `--delivery-old-color`, `--delivery-chosen-old-color` - The columns.
- `--delivery-height` - The highest column.
- `--delivery-circle` - Radius of the circle.
- `--delivery-gap` - Between the options.
- `--delivery-radius` - Radius of an option and of the ring around the chosen one.

### Data Attributes

- `[data-free]` - The days cost nothing. Also on each day, from the moment its price says so.
- `[data-even]` - All days of a way cost the same.
- `[data-held]` - A finger slides along the days.
- `[data-none]`, `[data-no-option]` - Nothing, or no option, is chosen.
- `[data-scrolls]` - On the days, when there are more than seven.
- `[data-closed]`, `[data-full]` - On a day, on an option.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `delivery-picker`, `delivery-picker-goal`, `delivery-picker-ways`, `delivery-picker-days`, `delivery-picker-day`, `delivery-picker-options`, `delivery-picker-option`, `delivery-picker-summary`, `delivery-picker-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/delivery-picker/) for every named export and prop type.

### DeliveryPicker

| Prop                 | Type                                              | Default           | Description                                                                                    |
| -------------------- | ------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------- |
| `ways`               | `DeliveryWay[]`                                   | required          | The ways, their days, prices and options                                                       |
| `value`              | `DeliveryValue \| Signal<DeliveryValue> \| () =>` | -                 | `{ way, date, option }`. A signal is written too                                               |
| `defaultValue`       | `Partial<DeliveryValue>`                          | first open day    | The first choice, when nobody holds it                                                         |
| `onChange`           | `(value, price) => void`                          | -                 | With every day a finger passes, too                                                            |
| `onChangeEnd`        | `(value, price) => void`                          | -                 | The finger has let go: the moment to ask a server                                              |
| `goal`, `spent`      | `number`                                          | -                 | Free from this amount on, and what counts towards it                                           |
| `isFree`             | `boolean`                                         | -                 | The days cost nothing, whatever the goal says                                                  |
| `currency`, `locale` | `string`                                          | `"USD"`, provider | ISO 4217 code, language of dates and prices                                                    |
| `formatDay`          | `(date, part) => string \| undefined`             | -                 | Another way to write a day: `part` is `"weekday"`, `"number"` or `"long"`, `undefined` is ours |
| `name`               | `string`                                          | -                 | Start of the names in a form                                                                   |
| `isDisabled`         | `boolean`                                         | `false`           | Nothing can be chosen                                                                          |
| `isSilent`           | `boolean`                                         | `false`           | No ticks in the hand                                                                           |
| `labels`             | `Partial<DeliveryPickerLabels>`                   | English           | Every word, see below                                                                          |
| `children`           | `Content`                                         | the parts         | The layout                                                                                     |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. The small pieces take no children: the picker writes their text.

| Part                     | `children`                                                     | Default                               |
| ------------------------ | -------------------------------------------------------------- | ------------------------------------- |
| `DeliveryPicker.Goal`    | `Content`                                                      | `GoalText`, `GoalBar`                 |
| `DeliveryPicker.Ways`    | `(way) => Content`: what stands on the button of a way         | Its `label`                           |
| `DeliveryPicker.Days`    | `(day) => Content`: a `Day` for each                           | `Day`                                 |
| `DeliveryPicker.Day`     | `Content`, or a function of the state below. It needs `day`    | `DayPrice`, `DayWeekday`, `DayNumber` |
| `DeliveryPicker.Options` | `(option) => Content`: an `Option` for each                    | `Option`                              |
| `DeliveryPicker.Option`  | `Content`, or a function of the state below. It needs `option` | `OptionName`, `OptionDetail`          |
| `DeliveryPicker.Summary` | `Content`, or a function of what the hook gives                | `Chosen`, `Cost`                      |

| State of a day                       | Type               | Description                                       |
| ------------------------------------ | ------------------ | ------------------------------------------------- |
| `date()`, `index()`                  | `string`, `number` | The ISO date, and its place                       |
| `weekday()`, `number()`, `label()`   | `string`           | As they are written, and the full name            |
| `price()`, `old()`                   | `string`           | What stands on its column, and what it would cost |
| `isOpen()`, `isChosen()`, `isFree()` | `boolean`          |                                                   |
| `choose()`                           |                    | Does nothing on a closed day                      |
| `defaultChildren()`                  | `Content`          | Our drawing                                       |

| State of an option       | Type               | Description                       |
| ------------------------ | ------------------ | --------------------------------- |
| `id()`, `index()`        | `string`, `number` |                                   |
| `label()`, `detail()`    | `string`           | Its two lines                     |
| `isFull()`, `isChosen()` | `boolean`          |                                   |
| `choose()`               |                    | Does nothing on one that is taken |
| `defaultChildren()`      | `Content`          | Our drawing                       |

### useDeliveryPicker

For a component of yours inside.

| State or action                                        | Type                                        | Description                                     |
| ------------------------------------------------------ | ------------------------------------------- | ----------------------------------------------- |
| `value()`                                              | `DeliveryValue \| null`                     | `null` when nothing can be delivered            |
| `price()`, `cost()`                                    | `number`, `string`                          | What it costs, in the smallest unit and as text |
| `summary()`                                            | `string`                                    | The choice in one line                          |
| `days()`, `options()`                                  | `DeliveryDayView[]`, `DeliveryOptionView[]` | All days, and the options of the chosen way     |
| `isFree()`                                             | `boolean`                                   | The days cost nothing                           |
| `chooseWay(id)`, `chooseDay(date)`, `chooseOption(id)` |                                             | As if somebody had pressed it                   |

### Labels

| Label                             | Default                                     |
| --------------------------------- | ------------------------------------------- |
| `ways`, `days`, `options`         | "Way of delivery", "Day", "Time or place"   |
| `included`, `full`                | "Included", "Full"                          |
| `free`, `freeDay`                 | "Free"                                      |
| `closed`                          | "–"                                         |
| `day(date, price)`                | "Tuesday, December 29, €2.90"               |
| `summary(date, option)`           | "Tuesday, Dec 29, 12 to 17"                 |
| `said(summary, cost)`             | "Tuesday, Dec 29, 12 to 17, €2.90"          |
| `goalLeft(amount)`, `goalReached` | "€12 to free delivery", "Delivery is on us" |

## Accessibility

- Days and options are two groups of native radio buttons. Tab goes from group to group, the arrow keys choose.
- A day says its full date and its price. A closed one says that nothing is delivered and is left out by the keys.
- Columns, circle and crossed out prices are for the eye. Every price is also in the name of its day.
- After a choice one live region says it with its price. When the goal is reached it says that.
- Without JavaScript the fields work and are sent, only the prices do not follow.
- With reduced motion everything is in its new place at once.

## Related Components

- [Segment](/components/segment/): The ways are one.
- [Calendar](/components/calendar/): Any day of any month, without prices.
- [OrderTracker](/components/order-tracker/): The same delivery, once it is on its way.
- [PromoCode](/components/promo-code/): The bill under it.
