---
title: Relative time
description: '"3 minutes ago" that stays current, on one timer for the whole page.'
template: guide
status: experimental
related: [foundations/dates, foundations/i18n, foundations/utilities]
---

`@rivetjs/cdk/relative-time` turns a moment into "3 minutes ago" or "in 2 hours", in the reader's language, and tells you when that text stops being true. `followRelativeTime` keeps any number of texts current with one timer.

## Import and example

```tsx check
import { signal, untrack } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { followRelativeTime, formatRelativeTime } from "@rivetjs/cdk/relative-time";

export function Published(props: { date: string; now: number }) {
  const text = signal(untrack(() => formatRelativeTime(props.date, props.now)));
  clientEffect(() => followRelativeTime(props.date, (next) => text.set(next), { now: props.now }), { when: "visible" });
  return <time dateTime={props.date}>{text()}</time>;
}
```

`now` is the server's clock, sent with the page. The server and the browser then print the same first text.

## API

| Export               | Signature                                             | Does                                                                               |
| -------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `formatRelativeTime` | `(date, now, options?) => string`                     | The text. `""` for a broken date.                                                  |
| `relativeTimeOf`     | `(date, now, options?) => { value, unit, changesIn }` | The number and unit behind the text, and the ms until it changes.                  |
| `followRelativeTime` | `(date, onChange, options?) => () => void`            | Calls `onChange` now and at every change; returns the stop function. Browser only. |

`date` and `now` are a `Date`, epoch milliseconds or an ISO string.

### Options

| Option         | Type                            | Default    | Notes                                                                                  |
| -------------- | ------------------------------- | ---------- | -------------------------------------------------------------------------------------- |
| `locale`       | `string`                        | `"en-US"`  | Language of the text.                                                                  |
| `format`       | `"long" \| "short" \| "narrow"` | `"long"`   | Length, as `Intl.RelativeTimeFormat` `style`.                                          |
| `smallestUnit` | `"second" \| "minute"`          | `"second"` | Below one of this unit the text is "now".                                              |
| `timeZone`     | `string`                        | none       | Days become calendar days of this zone.                                                |
| `now`          | as `date`                       | none       | `followRelativeTime` only: the server's clock. A browser clock behind it is corrected. |

## Rules

- The largest whole unit wins, rounded down: 119 minutes are "1 hour ago".
- Without `timeZone` a day is 24 hours: "1 day ago". Something 30 hours old can be two calendar days away, so "yesterday" is used only when the zone is known.
- Weeks from 7 days, months from 30.4, years from 365.2.

## One timer

`followRelativeTime` sets a single `setTimeout` for the nearest change of all followers. A page with texts of two hours and three days wakes up once an hour. A hidden tab has no timer; the texts are brought up to date when it is shown.

## Accessibility

Use a `<time>` element with `datetime`, and make the exact date available, for example in a tooltip. Do not put the text in a live region: it would speak at every change.

## Resumability

The two formatting functions are pure and run anywhere. Pass `now` instead of calling `Date.now()` while rendering: server and browser must render the same text.
