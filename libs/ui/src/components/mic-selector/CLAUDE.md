# libs/ui/src/components/mic-selector

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/mic-selector`: picks a microphone, mutes it, shows the level, and helps out of every permission problem. Devices, permission, mute, preview stream and level = `@rivetjs/cdk/mic-selector`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File                      | What                                                                       |
| ------------------------- | -------------------------------------------------------------------------- |
| `root.tsx`                | `MicSelector`: props, state, the parts each `variant` has. Start here      |
| `mute-button.tsx`         | MuteButton and the small bars in it                                        |
| `trigger.tsx`             | Trigger, Value, Indicator, Alert                                           |
| `popover.tsx`             | Popover, Footer                                                            |
| `list.tsx`                | List, Item: one row, its icon and note                                     |
| `level-meter.tsx`         | LevelMeter: 16 parts that light up                                         |
| `status.tsx`, `advice.ts` | Status: what is wrong and a button that helps; which advice when           |
| `context.ts`              | what the root shares; `useMicSelector`, `slotContent`, classes per variant |
| `types.ts`, `labels.ts`   | shared types; words                                                        |

## Markup

```
[mic-selector] role=group     data-status, data-muted, data-open, data-disabled
  MuteButton                  only in "split"; picture (on, off) + small bars while there is a level
  Trigger                     Alert, Value, Indicator; in "icon" the picture of the microphone
  Popover > Dialog            hangs from the whole control
    List > Item               icon, name, note, check mark
    Footer
      LevelMeter              data-hidden unless ready and not muted; role=meter > 16 x [data-segment]
      Status                  data-status; icon, text[role=status], button. Empty when all is well
```

## Invariants

- The preview stream lives as long as `List` is in the page, so while the popover is open.
- The popover stands under the whole control, not under the arrow: `MuteButton` is beside the trigger and must stay a plain button.
- Without children the root renders the parts of its `variant`; the popover does the same.
- One live region in Status: our text, or the whole part when the app draws it.

## Tests

- `libs/ui/tests/mic-selector.test.tsx`, `mic-selector.server.test.tsx`, `voice-refs.test.tsx`; production pages: ui-docs examples `mic-selector-*`.
