---
title: DeliveryPicker
description: "A delivery day on columns as high as the day is dear, with a time or a place under it, and a goal from which it is free."
template: reference
status: experimental
related: [components/price-range, components/promo-code, components/order-tracker, components/calendar, components/segment]
---

Use it in a checkout when the days cost different amounts. Somebody sees at once which day is cheap, slides along the days, and picks a time or a place.

## Usage

::example{id=delivery-picker-goal}

## Anatomy

```tsx
import { DeliveryPicker, type DeliveryWay } from "@rivetjs/ui/delivery-picker";

const ways: DeliveryWay[] = [
  {
    id: "door",
    label: "To the door",
    days: [
      { date: "2026-12-28", price: 490, full: ["morning"] },
      { date: "2026-12-29", price: 290 },
      { date: "2026-12-30", price: 0, isClosed: true },
    ],
    options: [
      { id: "morning", label: "8 to 12" },
      { id: "evening", label: "18 to 21", extra: 200 },
    ],
  },
];

export default () => (
  <DeliveryPicker ways={ways} currency="EUR" goal={12000} spent={10800}>
    <DeliveryPicker.Goal />
    <DeliveryPicker.Days />
    <DeliveryPicker.Options />
    <DeliveryPicker.Summary />
  </DeliveryPicker>
);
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

### More than a week

::example{id=delivery-picker-weeks}

Up to seven days a finger slides along them. From eight on the list scrolls, and a scroll never chooses a day.

### In a form

::example{id=delivery-picker-form}

`name="delivery"` sends `delivery.way`, `delivery.date` and `delivery.option`. When all days cost the same there are no columns.

### Another language

::example{id=delivery-picker-local}

Dates and prices follow `locale`, all other words are `labels`. `labels.freeDay` stands on a column, where there is room for about six letters.

## The total

`onChange` gives the choice and its price. For a bill that also follows the bag, work it out with the same function the picker uses:

```tsx
import { deliveryPrice, type DeliveryValue, type DeliveryWay } from "@rivetjs/ui/delivery-picker";

export const total = (ways: DeliveryWay[], goods: number, delivery: DeliveryValue) => goods + deliveryPrice({ ways, goal: 12000, spent: goods }, delivery);
```

## Decisions

- A wished option is remembered for each way. When the next day has it again, it comes back.
- Another way keeps the day, if something is delivered then.
- When the chosen day or option disappears from `ways`, the first one that can be had takes its place, and `onChange` says so.
- A free delivery keeps the old prices behind the days, crossed out. The bar reaches the goal first, then the columns sink.
- The dates are days of a calendar, without a time zone.
- The options take as many rows as the chosen way needs. When another way needs more or fewer, what is below moves along.

## With other components

- [PromoCode](/components/promo-code/): The bill under it.
- [OrderTracker](/components/order-tracker/): The same delivery, once it is on its way.
- [Calendar](/components/calendar/): Any day of any month, without prices.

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

| Prop                 | Type                                              | Default           | Description                                                                                                                                      |
| -------------------- | ------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ways`               | `DeliveryWay[]`                                   | required          | The ways, their days, prices and options                                                                                                         |
| `value`              | `DeliveryValue \| Signal<DeliveryValue> \| () =>` | -                 | `{ way, date, option }`. A signal is written too                                                                                                 |
| `defaultValue`       | `Partial<DeliveryValue>`                          | first open day    | The first choice, when nobody holds it                                                                                                           |
| `onChange`           | `(value, price) => void`                          | -                 | With every day a finger passes, too                                                                                                              |
| `onChangeEnd`        | `(value, price) => void`                          | -                 | The finger has let go: the moment to ask a server                                                                                                |
| `goal`, `spent`      | `number`                                          | -                 | Free from this amount on, and what counts towards it                                                                                             |
| `isFree`             | `boolean`                                         | -                 | The days cost nothing, whatever the goal says                                                                                                    |
| `currency`, `locale` | `string`                                          | `"USD"`, provider | ISO 4217 code, language of dates and prices                                                                                                      |
| `name`               | `string`                                          | -                 | Start of the names in a form                                                                                                                     |
| `isDisabled`         | `boolean`                                         | `false`           | Nothing can be chosen                                                                                                                            |
| `isSilent`           | `boolean`                                         | `false`           | No ticks in the hand                                                                                                                             |
| `labels`             | `Partial<DeliveryPickerLabels>`                   | English           | `ways`, `days`, `options`, `included`, `full`, `free`, `freeDay`, `day(date, price)`, `summary(date, option)`, `goalLeft(amount)`, `goalReached` |

The parts have no props of their own. For your own markup, use [`attachDeliveryPicker`](https://cdk.rivetjs.severyn.pro/foundations/delivery-picker/).

## Accessibility

- Days and options are two groups of native radio buttons. Tab goes from group to group, the arrow keys choose.
- A day says its full date and its price. A closed one says that nothing is delivered and is left out by the keys.
- Columns, circle and crossed out prices are for the eye. Every price is also in the name of its day.
- After a choice one live region says it with its price. When the goal is reached it says that.
- Without JavaScript the fields work and are sent, only the prices do not follow.
- With reduced motion everything is in its new place at once.

## Related Components

- [Segment](/components/segment/): The ways are one.
- [Calendar](/components/calendar/): A date without a price.
- [OrderTracker](/components/order-tracker/): Where the parcel is.
