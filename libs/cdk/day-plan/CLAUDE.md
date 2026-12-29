# libs/cdk/day-plan

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/day-plan` (`index.tsx`): pure functions on `DayStep[]` `{ at, value, name? }`, hours as numbers: `stepAt`, `nextStep`, `plannedAt`, `hourOf`, `clockText`. No DOM, no state. User: ui `climate-dial`.

- Steps in any order; before the first one the last of the day before holds.
- `plannedAt`: set by hand at `now` = holds until the next change, also over midnight.
- Tests `../tests/day-plan.test.ts`; docs `apps/cdk-docs/content/foundations/day-plan.md`.
