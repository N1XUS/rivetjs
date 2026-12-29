# libs/ui/src/components/holo-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/holo-card`: a card that tilts under the pointer or with the device, with a light over its texture. The code writes numbers into `--holo-card-*`, `styles/components/holo-card.css` draws everything from them.

## Files

| File | What |
| --- | --- |
| `root.tsx` | the card, what the pointer does, the tap that starts the sensor |
| `layers.tsx` | the parts, markup only |
| `holo-card-input.ts` | asks for the sensor, once per page; part of the first load of the card |
| `holo-card-gyro.ts` | the card follows the device; loaded after the first tap |

## Markup

```
div[data-slot=holo-card]                gets data-active, data-static, --holo-card-{pointer,background}-{x,y}, --holo-card-opacity
  Rotator                               tilts
    Frame > Surface                     bounds, body
      Image, Pattern, Inset             below the light
      Content[data-parallax]            moves against the tilt
      Shine > ShinePattern              the light and the texture that it shows
```

## Invariants

- The three pointer handlers stay constants with a condition (`isStatic ? undefined : (event) => …`) and JSX attributes. In a spread object the compiler does not see them: a page without another component would ship no code and the card would not move. No client effect that wakes the card before input.
- `holo-card-input.ts`: the question of iOS has to come first in the pointerup handler, before any import. The answer is kept for the page, also a refusal.
- `holo-card-gyro.ts`: never import it statically, types excepted.
- The first reading is the position of rest. 25 degrees reach the edge. After a rotation of the screen the next reading is the new rest.
- One listener and one `IntersectionObserver` for all cards. Hidden tab, card off screen and reduced motion lay the card flat. No reading within 1 s: given up without another try, the finger still works.
- `isInteractive={false}` / `isDisabled` prevent the start; reduced motion prevents the question. No readings leave the page.
- No texture by URL as a prop: inline styles refuse `url()`. Set `--holo-card-pattern` in a stylesheet.

## Tests

- `libs/ui/tests/holo-card*.test.{ts,tsx}` (`ui`); cold pages in Chromium `libs/ui/tests-components/holo-card.test.ts` (`ui-components`); pages: ui-docs `holo-card-*`.
