# libs/cdk/tv-remote

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/tv-remote`: three independent parts. `pad.ts` `attachTvPad`, `volume.ts` `attachTvVolume` + `tvLevelPlace`, `shelves.ts` `attachTvShelves`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/tv-remote`. DOM contracts: file headers.

- Pad: step 54 / 46 px, flick over 420 px/s = own step, 1 to 3 across. A step resets the other axis: a slanted swipe is not two.
- Pad ignores presses on buttons inside it (arrows for people who cannot swipe).
- Volume says whole percents; a finger moves from the level it finds, no jump.
- Shelves own no state: `next()` answers, the app writes `place`. Up / down = picture seen there.
- Opened picture = one element of full size, scaled + `clip-path`, `isTogether`. Turned round on its way it keeps the place measured first. Item under it is hidden until it is back.
- Row = transform; the server's CSS transform (ui) must be the same formula: middle, never past the ends.
- Tests: `../tests/tv-remote.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
