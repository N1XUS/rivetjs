# libs/ui/src/components/pagination

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/pagination`: the way through many pages, from parts or from `total` alone. Ported from HeroUI v3.2.6 `packages/react/src/components/pagination` onto the cdk `Button`; the form with `total` is ours.

## Files

| File                   | What                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| `root.tsx`             | `Pagination`: context, classes, the choice between children and `total`                                        |
| `auto.tsx`             | the row made of `total`: state of the page, arrows, numbers, gaps                                              |
| `keep-focus.ts`        | the focus after a pressed gap is gone                                                                          |
| `places.ts`            | which numbers and gaps show for a page (`paginationRange`), in a wide and in a narrow row (`paginationPlaces`) |
| `links.tsx`            | Link, Previous, Next and their arrows                                                                          |
| `parts.tsx`            | Summary, Content, Item, Ellipsis                                                                               |
| `pagination-motion.ts` | `movePages`: loads `pageSlide` of `@rivetjs/cdk/selection-mark` and tells it of a new page                     |
| `context.ts`           | what root and parts share, classes per size                                                                    |
| `props.ts`             | props of all parts                                                                                             |
| `index.ts`             | exports only                                                                                                   |

## Markup

| Part             | Element                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| root             | `nav[data-slot=pagination][role=navigation]`; with `total` also `pagination--auto`, `pagination--long` (four digits, more than 7 places), `data-pages-motion` |
| Summary          | `div[data-slot=pagination-summary][dir=auto]`                                                                                                                 |
| Content > Item   | `ul[data-slot=pagination-content]` > `li[data-slot=pagination-item]`; with `total` `data-only=wide` or `narrow` for a place of one row only                   |
| Link             | cdk `Button`, `data-slot=pagination-link`, `aria-current=page` + `data-active=true` for the current page                                                      |
| gap              | the same with `data-slot=pagination-jump`, a name, Ellipsis inside                                                                                            |
| Previous, Next   | cdk `Button`, `data-slot=pagination-previous` / `-next`, `pagination__link--nav`                                                                              |
| arrows, Ellipsis | `span[aria-hidden]`, `data-slot=pagination-previous-icon` / `-next-icon` / `-ellipsis`                                                                        |

## Invariants

- Children win over `total` (warning in development).
- The number of places is the same for every page of one `total`: 7, or 5 in little room. The markup holds the places of both rows, a container query shows one: right in the first picture, without a script.
- A page outside 1 to `total` is shown as the end it is beyond, and the arrows go on from there.
- `movePages` is called before the numbers are made: its effect has to run while the old page is still there. Only the form with `total` moves: with own `Pagination.Link`s nobody says when the page is about to change.
- `pagination-motion.ts` waits for the motion (`await` at the top) only when the page has `data-pages-motion`, so the first press moves.
- A gap that goes with the focus on it gives the focus to the current page, 50 ms later. A focus that has moved on stays.
- What goes to the cdk `Button` in `links.tsx` is a constant, not a call in the JSX: a call would be a live prop.
- Parts outside of a `Pagination` have only the classes of the app.

## Tests

- `libs/ui/tests/pagination{,-pages,.server}.test.tsx`; motion: `libs/cdk/tests/page-slide.browser.test.tsx`; pages: ui-docs `pagination-*`. Design: `docs/design/specs/2026-12-24-tabs-pages-design.md`.
