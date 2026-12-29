# libs/ui/src/components/scroll-shadow

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/scroll-shadow`: a box that scrolls, with a fade at each edge behind which there is more to see.

## Files

| File | What |
| --- | --- |
| `scroll-shadow.tsx` | the box, and the fades that the app sets itself (`visibility`) |
| `use-scroll-shadow.tsx` | `"auto"`: watches the position and the content, also usable alone. `.tsx` because it calls `clientEffect` |

## Markup

`div[data-slot=scroll-shadow]` with `data-orientation`, `data-scroll-shadow-mode` (`auto` / `manual`), `data-scroll-shadow-size`, `--scroll-shadow-size`, `--scroll-shadow-offset`. The fades: `data-{top,bottom,left,right}-scroll="true|false"`, or `data-top-bottom-scroll` / `data-left-right-scroll` in place of the two.

## Invariants

- Where the browser can, `data-scroll-shadow-mode=auto` makes the fades by styles alone, so a page from the server has them before any code runs. The attributes count in all other browsers.
- Position and sizes are read at scroll, resize and change of the content. Attributes are written only when the result changed, in the next frame, and then `onVisibilityChange` is called. It is read at that moment: a new callback does not start the watching again.
- Every prop can change on the same element, the scroll position stays.
- When the watching stops (disabled, other direction, `visibility` set, gone) all attributes of the fades go.
- The style of the app comes after our variables and wins.

## Tests

- `libs/ui/tests/scroll-shadow{,-edges,.server}.test.tsx`, types `scroll-shadow.types.tsx`; Chromium `libs/ui/tests-components/scroll-shadow{,-browser}.test.ts`; pages: ui-docs `scroll-shadow-*`.
