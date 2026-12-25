# libs/cdk/light-tone

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/light-tone`: light of a lamp as plain data + pure functions. No DOM, no signals. Spec `docs/design/specs/2026-12-24-home-components-design.md`. Users: ui `light-pad`, cdk `home-plan`.

- `tone.ts`: `LightTone` (white kelvin | color | gradient of three), `LightValue` `{ tone, brightness? }` (0 to 1; left out = cannot be dimmed), `LIGHT_PRESETS`, `KELVIN_RANGE`.
- Numbers for screens: `kelvinRgb`, `lightRgb`, `toneRgb`, `toneCss`, `colorAlong`, `mixRgb`, `hexOf`, `rgbOf`, `hueOf`, `lightColor`, `hsbRgb`.

## Invariants

- White scale is even in 1 / K (`kelvinShare`, `kelvinAt`): steps look equal.
- A color keeps full strength in the value and is drawn at saturation × `LIGHT_DEPTH` 0.81: a lamp never looks like ink.
- `toneAs` starts from the light that is on. Gradient neighbours ± 43°, kept off the ends of the scale.
- `HUE_START` 90: red in the middle of the scale, not on both edges.
- `isSameLight`: brightness within 0.01, white within 0.01 of the scale, off = off.

## Tests

- `../tests/light-tone.test.ts`.
