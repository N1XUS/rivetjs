# libs/ui/src/components/layered-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/layered-card`: a card that scrolls over a layer that stays. Behaviour + markup contract = `libs/cdk/layered-card/CLAUDE.md`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                                  | What                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `root.tsx`                            | `LayeredCard`: props, view, bar, button and announcement of the loading |
| `card-state.ts`                       | position (ours or the app's), options of the cdk, start of the motion   |
| `loading.ts`                          | whether it loads and how that ended                                     |
| `layers.tsx`                          | Back, Card with the ring                                                |
| `title.tsx`, `title-parts.tsx`        | Title, Trigger; Handle, Label, Arrow                                    |
| `close.tsx`                           | Close                                                                   |
| `context.ts`, `labels.ts`, `index.ts` | what the root shares, `useLayeredCard`; words; exports only             |

## Invariants

- Scrolling is the browser's, and the change of shape is CSS on the scroll timeline (`layered-card.css`): both work before any code is there.
- After the first press the cdk owns `data-position`, `inert` and `aria-expanded`; the server renders them from the first value.
- Title with words only: the h2 is the title and the whole of it is the button. With a function: a row (`data-row`), the Trigger brings its own h2.
- `onProgress` and `onRefresh` are read once, the rest is live.

## Tests

- `libs/ui/tests/layered-card{,.server}.test.tsx`; motion `libs/cdk/tests/layered-card.browser.test.tsx`; pages: ui-docs `layered-card-*`.
