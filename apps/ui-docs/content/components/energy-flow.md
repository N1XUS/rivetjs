---
title: EnergyFlow
description: "Where the power of a home goes, at any moment of the day: streams as wide as the power in them."
template: reference
status: experimental
related: [components/device-tile, components/sensor-tile, components/cashflow-line, components/scrub-chart]
---

Use it for a home that makes some of its own power. A drag through the day shows how sun, battery and grid take turns, and what is expected for the evening. For exact values over months, use a chart.

## Usage

::example{id=energy-flow-day}

## Anatomy

```tsx
import { EnergyFlow } from "@rivetjs/ui/energy-flow";

const start = Date.UTC(2026, 5, 11, 21);
const hour = 3_600_000;

export default () => (
  <EnergyFlow
    now={start + 13 * hour}
    timeZone="Europe/Kyiv"
    moments={[
      { at: start, home: 0.4, sun: 0, battery: -0.4, store: 0.5 },
      { at: start + 12 * hour, home: 0.8, sun: 5, battery: 2.8, store: 0.6 },
      { at: start + 24 * hour, home: 0.4, sun: 0, battery: -0.4, store: 0.7 },
    ]}
  />
);
```

## Examples

### Live

::example{id=energy-flow-live}

### A car, no battery

::example{id=energy-flow-car}

### In your language

::example{id=energy-flow-languages}

### With other parts of a home

::example{id=home-devices}

## Decisions

- Sun, battery, grid, home and a car. A place no moment speaks about is not drawn. More than one battery or car: add them up. Other large users belong to `home`.
- You give what each place does, the streams follow: the sun runs the home first, then fills the battery, the rest is sold. The battery helps before the grid does.
- `grid` may be left out: it is what is missing or left over. With `isOffGrid` it is not drawn.
- The width of a stream is its power, on one scale for the whole day. Nothing is thinner than 2 px, less than 0.05 kW is nothing.
- What is later than `now` is pale and begins with "Expected".
- A finger moves the time from where it is, it does not jump under it. Let go near now and it is now. Any other moment stays until Now is pressed.
- Dots drift in the direction of the power for six seconds, then rest. A touch wakes them. No script runs for that.

## With other components

- [DeviceTile](/components/device-tile/): What uses the power, and a switch for it.

## Styling Reference

### CSS Classes

- `.energy-flow` - The component.
- `.energy-flow__picture`, `.energy-flow__stream`, `.energy-flow__ribbon`, `.energy-flow__dots`, `.energy-flow__place` - The streams and the places.
- `.energy-flow__time`, `.energy-flow__text`, `.energy-flow__now` - The line of words.
- `.energy-flow__day`, `.energy-flow__light`, `.energy-flow__use`, `.energy-flow__future`, `.energy-flow__dot`, `.energy-flow__hours` - The day.

### CSS Variables

- `--energy-flow-sun`, `--energy-flow-battery`, `--energy-flow-grid` - Colors of the streams. The pale ribbon and its dots are mixed from them.
- `--energy-flow-surface` - What it lies on. Set it when that is not `--surface`.

### Data Attributes

- `[data-away]` - Another moment than now.
- `[data-dragging]` - While a finger moves the time.
- `[data-energy-place]`, `[data-idle]` - A place, and one nothing goes through.
- `[data-energy-stream]`: `sunHome`, `sunBattery`, `sunGrid`, `batteryHome`, `batteryGrid`, `gridHome`, `gridBattery`, `homeCar`.
- `[data-slot]`: `energy-flow`.

## API Reference

See the [full module API](/api/rivetjs/ui/energy-flow/) for every named export and prop type.

| Prop        | Type                           | Default          | Description                                               |
| ----------- | ------------------------------ | ---------------- | --------------------------------------------------------- |
| `moments`   | `EnergyMoment[]`               | -                | The day in the order of time, in kilowatts                |
| `now`       | `number`                       | -                | Milliseconds since 1970. What is later is expected        |
| `from`      | `number`                       | first moment     | Start of the day shown                                    |
| `to`        | `number`                       | last moment      | End of it                                                 |
| `timeZone`  | `string`                       | `"UTC"`          | Where the home is                                         |
| `isOffGrid` | `boolean`                      | `false`          | There is no grid                                          |
| `describe`  | `(moment, flows) => string`    | -                | Your own sentence for a moment                            |
| `onScrub`   | `(at: number \| null) => void` | -                | The moment somebody looks at, `null` when it is now again |
| `locale`    | `string`                       | nearest provider | Language of numbers and times                             |
| `labels`    | `Partial<EnergyFlowLabels>`    | English          | Words in another language                                 |

An `EnergyMoment` is `{ at, home, sun?, battery?, grid?, car?, store? }`. `battery` is above zero while it is charged, `grid` above zero while power is bought, `store` is how full the battery is, 0 to 1.

## Accessibility

- The day is a slider in steps of half an hour: arrow keys, Home, End. It says the time and the sentence: "7:30 PM. Expected: the battery runs the home".
- Every place has its number in words. The streams are hidden from screen readers.
- With reduced motion the dots stand still and the time changes at once.

## Related Components

- [SensorTile](/components/sensor-tile/): Other things a home measures.
- [CashflowLine](/components/cashflow-line/): The same idea for money.
