# libs/ui/src/components/checkbox-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/checkbox-group`: a choice of any number out of several, on `@rivetjs/cdk/checkbox`.

## Markup

| Part | Element                                         |
| ---- | ----------------------------------------------- |
| root | cdk `CheckboxGroup`, `data-slot=checkbox-group` |

## Invariants

- `context.ts` is a module of its own: `../checkbox/checkbox.tsx` reads it, and the group imports the checkbox.
- `cascade.ts`: marks go from the top down when the app changes several boxes at once. It writes `--mark-wait`, which the transitions of the mark read. Only for a group whose `value` comes from the app; a box pressed by hand does not wait.
- `label`, `description`, `errorMessage` and `items` count only without `children`, else a warning in development. `items` are live, told apart by `value`.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/toggles{,.server}.test.tsx`, types `toggles.types.tsx`; pages: ui-docs `checkbox-group-*`.
