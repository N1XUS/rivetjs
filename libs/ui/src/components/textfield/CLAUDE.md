# libs/ui/src/components/textfield

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/textfield`: a field for text with label, help and message, on `@rivetjs/cdk/text-field`.

## Markup

| Part | Element                                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------ |
| root | cdk `TextField`, `data-slot=textfield`; without children `Label`, `Input`, `Description`, `FieldError` |

## Invariants

- `textfield-context.ts` is a module of its own: `Input`, `TextArea` and `InputGroup` read `variant` from it and must not load the field.
- In a `Form` with a store (`FormFieldsContext`) a field with a `name` and no value of its own starts with the value of the store, and the short form always has a `FieldError` for the issues of the store.
- `label`, `description`, `errorMessage` and `placeholder` count only without `children`, else a warning in development.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/text-fields{,.server}.test.tsx`, `form-store.test.tsx`, types `text-fields.types.tsx`; pages: ui-docs `text-field-*`.
