# libs/cdk/camera-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/camera-tile`: `attachCameraTile(root, options)` → `{ press, cancel, input, key, goLive, refresh, destroy }`; `track.ts` = pure (`cameraMotion`, `cameraMarks`, `cameraEventAt`, `cameraNext`). Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/camera-tile`. DOM contract: header of `attach.ts`.

- Picture = the app's. This says which moment is wanted (`onSeek` every frame, `onSeekEnd` at rest).
- Needle and picture = transforms; needle element is as wide as the track, moves by % of itself, stands in a cutting box (else the page gets wider). No layout read while a finger moves.
- Release 180 / 26 with the finger's speed, live 120 / 22, lean 260 / 26, back 380 / 36, lid 190 / 28 and 260 / 34.
- Cover: `isLidDown` moves the lid, `isCovered` + lid at rest hides the picture (`visibility: hidden`, `inert`, `[data-camera-cover-hides]` too). Uncover: picture first, then the lid leaves.
- Lid = `clip-path` + `isTogether` (Safari runs transforms and clip-path on different threads).
- Talk = `attachHold`, 120 ms before it starts, shorter = `short`. Voice sampled every 60 ms, bars carry it outwards; no frame when nobody talks.
- Tests: `../tests/camera-tile.test.ts`, `../tests/camera-tile.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
