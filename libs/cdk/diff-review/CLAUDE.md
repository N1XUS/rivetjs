# libs/cdk/diff-review

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/diff-review`: changes of a text and an answer for each. Pure functions, no DOM. ui = `@rivetjs/ui/diff-review`. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Files

| File       | What                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------- |
| `diff.ts`  | `diffLines`: two texts → parts; `changesOf`, `decideAll`, `resolveDiff`                     |
| `steps.ts` | the shortest way between two lists of lines (Myers); above 1,500 steps it is one big change |
| `patch.ts` | `readPatch`: unified diff, several files                                                    |
| `rows.ts`  | `diffRows` = what is drawn: lines, place of the two buttons, folds                          |
| `keys.ts`  | `reviewKey`: arrows, Ctrl / Cmd+Z                                                           |
| `types.ts` | types                                                                                       |

## Invariants

- `id` of a change = where it begins in the old text: stays while more changes stream in after it.
- Row keys stay while answers come (`list-motion` needs them).
- `resolveDiff(diffLines(a, b), all kept)` = `b`, all undone = `a`, byte for byte.
- `resolveDiff` throws on a `gap`: a patch without the old text cannot be written back.

Tests: `tests/diff-review.test.ts`.
