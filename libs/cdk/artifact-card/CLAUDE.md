# libs/cdk/artifact-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/artifact-card`: a card that becomes a page. Styled: `libs/ui/src/components/artifact-card`. Docs: `apps/cdk-docs/content/foundations/artifact-card.md`.

## Markup

| Attribute               | On                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `data-artifact-frame`   | the room that the page fills, optional: else the window                                  |
| `data-artifact`         | root, keeps the place of the card                                                        |
| `data-artifact-surface` | in the root, what grows                                                                  |
| `data-artifact-head`    | icon and title, slide                                                                    |
| `data-artifact-open`    | the button that opens; what stands in it slides                                          |
| `data-artifact-actions` | at the other end, slides                                                                 |
| `data-artifact-close`   | gets the focus when the page is open                                                     |
| `data-artifact-body`    | the content of the page                                                                  |
| written                 | `data-state` on root and surface: `closed`, `open`, `closing`. All fades are CSS on that |

## Invariants

- One element all the way (`[data-artifact-surface]`), put into `[data-artifact-frame]` (or a fixed layer of ours in `body`) while open. No copy, so no jump at a hand-over.
- Out of its place it loses what it inherits: font and colour are carried, variables of the card by name (`carries`).
- `moveBefore` where the browser has it (focus, video, scroll stay), else `append` + focus put back.
- `[data-artifact-body]` stays where it was read while closing (`stays` of `reshaper`): same padding in both states, or it jumps.
- `[data-artifact-actions]` and the first child of `[data-artifact-open]` slide with the end corner; at its final place the edge of the growing card would cut it.
- Closing: siblings are free again at once, `onClosed` after the last picture.

Tests: `libs/cdk/tests/artifact-card.browser.test.tsx`.
