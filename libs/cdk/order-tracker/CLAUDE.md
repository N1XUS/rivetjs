# libs/cdk/order-tracker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/order-tracker`: `attachOrderTracker(root, { first?, onReach?, onNotes? })` → `{ show, destroy }`; pure: `orderView(state)` = everything a state shows, `formatWindow`, `windowEnds`, `formatMoment`, `windowAxis`. ui = `@rivetjs/ui/order-tracker`. Spec `docs/design/specs/2026-12-24-shop-components-design.md`.

## Files

| File             | What                                                                               |
| ---------------- | ---------------------------------------------------------------------------------- |
| `types.ts`       | what an app gives, what a page shows, options, controller                          |
| `view.ts`        | `orderView`: a state as data for the page. Server and browser                      |
| `times.ts`       | a window, its ends and a moment as text, in the zone of the address                |
| `axis.ts`        | the axis under the window: where it begins and ends, which hours or days are named |
| `attach.ts`      | shows another view: words, stops, parcel, status. Start here                       |
| `first-view.ts`  | reads what the page shows already                                                  |
| `road.ts`        | the ride of the parcel, and the stops that turn on when it gets there              |
| `time-window.ts` | the window on the axis and its marks                                               |
| `notes.ts`       | the notes that move through their rows                                             |
| `parts.ts`       | finds the parts by attribute                                                       |
| `same-text.ts`   | compares texts without their spaces                                                |

## Markup

```
[data-order-tracker]            gets data-status="onTime | late | failed", data-parcel="open | packed | delivered", data-close
  [data-order-title], [data-order-detail]   text only
  [data-order-road]             gets --order-place: 0 at the first stop, 1 at the last
    [data-order-tile]           the parcel, moved by transform while it rides; at rest its place comes from the variable
    [data-order-line]           the way behind it, as long as the whole road, scaled
    [data-order-stop]           one for each step, with [data-order-label]; data-reached, aria-current
  [data-order-axis]             gets --order-from, --order-to (0 to 1), data-none
    [data-order-window]         as long as the axis, cut to the window
    [data-order-marks]          gets a <span style="--at: 0.2"> for each mark
  [data-order-notes]            rows for the latest notes: [data-order-note] with <time data-order-time> and [data-order-text];
                                data-none, data-problem
  [data-order-status]           role="status"
```

## Who writes what

- Words only into the element with the attribute of these words: `data-order-title`, `-detail`, `-label`, `-time`, `-text`. ui sets it on our own default pieces only; what an app draws has none and reads `state` / `useOrderTracker()`.
- `<time>` of an app in a note is left alone: `data-order-time`, never the tag.
- The controller also owns `data-status`, `data-parcel`, `data-close`, `data-reached`, `aria-current`, `data-none`, `data-problem`, `--order-place`, `--order-from`, `--order-to`, the marks and the status line. JSX must not bind these live.
- Every part may be missing.

## Invariants

- First view = read from the markup, so news before the code are played. `first` stands in for words that are not there (own content), else the status line would speak on the first event.
- A stop turns on when the tile is there (`markStops` in `road.ts`), `aria-current` at once. `onReach` = same moment, one call per stop passed.
- `onNotes`: tops are measured, our words written, then `onNotes`, then a microtask, then the slide from the old places: content of an app may change the heights, and a signal written in an effect is not in the page yet when `set` returns. Without `onNotes` all in one go.
- ui creates the two signals behind it (`reached`, `version` in `root.tsx`) only when the root has children: without them nobody can read.
- `formatTime` runs on both sides: no clock in it. A window with own texts = `from – to`.
- Places at rest = CSS from the variables; on the way = the same sum in `road.ts` and `windowShape` (`time-window.ts`): change both.
- The tile, the line and the bar are looked up once per flight, never per frame. All stops are looked up when one of them turns on.

## Tests

- `../tests/order-tracker.test.ts` (view, times), `../tests/order-tracker.browser.test.tsx` (attach), `../tests/shop-parts.browser.test.tsx` (ui parts with content of an app), `libs/ui/tests/order-tracker.server.test.tsx`.
