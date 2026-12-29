# Branches: history of a repository as lines and dots

Approved mock: `.artifacts/ui-components/dev/` ("Branches are ok", 2026-12-26). Lane `branches`.

## Do we already have this?

| Piece | Used | Why not something else |
| --- | --- | --- |
| picture (lanes, folds, ahead / behind) | new: `cdk/branches/picture.ts` | nothing lays out a graph; `Timeline` = one line, no parents |
| line shapes | new: `curve.ts` | `currency-swap/line.ts` = data over time |
| springs, frame loop | `cdk/effects/{moving,loop}` | - |
| drag of a name | `cdk/gestures` `attachDrag` | `drag-drop` / `dnd` = lists with places between rows; here only names are targets |
| rows that move | own, on the same spring as lines and dots | `list-motion` runs browser animations: words and line of one commit would part |
| title of a commit | `cdk/text-transition` `swapText` | - |
| status, current branch | ui `utils/status-line` | - |
| buttons, id | ui `Button`, `CopyButton`, `TextSwap` | - |
| long lists | every row stays | `virtualizer`: lines cross the window, names move between rows, server picture would be the first window only |

## Who owns what

App: commits, branches, current one, all work, undo. Component: which commit is open, which branches are folded (both controllable), drag, choice of a target by key. No text about commits in the library but the two lines of an empty branch.

## Changes

Table of the mock (`dev/TABLE.md`) as built. Added:

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted |
| --- | --- | --- | --- | --- | --- |
| Undo of a commit | rest of the graph | dot into the one below, words fade | gap closes | words 0, dot 40 | goes on from place and speed |
| Unfold | merge dot | nothing | dots out of the merge, rows after the gap is open | 0 / 130 | same |
| Escape in a drag | graph | dashed line | name goes home | spring 22 | - |
| target by key (M) | graph | status words up | question in the status line, dashed line, ring on the target | 0 | Escape |
| commit from somebody else while a name is held | name in the hand | nothing | the graph moves under it | 0 | - |
| own action, current commit out of view | - | - | list scrolls to it | browser | - |
| commit from somebody else | what is read: only own actions scroll | - | - | - | - |

Reduced motion: all at once. First picture: complete, no entrance, no script.

## Uses

1 plain; 2 parts in another order, header or footer left out; 3 one region redrawn; 4 `Commit` / `Name` with function child and `defaultChildren()`; 5 `labels`, `Branches.Icon`, locale of the count; 7 `useBranches()`, `useBranchesCommit()`; 8 every action in the hook; 9 class and style on every part. 6: no part is a link; a link of the app inside `Text` keeps its press.

## Who writes the DOM

| Element | Text by | Attributes, style by | App's own content | Missing |
| --- | --- | --- | --- | --- |
| rows, names, folds, actions | ui | ui; cdk: `transform`, `opacity`, `visibility` on children of a row, `data-pale`, `tabindex` | stays, moves along | skipped |
| title | ui | cdk swaps letters inside `data-branches-title`, our default piece only | no swap | no swap |
| svg: size, viewBox | - | ui | - | no controller |
| svg: lines, dots, ring, dashed line | - | first picture ui, then cdk alone | - | no controller |
| copies of what leaves | - | cdk, own layer | clone of the real row | - |

## Limits

- All rows are in the page. Measured with 1000 commits (example `branches-long-history`): "Numbers". Up to about 1000 is fine, above that the app loads older ones on demand.
- No state for "the app is working": `isDisabled` meanwhile.
- One stopped merge at a time.

## Numbers

1000 commits, production build, headless Chromium, M-series Mac, 2026-12-26; in brackets the processor slowed 4 times.

| What | Value |
| --- | --- |
| HTML | 1.24 MB, 77 KB gzip |
| First press on a cold page: longest task | 82 ms (572 ms) |
| Commit, fold, open a commit: longest task | under 50 ms (150-160 ms) |
| Script per frame while it moves, median / 95 % | 0.2 / 0.4 ms (0.9 / 1.8 ms) |
| Frames at rest | 0 |

- The cost of a change is one new picture and the styles of 1000 rows, not the motion.
- The slow part is the first press: all rows are taken over from the server at once.
- JS before the first press 81 KB (brotli) in 2 files, at the first press 0. A class put together at run time in the ui component adds 8 KB (tailwind-merge): keep them static.
