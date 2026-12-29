# libs/ui/src/components/code-block

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/code-block`: code in colours, with the name of its language and a button that copies it. Rivet-authored.

## Markup

| Part       | Element                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| root       | `div[data-slot=code-block]`                                                                                                    |
| Header     | `div[data-slot=code-block-header]`                                                                                             |
| Language   | `span[data-slot=code-block-language]`                                                                                          |
| Code       | `div[role=region][tabindex=0][data-slot=code-block-code]`, `data-language`, `data-wrap` > `pre` > `code`, one `span` per token |
| CopyButton | ui `Button[data-slot=code-block-copy-button]`, ghost, `sm`; `data-copied` while it shows that it worked                        |

## Invariants

- `@rivetjs/cdk/highlight` colours the code in one go, the same on the server and in the browser. Plain tokens stay text without a `span`.
- There is no theme prop: the colours of the tokens are CSS variables.
- `CopyButton` shows its result with attributes only (`utils/copy-feedback.tsx`). Nothing runs before the press.

## Tests

- `libs/ui/tests/code-block{,.server}.test.tsx`; pages: ui-docs `code-block-*`.
