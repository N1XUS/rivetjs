# libs/cdk/answer-versions

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/answer-versions`: `attachAnswerVersions(root, view)` → `{ before(way), destroy() }`. ui = `@rivetjs/ui/answer-versions`. Spec `docs/design/specs/2026-12-26-work-design.md`.

- `before` right before the text changes, same task. Old text = copy without ids after `view` (absolute, `inert`), 24 px in 90 ms; new one after 85 ms; what stands below by `glide` with its speed.
- First mouse click of a page: changes come one task later. `batch(() => {})` in the microtask lets them go first (as `list-motion/follow.ts`).
- Several calls in one task = one change. One copy at a time.
- `root` positioned. At rest no style, no copy.

Tests: `tests/answer-versions.browser.test.tsx`.
