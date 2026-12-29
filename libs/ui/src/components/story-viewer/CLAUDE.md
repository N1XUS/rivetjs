# libs/ui/src/components/story-viewer

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/story-viewer`: stories that open out of the face that was pressed and go back into it. Behaviour + markup contract = `libs/cdk/story-viewer/CLAUDE.md`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

| File                                | What                                                             |
| ----------------------------------- | ---------------------------------------------------------------- |
| `root.tsx`                          | `StoryViewer`: props, the faces, the open layer. Start here      |
| `viewer-state.ts`                   | what is on show, and the controller while a story is open        |
| `story-order.ts`                    | who comes after whom, fixed when it opens                        |
| `trigger.tsx`                       | Trigger, Face                                                    |
| `layer.tsx`                         | the frame above the page; only while a story is open             |
| `page.tsx`                          | one person: picture on show + the next, what lies over them      |
| `header.tsx`, `letter.tsx`          | Header, Bars, Who; first letter in place of a face               |
| `caption.tsx`                       | Caption, Footer                                                  |
| `controls.tsx`                      | Controls, Pause, Close                                           |
| `context.ts`                        | what the root shares; `useStoryViewer`                           |
| `labels.ts`, `props.ts`, `types.ts` | words; `defaultChildren()` for function children; story and item |

## Invariants

- The server renders the faces only. Layer and controller live from the first open to `onClosed`.
- `stories` may change while it is open: everything reads the present one (`storyAt`). Order = that of the opening.
- Parts inside of a page read `StoryPageContext` first: they are about that page, also while it is not in sight.
- What stands in the frame beside the pages is one still element (`.story-viewer__over`): the cdk moves the children of the frame.

## Tests

- `libs/ui/tests/story-viewer.test.tsx`, `libs/ui/tests/small-set{,.server}.test.tsx`; production pages: ui-docs examples `story-viewer-*`.
