# libs/cdk/morph-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/morph-button`: `attachMorphButton(root, options)` → `{ status, isMoving, go, progress, press, key, destroy }`; `attachLoaderLine(svg)` → `{ spin, land, leave, rest, destroy }` + `LOADER_TRACK` / `LOADER_REST` / `LOADER_CHECK`. Base = `../gestures`, words = `../text-transition`. ui = `@rivetjs/ui/morph-button`. Spec `docs/design/specs/2026-12-24-morph-button-design.md`.

## Files

| File                                     | What                                                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `types.ts`                               | statuses, options, controller                                                                              |
| `attach.ts`                              | puts it together: pull, Escape, resize, controller                                                         |
| `morph.ts`                               | one change: `look()` what is seen → `enter()` the status, read its CSS → `play()` springs between the two  |
| `parts.ts`                               | finds the parts, `wordOf(status)`, a label with elements in it                                             |
| `rest.ts`, `error-place.ts`, `pixels.ts` | where the CSS of a status has everything, kept on the screen; the reason beside or under the shape         |
| `timings.ts`                             | every spring, fade and wait of every change, as tables                                                     |
| `springs.ts`                             | several numbers planned ahead at 60 samples a second; a leg can start later (`at`) and get a push (`kick`) |
| `shape-frames.ts`                        | plan → keyframes of shape, photo, disc, check, bar; styles the shape and card hold during a change         |
| `fades.ts`, `card-lines.ts`, `flight.ts` | opacity and colors; lines of the card one by one; animations + timers of one change, its clock             |
| `words.ts`                               | the one word: same place → `swapText`, other place or size → the old one leaves whole, the new one arrives |
| `progress-bar.ts`                        | bar and amount, the piece that travels while nobody knows                                                  |
| `pull.ts`                                | card under a finger: transform + opacity on `[data-morph-place]`, `take()` hands place and speed over      |
| `loader.ts`, `loader-track.ts`           | the line as loader and check; its path: circle, touching arc, check, with a dash on it                     |

## Markup

| Attribute                                                     | On                                                                                 |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `data-morph-button`, `data-status`, `data-look="bar\|word"`   | the root; written: `data-moving`, `data-leaving`, `data-error-side`                |
| `data-morph-press`, `data-morph-icon`, `data-morph-label`     | the button at rest, its icon and label                                             |
| `data-morph-place` › `data-morph-shape`                       | moves with a finger › the solid surface                                            |
| `data-morph-size="pending\|failed\|done"`                     | hidden words the shape gets its width from                                         |
| `data-morph-words` › `data-morph-word`                        | the word that is shown                                                             |
| `data-morph-bar` › `data-morph-fill`, `data-morph-amount`     | the bar (`data-unknown`: nobody knows) and the amount                              |
| `data-morph-photo`, `data-morph-disc`, `data-morph-check`     | picture, disc over the closed bar, our check in it                                 |
| `data-morph-loader` (`"wait"`: only turns), `data-morph-done` | the svg of the line (written: `data-loader-line`), an icon of the app in its place |
| `data-morph-retry`, `data-morph-error`                        | icon before the word after a failure, the reason                                   |
| `data-morph-card` › `data-morph-item`, `data-morph-room`      | the card, its lines, the room of the picture (no line)                             |

## Invariants (tuned with the user)

- A status is plain CSS on `data-status` + `data-look`; the module holds no sizes. At rest nothing is left: no inline style, no animation.
- One solid shape. Never two see-through layers on each other; the root keeps the room of the button.
- Everything is measured at the start of a change: fonts, language, width may differ from last time.
- Interrupt: values and speeds come from the plan at the clock of the shape's own animation; drifting parts (opacity, colours) from computed style.
- Travelling piece (`data-unknown`): `readPiece()` reads its place before `data-status` changes (closed to a circle the bar is 0 px wide), `settle()` takes it to the known share. Its CSS animation belongs to `[data-status="pending"]` only, else it runs hidden at rest and enters half way.
- Finger down: only transform / opacity are written, no layout read per move.
- Line: same length from loader to check, constant speed × 1.25 off the circle, even braking over 31.2 units, check drawn from its short side. While it waits the CSS turns it: `[data-loader-line="spin"]` must turn −360° in 720 ms, linear.
- The loader is hidden while it waits for its turn, a round line end shows as a dot otherwise. No `delay`: `animateAfter`.
- lucide's `Check` starts at the long end: the disc's check gets a negative `stroke-dashoffset`.
- Three equal letters at the start stay, fewer are chance (`keep: 3`).

## Gotchas

- Parts are looked up with `ownParts`: a MorphButton in the card of another one stays its own. CSS of parts therefore uses child combinators.
- Label with elements in it (`richLabel`): fades as one piece, no letters. The app's nodes are never rewritten.
- Check = `[data-morph-check]` only (an svg or a path); an icon of the app in the disc without it is shown, not drawn. `data-morph-loader="wait"`: the loader never lands as the check, `[data-morph-done]` comes instead.
- `format(percent)` writes the amount; the widest text (100) reserves its room in the ui.
- First focus in the card = the first control that can be seen (`checkVisibility`).
- `textAnimation: "roll"` works by its name only: it gets no delay.
- Width and height are animated (layout) for the length of a change; the parts inside are absolute, so it stays inside the shape.
- happy-dom: no `animate`, so every change is at once there.

## Tests

- `npx vitest run --project cdk-browser libs/cdk/tests/morph-button.browser.test.tsx`; ui `libs/ui/tests/morph-button{,.server}.test.tsx`; cold: ui-docs `morph-button-*`.
