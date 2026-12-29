# libs/ui/src/components/rating

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/rating`: stars that show an average, or native radios behind stars that people pick from. Rivet's own component. Spec of the motion `docs/design/specs/2026-12-24-numbers-design.md`.

## Files

| File               | What                                            |
| ------------------ | ----------------------------------------------- |
| `root.tsx`         | `Rating`: display and radio group. Start here   |
| `slide.ts`         | a finger that slides over the stars             |
| `rating-motion.ts` | stars fill or empty one after the other and hop |
| `types.ts`         | `RatingProps`, `RatingItemRenderProps`          |

## Markup

```
div[rating]                    display: role=img; else role=radiogroup, data-dragging while a finger slides
  span | label [rating-item]   display: --rating-fill
    input[type=radio]          only to pick, visually hidden
    svg.rating__star           empty star
    span[rating-window] > svg.rating__fill
  span[rating-value]           `showValue`
```

## Invariants

- Works without script: radios and CSS (`:checked`, `:hover`) fill the stars. `rating-motion.ts` only plays the way there, and takes its `translate` away at the end.
- Motion of the fill plays only when CSS has just begun it (< 50 ms): a page that wakes up with this press shows the stars filled, and they only hop.
- A slide tells the app once, when the finger lifts. `data-dragging` is still there during that `change` event, so the stars do not play again.
- Display reads `value` as given, without state: no warning about a missing `onChange`.
- `renderItem` replaces both stars; no window then, so no fill motion.

## Tests

- `libs/ui/tests/rating.test.tsx`, `data-display-pro.server.test.tsx`, `section-c.server.test.tsx`; production pages: ui-docs examples `rating-*`.
