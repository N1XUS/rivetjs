# libs/cdk/cashflow-line

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachCashflowLine(root, options)` → `{ plan, days, press, hover, key, input, blur, refresh, destroy }`; pure `cashflowPlan`, `cashflowShape`, `cashflowLevels`, `dayOf`, `dateOf`. ui = `@rivetjs/ui/cashflow-line`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File                                          | What                                                                          |
| --------------------------------------------- | ----------------------------------------------------------------------------- |
| `types.ts`                                    | options, items, controller                                                    |
| `attach.ts`                                   | joins everything: plan → line, bills, words, app. Start here                  |
| `bills.ts`                                    | the bills that stand on the line: element, stem, day, level, steps of a frame |
| `bill-hand.ts`                                | a bill in the hand                                                            |
| `line.ts`                                     | the drawn line: goes from the shown one to the new one                        |
| `bubble.ts`                                   | the words above a day or a bill                                               |
| `parts.ts`                                    | finds the parts by attribute                                                  |
| `plan.ts`, `shape.ts`, `levels.ts`, `days.ts` | pure, shared with the server: arithmetic, paths, rows of bills, dates         |

Reading the line = `../scrub-chart` without `[data-scrub-range]`.

## Markup

```
[data-cashflow-line]                 gets data-below while a day below zero is read
  [data-cashflow-field]              position: relative; container-type: inline-size; left to right in every language
    [data-cashflow-line-path]        one or more paths with the same line
    [data-cashflow-area]             the path between the line and zero
    [data-cashflow-above|below]      nested <svg> that show what is above and below zero
    [data-cashflow-zero]             moved down to zero
    [data-cashflow-today]            moved to the line on the day that is today
    [data-cashflow-stem="id"]        1 px high, stretched from the line down to the bill
    [data-cashflow-item="id"]        a bill. role="slider" when it can be moved; gets data-dragging
    [data-cashflow-tip]              gets data-shown; [data-cashflow-tip-title], [data-cashflow-tip-text]
    [data-scrub-plot] …              the parts of ../scrub-chart
```

Only the field and the plot have to be there.

## Invariants

- Days = whole numbers since 1970, no time zone. Items up to `today` only count.
- The curve is monotone per step (harmonic slopes): never below / above the days it joins.
- Per frame only transforms and path data. x in `cqi` of the field, so a resize moves nothing by script.
- Levels of bills depend on the width in steps (`WIDTHS`): the server writes all three, a container query picks one.
- `FIELD`: three levels of bills fit under the lowest point of the line; more would cover it. `[data-cashflow-today]` follows the line (its scale changes with the lowest day).
- Bills, stems, bubble and today are looked up again (`refresh()`, bubble with every reading): they may come, go or be made anew. An item without an element only counts. A bill that goes away in the hand calls no `onMove`. One that comes after the first reading is let down out of the line (`stack()` of `bills.ts`).
- The bubble is placed by its bottom edge with `max(0px, y - 100%)`: never measured, any size.
- The line goes from the shown one (`shown`), also in the middle of a move.
- What the scrub chart reads (`points`) is worked out once per plan, never per pointer move.

## Tests

- `../tests/cashflow-line.browser.test.tsx`; parts of the ui with content of an app `../tests/shop-parts-charts.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `cashflow-line-*`, `showcase-finance`.
