---
title: PriceRange
description: "A price filter over a picture of the shop: drag or type both prices, and the button counts what is left."
template: reference
status: experimental
related: [components/slider, components/number-field, components/promo-code, components/amount-input]
---

Use it to filter by price when you know the prices of all products, or how many there are at each price. Without them, use a [Slider](/components/slider/) with two thumbs.

## Usage

::example{id=price-range-forms}

Press Hills, Bars and Dots to see the three forms of `form` turn into each other. The picture never depends on the range: only the colour follows the handles.

This one has `counts`: how many products there are in each part of the scale. Use it when there are too many to send all their prices.

## Anatomy

```tsx
import { PriceRange } from "@rivetjs/ui/price-range";

const PRICES = [900, 1200, 1800, 2400, 5900, 12900];

export default () => (
  <PriceRange values={PRICES} max={15000} currency="EUR" onChangeEnd={([from, to]) => console.log(from, to)}>
    <PriceRange.Fields />
    <PriceRange.Graph />
    <PriceRange.Action onPress={() => console.log("show them")} />
  </PriceRange>
);
```

Prices are whole numbers of the smallest unit: `1800` is €18. `null` is an end without a limit. Without children you get the fields and the graph.

## Examples

### One dot, one product

::example{id=price-range-dots}

With `form="dots"` you can count what is left: the coloured dots are the number on the button. A price between two products of one column colours only the dots under it. With more than 24 products in a column the dots would be too small to see, so such a shop is drawn as bars.

### A filter over a shop

::example{id=price-range-shop}

The button counts while a handle moves. The products follow when the finger lifts, so the page does not jump under the hand.

### Another language and currency

::example{id=price-range-local}

The sign stands where the language puts it. `labels.show` gets the number, so plural forms are yours.

### In a form

::example{id=price-range-form}

`fromName` and `toName` send the two prices in the smallest unit, and an empty text for an open end. A reset opens both ends.

## Decisions

- A dragged price rests on a `step`. A typed one holds as it is: 37 stays 37.
- The end that was typed always wins. When the other one is in the way, it opens up.
- The right end of the scale is no limit. Pick a `max` that most products are under; what costs more stands in the last column.
- `onChange` comes with every step under the finger, `onChangeEnd` once when it lifts or a price was typed. Load products with the second.
- With nothing in the range, the button opens it as far as the nearest product instead of calling your `onPress`.
- `count` replaces the number on the button when other filters count too. It does not change the picture.

## With other components

- [Sheet](/components/sheet/): The usual place of filters on a phone. Escape in a field restores the prices first and closes the sheet after that.
- [Segment](/components/segment/): To let people choose the form.

## Styling Reference

### CSS Classes

- `.price-range` - The root.
- `.price-range__fields`, `.price-range__pair`, `.price-range__field`, `.price-range__symbol`, `.price-range__input`, `.price-range__dash` - The two prices.
- `.price-range__clear` - The button that opens both ends.
- `.price-range__graph`, `.price-range__plot`, `.price-range__layer`, `.price-range__dots` - The picture, grey and in colour.
- `.price-range__rail`, `.price-range__fill`, `.price-range__handle`, `.price-range__slider` - The track, the part between the handles, the handles and the inputs in them.
- `.price-range__action` - The button.
- `.price-range__status` - What a screen reader hears.

### CSS Variables

- `--price-range-height` - Height of the graph with its track.
- `--price-range-color`, `--price-range-hill` - Lines, bars, dots and track in the range, and the area of the hills.
- `--price-range-muted`, `--price-range-muted-hill` - The same outside the range.

### Data Attributes

- `[data-full]` - Both ends are open.
- `[data-empty]` - No product in the range.
- `[data-pieces]` - Drawn as dots.
- `[data-held="from"]`, `[data-held="to"]`, `[data-held="both"]` - What a finger holds.
- `[data-active]` - Something moves.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `price-range`, `price-range-fields`, `price-range-field`, `price-range-input`, `price-range-clear`, `price-range-graph`, `price-range-handle`, `price-range-slider`, `price-range-action`, `price-range-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/price-range/) for every named export and prop type.

### PriceRange

| Prop                 | Type                                       | Default           | Description                                                                                 |
| -------------------- | ------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------- |
| `values`             | `readonly number[]`                        | -                 | The price of every product, in any order                                                    |
| `counts`             | `readonly number[]`                        | -                 | Instead of `values`: products in each part of the scale, all parts equally wide             |
| `min`, `max`         | `number`                                   | `0`, required     | Ends of the scale                                                                           |
| `step`               | `number`                                   | from the scale    | A dragged price rests on these. By default the smallest round amount with 40 steps or fewer |
| `value`              | `[from, to] \| Signal \| () => [from, to]` | -                 | The range, `null` for no limit. A signal is written too                                     |
| `defaultValue`       | `[from, to]`                               | `[null, null]`    | The first range, when nobody holds it                                                       |
| `onChange`           | `(value) => void`                          | -                 | With every step                                                                             |
| `onChangeEnd`        | `(value) => void`                          | -                 | Once, when it is known where the handles go                                                 |
| `form`               | `"hills" \| "bars" \| "dots"`              | `"hills"`         | How the products are drawn                                                                  |
| `count`              | `number`                                   | from prices       | The number on the button                                                                    |
| `currency`, `locale` | `string`                                   | `"USD"`, provider | ISO 4217 code, language of the prices                                                       |
| `fromName`, `toName` | `string`                                   | -                 | Names in a form                                                                             |
| `isDisabled`         | `boolean`                                  | `false`           | Nothing can be moved or typed                                                               |
| `isSilent`           | `boolean`                                  | `false`           | No ticks in the hand                                                                        |
| `labels`             | `Partial<PriceRangeLabels>`                | English           | `from`, `to`, `any`, `open(max)`, `show(count)`, `empty`, `noLowerLimit`, `noUpperLimit`    |

The other props go to the root `div`. `PriceRange.Fields` takes `children` in place of the button that opens both ends, `PriceRange.Action` takes the props of [Button](/components/button/). For your own markup, use [`attachPriceRange`](https://cdk.rivetjs.severyn.pro/foundations/price-range/).

## Accessibility

- Every handle is a slider with a name and its price in words. Arrows move it by a step, Page Up and Page Down by four, Home and End to its ends.
- The fields do all the handles do. Enter takes the price, Escape brings both back.
- The graph is hidden from screen readers. The number of products is said once, when the range is at rest.
- In languages from right to left, prices grow to the left.
- With reduced motion the handles jump and the forms change at once.

## Related Components

- [Slider](/components/slider/): One or two values without a picture.
- [NumberField](/components/number-field/): A single price.
- [PromoCode](/components/promo-code/): Further down the same shop.
