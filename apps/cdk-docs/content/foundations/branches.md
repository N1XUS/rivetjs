---
title: Branches
description: "The history of a repository as lines and dots: where everything stands, how it moves, and merging by drag or keys."
template: guide
status: experimental
related: [foundations/list-motion, foundations/gestures, foundations/diff-review]
---

The picture of a repository as plain data, and the behaviour that moves from one picture to the next. For a styled one, use [`Branches`](https://ui.rivetjs.severyn.pro/components/branches/) from `@rivetjs/ui`.

## The picture

```ts check
import { branchesDistance, branchesView } from "@rivetjs/cdk/branches";

const view = branchesView({
  commits: [
    { id: "p1", title: "Add photos", branch: "photos", parents: ["m1"] },
    { id: "m1", title: "First version", branch: "main", parents: [] },
  ],
  branches: [
    { name: "main", tip: "m1" },
    { name: "photos", tip: "p1" },
  ],
  current: "photos",
});
const { ahead, behind } = branchesDistance(view, "photos", "main");
```

The same function runs on the server and in the browser. Lengths are in units: a row is 44 of them (`BRANCHES_ROW`), so a page with larger rows scales the drawing.

| Field    | Description                                                                            |
| -------- | -------------------------------------------------------------------------------------- |
| `rows`   | From the top down, by id: the commit, its colour, names and folds at its end, its size |
| `places` | `x`, `y` and `isHidden` of every commit                                                |
| `edges`  | One line per parent, with its branch and colour                                        |
| `lines`  | Every branch: colour, lane, last commit, the merge it went into, number of commits     |
| `height` | Of the whole picture                                                                   |
| `indent` | Room the lanes take                                                                    |

## Motion

`attachBranches(element, options)` finds its parts by attribute. The list of them is at the top of `attach.ts`; the drawing itself belongs to it.

```ts
const branches = attachBranches(element, { view: branchesView(plan), onMerge: (from, into) => merge(from, into) });

branches.before(next); // the page still shows the last picture
draw(next);
branches.refresh(next); // and now the new one
```

| Method             | Behavior                                                                     |
| ------------------ | ---------------------------------------------------------------------------- |
| `before(view)`     | Keeps copies of what will leave.                                             |
| `refresh(view)`    | Puts everything near the window back to where it was seen, and lets it go.   |
| `follow()`         | The next picture was asked for here: the list scrolls to the current commit. |
| `press(event)`     | Takes a `pointerdown` that came before it was attached.                      |
| `key(event)`       | Arrows, Home and End from commit to commit; M on a name begins a merge.      |
| `startMerge(name)` | Merging without a drag. `onPick` says which target is chosen.                |
| `pick(name)`       | Whether a pressed name was the answer to `startMerge`.                       |
| `cancel()`         | Ends a drag or a merge that is being chosen.                                 |
| `destroy()`        | Removes listeners and copies.                                                |

## Functions

| Function                             | Behavior                                                            |
| ------------------------------------ | ------------------------------------------------------------------- |
| `branchesView(plan)`                 | The picture.                                                        |
| `branchesDistance(view, from, into)` | `{ ahead, behind }` in commits.                                     |
| `canMergeBranches(view, from, into)` | Whether `from` has something that `into` lacks.                     |
| `stoppedMerge(view)`                 | The merge that waits for an answer.                                 |
| `branchesWay(edges, from, to)`       | The shortest way along the lines, from the last commit to the next. |
| `branchesCurve(from, to, isMerge)`   | One line. `curvePath` makes it the `d` of an SVG path.              |

`Branches` keeps every row in the page and moves only those near the window. It does not use the [virtualizer](/foundations/virtualizer/): lines cross the edge of the window, and names move between rows.
