# libs/ui/src/components/subagents

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/subagents`: several helpers that work at the same time, each with its own words, in a card that folds into its head when all are done. Rivet-authored. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Files

| File         | What                                                                    |
| ------------ | ----------------------------------------------------------------------- |
| `root.tsx`   | `Subagents`: props, folding, what is said to screen readers. Start here |
| `status.ts`  | `Subagent`, `subagentsStatus`: how all of them stand in one word        |
| `header.tsx` | Header, Title, Count                                                    |
| `list.tsx`   | List and Item, with the button to try again                             |
| `context.ts` | what the parts share, `useSubagents`                                    |
| `labels.ts`  | the words                                                               |

## Markup

```
[subagents]                   ui Disclosure; data-status = the word for all
  [subagents-header]          button: RunMark, Title (StatusLine), Count (digits roll), arrow
  [data-subagents-content]    what folds
    [subagents-list]
      [subagents-item]        li; data-status; RunMark, name, detail (StatusLine), children, "Try again", action
```

## Invariants

- The app owns the helpers and passes new ones; the same five words as `AgentPlan`.
- The card stays open while a helper waits or has failed. It folds 1.5 s after the last one is done (`utils/auto-fold.ts`): not when somebody pressed the head, has the focus or a selection inside.
- Only how it ended is announced, not each step of each helper.
- `For` goes over ids: a row stays while its words grow or its place changes. A helper that left is read once more before its row goes (`last`).
- "Try again" exists only with `onRetry`, and is `inert` unless the helper failed. After a press the focus goes to its row (`tabIndex=-1`), because the button leaves.
- `action` takes JSX as a function; children of an item are live.
- `card()` is a function: the parts in it read the context.

## Tests

- `libs/ui/tests/{work,work.server,subagents-parts}.test.tsx`; pages: ui-docs examples `subagents-*`.
