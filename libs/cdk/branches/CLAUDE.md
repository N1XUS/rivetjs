# libs/cdk/branches

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/branches`: history of a repository as lines and dots, as plain data and as motion. ui = `@rivetjs/ui/branches`. Spec `docs/design/specs/2026-12-26-branches-design.md`.

## Files

Plain data, server and browser. Units: row = 44 (`units.ts`).

| File              | What                                                                             |
| ----------------- | -------------------------------------------------------------------------------- |
| `picture.ts`      | `branchesView(plan)`: rows, places, lines, height. Start here                    |
| `branch-lines.ts` | the branches: colour, last commit, merged or not, folded or not                  |
| `lanes.ts`        | which lane a branch runs in                                                      |
| `history.ts`      | what stands on what: ahead and behind, can merge, stopped merge, way of the ring |
| `curve.ts`        | one line as path and as points                                                   |
| `types.ts`        | commits, branches, picture, options, controller                                  |

Motion, browser only.

| File                                                      | What                                                                                    |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `attach.ts`                                               | `attachBranches`: puts the modules together, `before` / `refresh`, one loop. Start here |
| `scene.ts`                                                | everything that is on the page: parts, commits, lines, names, what is near the window   |
| `motion.ts`                                               | values on springs                                                                       |
| `draw.ts`                                                 | writes a dot, words, a line, a name for the current frame                               |
| `paint.ts`                                                | takes over a new picture: commits, lines, names, ring                                   |
| `change.ts`                                               | what every step of a change needs to know                                               |
| `moving-commits.ts`, `moving-lines.ts`, `moving-names.ts` | goals of what stays, comes and leaves                                                   |
| `leaving.ts`                                              | copies of what is about to leave                                                        |
| `ring.ts`                                                 | the ring around the current commit                                                      |
| `highlight.ts`                                            | other branches step back; the line of a coming merge                                    |
| `merging.ts`                                              | which merges are possible; a merge chosen by keys or presses                            |
| `name-drag.ts`                                            | a finger drags a name onto another one                                                  |
| `keys.ts`, `tab-stop.ts`, `events.ts`                     | keyboard, the one Tab stop, listeners                                                   |
| `scroll-to-commit.ts`                                     | the list scrolls to a commit that cannot be seen                                        |

## Markup

```
[data-branches]
  [data-branches-graph]              scrolls
    [data-branches-sheet]            position: relative, as high as the picture
      svg[data-branches-lines]       bottom of the sheet, viewBox="0 -height indent height"
        g > [data-branches-edge]     paths, in the order of the first picture
        path[data-branches-preview]  line of a coming merge
        g > [data-branches-dot]      circles, in the order of the first picture
        circle                       the ring
      [data-branches-rows]
        [data-branches-row=<id>]     position: relative, in the flow
          [data-branches-press]      the button of the row
          [data-branches-title]      the title alone
          [data-branches-names]      child of the row, not positioned
            [data-branches-name=<branch>], [data-branches-fold=<branch>]
          [data-branches-actions]
```

## Invariants

- Page changes first. `before(next)` while the old picture stands (copies of what leaves), `refresh(next)` after. `options.view` at attach = what the page shows at that moment, not what comes.
- Rows stand in the flow; only `transform` / `opacity` / `visibility` on children of a row, never on the row (names have to pass over other rows). At rest: no inline styles, 0 frames.
- Rows, lines, dots near the window (half a window around it) are animated, all others jump. Names: all are drawn each frame, few by nature.
- y in the SVG counts from the bottom: a commit on top writes no line below it.
- SVG belongs to the motion after the first picture: ui draws it once, by index, never again.
- Names in the DOM: folds, names, main last. A name that stands in another row after a change = same `MovingName`, moves from where it was seen.
- Commit ids stay through catch up (rebase) and through empty → first commit, or rows blink.

## Gotchas

- `[data-branches-names]`: `offsetLeft` is read against the row, so nothing between them may be positioned.
- Safari does not focus a pressed button: Escape in a drag is heard on the document.
- Zoomed page: pointer and boxes are in other pixels than `offset*` and `transform`: divide by `zoom`.
- A folded line is hidden when its commit has arrived (`x.at` = `x.to`), not when it is straight.
- `openRows`: a number or a function of the commit.
- `pathLength` is written only while a line is drawn or goes back.
- No virtualizer: lines cross the window, names fly between rows, server picture = whole history. Numbers in the spec: 1,000 commits, first press on a cold page 82 ms, later ones under 50 ms.
- `refresh` with the same picture still checks an open merge question: switched off (`isDisabled`) = the question goes.

## Tests

- `tests/branches.test.ts` (picture, distance, curve), `tests/branches.browser.test.tsx` (motion, drag, scroll, rest); ui `libs/ui/tests/branches{,.server}.test.tsx`; production pages: ui-docs examples `branches-*`.
