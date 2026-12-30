# libs/ui/src/components/button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/button`: the button of the library, on `@rivetjs/cdk/button`, with two lighter forms that the build may choose.

## Markup

| Part | Element                                                                |
| ---- | ---------------------------------------------------------------------- |
| root | cdk `Button`, or a plain `<button>`; `data-slot=button`, `data-radius` |

## Invariants

- The `@rivet-…` comments steer the build. Their text and their place are code.
- `@rivet-class` (`libs/compiler/static-class.ts`): where all props of the look are constants and there is no `class`, the build passes the class as `$cls`, and a page may leave the table of variants out. Under a `ButtonGroup` the class is worked out here, as the group may change it.
- `@rivet-native` (`libs/compiler/facts-native.ts`, `$native: 1`): a button with nothing to react to is a plain `<button>` without code. `inertButton` (`../../utils/inert-button.ts`, shared with `CloseButton`) must answer the same on the server and in the browser, and `inertAttrs` must write the attributes and ids of the cdk button, else a page from the server does not fit.
- `@rivet-native-lite` (`libs/compiler/native-lite.ts`): where `onPress` does not read its event and nothing around the button matters to it, the build writes `ButtonLite`. It gets a click of the browser: letting go outside does not cancel, and there is no `data-pressed`, `data-hovered` or `data-focus-visible`.
- So `button.css` writes each state twice: by `data-*` and by `:active`, `:hover`, `:focus-visible`, `:disabled`.
- A submit or reset button is never plain: the form has to wake up with the press, as `invalid` events do not bubble.
- `inertButton` and `inertAttrs` stand in `../close-button/close-button.tsx` too. A shared module became a file of its own, one request more on pages with buttons (measured).
- Every Button under a `ButtonGroup` reads the group. `{ [BUTTON_GROUP_CHILD]: false }` keeps one out.
- `isDisabled` may hold a function (`isDisabled={nav.isNextDisabled}`): it is called here, the cdk would take the function itself for `true`.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/button{,.server}.test.tsx`, `button-lite.test.tsx`, `button-native.server.test.tsx`, `static-class{,.server}.test.tsx`, types `link-button-close-button.types.tsx`; Chromium `libs/ui/tests-components/button.test.ts`, `button-lite.test.ts`; pages: ui-docs `button-*`.
