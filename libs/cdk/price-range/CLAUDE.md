# libs/cdk/price-range

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/price-range`: `attachPriceRange(root, options)` → controller (`types.ts`); pure `priceShelf`, `countInRange`, `endsOf`, … (`shelf.ts`), SVG paths of the graph (`graph.ts`), `priceFieldText` / `priceFieldDigits` (`field-text.ts`). Base = `../gestures`, `../money`, `../text-transition`. ui = `@rivetjs/ui/price-range`. Spec `docs/design/specs/2026-12-24-shop-components-design.md`.

## Files

| File             | What                                                                               |
| ---------------- | ---------------------------------------------------------------------------------- |
| `types.ts`       | options, controller                                                                |
| `attach.ts`      | what a person or the app can do with the range. Start here                         |
| `modules.ts`     | names everything `attach.ts` creates; `Uses<"state" \| …>` = what one module takes |
| `range-state.ts` | what all modules share: the range, what is held, what is typed                     |
| `moves.ts`       | sets the range, and how the handles run there                                      |
| `drag.ts`        | a finger on a handle, on the graph, between the handles                            |
| `slider-keys.ts` | keys on the native slider in a handle                                              |
| `typing.ts`      | a price typed into a field                                                         |
| `page-events.ts` | listens on the root, sends each event to the slider or the field it came from      |
| `handles.ts`     | places of handles and fill, at rest and on their way                               |
| `picture.ts`     | the graph goes from one form or shelf to another                                   |
| `words.ts`       | writes fields, sliders, the number of products, the status                         |
| `space.ts`       | room of the graph in pixels                                                        |
| `parts.ts`       | finds the parts by attribute                                                       |
| `shelf.ts`       | products as columns, sums of a range. Pure, for the server too                     |
| `graph.ts`       | SVG paths of hills, bars and dots. Pure, for the server too                        |
| `field-text.ts`  | a price as a field shows it. Pure, for the server too                              |

ui (`libs/ui/src/components/price-range`): `root.tsx`, `fields.tsx`, `graph.tsx` (Graph, Handle), `action.tsx` (Count, Action), `form-values.tsx`; `range-state.ts` (who holds the range), `range-driver.ts` (attaches at the first use, again for another graph), `controller-options.ts`, `controls.ts` (what `usePriceRange()` gives), `field-format.ts`, `texts.ts`, `context.ts`, `labels.ts`.

## Markup

```
[data-price-range]                        gets --price-from, --price-to (0 to 1), data-full, data-empty, data-pieces, data-held
  input[data-price-field="from | to"]     optional: the prices as text
  [data-price-clear]                      optional: both ends open; inert when they are
  [data-price-graph]                      optional, with all that is in it: what the finger drags; needs `touch-action: pan-y`
    [data-price-plot]                     the scale from its left end to its right one, a little narrower than the graph
      svg[data-price-base], svg[data-price-lit]   the same picture twice, grey and in colour, each with
                                          path[data-price-area], path[data-price-line], path[data-price-solid]
      svg[data-price-dots]                path[data-price-out], path[data-price-in]
    [data-price-fill]                     the coloured part of the rail, as wide as the graph
    [data-price-handle="from | to"]       each with an input[type=range][data-price-input] in it, for keys and screen readers
  [data-price-show]                       optional: text, how many products there are
  [data-price-status]                     optional: role="status"
  input[data-price-value="from | to"]     optional: hidden, for a form
```

## Invariants

- Only the graph has to be there from the start. The other parts may come later: they are looked up when something is written.
- The graph is laid out from left to right; on a page that runs from right to left CSS mirrors it as a whole.
- The graph never depends on the range (test in `price-range.test.ts`): the products are drawn once, the range only cuts the coloured picture.
- Typed prices hold as they are, dragged ones rest on `step`.
- At rest only `--price-from` / `--price-to` are written. In flight `handles.ts` does the same sum as the ui CSS (`handlePlaces`): change both.
- Controls of an app inside keep their press.

## Tests

- Pure: `../tests/price-range.test.ts`; behaviour: `../tests/price-range.browser.test.tsx`; with ui parts `shop-parts-pickers.browser.test.tsx`; ui `libs/ui/tests/price-range.server.test.tsx`, `lost-tap.test.tsx`; production pages: ui-docs examples `price-range-*`.
