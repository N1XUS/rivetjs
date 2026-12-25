---
title: OrderTracker
description: "Where an order is and when it comes: the parcel rides from stop to stop, and its window gets narrower on the way."
template: reference
status: experimental
related: [components/delivery-picker, components/live-pill, components/stepper, components/progress-bar]
---

Use it on the page of an order. Every state is data of your app: on time, late, nobody home, delivered. The page is complete from the server, and a change plays the way there from what was shown before.

## Usage

::example{id=order-tracker-course}

## Anatomy

```tsx
import { OrderTracker } from "@rivetjs/ui/order-tracker";

export default () => (
  <OrderTracker
    steps={[
      { id: "packed", label: "Packed" },
      { id: "sent", label: "Sent" },
      { id: "home", label: "Home" },
    ]}
    step="sent"
    title="On the way"
    detail={(window) => `Tuesday, ${window}`}
    window={["2026-12-29T12:35:00+01:00", "2026-12-29T15:55:00+01:00"]}
    promised={["2026-12-29T12:00:00+01:00", "2026-12-29T17:00:00+01:00"]}
    notes={[{ time: "2026-12-29T07:10:00+01:00", text: "Left the warehouse" }]}
    timeZone="Europe/Berlin"
  >
    <OrderTracker.Header />
    <OrderTracker.Road>
      <img src="/shirt.jpg" alt="" />
    </OrderTracker.Road>
    <OrderTracker.Window />
    <OrderTracker.Notes />
  </OrderTracker>
);
```

The images inside `Road` are what is in the parcel, one to three of them. Without them it shows a box. Without children all parts are there.

| Say this                 | With                                                                   |
| ------------------------ | ---------------------------------------------------------------------- |
| The next stop is reached | `step`, several stops further on too                                   |
| It is known better when  | A narrower `window`. The axis under it stays the one of `promised`     |
| It will be late          | `status="late"`, a later `window`, the reason in `detail`              |
| Nobody was home          | `status="failed"` at the last step, and another `label` for it: "Shop" |
| There will be a new try  | An earlier `step` and `status="onTime"`. The parcel rides back         |
| It is there              | `step` = the last one. The parcel opens and gets a tick                |

What to do next is yours: a button for the neighbour, a new day, thanks. Put it after the parts.

## Examples

### Six stops, days

::example{id=order-tracker-days}

Three to six stops. On a narrow screen with five or more, or with words of eight letters and longer, only the word of the current one shows. The others are still read out. A window of a day or longer is written in days.

### To a locker

::example{id=order-tracker-local}

`timeZone` is the one of the address, so the times are right wherever the page is read, and the same on the server and in the browser.

### Inside a LivePill

::example{id=order-tracker-pill}

[LivePill](/components/live-pill/) holds a small scene and the whole tracker. Both follow the order: the pill gets as wide as its new words need, and the open one as high as its notes.

## Decisions

- It has no clock and asks nobody. Give it new data when you have some.
- A page opened in the middle of a delivery shows the state it is in and plays nothing.
- A stop turns on when the parcel gets there, not when the news comes. The words change at once.
- The window is never shorter than it is high, so a moment is a dot.
- The places of the notes are there from the start, so nothing below moves when one arrives.

## With other components

- [DeliveryPicker](/components/delivery-picker/): Where the window was chosen.
- [Toast](/components/toast/): News for somebody who is on another page.

## Styling Reference

### CSS Classes

- `.order-tracker` - The root.
- `.order-tracker__header`, `.order-tracker__title`, `.order-tracker__detail` - Where it is, and when it comes.
- `.order-tracker__road`, `.order-tracker__way`, `.order-tracker__line` - The road, and the part of it behind the parcel.
- `.order-tracker__tile`, `.order-tracker__goods`, `.order-tracker__flap`, `.order-tracker__parcel`, `.order-tracker__tick` - The parcel: pictures, the two halves of its lid, the box, the tick.
- `.order-tracker__stops`, `.order-tracker__stop`, `.order-tracker__label` - The stops.
- `.order-tracker__axis`, `.order-tracker__rail`, `.order-tracker__window`, `.order-tracker__marks` - The window on its axis.
- `.order-tracker__notes`, `.order-tracker__note`, `.order-tracker__time`, `.order-tracker__text` - What happened.
- `.order-tracker__announcer` - What a screen reader hears.

### CSS Variables

- `--order-color` - The road, the parcel and the window.
- `--order-window-color` - The window while it is longer than an hour.
- `--order-late-color` - The window of a late or failed delivery.
- `--order-tile` - Size of the parcel.
- `--order-window` - Height of the axis.

### Data Attributes

- `[data-status="onTime"]`, `[data-status="late"]`, `[data-status="failed"]` - On the root.
- `[data-parcel="open"]`, `[data-parcel="packed"]`, `[data-parcel="delivered"]` - On the root.
- `[data-close]` - The window is an hour or less.
- `[data-reached]`, `[aria-current="step"]` - On a stop.
- `[data-problem]` - On a note.
- `[data-none]` - On the axis without a window, on a place without a note.
- `[data-slot]`: `order-tracker`, `order-tracker-header`, `order-tracker-road`, `order-tracker-parcel`, `order-tracker-window`, `order-tracker-notes`, `order-tracker-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/order-tracker/) for every named export and prop type.

### OrderTracker

| Prop       | Type                                   | Default    | Description                                                    |
| ---------- | -------------------------------------- | ---------- | -------------------------------------------------------------- |
| `steps`    | `{ id, label }[]`                      | required   | The stops, 3 to 6                                              |
| `step`     | `string \| null`                       | required   | The last stop it has reached, `null` before the first          |
| `status`   | `"onTime" \| "late" \| "failed"`       | `"onTime"` | How it goes                                                    |
| `title`    | `string`                               | required   | Where it is, in a few words                                    |
| `detail`   | `string \| (window: string) => string` | the window | The line under it. A function gets the window as text          |
| `window`   | `[from, to] \| null`                   | -          | When it comes: `Date`, milliseconds or an ISO text with a zone |
| `promised` | `[from, to]`                           | `window`   | The window it was ordered for, for the axis                    |
| `notes`    | `{ time, text, isProblem? }[]`         | -          | What happened, the latest first                                |
| `timeZone` | `string`                               | required   | IANA time zone of the address                                  |
| `locale`   | `string`                               | provider   | Language of the times                                          |

`OrderTracker.Header` takes `level`, the level of the heading, `3` by default. `OrderTracker.Notes` takes `count`, the number of places, `3` by default. `formatWindow` and `formatMoment` write the same times elsewhere. For your own markup, use [`attachOrderTracker`](https://cdk.rivetjs.severyn.pro/foundations/order-tracker/).

## Accessibility

- The title is a heading, the stops are an ordered list, and the last one reached is the current step.
- Every time on the axis is also in the words of the header, so the axis is hidden from a screen reader.
- After a change one live region says the title and the line under it, once.
- Late and failed are words and a color, never a color alone.
- With reduced motion everything is in its new place at once.

## Related Components

- [Stepper](/components/stepper/): Steps somebody goes through on their own.
- [ProgressBar](/components/progress-bar/): Progress without stops.
- [LivePill](/components/live-pill/): A small status that opens.
