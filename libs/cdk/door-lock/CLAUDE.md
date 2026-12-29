# libs/cdk/door-lock

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/door-lock`: `attachDoorLock(button, options)` → `DoorLockController` (`show` `press` `click` `key` `cancel` `destroy`). ui = `@rivetjs/ui/door-lock`. On `gestures` `attachHold` + `springValue`. Spec `docs/design/specs/2026-12-24-home-components-design.md`.

## Files

| File | What |
| --- | --- |
| `types.ts` | faces, options, controller |
| `attach.ts` | the states: hold, tap, unlock, show an answer. Start here |
| `lock-keys.ts` | Enter and Space held or pressed; the wait for a second press |
| `lock-ring.ts` | every motion of the ring |
| `lock-sign.ts` | the shackle and the nod of the glyph |

ui `libs/ui/src/components/door-lock/`:

| File | What |
| --- | --- |
| `root.tsx` | props, brings state, words, clock and behaviour together. Start here |
| `lock-state.ts` | who holds the state, what was asked, what a change writes |
| `button.tsx` | `Button`, `Glyph`, the padlock |
| `text.tsx` | `Text`, `Status`, `Hint`, `RetryButton`, the spoken line |
| `button-lock.ts` | attaches the cdk behaviour to the button of the moment |
| `countdown.ts` | seconds until an open door locks itself |
| `words.ts` | state → words, for the eye and for screen readers |
| `labels.ts` | English words, their type |
| `context.ts` | what parts and `useDoorLock()` read |

## Markup

```
button[data-door-lock]         needs `touch-action: pan-y`; gets data-held while a hold runs
  svg [data-lock-ring]         a circle, dashed once as long as it is; its stroke-dashoffset is animated
  [data-lock-glyph]            any element, nods when the door changes
    [data-lock-bow]            the shackle, moved by `transform`
```

## Invariants

- Only a full hold (700 ms, slack 14 px), a key held as long, or two presses without a pointer (`detail === 0` / key up early, 4 s) unlock. Tap, mouse click, scroll never do (`touch-action: pan-y` on the button, `pointercancel` = let go).
- The finger that ends a hold sends no click (`attachHold` swallows it): a quick lock is not locked again.
- `onUnlock` before `onConfirm(false)`: words change once.
- Length of the ring comes from its `r`. Empty = 1.2 lengths (round end gone). Every new motion starts from the computed offset; the old animation is cancelled after the new one plays.
- Shackle spring is written inline at attach: markup may lift it by state, but it moves only with `show("unlocked" | "locked")`, never while asked.
- Ring, glyph, bow optional. Glyph + bow are looked up at each change (own sign, late sign); the ring once.
- Reduced motion: hold ring still fills, the rest jumps.
- ui: `firstFace` is a signal of `root.tsx` (the server records it): a change that wakes the lock is seen as a change.
- ui: without children the spoken line stands in `Text`, with children in the root.

## Tests

- `../tests/door-lock.browser.test.tsx` (real touch / mouse through CDP); ui `libs/ui/tests/home-set{,.server}.test.tsx`; production pages: ui-docs examples `door-lock-*`.
