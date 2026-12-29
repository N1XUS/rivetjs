# libs/cdk/delivery-picker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/delivery-picker`: `attachDeliveryPicker(root, options)` → `{ value, price, press, cancel, handle, chooseWay, chooseDay, chooseOption, show, refresh, destroy }`; pure: `deliveryView`, `resolveDelivery`, `deliveryPrice`, `deliveryOption`, `deliveryDates`, `isDeliveryOpen`, `isDeliveryFree`, `isEvenDelivery`, `optionColumns`. ui = `@rivetjs/ui/delivery-picker`. Spec `docs/design/specs/2026-12-24-shop-components-design.md`.

## Files

| File                                | What                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------- |
| `types.ts`                          | plan, value, words, options, controller                                               |
| `plan.ts`                           | rules, pure: which day is open, what is chosen, what it costs, where an option stands |
| `view.ts`                           | `deliveryView`: everything a state shows, as data. Server and browser                 |
| `attach.ts`                         | the choice: choose, show, refresh, what the app hears. Start here                     |
| `slide.ts`                          | a finger along the days, a mouse that pulls a list that scrolls                       |
| `field-events.ts`                   | radio buttons, arrow keys from right to left, reset of the form                       |
| `page.ts`                           | writes a view: calls the files below in order                                         |
| `first-view.ts`                     | what the server drew, against what the app says now                                   |
| `days.ts`, `columns.ts`             | fields and words of the days; the columns that rise and sink                          |
| `option-rows.ts`                    | options that come, go and change their words                                          |
| `option-size.ts`                    | height of an option and room below all of them, while they change                     |
| `option-lines.ts`                   | name and detail slide when one of them takes a line more                              |
| `summary-line.ts`                   | the sentence at the end, and the room for its lines                                   |
| `marks.ts`                          | the circle under the day, the ring around the option                                  |
| `texts.ts`, `turns.ts`, `status.ts` | letters and digits that change; changes that wait for their turn; the live region     |
| `parts.ts`                          | finds the parts by attribute                                                          |

## Markup

```
[data-delivery-picker]                 gets --delivery-day, --delivery-option-column, --delivery-option-row (places of what is chosen),
                                       data-free, data-even, data-none, data-no-option, data-held
  [data-delivery-goal]                 [data-delivery-goal-text], [data-delivery-goal-bar] (gets --share)
  [data-delivery-days]                 role="radiogroup", `touch-action: pan-y`; data-scrolls: more days than it is wide
    label[data-delivery-day]           all as wide as each other, no gap; data-closed, data-free
      input[type=radio]                value = the date
      [data-delivery-column], [data-delivery-old-column]   as high as the whole well, pushed down by --share, --old-share
        [data-delivery-price], [data-delivery-old]
      [data-delivery-weekday], [data-delivery-number]
    [data-delivery-circle]             as wide as all days, the round window in its middle; goes to the chosen day
      [data-delivery-lit]              in the window: the dates once more, as wide as all days; goes the other way
  [data-delivery-options]              role="radiogroup"
    label[data-delivery-option]        input[type=radio], [data-delivery-name], [data-delivery-detail]; data-full;
                                       data-none = this way has fewer: `display: none`, the rows close up
    [data-delivery-mark]               the ring, as large as one option
  [data-delivery-summary], [data-delivery-cost]   text only
  [data-delivery-status]               role="status"
  input[data-delivery-value]           hidden, the way, for a form
```

## Invariants

- Only the days have to be there when it is attached, if there are any. Everything else is looked up when something is written.
- The server draws the first `deliveryView`; `first-view.ts` reads what stands on the page, `page.ts` writes only what differs.
- Texts are written where their attribute stands. A day without a number gets none in the circle. A button or a link of the app keeps its press.
- Places at rest = CSS from the variables; on the way = the same sum in `marks.ts` and `columns.ts`: change both.
- `pose` runs for every frame of a flight: the elements are looked up once, before it begins.
- A finger measures the days once, at its start (`slide.ts`). `data-held` = `slide.isHeld`.
- A list that scrolls never chooses by a slide.
- `tell` (→ `onValue`) runs while the options are measured: what an app draws from it is part of their new height.
- Wishes: an option somebody asked for is kept per way and comes back with a day that has it.

## Tests

- `../tests/delivery-picker.test.ts`, `../tests/delivery-picker.browser.test.tsx`; ui parts with content of an app `../tests/shop-parts-pickers.browser.test.tsx`; ui `libs/ui/tests/delivery-picker.server.test.tsx`; production pages: ui-docs examples `delivery-picker-*`.
