# libs/cdk/hold-menu

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/hold-menu`: `attachHoldMenu(trigger, options)`, `attachHoldFan(trigger, options)`, `fanSpots` → `{ isOpen, place, open, close, act, click, key, menu, press, cancel, destroy }`. Shared part = `attachHoldLayer(trigger, options, look)`: hold, keys, focus, marking, ways out; a `HoldLook` = how it opens, moves, closes. Base = `../gestures`. ui = `@rivetjs/ui/hold-menu`, `@rivetjs/ui/hold-fan`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                                         | What                                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `types.ts`                                   | options, controller, and `HoldLook`: how it opens, moves, closes             |
| `attach.ts`                                  | `attachHoldLayer`, the states idle, open, closing, dismissing. Start here    |
| `trigger-events.ts`                          | hold, click, right click and keys on the trigger                             |
| `open-events.ts`                             | what the page hears while it is open: finger, presses outside, keys          |
| `menu-keys.ts`                               | arrows, Home, End, letters: which action is next                             |
| `layer-request.ts`                           | asks the host for the layer, before or after the hold is over                |
| `focus-return.ts`                            | focus in, and back to the opener                                             |
| `dismissal.ts`                               | an action that takes the item away: neighbours slide, focus goes to the next |
| `actions.ts`, `motion.ts`                    | small helpers for actions; the spring curves                                 |
| `menu.ts`, `menu-place.ts`, `lifted-copy.ts` | the menu: how it opens, where it stands, the copy that lifts                 |
| `fan.ts`, `fan-spots.ts`                     | the fan: how it opens, where its actions stand                               |

## Markup

```
[data-hold-trigger]            button, link or an area with controls in it
  [data-hold-button]           optional: opens the menu by click, no hold starts on it

[data-hold-layer]              on the overlay layer; data-open, data-marking, fan data-waiting
  [data-hold-backdrop]
  [data-hold-lift] > [data-hold-body]   made by the menu: the copy of the trigger
  [data-hold-dot]              fan: where the finger is
  [data-hold-word]             fan: the name of the marked action
  [data-hold-menu]             role=menu, tabindex=-1; menu data-side=top|bottom
    [data-hold-item]           button or link; data-marked, fan data-picked; data-hold-name = its name in one word
```

- Area = `div` with controls in it: host passes no `click`; click of a `[data-hold-button]` = `click(event, button)`. `data-cm` on the trigger: a cold `contextmenu` is held by the loader.
- `data-hold-name` is read first by `nameOf`.
- Lifted copy = `[data-hold-lift]` > `[data-hold-body]` > clone without ids (keeps `data-hold-trigger`, apps style it; `dismiss` skips copies, else the last item dismissed focuses its own), with its exact size (`offsetWidth` rounds, the words would break elsewhere), radios without `name` (else the original loses its choice), canvases redrawn, inert; `dress` compares `LOOK` of original and copy, writes what differs (≤ 150 elements, < 5 ms); made at opening, trigger gets `opacity: 0` until it is back.

## Invariants

- Host renders the layer in `onRender(true)` (90 ms after the finger landed, or at once for keys), hands it over with `place`, takes it away in `onRender(false)`. `place` may come before or after the hold is over.
- One open layer per page. Exits: Escape, Tab, outside press, action, `close`, destroy. A new opening while one closes is safe: callbacks of the old one check `turn`.
- `pointercancel` while open = finger gone, layer stays (iOS takes a hold away on a cold page).
- `show()` may run twice for one opening (the layer comes later, or is made anew): the page is given back before it is taken again, or it stays hidden from screen readers after closing.
- Action under the finger at opening does not count until the finger has left it.
- Finger openings focus the menu, keys the first item; focus ring only after a key (`focusVisible: false` otherwise).
- Open state must not transition `visibility`: a hidden element cannot take focus.
- `act(…, { isDismissing })`: copy disappears → `run` → neighbours (`li` / `listitem` siblings, else triggers) slide by transform → focus to the next trigger. Trigger still there after 400 ms → comes back.
- `opener` gets the focus back: passed to `open` / `click`, else the focused element inside the trigger, else the trigger. After a dismissal an area without focus of its own → its `[data-hold-button]`, else first link / button.
- Space clicks an action that is no button.
- Fan: arc towards the middle of the screen, radius grows 96 → 180 until nothing leaves the screen, last pixels by a shift; reading order left to right.

## Tests

- `../tests/hold-menu.browser.test.tsx`, `../tests/hold-menu-interrupted.browser.test.tsx` (opened again while it closes, off or gone in the middle, every key, moves measure nothing); ui `libs/ui/tests/hold-menu{,.server}.test.tsx` (fan too), `hold-fan.server.test.tsx`; cold first hold on a production page: ui-docs examples `hold-menu-*`, `hold-fan-*`.
