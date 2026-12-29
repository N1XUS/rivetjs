# libs/cdk/collapsible-header

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/collapsible-header`: `attachCollapsibleHeader(header, options)` → `{ progress, expand, destroy }`. ui = `@rivetjs/ui/collapsible-header`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- `[data-collapsible-header]`: `position: sticky; top: 0; height: 0`, a child of what scrolls. `--collapsible-header-length` (px) = scroll until folded, read from the computed style. A formula needs a registered property (`syntax: "<length>"`, as ui does), else it comes as text.
- `[data-header-cover]` stretches on pull (`scale`, origin at its bottom edge); without a cover `[data-header-title]` grows, 12 % at most.
- `[data-header-fold]`: the focus in it, or typing in it, scrolls to the top.
- State: `data-folded`.

## Invariants

- The folding is CSS (`animation-timeline: scroll()`), so it works without code. This file writes `--collapsible-header-progress` only where the browser has no scroll timeline; the same keyframes then stand still at that moment (`animation-play-state: paused` + negative delay).
- Rest: 110 ms after the last scroll, never while a finger is down. After a finger to the nearer end; after a wheel, a key or the scrollbar on the way it went (one notch or arrow key is less than half: the nearer end undid it every time). Reduced motion = at once.
- Not an overlay: a header above the scroller swallows drags and leaves a gap on pull.
- iOS: the scroller needs its own stacking context (`isolation: isolate`), else a layer of the list may lie above the header. No dark gradient at the top edge: Safari takes the colour of its status bar from there.

## Tests

- `../tests/collapsible-header.browser.test.tsx`; ui `libs/ui/tests/collapsible-header{,.server}.test.tsx`; ui-docs examples `collapsible-header-*`.
