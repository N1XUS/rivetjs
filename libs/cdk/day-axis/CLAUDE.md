# libs/cdk/day-axis

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/day-axis`: pure functions for a chart of a day: `hourMarks(from, to, { every 6, timeZone "UTC" })` → `{ at, share, hour }[]`, `timeText`, `clockText(at, now, …)` (names the day when it is not today), `hourText`, `HOUR`. ui users: `sensor-tile`, `energy-flow`, `camera-tile`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

- Time zone + locale are arguments, never those of the machine: server and browser text must be equal.
- Marks walk full hours in real time and ask `Intl` for the clock hour: right on days clocks change (23 / 25 h) and in half-hour zones.
- `timeText` replaces every space (before AM / PM engines write a plain, thin or narrow one) with NBSP.
- Tests: `../tests/day-axis.test.ts`.
