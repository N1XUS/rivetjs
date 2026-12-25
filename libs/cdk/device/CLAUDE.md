# libs/cdk/device

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/device`: what is true, what was asked, what got no answer. Shared contract of the smart home set, spec `docs/design/specs/2026-12-24-home-components-design.md`. ui users: `light-pad`, `light-tile` / `cell-slider`, `climate-dial`, `blind-control`, `door-lock`, `scene-button`, `home-plan`, `device-tile` (same three facts as props).

## Files

- `device.ts`: `DeviceState` `{ value, asked?, isUnanswered? }` (plain data), `deviceFace`, `wantedOf`, `isSameValue`, `createDevice({ value, send, timeout })` → readers `value` `asked` `isUnanswered` `state` `wanted` + `ask` `retry` `report`.
- `scene.ts`: `sceneStep(name, device, value, isMet?)`, `createScenes(plans, { stagger })` → `{ scenes, latest, stop }`.

## Invariants

- `value` changes only by an answer or `report()`. Readers are functions, not signals: a control given `device.value` cannot write it (test).
- One request on its way; of later wishes only the newest is kept. No answer = rejection or `timeout` (10 s, signal aborted). A late answer counts when nothing newer runs.
- New request hides the old failure.
- Scene is on = running, or every device that answered stands where the scene wants it (`wanted()`, so a change by hand shows at once). Numbers within 0.01 are equal. At least one device must have answered.
- Start of a scene ends the running one: waiting devices are not asked, its promise resolves `false`.
- Stagger 95 ms; reduced motion = all at once.

## Tests

- `../tests/device.test.ts` (fake timers); ui `libs/ui/tests/home-set.test.tsx`.
