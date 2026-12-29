# libs/ui/src/components/card-deck

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/card-deck`: a pile of cards that are thrown left or right. Behaviour + markup contract = `libs/cdk/card-deck/CLAUDE.md`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                     | What                                                       |
| ------------------------ | ---------------------------------------------------------- |
| `root.tsx`               | `CardDeck`: props, what the parts share, announcement      |
| `pile.ts`                | which cards are gone, wait, are on the page                |
| `deck-motion.ts`         | start of the cdk on the present pile, thrown cards → state |
| `stack.tsx`              | Stack: the pile, one place per card, empty state           |
| `card.tsx`               | Card, Mark                                                 |
| `actions.tsx`            | Actions, Action                                            |
| `context.ts`, `index.ts` | `useCardDeck`, state of an item; exports only              |

## Invariants

- `swiped` is the whole state: the cards that are gone and where they went, the last one at the end. Undo takes it off again.
- The page holds the top three cards and the ones that are still flying, in the order of the items: a card never moves in the page while it flies.
- A card is made once for its key and gets its item as a function: a new price shows in the card that is there.
- An own layout may bring its Stack later, or another one: `attach()` looks for it on every use.

## Tests

- `libs/ui/tests/card-deck{,.server}.test.tsx`; motion `libs/cdk/tests/card-deck.browser.test.tsx`; pages: ui-docs `card-deck-*`.
