---
title: OrderTracker
description: "Where an order is and when it comes: the parcel rides from stop to stop, and its window gets narrower on the way."
template: reference
status: experimental
related: [components/delivery-picker, components/live-pill, components/stepper, components/progress-bar]
---

Use it on the page of an order. Every state is data of your app: on time, late, nobody home, delivered. The page is complete from the server, and a change plays the way there from what was shown before. The behaviour alone, for your own markup: [`@rivetjs/cdk/order-tracker`](site:cdk/foundations/order-tracker/).

## Usage

```tsx
import { OrderTracker } from "@rivetjs/ui/order-tracker";
```

::example{id=order-tracker-basic}

## Anatomy

```tsx
import { OrderTracker } from "@rivetjs/ui/order-tracker";

export default () => (
  <OrderTracker steps={[]} step={null} title="Packing your order" timeZone="Europe/Berlin">
    <OrderTracker.Header>
      <OrderTracker.Title />
      <OrderTracker.Detail />
    </OrderTracker.Header>
    <OrderTracker.Road
      stops={(_, index) => (
        <OrderTracker.Stop index={index}>
          <OrderTracker.StopLabel />
        </OrderTracker.Stop>
      )}
    >
      <OrderTracker.Parcel />
    </OrderTracker.Road>
    <OrderTracker.Window />
    <OrderTracker.Notes>
      {(note) => (
        <OrderTracker.Note note={note()}>
          <OrderTracker.NoteTime />
          <OrderTracker.NoteText />
        </OrderTracker.Note>
      )}
    </OrderTracker.Notes>
  </OrderTracker>
);
```

Without children `Header`, `Road`, `Window` and `Notes` are there, each with all that belongs to it. `Road` draws our box: put one to three `<img>` into it and the parcel holds them, put an `OrderTracker.Parcel` into it and yours rides instead. `Window` takes no children, its axis is drawn from the times.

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

### Late, Nobody Home, Delivered

::example{id=order-tracker-states}

### Six Stops, Days

::example{id=order-tracker-days}

Three to six stops. On a narrow screen with five or more, or with words of eight letters and longer, only the word of the current one shows. The others are still read out. A window of a day or longer is written in days.

### Custom Parcel, Stops and Times

::example{id=order-tracker-custom-parcel}

What you draw in a stop is seen on narrow screens too. `isReached()` turns on when the parcel gets there, a moment after the news. `formatTime` runs on the server and in the browser, so it needs a fixed "now" from your data, not `Date.now()`.

### Custom Layout

::example{id=order-tracker-custom-layout}

A note is found by the `id` you gave it: the notes move through the places, so a photo has to follow its note, not its place. `useOrderTracker()` gives the same state to a component of yours anywhere inside.

### To a Locker, in Ukrainian

::example{id=order-tracker-local}

`timeZone` is the one of the address, so the times are right wherever the page is read, and the same on the server and in the browser.

### From the Shelf to the Door

::example{id=order-tracker-course}

### Inside a LivePill

::example{id=order-tracker-pill}

[LivePill](/components/live-pill/) holds a small scene and the whole tracker. Both follow the order: the pill gets as wide as its new words need, and the open one as high as its notes.

## Customization

### Tailwind CSS

::example{id=order-tracker-custom-styles}

### Global CSS

```css
@layer components {
  .order-tracker {
    --order-color: var(--success);
    --order-tile: 48px;
  }

  .order-tracker__label {
    @apply text-xs;
  }
}
```

The variables are set on the root, so give them to `.order-tracker` itself, not to a parent.

## Decisions

- It has no clock and asks nobody. Give it new data when you have some.
- A page opened in the middle of a delivery shows the state it is in and plays nothing.
- A stop turns on when the parcel gets there, not when the news comes. The words change at once.
- The window is never shorter than it is high, so a moment is a dot.
- The places of the notes are there from the start, so nothing below moves when one arrives.
- Your own words in `Title`, `Detail`, a stop or a note change at once, without the motion ours have. The parcel, the window and the notes still move.

## Styling Reference

### CSS Classes

- `.order-tracker` - The root.
- `.order-tracker__header`, `.order-tracker__title`, `.order-tracker__detail` - Where it is, and when it comes.
- `.order-tracker__road`, `.order-tracker__way`, `.order-tracker__line` - The road, and the part of it behind the parcel.
- `.order-tracker__tile`, `.order-tracker__goods`, `.order-tracker__flap`, `.order-tracker__parcel`, `.order-tracker__tick` - The parcel: pictures, the two halves of its lid, the box, the tick.
- `.order-tracker__stops`, `.order-tracker__stop`, `.order-tracker__label` - The stops.
- `.order-tracker__axis`, `.order-tracker__rail`, `.order-tracker__window`, `.order-tracker__marks` - The window on its axis.
- `.order-tracker__notes`, `.order-tracker__note`, `.order-tracker__time`, `.order-tracker__text` - What happened.
- `.order-tracker__face` - What rides instead of the box: `OrderTracker.Parcel`.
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
- `[data-slot]`: `order-tracker`, `order-tracker-header`, `order-tracker-road`, `order-tracker-parcel` (the place that rides), `order-tracker-face`, `order-tracker-window`, `order-tracker-notes`, `order-tracker-status`. `order-tracker-stop` and `order-tracker-note` when you draw them.

