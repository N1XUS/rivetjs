# libs/ui/src/components/native-select

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/native-select`: a `select` of the browser drawn as one of our fields, on `@rivetjs/cdk/text-field` and `@rivetjs/cdk/native-select`. Independent implementation, the set of features was taken from the public docs of commercial UI kits.

## Markup

| Part             | Element                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
| root             | cdk `TextField`, `data-slot=native-select`                                                                               |
| Trigger          | `div[data-slot=native-select-trigger]` (`wrapperClass`) > `select[data-slot=native-select-select]` (`class`), arrow      |
| Indicator        | `span[aria-hidden]`, `data-slot=native-select-default-indicator`, or `native-select-indicator` around an icon of the app |
| Option, OptGroup | cdk `Option`, cdk `OptGroup`, `data-slot=native-select-option`, `native-select-optgroup`                                 |

## Invariants

- A `select` holds nothing but options: the arrow stands beside it, so it is the prop `indicator` of the Trigger and not its child.
- `label`, `description`, `errorMessage` and `items` count only without `children`, else a warning in development. `items` are live, told apart by `value`.
- `items` without `value` or `defaultValue` start on the first option that is not disabled, as the browser does with markup from the server. Read once.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server. Parts outside of a field take the classes of the default look.

## Tests

- `libs/ui/tests/native-select{,.server}.test.tsx`, types `native-select.types.tsx`; pages: ui-docs `native-select-*`.
