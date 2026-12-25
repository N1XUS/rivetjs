---
title: DeviceTile
description: "A device to switch on one press. The tile grows into its details: what it used, when it goes off."
template: reference
status: experimental
related: [components/sensor-tile, components/energy-flow, components/scene-button, components/cell-switch]
---

Use it for the devices a person switches every day. One press on the round button switches, a press anywhere else opens the tile. For a long list, use [CellSwitch](/components/cell-switch/).

## Usage

::example{id=device-tile-basic}

## Anatomy

```tsx
import { DeviceTile } from "@rivetjs/ui/device-tile";

export default () => (
  <DeviceTile.Group aria-label="Devices">
    <DeviceTile name="TV" value={true} status="82 W" detail="0.32 kWh today">
      <DeviceTile.History aria-label="Power today" values={[0, 0.2, 0.1, 0.5]} labels={["0", "12", "Now"]} />
      <DeviceTile.Timer options={[15, 30, 60]} value={null}>
        Switch off after
      </DeviceTile.Timer>
    </DeviceTile>
  </DeviceTile.Group>
);
```

## Examples

### Group

::example{id=device-tile-group}

### Finished

::example{id=device-tile-finished}

With `progress` the fill is how far the work is. `isFinished` lets the icon hop once, `status` says what to do now.

### Languages

::example{id=device-tile-languages}

### With other parts of a home

::example{id=home-devices}

## Decisions

- `value` is what the device said. A press calls `onChange` with the other value and changes nothing by itself.
- Asked is pale, answered is full, no answer is red with words. Return a promise from `onChange`, or set `asked` and `isUnanswered` yourself, for example from [`createDevice`](https://cdk.rivetjs.severyn.pro/foundations/device/).
- A press while the device was only asked asks for the opposite.
- The tile that opens is the tile that was there: switch, words and focus stay the same ones. Press again on the way and it turns round.
- An open tile needs a group to lie over. A group with a single row grows to 420 px for it, at once.
- A tile without `children` does not open, and has no button for it.
- The times of `DeviceTile.Timer` are choices. The clock runs in your app or in the device: say in the text when it will happen and set `isTimed`.

## With other components

- [SceneButton](/components/scene-button/): Several devices with one press.
- [SensorTile](/components/sensor-tile/): What the home measures.

## Styling Reference

### CSS Classes

- `.device-tile-group` - Two columns, and what an open tile lies over.
- `.device-tile` - The place of the tile. `.device-tile__face` is the tile itself.
- `.device-tile__fill` - On, or how far the work is.
- `.device-tile__icon`, `.device-tile__name`, `.device-tile__status`, `.device-tile__power`, `.device-tile__ring`, `.device-tile__close` - Its parts.
- `.device-tile__panel`, `.device-tile__detail`, `.device-tile__history`, `.device-tile__bar`, `.device-tile__timer`, `.device-tile__option` - The details.

### CSS Variables

- `--device-tile-surface` - The tile.
- `--device-tile-tint` - The fill.
- `--device-tile-open-height` - Height of an open tile, on the group. 420px.

### Data Attributes

- `[data-state="on" | "off" | "asked" | "unanswered"]` - What is true, or what it waits for.
- `[data-open]`, `[data-closing]` - Open, and on the way back.
- `[data-finished]`, `[data-disabled]`, `[data-timed]` (on the switch).
- `[data-slot]`: `device-tile`, `device-tile-group`, `device-tile-panel`, `device-tile-history`, `device-tile-timer`.

## API Reference

See the [full module API](/api/rivetjs/ui/device-tile/) for every named export and prop type.

### DeviceTile

| Prop           | Type                          | Default       | Description                                        |
| -------------- | ----------------------------- | ------------- | -------------------------------------------------- |
| `name`         | `string`                      | -             | Name of the device                                 |
| `icon`         | `Content`                     | -             | 24 px                                              |
| `value`        | `boolean`                     | -             | It is on                                           |
| `asked`        | `boolean`                     | -             | What it was asked to be                            |
| `isUnanswered` | `boolean`                     | `false`       | It did not answer                                  |
| `onChange`     | `(value: boolean) => unknown` | -             | The switch was pressed                             |
| `status`       | `string`                      | "On" or "Off" | What it does right now                             |
| `detail`       | `string`                      | -             | Under the status when open                         |
| `progress`     | `number`                      | -             | How far its work is, 0 to 1                        |
| `isFinished`   | `boolean`                     | `false`       | The work is done                                   |
| `isTimed`      | `boolean`                     | `false`       | A ring around the switch: it will switch by itself |
| `isOpen`       | `boolean`                     | -             | Open, when you hold it                             |
| `defaultOpen`  | `boolean`                     | `false`       | Open at first                                      |
| `onOpenChange` | `(isOpen: boolean) => void`   | -             | It was opened or closed                            |
| `isDisabled`   | `boolean`                     | `false`       | Cannot be used                                     |
| `labels`       | `Partial<DeviceTileLabels>`   | English       | Words in another language                          |
| `children`     | `Content`                     | -             | The details                                        |

### DeviceTile.History

| Prop         | Type       | Default | Description                       |
| ------------ | ---------- | ------- | --------------------------------- |
| `aria-label` | `string`   | -       | What the bars show, in a sentence |
| `values`     | `number[]` | -       | Oldest first, in any unit         |
| `labels`     | `string[]` | -       | Words under the bars              |

### DeviceTile.Timer

| Prop         | Type                                | Default          | Description                                |
| ------------ | ----------------------------------- | ---------------- | ------------------------------------------ |
| `options`    | `number[]`                          | -                | Minutes to choose from                     |
| `value`      | `number \| null`                    | -                | The chosen one                             |
| `onChange`   | `(minutes: number \| null) => void` | -                | Another one, or none: it was pressed again |
| `optionText` | `(minutes: number) => string`       | "15 min", "1 hr" | How a time is written                      |
| `children`   | `string`                            | -                | What will happen                           |

## Accessibility

- The round button is a `switch` with the name of the device. While it was only asked it is `aria-busy`.
- The button that opens says so with `aria-expanded`. The focus goes to Close and back; Escape closes. A focus on the switch stays there.
- Behind an open tile the others cannot be reached by keys.
- "No answer" and a finished work are read by screen readers when they happen. Changing watts are not.
- With reduced motion tiles open and close at once.

## Related Components

- [CellSwitch](/components/cell-switch/): Devices as a list.
- [HomePlan](/components/home-plan/): Devices where they are.
