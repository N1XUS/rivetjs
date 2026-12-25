# libs/cdk/device-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/device-tile`: `attachDeviceTile(root, { isOpen, isFinished, onClose })` → `{ key, refresh, destroy }`. A tile that opens over its group, one element all the way. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/device-tile`. DOM contract: header of `attach.ts`.

- Shape = `reshaper` of `../gestures` (one per group): open 300 / 30, close 380 / 37. CSS owns both layouts (`data-open`: cell `position: static`, face absolute in the group).
- `data-open` / `data-closing` / `data-opened` / `--device-tile-top` are written here; ui prints only the first `data-open`.
- Status: font size and line height change by the same factor, or the scaled words jump at the end.
- The level is scaled as a whole (height ratio), its content is moved by CSS inside: a changing fill and an opening tile do not disturb each other.
- Details fade by CSS animations from `--device-tile-seen` (written when it turns round): a transition does not start out of a running animation.
- Focus: expand → close and back; on the switch it stays. What was in the panel goes to expand.
- One tile moves per group; another one that opens puts the first at home at once.
- Asked / answered / failed is the ui's (`libs/ui/src/utils/answer.ts`), contract `../device`.
- Tests: `../tests/device-tile.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
