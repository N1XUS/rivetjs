# libs/ui/src/components/branches

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/branches`: the history of a repository as lines and dots, with names to switch, drag and merge. What stands where, and all motion = `@rivetjs/cdk/branches` (its CLAUDE.md shows the attributes that the motion reads). Spec `docs/design/specs/2026-12-26-branches-design.md`.

## Files

| File                    | What                                                                 |
| ----------------------- | -------------------------------------------------------------------- |
| `root.tsx`              | `Branches`: props, puts the modules together. Start here             |
| `picture.tsx`           | the picture as a computed, and the motion of the graph that shows it |
| `create-state.ts`       | `BranchesState`: what can be read and asked for                      |
| `footer-actions.ts`     | what the two buttons in the footer are for right now                 |
| `controlled.tsx`        | a value that the app holds, or we do                                 |
| `header.tsx`            | Header, Icon, Repository, Current, Undo                              |
| `graph.tsx`             | Graph: the drawing and the rows                                      |
| `first-picture.ts`      | attributes of the lines and dots that are written once               |
| `commit.tsx`            | Commit, Text, Title, Description                                     |
| `names.tsx`             | Names, Name, Fold                                                    |
| `actions.tsx`           | Actions, BranchHere, CopyId                                          |
| `footer.tsx`            | Footer, Status, Buttons, SideButton, MainButton                      |
| `context.ts`            | what the root and a row share; `useBranches`, `useBranchesCommit`    |
| `types.ts`, `labels.ts` | state types, shared prop types; words                                |

## Markup

```
[branches] data-branches, data-disabled
  Header                       Icon, Repository, Current ("on photos"), Undo
  Graph > sheet                --branches-indent
    svg                        --branches-height; written once, then the cdk draws in it
    ol > Commit (li)           --branches-size while open; data-open, data-empty, data-stopped
      Text                     one button over the row, Title and Description over it
      Names > Name, Fold       direct child of the row
      Actions                  drawn when the commit is opened for the first time, inert while closed
  Footer
    Status                     role="status"
    Buttons                    SideButton, MainButton
```

## Invariants

- The app holds the commits and does the work: every action only asks (`onMerge`, `onBranch`, …). Disabled = everything can be read, nothing asked for.
- The page changes first, then it moves: the computed in `picture.tsx` calls `before` while the old picture stands, the client effect calls `show` after it.
- A row reads its commit by id. One that leaves is asked once more, so it answers with what it knew last.
- `--branches-height` stands on the svg, not on the sheet: every row would inherit it, and it changes with every commit.
- `Names` stays a direct child of the row, for the cdk.

## Gotchas

- `picture.tsx` and `controlled.tsx` have no JSX: they create signals, and the compiler gives keys to signals only in `.tsx`.
- The svg stays in `Graph`, not in a component of its own: woken later than the rows, it would draw a newer picture over the one from the server.

## Tests

- `libs/ui/tests/branches.test.tsx`, `branches.server.test.tsx`; motion `libs/cdk/tests/branches.browser.test.tsx`; ties of the stylesheets `libs/ui/tests/styles-split.test.ts`; production pages: ui-docs examples `branches-*`.