## API Reference

See the [full module API](/api/rivetjs/ui/order-tracker/) for every named export and prop type.

### OrderTracker

| Prop         | Type                                                                       | Default      | Description                                                                        |
| ------------ | -------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------- |
| `steps`      | `{ id, label }[]`                                                          | required     | The stops, 3 to 6                                                                  |
| `step`       | `string \| null`                                                           | required     | The last stop it has reached, `null` before the first                              |
| `status`     | `"onTime" \| "late" \| "failed"`                                           | `"onTime"`   | How it goes                                                                        |
| `title`      | `string`                                                                   | required     | Where it is, in a few words. A screen reader hears it, also when you draw your own |
| `detail`     | `string \| (window: string, ends: { from, to }) => string`                 | the window   | The line under it. A function gets the window as text, and its two ends            |
| `window`     | `[from, to] \| null`                                                       | -            | When it comes: `Date`, milliseconds or an ISO text with a zone                     |
| `promised`   | `[from, to]`                                                               | `window`     | The window it was ordered for, for the axis                                        |
| `notes`      | `{ id?, time, text, isProblem? }[]`                                        | -            | What happened, the latest first                                                    |
| `timeZone`   | `string`                                                                   | required     | IANA time zone of the address                                                      |
| `formatTime` | `(time: Date, place: "window" \| "note" \| "axis") => string \| undefined` | the language | Writes a time your way, `undefined` leaves it to the language                      |
| `locale`     | `string`                                                                   | provider     | Language of the times                                                              |
| `children`   | `Content`                                                                  | all parts    | The parts, in your order, and anything of yours between them                       |

### OrderTracker.Header

| Prop       | Type                    | Default          | Description                           |
| ---------- | ----------------------- | ---------------- | ------------------------------------- |
| `level`    | `2 \| 3 \| 4 \| 5 \| 6` | `3`              | Level of the heading, when it is ours |
| `children` | `Content`               | Title and Detail | The two parts, and a link beside them |

### OrderTracker.Title, OrderTracker.Detail

| Prop       | Type                            | Default           | Description                                     |
| ---------- | ------------------------------- | ----------------- | ----------------------------------------------- |
| `level`    | `2 \| 3 \| 4 \| 5 \| 6`         | `3`               | Only `Title`: level of the heading              |
| `children` | `Content \| (state) => Content` | `title`, `detail` | Your own words. A function gets the state below |

### OrderTracker.Road, OrderTracker.Parcel

| Prop       | Type                                        | Default   | Description                                                                                        |
| ---------- | ------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------- |
| `children` | `Content`                                   | a box     | `Road`: one to three pictures, or a `Parcel`. `Parcel`: what rides, may be a function of the state |
| `stops`    | `(stop: () => OrderStep, index) => Content` | our stops | Only `Road`: draws a stop, an `OrderTracker.Stop`                                                  |

### OrderTracker.Stop, OrderTracker.StopLabel

| Prop       | Type                           | Default  | Description                                                                                                |
| ---------- | ------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------- |
| `index`    | `number`                       | required | Only `Stop`: which one                                                                                     |
| `children` | `Content \| (stop) => Content` | the word | Under the dot. A function gets `id`, `index`, `label()`, `isReached()`, `isCurrent()`, `defaultChildren()` |

### OrderTracker.Notes, OrderTracker.Note

| Prop       | Type                                             | Default   | Description                                                                                                                   |
| ---------- | ------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `count`    | `number`                                         | `3`       | Only `Notes`: how many places                                                                                                 |
| `note`     | `OrderNoteView`                                  | required  | Only `Note`: what `Notes` gave you                                                                                            |
| `children` | `(note, index) => Content`, `(state) => Content` | our notes | `Notes`: draws a place. `Note`: what is in it, a function gets `id()`, `time()`, `text()`, `isProblem()`, `defaultChildren()` |

`OrderTracker.NoteTime` and `OrderTracker.NoteText` are the two of a note, for inside `OrderTracker.Note`.

### useOrderTracker

The state for a component of yours inside the tracker, the same a function in `Title`, `Detail` and `Parcel` gets.

| State                 | Type                                | Description                                             |
| --------------------- | ----------------------------------- | ------------------------------------------------------- |
| `status()`            | `"onTime" \| "late" \| "failed"`    | How it goes                                             |
| `title()`, `detail()` | `string`                            | The words of the header                                 |
| `window()`            | `string`                            | The window as text, empty without one                   |
| `from()`, `to()`      | `string`                            | Its two ends                                            |
| `step()`              | `OrderStep \| undefined`            | The last stop it has reached, as the news say           |
| `reached()`           | `number`                            | Its index, `-1` before the first                        |
| `parcel()`            | `"open" \| "packed" \| "delivered"` | `"delivered"` when the parcel has come to the last stop |
| `notes()`             | `OrderNoteView[]`                   | All notes, the latest first, with their times as text   |

`formatWindow` and `formatMoment` write the same times elsewhere.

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
- [DeliveryPicker](/components/delivery-picker/): Where the window was chosen.
- [Toast](/components/toast/): News for somebody who is on another page.
