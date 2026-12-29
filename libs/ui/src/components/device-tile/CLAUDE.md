# libs/ui/src/components/device-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/device-tile`: a device to switch on one press, that opens into its details. Change of shape = `@rivetjs/cdk/device-tile`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File                                  | What                                                              |
| ------------------------------------- | ----------------------------------------------------------------- |
| `root.tsx`, `root-props.ts`           | `DeviceTile`: puts everything together. Start here                |
| `power.ts`                            | what is true, asked, unanswered; the words and the fill           |
| `open-state.ts`                       | open or not: held by the app or by us                             |
| `behavior.ts`                         | the cdk on the tile, attached with the first touch or change      |
| `context.ts`, `labels.ts`, `slots.ts` | what the root shares, `useDeviceTile`; our English words; classes |
| `group.tsx`                           | Group                                                             |
| `face.tsx`                            | Icon, Name, Status, Extra                                         |
| `buttons.tsx`                         | Switch, OpenButton, CloseButton                                   |
| `panel.tsx`                           | Panel, Detail                                                     |
| `history.tsx`, `places.ts`            | History                                                           |
| `timer.tsx`, `timer-context.ts`       | Timer, TimerOption                                                |

## Markup

```
Group            div[role=group][data-device-group]
  DeviceTile     div[data-device-tile]   data-state, data-finished, data-disabled, data-open (first value only)
    div[data-device-face]
      span       fill: [data-device-level] > data-progress, translateY
      OpenButton [data-device-expand]    first: all that comes after lies over it
      Icon       [data-device-icon] > [data-device-icon-face]
      Name       [data-device-name]
      Status     [data-device-status]
      Switch     button[role=switch][data-device-power]
      CloseButton, Panel                 only with details and a group
      span[role=status]
```

## Invariants

- A class of `SLOTS` handed to another component (`TextSwapRoot` in `timer.tsx`) needs `// @rivet-class-resolvers SLOTS` in that file: the build cannot see through the import and would ship tailwind-merge (9 KB).
- What is true, what was asked and what got no answer look different: full, pale, red.
- A function as child draws the tile itself; other children are the details in `Panel`. A slot counts as content (`isSlot`).
- Pieces stand absolutely: the order in the markup moves nothing.
- `data-open` is printed once from the first state, then cdk writes it.
- Bars of History and times of Timer go by their place: another value changes a piece, it is not made again.

## Tests

- `libs/ui/tests/device-tile-parts.test.tsx`, `libs/ui/tests/devices-set*.test.tsx`; cdk `libs/cdk/tests/device-tile.browser.test.tsx`; ui-docs examples `device-tile-*`.
