# libs/cdk/tv-remote

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/tv-remote`: three independent parts. `pad.ts` `attachTvPad`, `volume.ts` `attachTvVolume` + `tvLevelPlace`, `shelves.ts` `attachTvShelves`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/tv-remote`.

## Files

| File                | What                                                     |
| ------------------- | -------------------------------------------------------- |
| `pad.ts`            | swipes, flicks, tap and keys; the knob that gives way    |
| `volume.ts`         | the bar for the volume                                   |
| `shelves.ts`        | rows of pictures: where a step leads, lean, what is open |
| `row-slides.ts`     | the rows on their way to the side                        |
| `opened-picture.ts` | the picture that grows out of its place and goes back    |
| `shelf-parts.ts`    | finds rows and pictures                                  |

## Markup

```
[data-tv-pad]                    focusable; data-held while a finger is on it (written)
  [data-tv-knob]                 follows the finger a little; may be missing or come later
    [data-tv-knob-face]          gives way under it
  button                         stays a button: a press on it is not a tap on the pad

[data-tv-volume]                 data-held while a finger is on it (written)
  [data-tv-level]                moves down by what is missing; may be missing; more of them by `levels`
  [data-tv-input]                0 to 100: keys and assistive technology

[data-tv-shelves]                positioned, cuts what is over its edge
  [data-tv-row] > [data-tv-item] data-leaning, --tv-lean-x, --tv-lean-y (written)
  [data-tv-full]                 fills the shelves; the opened picture
```

## Invariants

- Pad: step 54 / 46 px, flick over 420 px/s = own step, 1 to 3 across. A step resets the other axis: a slanted swipe is not two.
- Knob, its face `[data-tv-knob-face]`, level optional, looked up when they move.
- Pad ignores presses on buttons inside it (arrows for people who cannot swipe).
- Volume says whole percents; a finger moves from the level it finds, no jump.
- Shelves own no state: `next()` answers, the app writes `place`. Up / down = picture seen there.
- `refresh()` also after other rows: the item at `place` is another element or stands elsewhere = slide to the middle; slides of removed rows are dropped.
- Opened picture = one element of full size, scaled + `clip-path`, `isTogether`. Turned round on its way it keeps the place measured first. Item under it is hidden until it is back.
- Row = transform; the server's CSS transform (ui) must be the same formula: middle, never past the ends.
- Another place while a picture is open: the row is placed at once (`slides.jump`), or the picture on its way back measures a row that still moves.
- Tests: `../tests/tv-remote.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
