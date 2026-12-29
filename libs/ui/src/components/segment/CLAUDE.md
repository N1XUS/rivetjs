# libs/ui/src/components/segment

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/segment`: a row of a few options of which one is chosen, with a mark that glides to it. Behaviour = cdk `ToggleButtonGroup` with single selection.

## Markup

| Part      | Element                                                                                                                            |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| root      | cdk `ToggleButtonGroup`, `data-slot=segment`, `data-segment-motion` unless `isAnimated={false}`                                    |
| Item      | cdk `ToggleButton`, `data-slot=segment-item` > `SelectionIndicator[data-slot=segment-indicator]` + `span[data-slot=segment-label]` |
| Separator | `span[aria-hidden][data-slot=segment-separator]`                                                                                   |

## Invariants

- One tab stop. While an item is chosen, the others have `tabindex="-1"`, in the server HTML too: a Tab before the page is awake leaves the group after one stop, as later. Arrow keys still reach every item. Nothing chosen: every item can be reached with Tab.
- `segment-motion.ts` loads `@rivetjs/cdk/selection-mark` on demand. When the page has a `[data-segment-motion]`, the module waits for it, so the very first press already moves the mark. A segment made in the browser asks for it when it is created.
- `disallowEmptySelection` is the opposite of `allowsEmptySelection`. `onSelectionChange` gets one key, or `null` when the choice was cleared.

## Tests

- `libs/ui/tests/segment{,.server}.test.tsx`, `segment.types.tsx`; pages: ui-docs `segment-*`.
