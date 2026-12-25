# libs/cdk/morph-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/morph-button`: `attachMorphButton(root, options)` → `{ status, isMoving, go, progress, press, key, destroy }`; `attachLoaderLine(svg)` → `{ spin, land, leave, rest, destroy }` + `LOADER_TRACK` / `LOADER_REST` / `LOADER_CHECK`. Base = `../gestures`, words = `../text-transition`. ui = `@rivetjs/ui/morph-button`. Spec `docs/design/specs/2026-12-24-morph-button-design.md`.

## Files

| File         | What                                                                                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `attach.ts`  | one change = read what is seen → set `data-status` → read the new CSS rest → plan → keyframes; timing tables (`legsTo`, `changesTo`), shift into the screen, focus, Escape |
| `springs.ts` | several numbers planned ahead at 60 samples a second; a leg can start later (`at`) and get a push (`kick`)                                                                 |
| `words.ts`   | the one word: same place → `swapText`, other place or size → the old one leaves whole, the new one arrives; `textAnimation` is the only place that knows how words change  |
| `pull.ts`    | card under a finger: transform + opacity on `[data-morph-place]`, `take()` hands place and speed to the flight                                                             |
| `loader.ts`  | circle, touching arc, check = one path; the line is a dash on it                                                                                                           |

## Invariants (tuned with the user)

- A status is plain CSS on `data-status` + `data-look`; the module holds no sizes. At rest nothing is left: no inline style, no animation.
- One solid shape. Never two see-through layers on each other; the root keeps the room of the button.
- Everything is measured at the start of a change: fonts, language, width may differ from last time.
- Interrupt: values and speeds come from the plan at the clock of the shape's own animation; drifting parts (opacity, colours) from computed style.
- Travelling piece (`data-unknown`): `pieceNow()` reads its place before `data-status` changes (closed to a circle the bar is 0 px wide), `settle()` takes it to the known share. Its CSS animation belongs to `[data-status="pending"]` only, else it runs hidden at rest and enters half way.
- Finger down: only transform / opacity are written, no layout read per move.
- Line: same length from loader to check, constant speed × 1.25 off the circle, even braking over 31.2 units, check drawn from its short side. While it waits the CSS turns it: `[data-loader-line="spin"]` must turn −360° in 720 ms, linear.
- The loader is hidden while it waits for its turn, a round line end shows as a dot otherwise. No `delay`: `animateAfter`.
- lucide's `Check` starts at the long end: the disc's check gets a negative `stroke-dashoffset`.
- Three equal letters at the start stay, fewer are chance (`keep: 3`).

## Gotchas

- `textAnimation: "roll"` works by its name only: it gets no delay.
- Width and height are animated (layout) for the length of a change; the parts inside are absolute, so it stays inside the shape.
- happy-dom: no `animate`, so every change is at once there.

## Tests

- `npx vitest run --project cdk-browser libs/cdk/tests/morph-button.browser.test.tsx`; ui `libs/ui/tests/morph-button{,.server}.test.tsx`; cold: ui-docs `morph-button-*`.
