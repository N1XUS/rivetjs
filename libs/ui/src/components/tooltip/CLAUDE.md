# libs/ui/src/components/tooltip

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/tooltip`: a short text beside an element, on `@rivetjs/cdk/tooltip`. `relative-time`, `prompt-input`, `chat-source`, `app-layout` and others import from `tooltip.tsx` directly.

## Files

| File | What |
| --- | --- |
| `tooltip.tsx` | the parts |
| `tooltip-motion.ts` | how it moves: loads `@rivetjs/cdk/panel-motion/tooltip` at the first hover or focus, fades until then |

## Markup

| Part | Element |
| --- | --- |
| root | none; cdk `TooltipTrigger`, the first child is the trigger |
| Content | cdk `Tooltip` in the overlay layer, class `tooltip` |
| Trigger | `div[role=button][data-slot=tooltip-trigger]`, takes the focus |
| Arrow | cdk `OverlayArrow`, `data-slot=tooltip-arrow` > `span[data-slot=overlay-arrow]`, a triangle by `clip-path` |

## Invariants

- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- `delay` and `closeDelay` come from `--tooltip-delay` and `--tooltip-close-delay` when they are not set. Only a tooltip made in the browser reads them; a page from the server has the defaults of the cdk, 1500 and 500 ms, the same values as in the theme.
- `shouldSkipAnimation` of the cdk stays `false` for the parts inside, or the second of two quick tooltips would not move.
- Distance to the button: `offset`, else 7 px with `showArrow` and 3 px without.
- `isAnimated` is read once.
- A page with tooltips loads no motion code before the first input. A tooltip that opens before it is there stays unseen for up to 100 ms, then moves; on a slower network it fades.

## Tests

- `libs/ui/tests/tooltip{,.server}.test.tsx`, types `tooltip.types.tsx`; Chromium `libs/ui/tests-components/tooltip.test.ts`; pages: ui-docs `tooltip-*`.
