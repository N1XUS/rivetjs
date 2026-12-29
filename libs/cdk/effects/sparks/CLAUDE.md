# libs/cdk/effects/sparks

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/effects/sparks`: sparks and dust, no colours or shapes of its own. Docs: `apps/cdk-docs/content/foundations/effects-sparks.md`.

- `sparkBurst(x, y, options)` = starting speeds; `sparkPath(spark, room)` = 60 keyframes per second (air, gravity, bounce); `throwSparks(layer, sparks, room, shape)` = one Web Animation per spark, elements removed at the end; `letDustFall(layer, options)` → stop.
- Nothing runs in script while they fly. Hidden tab / out of view: dust pauses. Reduced motion (`prefersStill`): neither starts.
- Scale never reaches 0: Safari loses the angle of a matrix without size.
- `room` = `{ left, right, floor }` in pixels of the layer, not width / height.

Tests: `libs/cdk/tests/sparks.browser.test.tsx`.
