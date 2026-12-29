# libs/ui/src/components/diff-review

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/diff-review`: changes in a file with an answer for each, keep or undo. Diff, rows and keys = `@rivetjs/cdk/diff-review`. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Files

| File          | What                                                                 |
| ------------- | -------------------------------------------------------------------- |
| `root.tsx`    | `DiffReview`: props, rows, keys. Start here                          |
| `answers.ts`  | the answers: held here or by the app, one or all at once, taken back |
| `bars.ts`     | focus between the pairs of buttons                                   |
| `header.tsx`  | Header, Mark, File, Count                                            |
| `content.tsx` | Content, Line, and the rows for buttons and folds                    |
| `context.ts`  | what the parts share; `useDiffReview`                                |
| `labels.ts`   | words                                                                |

## Markup

```
[diff-review] role=group      data-settled when nothing waits; keys are handled here
  Header                      Mark, File, Count
  Content
    row                       data-key; moves with utils/list-motion
      Line                    data-kind=same|added|removed, data-side=new|old
      actions                 role=group, data-diff-actions: Undo, Keep
      fold                    a button, or plain words when a patch does not say the lines
```

## Invariants

- Nothing is written anywhere: `resolveDiff(parts, decisions)` of the cdk gives the text that is left.
- `For` goes over the keys, never over objects. A line that has its answer is the same row, only plain.
- An answer first moves the focus to the same button of the next change, then changes the rows: the pressed button goes with them.
- Arrows and Ctrl / Cmd+Z do nothing inside a field; the app hears keys first and can keep them.
- `card()` in `root.tsx` stays a function called inside the provider: parts read the context when they are created.

## Tests

- `libs/ui/tests/diff-review.test.tsx`, `work{,.server}.test.tsx`; pages: ui-docs examples `diff-review-*`.
