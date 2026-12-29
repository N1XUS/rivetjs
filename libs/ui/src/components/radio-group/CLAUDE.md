# libs/ui/src/components/radio-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/radio-group`: a choice of one out of several, on `@rivetjs/cdk/radio-group`.

## Markup

| Part | Element                                   |
| ---- | ----------------------------------------- |
| root | cdk `RadioGroup`, `data-slot=radio-group` |

## Invariants

- `radio-motion.ts` moves the dot to the new choice (`@rivetjs/cdk/radio-group/motion`), for every group of radios. It wraps `ref` and `onChange` of the app and calls both.
- `label`, `description`, `errorMessage` and `items` count only without `children`, else a warning in development. `items` are live, told apart by `value`.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/toggles{,.server}.test.tsx`, types `toggles.types.tsx`, `dev-warning.test.ts`; pages: ui-docs `radio-group-*`.
