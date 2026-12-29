# libs/ui/src/components/form

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/form`: a form that checks its fields, on `@rivetjs/cdk/form`, with a store of `@rivetjs/forms` if the app gives one.

## Markup

| Part | Element                                                                                      |
| ---- | -------------------------------------------------------------------------------------------- |
| root | cdk `Form`; no `data-slot`; with `form` a `div` with `display: contents` around the children |

## Invariants

- Without `form` it is the cdk form and nothing else. Whether there is a store is read once.
- With `form` the root sets `id`, `method="post"`, `action="?/<name of the definition>"` and `validationBehavior="aria"`, so the form also works before any code runs.
- The issues of the store go in as `validationErrors` by the name of the field: every cdk field with a `name` shows its own.
- The handlers of the store run before `onSubmit` and `onInvalid` of the app.
- `FormFieldsContext` (`../../utils/form-fields.ts`) imports nothing of `@rivetjs/forms`: fields and buttons read it and stay small without a store.

## Tests

- `libs/ui/tests/form-store.test.tsx`, `text-fields{,.server}.test.tsx`, types `text-fields.types.tsx`; pages: ui-docs `form-*`.
