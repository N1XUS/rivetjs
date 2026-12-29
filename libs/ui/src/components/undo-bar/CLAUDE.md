# libs/ui/src/components/undo-bar

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/undo-bar`: a list row that folds into a small bar when it is deleted, and waits there for a change of mind. Behaviour = `attachUndoBar` of `@rivetjs/cdk/undo-bar`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

| File           | What                                                     |
| -------------- | -------------------------------------------------------- |
| `undo-bar.tsx` | `UndoBar`: who knows that the row is deleted. Start here |
| `row.tsx`      | Content, Trigger                                         |
| `bar.tsx`      | Bar, Ring, Label, Undo, Commit                           |
| `error.tsx`    | Error: the message of a failed deletion                  |
| `context.ts`   | what the root shares, `useUndoBar`                       |
| `labels.ts`    | our English words                                        |

## Markup

```
div[data-undo-bar]                  data-state by the cdk
  div[data-undo-skin]
  Content      div[data-undo-content]
    Trigger    Button[data-undo-trigger]
  Error        div[data-undo-error]
  Bar          div[role=group][data-undo-pill]
    Ring       svg > circle, circle[data-undo-ring]
    Label      span
    Undo       button[data-undo-button]
    Commit     button
  div[role=status][data-undo-status]
```

## Invariants

- The server renders the row and the hidden bar. Nothing runs before the first press.
- Undo and Commit are the cdk `Button`: of two quick taps Safari sends the first one no `click`.
- `bar()` in the root and `content()` in Error are functions: parts read the context, and a resumed page keeps one binding.
- `isDeleted` is written only when it differs from what the app holds.
- Every file has a `SLOTS` of its own: the compiler sees the classes where they are used.

## Tests

- `libs/ui/tests/undo-bar{,.server}.test.tsx`, `lost-tap.test.tsx`; cdk `libs/cdk/tests/undo-bar*.browser.test.tsx`; ui-docs examples `undo-bar-*`.
