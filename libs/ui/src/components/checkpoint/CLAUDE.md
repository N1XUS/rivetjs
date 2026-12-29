# libs/ui/src/components/checkpoint

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/checkpoint`: a point in a conversation one can go back to. What came later folds under its line and can be brought back. Rivet-authored. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Files

| File         | What                                                          |
| ------------ | ------------------------------------------------------------- |
| `root.tsx`   | `Checkpoint`: props, going back and bringing back. Start here |
| `parts.tsx`  | Line, Text, Action, Later                                     |
| `context.ts` | what the parts share, `useCheckpoint`                         |
| `labels.ts`  | the words                                                     |

## Markup

```
[checkpoint]              data-back while the later messages are set aside
  [checkpoint-line]       flag, [checkpoint-text] role=status, [checkpoint-action]
  [checkpoint-later]      inert while set aside; folds by CSS grid, contents hang on their lower end
```

## Invariants

- Going back is the work of the app (files, the memory of the model): it gets `onBackChange`, and owns `isBack` if it wants to. Nothing is deleted here.
- With a plain value or an accessor as `isBack` nothing moves until the app changes it: an app that fails leaves everything as it is.
- `onPress` on Action replaces ours. The button stays the same element, so the focus stays on it.
- `time` as a moment needs `timeZone` when the server draws the page.

## Tests

- `libs/ui/tests/{work,work.server,subagents-parts}.test.tsx`; pages: ui-docs examples `checkpoint-*`.
