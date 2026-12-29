# libs/ui/src/components/pressable-feedback

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/pressable-feedback`: a button on `@rivetjs/cdk/button` that shows its presses with layers. Layers set attributes on their own element, styles do the motion.

## Files

| File | What |
| --- | --- |
| `root.tsx` | the button, which tells its layers about each step of a press; `Highlight` (styles alone) |
| `ripple.tsx` | `Ripple`: props and markup |
| `ripple-press.ts` | when the circle shows and goes, where it starts |
| `host-press.ts` | presses of the element around a ripple that stands without a root |
| `hold-confirm.tsx`, `progress-feedback.tsx` | the two layers that sweep over the button |
| `context.ts` | the list of layers, filled by the parts while they render |
| `props.ts` | props that several parts share |

## Markup

| Part | Element and state |
| --- | --- |
| root | cdk `Button`, `data-slot=pressable-feedback` |
| Highlight | `span`, reacts to `:hover`, `[data-hovered]`, `[data-pressed]` of its parent |
| Ripple | `span` > `span` (surface); `data-pressed`, `data-released`, `--pressable-feedback-ripple-{x,y,size}` |
| HoldConfirm | `span[data-sweep]`; `data-holding`, `data-complete` |
| ProgressFeedback | `span[data-sweep]`; `data-progressing`, `data-complete` |

## Invariants

- Nothing runs before the first press. It wakes the root, the layers join the list, then the press is played again.
- A page can register a layer twice, one of them with a node that is not in the document: every layer skips a node that is not connected.
- Ripple: `data-pressed` stays after a press; `data-released` fades the circle, at the earliest `minimumPressDuration` after its start.
- A touch shows its circle 80 ms late. `pointercancel` (the browser scrolls) before that: no circle. Released before that: the circle shows at once.
- Two reads of a box per press, none while the pointer moves.
- Ripple without a root: listeners on the document, capture phase, only for presses in its parent. They go with the part, or when the ripple has left that parent.
- Presses while a progress runs or shows its end are ignored.

## Tests

- `libs/ui/tests/pressable-feedback{,-presses,.server}.test.tsx`; Chromium `libs/ui/tests-components/pressable-feedback.test.ts`; pages: ui-docs `pressable-feedback-*`.
