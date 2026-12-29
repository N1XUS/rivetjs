# libs/ui/src/components/prompt-input-tokens

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/prompt-input-tokens`: mentions, commands and tags in the text of a `PromptInput`. Rivet-authored. Segments and edits = `@rivetjs/cdk/chat`. A subpath of its own: exported from `prompt-input` it would land in the chunk of every composer.

## Files

| File              | What                                                               |
| ----------------- | ------------------------------------------------------------------ |
| `use-tokens.ts`   | `usePromptInputTokens`: puts the pieces below together. Start here |
| `store.ts`        | segments, selection, open or closed: all signals of a token field  |
| `editing.ts`      | from the field to the segments and back, with the caret            |
| `highlight.ts`    | the option that Enter would pick                                   |
| `keys.ts`         | keys of the open list, then keys that treat a token as one letter  |
| `caret-box.ts`    | measures where the list goes                                       |
| `context.tsx`     | `PromptInputTokens`; hands the prompt of the composer to the field |
| `token-input.tsx` | `PromptInputTokenInput`: the field and the picture of its text     |
| `token.tsx`       | `PromptInputToken`: one segment of the picture                     |
| `suggestions.tsx` | `PromptInputTokenSuggestions` and one `PromptInputTokenSuggestion` |
| `types.ts`        | types                                                              |

## Markup

```
[prompt-input-token-field]
  [prompt-input-token-mirror] aria-hidden: the same text with pills, wraps exactly like the field
    span data-segment         data-token, data-value, data-selected, data-disabled
    [prompt-input-token-end]  an empty letter, to measure the place after the last one
  textarea                    its own text is transparent; aria-activedescendant = option that Enter picks
[prompt-input-token-suggestions] role=listbox   placed by --prompt-input-token-x / -top / -bottom
  [prompt-input-token-suggestion] role=option   data-focused
```

## Invariants

- No contenteditable. The text of all segments together is the text of the native `<textarea>`: caret, selection and IME stay native.
- A token is one letter: Backspace and Delete take it whole, arrows step over it, the caret never stands inside, an edit that touches it removes it. While an IME composes, all keys are its own.
- The focus stays in the field; the list is not a cdk ListBox (virtual focus loses typing on resumed pages).
- The list stands at the trigger, not at the caret, so it stays put while the query is typed.
- `listId` = `resumedId()`: field, list and options start at different times and have to agree on it.
- Enter may come in the same task as the input before it (cold page): then nothing is highlighted yet and the first option is picked.
- `ownComposer` runs in `PromptInputTokens` and in the field: Send may be drawn before both children.

## Tests

- `libs/ui/tests/prompt-input-tokens{,.server}.test.tsx`, `prompt-input-parts.test.tsx`; pages: ui-docs examples `prompt-input-token-*`.
