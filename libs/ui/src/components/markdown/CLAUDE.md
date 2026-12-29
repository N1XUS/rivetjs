# libs/ui/src/components/markdown

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/markdown`: draws the answer of a model, also while it is being written. Rivet-authored. Parser = `@rivetjs/cdk/markdown`; letters and caret = `../streaming-text/text-run.tsx`.

## Files

| File           | What                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------- |
| `root.tsx`     | `Markdown`: props, source text, pacing of the letters, one `For` over the blocks. Start here |
| `rows.ts`      | source text → rows with keys                                                                 |
| `finished.tsx` | draws a block that does not change any more                                                  |
| `live.tsx`     | draws the block that is being written: `For`s down to the letters                            |
| `elements.tsx` | heading, quote, list, item, checkbox: the same for both                                      |
| `table.tsx`    | table                                                                                        |
| `inline.tsx`   | marks, links, code in a line                                                                 |
| `images.tsx`   | images, and what stands there when they are blocked                                          |
| `overrides.ts` | `components` of the app: types, and `drawWith` (theirs or ours)                              |

## Markup

```
[markdown]                    natural height, never clipped
  one element per block       .markdown__*; `pre` = CodeBlock with language and copy button
    letters while written     .streaming-text__character, data-new = fades in
    caret                     one, on the last row, while `isStreaming` and `showCaret`
```

## Invariants

- Elements are built from the AST, never from HTML strings: raw HTML stays text, unsafe URLs are dropped (`safeUrl`).
- Key of a row: `<index>` + its text when it is finished, `<index>:~` while it is written. A row that was written here keeps its letters after the end, so nothing is drawn twice.
- The last block of a stream goes through `closeOpenMarks`, so no raw `**` is seen.
- An open code fence streams as plain letters and gets its colors when it closes (the row is drawn again, still).
- The effect that paces the letters is `when: "interaction"`: an answer from the server starts no script.
- Images of other hosts are blocked without `remoteImages`; images that load send no referrer.
- `components` is read once. Its children are drawn already and stay live. Paragraphs of a tight list have no `<p>`, so `p` is not called for them.
- `followText` comes from `@rivetjs/cdk/chat/text-reveal`, not from `chat`: the whole module would land in other chunks (`chat-payload.test.ts`).

## Tests

- `libs/ui/tests/markdown*.test.tsx` (`markdown-arriving` = text that comes piece by piece); pages: ui-docs examples `markdown-*`.
