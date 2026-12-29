# libs/ui/src/components/search-field

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/search-field`: a field for a search with a glass and a clear button, on `@rivetjs/cdk/search-field`.

## Markup

| Part        | Element                                                                            |
| ----------- | ---------------------------------------------------------------------------------- |
| root        | cdk `SearchField`, `data-slot=search-field`, `data-pending`, `data-animated=false` |
| Group       | cdk `Group`, `data-slot=search-field-group`                                        |
| SearchIcon  | `svg` or, around an icon of the app, `span`, `data-slot=search-field-search-icon`  |
| Input       | cdk `Input`, `data-slot=search-field-input`                                        |
| ClearButton | ui `CloseButton slot=clear`, `data-slot=search-field-clear-button`                 |

## Invariants

- `label`, `description`, `errorMessage` and `placeholder` count only without `children`, else a warning in development. Which form it is, is decided once.
- The cdk root reads `data-*` once, so a live `isPending` goes in as a function.
- The glass that turns into a ring and the clear button that turns in and out are CSS. Only the words that leave are code (`motion` of the cdk field), asked for at the first touch of the page.
- The ClearButton is given `aria-label={undefined}`: else the "Close" of the button wins over the "Clear search" that the field gives in the language of the reader.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/search-field.test.tsx`, `input-fields{,.server}.test.tsx`; pages: ui-docs `search-field-*`.
