# libs/ui/src/components/chat-tool

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chat-tool`: one call of a tool in an answer, and `ChatToolGroup` for several behind one line. Rivet-authored.

## Files

| File           | What                                                          |
| -------------- | ------------------------------------------------------------- |
| `root.tsx`     | `ChatTool`: props and our own layout of the parts. Start here |
| `context.ts`   | `ChatToolState` and what the parts share                      |
| `folding.ts`   | `createFolding`: open or folded, by hand and by the state     |
| `trigger.tsx`  | Trigger, Title, StatusIcon, Icon                              |
| `content.tsx`  | Content, Facts, Args, Result, Error                           |
| `approval.tsx` | Approval: the question with its two buttons                   |
| `group.tsx`    | `ChatToolGroup` with Trigger and Content                      |
| `labels.ts`    | the words                                                     |

## Markup

```
[data-chat-tool]              Disclosure; data-state = the state, data-live after the first change
  [chat-tool-trigger]         StatusIcon (RunMark), Title (CountLine: title, detail), arrow
  [chat-tool-content]
    [chat-tool-facts]         dl > div > dt, dd
    [chat-tool-args]          CodeBlock
    [chat-tool-result]        in a fold, with output-available
    [chat-tool-error]         role=alert, in a fold, with output-error
    [chat-tool-approval]      in a fold; stays after the answer and folds by CSS
```

## Invariants

- The app owns the call: `state`, `title`, `detail`, `output` are live props. Nothing is drawn anew when they change.
- `requires-action` opens the call, the answer folds it, unless `isAutoFolding={false}`. Other states open and fold nothing.
- `seen` in `folding.ts` is a signal: a resumed page starts from the state the server printed.
- The answer takes its buttons away: focus in them goes to the line, focus elsewhere stays.
- Parts that come or go in an open call unfold by CSS (`chat-tool__fold`); `data-live` keeps the first picture still.
- Rows of facts are keyed by their place: a new value fills the row again.
- Parts outside a `ChatTool` draw themselves with our words (default context).
- `CodeBlock` reads its code once: text of `argsText` that arrives later is not shown (known, 2026-12-28).
- `chat-tool.styles.ts` imports the stylesheets of `disclosure`, `button` and `code-block` first, in this order (the copy button of a code block must win over `button`): our classes stand on their elements and must win (TW-121).

## Tests

- `libs/ui/tests/chat-tool{,.server}.test.tsx`, `chat-tool-growing.test.tsx`; pages: ui-docs examples `chat-tool-*`, `showcase-chat`.
