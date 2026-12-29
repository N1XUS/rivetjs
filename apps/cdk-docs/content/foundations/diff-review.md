---
title: Diff review
description: "Differences between two texts or in a patch, an answer for each change, and the text that is left."
template: guide
status: experimental
related: [foundations/list-motion, foundations/terminal]
---

Functions for a review of changes, without markup. For a styled one, use [`DiffReview`](https://ui.rivetjs.severyn.pro/components/diff-review/) from `@rivetjs/ui`.

## Two texts

```ts check
import { decideAll, diffLines, resolveDiff } from "@rivetjs/cdk/diff-review";

const parts = diffLines("deposit: 1\nfrom: 1 March", "deposit: 2\nfrom: 1 March");
const text = resolveDiff(parts, decideAll(parts, "kept"));
```

`parts` are unchanged lines (`same`), changes (`change` with `removed` and `added`) and, from a patch, lines that are not known (`gap`). The `id` of a change says where it begins in the old text, so it stays the same when more changes come after it.

## A patch

```ts check
import { readPatch } from "@rivetjs/cdk/diff-review";

export const read = (patch: string, files: Record<string, string>) => readPatch(patch, (file) => files[file]);
```

One entry for each file of a unified diff. Without the old text there are gaps, and `resolveDiff` throws.

## Functions

| Function                               | Behavior                                                                                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `diffLines(before, after)`             | The parts of two texts.                                                                                                                             |
| `readPatch(patch, before?)`            | `{ file, parts }` for each file.                                                                                                                    |
| `changesOf(parts)`                     | Only the changes.                                                                                                                                   |
| `decideAll(parts, decision)`           | The same answer for every change.                                                                                                                   |
| `resolveDiff(parts, decisions, open?)` | The text that is left. A change without an answer counts as `open`, `"undone"` by default.                                                          |
| `diffRows(parts, decisions, options?)` | Rows to draw: lines, the place of the two buttons, folds. Keys stay the same while answers come. Options: `context` (`3`), `opened` (ids of folds). |
| `reviewKey(event)`                     | `"next"`, `"previous"`, `"takeBack"` or nothing.                                                                                                    |

Move the rows with [list motion](/foundations/list-motion/).
