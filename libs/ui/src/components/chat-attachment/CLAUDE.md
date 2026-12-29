# libs/ui/src/components/chat-attachment

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chat-attachment`: files of a chat. `ChatAttachment` = one file, `ChatAttachmentGroup` = the files of a message, `ChatAttachmentInput` = picking and dropping. Rivet-authored.

## Files

| File             | What                                                   |
| ---------------- | ------------------------------------------------------ |
| `attachment.tsx` | `ChatAttachment`: props and our own layout. Start here |
| `parts.tsx`      | Preview, Icon, Info, Name, Size, Remove                |
| `group.tsx`      | `ChatAttachmentGroup`                                  |
| `input.tsx`      | `ChatAttachmentInput`, Trigger, Dropzone               |
| `drop-target.ts` | files over a place, off it and dropped                 |
| `file-kind.ts`   | kind, broad type and size of a file                    |
| `context.ts`     | what a file tells its parts                            |

## Markup

```
[chat-attachment]             data-layout, data-variant=media|file, data-media-type, data-flight-piece = name
  [chat-attachment-preview]   img | video | chat-attachment-icon (data-kind)
  [chat-attachment-info]      name; size in a card
  [chat-attachment-remove]    CloseButton
[data-chat-attachment-input]  display: contents
  input[type=file] hidden
  [data-chat-dropzone]        data-drop-target while files are over it
```

## Invariants

- The context is plain data, read once.
- `onRemove` on the root draws `Remove`; with parts of your own place `ChatAttachment.Remove` yourself.
- `data-flight-piece`: `flyMessage` lets a file of the composer fly to the same file in the message.
- `items` of the group: `utils/attachment-list.tsx` moves the files and keeps the keyboard focus in the row. `PromptInput.Attachments` does the same.
- Events bubble from Trigger and Dropzone to the wrapper: no functions in a context. The trigger clicks the input of the wrapper.
- `isDisabled`, `accept`, `multiple` are read when something happens, so they stay live.
- The app makes and revokes blob URLs.

## Tests

- `libs/ui/tests/chat-attachment{,.server}.test.tsx`, `chat-attachment-parts.test.tsx`, `chat-payload.test.ts`; pages: ui-docs examples `chat-attachment-*`, `showcase-chat`.
