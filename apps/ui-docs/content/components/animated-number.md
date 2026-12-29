---
title: AnimatedNumber
description: "A number whose digits roll to the new value and keep their momentum when it changes again."
template: reference
status: experimental
related: [components/number-value, components/kpi, components/slider, components/bar-list, components/text-swap]
---

Use it for a number the reader watches change: a price that follows a slider, a live counter, a metric behind a period switch. Digits roll to the new value, up when it grows and down when it gets smaller, and a value that arrives mid-roll only moves the target, so they keep their momentum. For a number that does not change in front of the reader, take [NumberValue](/components/number-value/): same props, no script.

## Usage

```tsx
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
```

::example{id=animated-number-basic}

## Anatomy

```tsx
import { AnimatedNumber } from "@rivetjs/ui/animated-number";

export default () => <AnimatedNumber value={1284.5} style="currency" currency="USD" />;
```

`value` takes a number, a signal or an accessor. The server prints the final, formatted number.

## Examples

### Price calculator

When a control changes a price, the motion ties the two together: the reader sees which numbers the slider moved.

::example{id=animated-number-calculator}

### Formats

The format props are those of `NumberValue`. Digits of other scripts roll too; the locale decides separators and sign.

::example{id=animated-number-formats}

### Custom text

::example{id=animated-number-duration}

For a duration, a score or a unit that `Intl` does not know. Every number in the text has its own places.

### Motion

::example{id=animated-number-motion}

### With other components

A period switch over several metrics: every number, bar and rank answers one press.

::example{id=animated-number-dashboard}

## Customization

### Tailwind CSS

::example{id=animated-number-custom-styles}

### Global CSS

```css
@layer components {
  .animated-number__prefix,
  .animated-number__suffix {
    @apply text-accent;
  }
}
```

## Decisions

- Each digit belongs to a place. 999 → 1,000 adds a column on the left while the others turn on; the width grows with it.
- All digits go one way: up when the number grows, down when it gets smaller. The number decides, not the digit, so 44 to 52 sends the 2 up as well, and `-5%` to `+12%` rolls up.
- A digit goes straight to the next one. With `motion="turn"` it is a wheel that passes the digits in between, for a counter that is itself the show: slower, and jumps of ten and more rows are shortened.
- Afterwards only plain text is left: it can be selected, copied and found with the browser's search.
- With reduced motion the number changes at once.

## Styling Reference

### CSS Classes

- `.animated-number` - Inline wrapper; inherits size, weight and colour. Digits have one width (`tabular-nums`) and no kerning, so the text does not shift when the motion ends.
- `.animated-number__value` - The number.
- `.animated-number__prefix`, `.animated-number__suffix` - Muted text at 0.75em around it.

### Data Attributes

- `[data-negative="true"]` on the root - The value is below zero.
- `[data-slot]`: `animated-number`, `animated-number-prefix`, `animated-number-value`, `animated-number-suffix`.
- `[data-text-stage]` - The hidden layer that draws the motion; it exists only while digits move.

## API Reference

See the [full module API](/api/rivetjs/ui/animated-number/) for every named export and prop type.

### AnimatedNumber

| Prop                    | Type                                                          | Default      | Description                                                    |
| ----------------------- | ------------------------------------------------------------- | ------------ | -------------------------------------------------------------- |
| `value`                 | `number \| () => number`                                      | -            | The number                                                     |
| `style`                 | `"decimal" \| "currency" \| "percent" \| "unit"`              | `"decimal"`  | Format style (the Intl option, not the inline style attribute) |
| `currency`              | `string`                                                      | -            | Currency code, with `style="currency"`                         |
| `unit`                  | `string`                                                      | -            | Unit identifier, with `style="unit"`                           |
| `notation`              | `"standard" \| "compact" \| "scientific" \| "engineering"`    | `"standard"` | Notation                                                       |
| `signDisplay`           | `"auto" \| "always" \| "exceptZero" \| "never" \| "negative"` | -            | When to show the sign                                          |
| `minimumFractionDigits` | `number`                                                      | -            | Minimum fraction digits                                        |
| `maximumFractionDigits` | `number`                                                      | -            | Maximum fraction digits                                        |
| `locale`                | `string`                                                      | -            | Overrides the `I18nProvider` locale                            |
| `formatOptions`         | `Intl.NumberFormatOptions`                                    | -            | Merged over the props above                                    |
| `formatText`            | `(value: number, locale: string) => string`                   | -            | Your own text of the value; wins over the format props         |
| `prefix` / `suffix`     | `Content`                                                     | -            | Text before / after the number; it does not move               |
| `motion`                | `"turn" \| "step"`                                            | `"step"`     | Digits that go straight to the next one, or wheels that turn   |
| `delay`                 | `number`                                                      | `0`          | Milliseconds before the digits begin                           |
| `stagger`               | `number`                                                      | `0`          | Milliseconds from one changed digit to the next                |
| `class`                 | `string`                                                      | -            | Additional CSS classes                                         |

Also takes `span` props except `style` and `children`. To roll a number in your own markup, use [`rollNumber`](site:cdk/foundations/text-transition/).

## Accessibility

- Assistive technology always reads the final number; the moving digits are hidden from it.
- A change is not announced by itself. When the number answers an action elsewhere on the page, put it in an `<output>` or a `role="status"` element, as the usage example does.

## Related Components

- [NumberValue](/components/number-value/): The same formats without motion and without script.
- [Kpi](/components/kpi/): Metric card.
- [Slider](/components/slider/): A control that changes numbers continuously.
