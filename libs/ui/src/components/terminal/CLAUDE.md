# libs/ui/src/components/terminal

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/terminal`: what a command prints, in a card that folds into its head when it passed. Behaviour of the window: `@rivetjs/cdk/terminal`. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Files

| File              | What                                                                   |
| ----------------- | ---------------------------------------------------------------------- |
| `root.tsx`        | `Terminal`: props, folding, what is said to screen readers. Start here |
| `header.tsx`      | Header, Mark, Title, Command, Duration                                 |
| `output.tsx`      | Output (the window) and Line                                           |
| `output-value.ts` | text, lines or a stream value → lines                                  |
| `context.ts`      | what the parts share, `useTerminal`                                    |
| `labels.ts`       | the words, how a duration is written                                   |

## Markup

```
[terminal]                    ui Disclosure; data-status
  [terminal-header]           button: Mark (RunMark), Title over Command, Duration, arrow
  [data-terminal-content]     what folds
    [terminal-output]         role=region, scrolls; data-over, --terminal-rows, --terminal-lines
      [terminal-hidden]       "12 earlier lines hidden"
      [data-terminal-lines]   one [terminal-line] per line, or a row around content of the app
```

## Invariants

- The app owns the run: `status`, `output`, `duration`. Nothing is started or stopped here.
- Opens when a run begins, folds 0.9 s after it passed (`utils/auto-fold.ts`): not when somebody pressed the head, has the focus or a selection inside. The signal and the effect stand in the root, where a resumed page finds them.
- Only the end is announced, not that it runs again.
- `For` goes over places counted from the first line ever: a row stays the same element while lines are dropped at the start.
- Exported names `TerminalOutput` / `TerminalLine` are `TerminalOutputPart` / `TerminalLinePart` in the code: the cdk types have the short names.
- `card()` is a function: the parts in it read the context.

## Tests

- `libs/ui/tests/{work,work.server,terminal-parts}.test.tsx`; pages: ui-docs examples `terminal-*`.
