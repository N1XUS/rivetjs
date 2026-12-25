# libs/cdk/hold-menu

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/hold-menu`: `attachHoldMenu(trigger, options)` (menu.ts), `attachHoldFan(trigger, options)`, `fanSpots` (fan.ts) → `{ isOpen, place, open, close, act, click, key, menu, press, cancel, destroy }`. Shared part = `attachHoldLayer(trigger, options, look)` (layer.ts): hold, keys, focus, marking, ways out; a `HoldLook` = how it opens, moves, closes. Base = `../gestures`. ui = `@rivetjs/ui/hold-menu`, `@rivetjs/ui/hold-fan`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- Trigger `[data-hold-trigger]`, `data-cm` (cold `contextmenu` is held by the loader). Layer on the page overlay: `[data-hold-layer]` > `[data-hold-backdrop]`, `[data-hold-menu]` (role menu, tabindex -1) > `[data-hold-item]`; fan also `[data-hold-dot]`, `[data-hold-word]`.
- State: layer `data-open`, `data-marking`, fan `data-waiting`; item `data-marked`, fan `data-picked`; menu `data-side="top|bottom"`.
- Lifted copy = `[data-hold-lift]` > `[data-hold-body]` > clone without ids, inert; made at opening, trigger gets `opacity: 0` until it is back.

## Invariants

- Host renders the layer in `onRender(true)` (90 ms after the finger landed, or at once for keys), hands it over with `place`, takes it away in `onRender(false)`. `place` may come before or after the hold is over.
- One open layer per page. Exits: Escape, Tab, outside press, action, `close`, destroy. A new opening while one closes is safe: callbacks of the old one check `turn`.
- `pointercancel` while open = finger gone, layer stays (iOS takes a hold away on a cold page).
- Action under the finger at opening does not count until the finger has left it.
- Finger openings focus the menu, keys the first item; focus ring only after a key (`focusVisible: false` otherwise).
- Open state must not transition `visibility`: a hidden element cannot take focus.
- `act(…, { isDismissing })`: copy disappears → `run` → neighbours (`li` / `listitem` siblings, else triggers) slide by transform → focus to the next trigger. Trigger still there after 400 ms → comes back.
- Fan: arc towards the middle of the screen, radius grows 96 → 180 until nothing leaves the screen, last pixels by a shift; reading order left to right.

## Tests

- `../tests/hold-menu.browser.test.tsx`; ui `libs/ui/tests/hold-menu.server.test.tsx`, `hold-fan.server.test.tsx`; cold first hold on a production page: ui-docs examples `hold-menu-*`, `hold-fan-*`.
