# libs/ui/src/components/activity-grid

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/activity-grid`: one square per day, one column per week. The server draws all of it. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File          | What                                                                |
| ------------- | ------------------------------------------------------------------- |
| `root.tsx`    | `ActivityGrid`: props, one set of handlers for all days. Start here |
| `days.tsx`    | squares, names of months and weekdays, the tab stop                 |
| `model.ts`    | props → weeks, rows, levels, names                                  |
| `keys.ts`     | which day a key leads to                                            |
| `tooltip.tsx` | the one tooltip that glides from day to day                         |
| `legend.tsx`  | `ActivityGrid.Legend`                                               |
| `types.ts`    | props of the days, `ActivityGridDay`, `ActivityGridDayState`        |

## Markup

```
div[activity-grid]
  div[activity-grid-scroller]  hears pointer, press, focus and keys of all days; data-pressable, data-rk with onDayPress
    div[role=grid]             --activity-grid-weeks
      months (aria-hidden) > month   --activity-grid-column
      div[role=row] ×7 > rowheader, [role=presentation] (gap), [role=gridcell]…   data-date, data-level
  children, e.g. Legend
tooltip[activity-grid-tooltip]  in a portal, aria-hidden: the square has the same name
```

## Invariants

- Days are `YYYY-MM-DD`, counted as numbers in UTC: no time zone moves one.
- A column is an index in every row; a first week that begins later has a placeholder there.
- One tab stop: the day the reader moved to, else `selectedDate`, else the last day. `stop` is set before the focus, as a row adopts on that focus event and must read it.
- Arrows go by day and week, Page Up / Down by four weeks, Home / End to the ends of the row, with Ctrl to the first and last day.
- Tooltip: words before place (size decides). App content is drawn by a signal, so its place is worked out in a microtask.
- The scroller lays out from its end: a narrow screen shows today without script.

## Tests

- `libs/ui/tests/activity-grid{,-tooltip,.server}.test.tsx`; production pages: ui-docs examples `activity-grid-*`.
