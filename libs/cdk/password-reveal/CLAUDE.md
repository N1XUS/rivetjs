# libs/cdk/password-reveal

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/password-reveal`: `attachPasswordReveal(input, { isAnimated })` → `{ show(is), isVisible, destroy }`. ui = `InputGroupPasswordToggle` (`libs/ui/src/utils/password-reveal.ts`).

## Invariants

- The letters are never a copy: a mask uncovers the real field, which is `type=text` while anything moves. The dots are a copy (`../input/twin.ts`) with the opposite mask. A field with a background, border or shadow of its own gets a second, empty copy under it, so the frame is not masked.
- First and last picture = the field at rest, pixel by pixel, in 13 styles (`../tests/password-reveal.browser.test.tsx` "nothing jumps"). Change nothing here without that test.
- The value is not logged, not put in an attribute, and the copies go with the motion. They have no name, so a form does not send them.
- `input`, `blur`, `submit` end it at once. Focus, selection and scroll stay.

## Tests

- `../tests/password-reveal.browser.test.tsx`; ui `libs/ui/tests/password-toggle.test.tsx`.
