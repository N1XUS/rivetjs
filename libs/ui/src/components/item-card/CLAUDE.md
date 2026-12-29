# libs/ui/src/components/item-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/item-card`: one row about one thing, alone or in a group. Rivet-authored.

## Files

| File                      | What                                                                    |
| ------------------------- | ----------------------------------------------------------------------- |
| `item-card.tsx`           | the card and its parts                                                  |
| `item-card-row.tsx`       | the card as a row of an `ItemCardGroupCollection`, a cdk `GridListItem` |
| `item-card-collection.ts` | the light link between the two                                          |
| `index.ts`                | exports only                                                            |

## Markup

| Part                          | Element                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------- |
| root                          | `div`, or what `render` returns; `data-slot=item-card`                           |
| Icon, Content, Action         | `div`, `data-slot=item-card-<part>`                                              |
| Title, Description, Indicator | `span`, `data-slot=item-card-<part>`; Indicator without children: a `Status` dot |

## Invariants

- `item-card.tsx` never imports the row or the cdk grid list: a card that stands alone would load 41 KB more. The group puts the row into `ITEM_CARD_ROW` before its cards are drawn.
- A card without a live flag is plain markup and needs no code in the browser: `flag` stands outside of the component for that.
- `isCurrent` is a value, a function or a live prop: `aria-current=true` and `data-current`.
- A row empties the context for what stands in it: a card inside of a card is a plain one again.
- In a group `render` is ignored, and `id`, `textValue`, `isDisabled`, `onAction`, `href` belong to the row.
- Indicator is drawn by the app only while it counts. How strong the title is then is a class of the app.

## Tests

- `libs/ui/tests/display-pro.server.test.tsx`, `showcase-collections{,.server}.test.tsx`; pages: ui-docs `item-card-*`, `item-card-group-*`.
