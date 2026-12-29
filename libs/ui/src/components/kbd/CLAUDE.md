# libs/ui/src/components/kbd

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/kbd`: a key or a shortcut in a small box. Ported from HeroUI v3.2.6 `packages/react/src/components/kbd`.

## Markup

| Part    | Element                                 |
| ------- | --------------------------------------- |
| root    | `kbd`                                   |
| Abbr    | `abbr`, its `title` the name of the key |
| Content | `span`                                  |

## Invariants

- The context holds plain data (`variant`) and not the functions of the classes: functions do not reach a resumed page. The parts look their classes up in `slotsFor`.
- `variant` in the context is a getter, and the parts read it where the class is written, so another variant changes the classes in place.
- `null` as the variant means inside a `Kbd` without one, `undefined` outside of a `Kbd`: `kbdVariants` has no default variant.
- The box is built inside of the provider (`content()`): JSX is made at once in Rivet.
- The parts take `props` as those of the default element before they split them, else TypeScript gives up on the union (TS2590).
- The symbols are text, not icons.

## Tests

- `libs/ui/tests/kbd{,.server}.test.tsx`, `live-props-wave1.test.tsx`; pages: ui-docs `kbd-*`.
