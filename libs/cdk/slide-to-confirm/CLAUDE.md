# libs/cdk/slide-to-confirm

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/slide-to-confirm`: `attachSlideToConfirm(root, options)` → `{ state, key, blur, confirm, reset, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/slide-to-confirm`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- `[data-slide-to-confirm]` > two `[data-slide-half=left|right]` windows with one full bar each; `[data-slide-label] > [data-slide-text]`; `[data-slide-hint]`; `[data-slide-glow]` (optional); `[data-slide-fill]`; `[data-slide-action]`; `[data-slide-thumb]` (`role="slider"`); `[data-slide-result] > [data-slide-result-label]`.
- State on the root: `data-state="waiting|done"` (absent = idle), `data-active` (from the first move until at rest: `will-change` belongs here), `data-near` (letting go confirms), `data-failed`, `--slide-progress` with `onProgress`.

## Invariants

- Confirm mark = 92 % of the way. Keyboard = 20 % steps; Enter / Space confirm only past the mark.
- Transform and opacity only. The bar closes to a circle by its two halves sliding under still windows, never by width.
- Letters: a `[data-slide-letters]` layer over the hidden text, made at the first move and removed at rest. The label itself stays one text node (names, translation, copy).
- The action label is centred on the part already slid over, not on the bar.
- `onConfirm` runs synchronously in the pointerup / keydown: share, payment and clipboard calls need the user activation.
- Waiting shows at least 450 ms: a faster answer would only flicker.
- A tap on the thumb makes it hop: shows the way, confirms nothing.
- Focus leaving a half-slid thumb takes it back.

## Tests

- `../tests/slide-to-confirm.browser.test.tsx`; ui `libs/ui/tests/slide-to-confirm.server.test.tsx`; cold first swipe on a production page: ui-docs examples `slide-to-confirm-*`.
