# libs/ui/src/components/artifact-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/artifact-card`: something larger than a message (a document, a table, a drawing) as a card in the conversation that opens into a page. Rivet-authored. Spec `docs/design/specs/2026-12-26-ai-parts-design.md`.

## Files

| File         | What                                                       |
| ------------ | ---------------------------------------------------------- |
| `root.tsx`   | Frame and root: open or closed, the way there and back     |
| `head.tsx`   | Head, Icon, Title, Description                             |
| `page.tsx`   | Open, Actions, Close, Body                                 |
| `context.ts` | what the root shares, `useArtifactCard`, our English words |
| `slots.ts`   | classes of all parts                                       |
| `index.ts`   | exports only                                               |

## Markup

| Part                     | Element                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| Frame                    | `div[data-artifact-frame]`, `data-slot=artifact-card-frame`                                         |
| root                     | `div[data-artifact]` > `div[data-artifact-surface]`, `role=group`, `dialog` while the page is there |
| Head                     | `div[data-artifact-head]`: Icon, then a `span` with Title and Description                           |
| Icon, Title, Description | `span`, `data-slot=artifact-card-<part>`; Title carries the id that names the dialog                |
| Open                     | ui `Button[data-artifact-open]` over the whole card                                                 |
| Actions, Close           | `div[data-artifact-actions]` > ui `CloseButton[data-artifact-close]`                                |
| Body                     | `div[data-artifact-body]`, only while the page is there                                             |

## Invariants

- The way there and back is `attachArtifactCard` of `@rivetjs/cdk/artifact-card`. Card and page are one element, so icon and title travel and are never copied.
- The content of the page is made when it opens (`isShown` before `controller.set`, so the page has it when it starts to grow) and goes in `onClosed`.
- The variables that travel with the surface are named in `carries`: a new one that the card sets for itself has to be added there.

## Tests

- `libs/ui/tests/ai-parts.test.tsx`; pages: ui-docs `artifact-card-*`.
