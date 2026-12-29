# libs/ui/src/components/prompt-input

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/prompt-input`: the composer of a chat. Rivet-authored. Tokens (`@ana`, `/fix`) = `../prompt-input-tokens`, a sortable queue = `../prompt-input-queue-reorder`: subpaths of their own, so that a composer without them ships none of it.

## Files

| File                | What                                                                   |
| ------------------- | ---------------------------------------------------------------------- |
| `root.tsx`          | `PromptInput`: props, text, sending and stopping. Start here           |
| `context.ts`        | what the parts share; `isRunning`, `isLocked`, `textOf`                |
| `textarea.tsx`      | TextArea                                                               |
| `field-size.ts`     | a compact composer opens and closes; the field shrinks after sending   |
| `action.tsx`        | Action, with a tooltip if it has one                                   |
| `send.tsx`          | Send, which is Stop during a run                                       |
| `layout.tsx`        | Shell, Content, Toolbar, ToolbarStart, ToolbarEnd, Attachments, Footer |
| `queue.tsx`         | Queue, List, Item and what stands in it                                |
| `queue-buttons.tsx` | Action, Remove, More of a prompt in the queue                          |
| `part.tsx`          | `plainPart`: parts that are only a box                                 |

## Markup

```
[prompt-input]                data-status, data-layout, data-size, data-variant, data-disabled; data-expanded = compact and open
  Queue role=region           data-actions=always|hover
    List role=list > Item role=listitem    Handle, Icon, Body (Content, Description, Attachments), Actions
  Shell
    Attachments               one row, scrolls sideways; data-flight-row
    Content > TextArea
    Toolbar                   ToolbarStart: Action; ToolbarEnd: Send
  Footer
```

## Invariants

- Nothing runs before the first key or press.
- Order of sending: `flight` (gets the composer), `onSubmit(text)`, then one row again in a microtask, then the text is emptied unless the app holds it, then `reset` of a token field.
- Blank text, a disabled composer and a run send nothing. During a run Send calls `onStop`.
- A token field writes `text` and `reset` into the context: it owns the prompt while it is there (`textOf`).
- The field grows by CSS `field-sizing` up to `--prompt-input-max-height`; `autosizeTextArea` is for browsers without it.
- `data-expanded` is written on input. A composer that is open and not empty measures nothing.
- Send and Stop are one drawing, turned by CSS.
- `{...rest}` is last on every element: attributes of the app win. `data-flight-row` stays after it.

## Tests

- `libs/ui/tests/prompt-input{,.server}.test.tsx`, `prompt-input-parts.test.tsx`, `chat-attachment.test.tsx`; pages: ui-docs examples `prompt-input-*`.
