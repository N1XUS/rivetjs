# libs/ui/src/components/hold-menu

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/hold-menu`: hold an item, it lifts out of its place and drops a menu. Behaviour = `attachHoldMenu` of `@rivetjs/cdk/hold-menu`. The parts are shared with `../hold-fan`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File               | What                                                               |
| ------------------ | ------------------------------------------------------------------ |
| `hold-menu.tsx`    | the styled parts: Root, Trigger, Area, Button, Item. Start here    |
| `hold-root.tsx`    | what is open; connects trigger, layer and actions to the behaviour |
| `hold-trigger.tsx` | `holdTrigger`, `holdArea`: make the element that is held           |
| `hold-button.tsx`  | `holdButton`: makes the button with three dots in an area          |
| `hold-layer.tsx`   | `holdActions`: makes the layer with the box of actions             |
| `hold-item.tsx`    | one action, button or link                                         |
| `hold-events.ts`   | events of the trigger, after those of the app                      |
| `context.ts`       | what the root shares, `holdOf`                                     |
| `hold.tsx`         | all shared parts by one path, for `../hold-fan`                    |

## Markup

```
HoldMenu           renders nothing itself
  Trigger          button or link[data-hold-trigger]
  Area             div[data-hold-trigger], with controls in it
    Button         button[data-hold-button]
  layer            on the overlay layer, see ../../../../cdk/hold-menu/CLAUDE.md
    Item           button or a[data-hold-item]
```

## Invariants

- The server renders the trigger only. The layer comes when a finger rests on it.
- An app stops a gesture with `preventDefault()`: `appAllows` in `hold-events.ts` also counts an event that was stopped further in.
- `holdTrigger(name, slot, SLOTS.trigger)` and the others make one part each for `HoldMenu` and `HoldFan`: name for errors, `data-slot`, class. A part whose content differs (`Item`) wraps `HoldItem` instead.
- `hold.tsx` keeps every name `../hold-fan/hold-fan.tsx` imports.
- `createOptions` runs at the first use, not when the page is drawn.

## Tests

- `libs/ui/tests/hold-menu{,.server}.test.tsx`, `hold-fan.server.test.tsx`; cdk `libs/cdk/tests/hold-menu*.browser.test.tsx`; ui-docs examples `hold-menu-*`, `hold-fan-*`.
