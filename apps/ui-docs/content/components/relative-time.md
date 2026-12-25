---
title: RelativeTime
description: 'A time element that keeps "3 minutes ago" current and shows the exact date in a tooltip.'
template: reference
status: experimental
related: [components/tooltip, components/avatar, components/timeline, components/number-value]
---

Use it for moments close to now: comments, deploys, notifications. The text stays true while the page is open, in the reader's language, and the exact date is one hover away. For dates further back, or where the date itself matters, print the date.

## Usage

::example{id=relative-time-basic}

## Anatomy

```tsx
import { RelativeTime } from "@rivetjs/ui/relative-time";

export default (props: { publishedAt: string; now: number }) => <RelativeTime date={props.publishedAt} now={props.now} />;
```

Send `now` from your loader (`Date.now()` on the server): the server then prints "3 minutes ago" and the browser goes on from there. Without `now` the server prints the date and the browser turns it into words once it is on screen.

Additional exported parts: `RelativeTime.Root`.

## Examples

### Languages and lengths

The locale comes from the nearest `I18nProvider` or the `locale` prop. `format` shortens the text for dense lists.

::example{id=relative-time-languages}

## With other components

A notification list: each entry ages on its own, all of them on one timer.

::example{id=relative-time-notifications}

## Behaviour

- One timer for the whole page, set for the next moment any text changes: a list of day-old entries wakes the page once a day, not every second.
- No timer in a hidden tab. The texts catch up when it is shown again.
- Days are 24 hours: "1 day ago". With `timeZone` they are the reader's calendar days: "yesterday".
- A reader whose clock runs behind the server's does not see "in 2 minutes" for something that just happened.
- `smallestUnit="minute"` shows "now" for the first minute, for lists where counting seconds distracts.

## Styling Reference

### CSS Classes

- `.relative-time` - The `time` element; inherits size, weight and colour.

### Data Attributes

- `[data-slot="relative-time"]`

## API Reference

See the [full module API](/api/rivetjs/ui/relative-time/) for every named export and prop type.

### RelativeTime

| Prop           | Type                            | Default               | Description                              |
| -------------- | ------------------------------- | --------------------- | ---------------------------------------- |
| `date`         | `Date \| number \| string`      | -                     | The moment                               |
| `now`          | `Date \| number \| string`      | -                     | The server's clock at render             |
| `format`       | `"long" \| "short" \| "narrow"` | `"long"`              | Length of the text                       |
| `smallestUnit` | `"second" \| "minute"`          | `"second"`            | Below one of this unit the text is "now" |
| `timeZone`     | `string`                        | -                     | The reader's IANA time zone              |
| `locale`       | `string`                        | -                     | Overrides the `I18nProvider` locale      |
| `dateFormat`   | `Intl.DateTimeFormatOptions`    | long date, short time | Format of the exact date                 |
| `hasTooltip`   | `boolean`                       | `true`                | Shows the exact date on hover and focus  |
| `class`        | `string`                        | -                     | Additional CSS classes                   |

Also takes `time` props. The words without the component: [`formatRelativeTime`](https://cdk.rivetjs.severyn.pro/foundations/relative-time/).

## Accessibility

- A `<time>` element with a machine-readable `datetime`.
- With the tooltip the element is a tab stop, so the exact date is reachable from the keyboard; it is linked with `aria-describedby`. In long lists set `hasTooltip={false}` or put the date elsewhere: every entry would be a tab stop.
- Updates are not announced: a text that counts would interrupt.

## Related Components

- [Tooltip](/components/tooltip/): Shows the exact date.
- [Timeline](/components/timeline/): Events in order.
- [NumberValue](/components/number-value/): Formatted numbers.
