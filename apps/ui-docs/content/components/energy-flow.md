---
title: EnergyFlow
description: "Where the power of a home goes, at any moment of the day: streams as wide as the power in them."
template: reference
status: experimental
related: [components/device-tile, components/sensor-tile, components/cashflow-line, components/scrub-chart]
---

Use it for a home that makes some of its own power. A drag through the day shows how sun, battery and grid take turns, and what is expected for the evening. For exact values over months, use a chart. The streams and the day for your own markup: [`@rivetjs/cdk/energy-flow`](site:cdk/foundations/energy-flow/).

## Usage

```tsx
import { EnergyFlow } from "@rivetjs/ui/energy-flow";
```

::example{id=energy-flow-basic}

## Anatomy

```tsx
import { EnergyFlow, type EnergyMoment } from "@rivetjs/ui/energy-flow";

export default (props: { moments: EnergyMoment[]; now: number }) => (
  <EnergyFlow moments={props.moments} now={props.now}>
    <EnergyFlow.Picture>
      {(place) => (
        <EnergyFlow.Place place={place()}>
          <EnergyFlow.PlaceIcon />
          <EnergyFlow.PlaceValue />
          <EnergyFlow.PlaceName />
        </EnergyFlow.Place>
      )}
    </EnergyFlow.Picture>
    <EnergyFlow.Head>
      <EnergyFlow.Time />
      <EnergyFlow.Text />
      <EnergyFlow.NowButton />
    </EnergyFlow.Head>
    <EnergyFlow.Day />
    <EnergyFlow.Hours />
  </EnergyFlow>
);
```

Without children this is what it draws. A moment is one time of the day:

| Field     | Type     | Description                                                             |
| --------- | -------- | ----------------------------------------------------------------------- |
| `at`      | `number` | Milliseconds since 1970                                                 |
| `home`    | `number` | What the home uses, in kilowatts                                        |
| `sun`     | `number` | What the panels give                                                    |
| `battery` | `number` | Above zero while it is charged, below while it helps                    |
| `grid`    | `number` | Above zero while power is bought. Left out: what is missing or too much |
| `car`     | `number` | What a car takes                                                        |
| `store`   | `number` | How full the battery is, 0 to 1                                         |

## Examples

### States

::example{id=energy-flow-states}

### Controlled

::example{id=energy-flow-controlled}

`at` may hold what `onScrub` says. Without `at` the component keeps the moment.

### Off the Grid

::example{id=energy-flow-off-grid}

### Car, No Battery

::example{id=energy-flow-car}

### Languages

::example{id=energy-flow-languages}

### Custom Place

::example{id=energy-flow-custom-place}

A circle is 64 px wide, the one of the home 76.

### Custom Layout

::example{id=energy-flow-custom-layout}

### A Measured Day

::example{id=energy-flow-day}

### Somebody Turns On the Oven

::example{id=energy-flow-live}

### With Other Parts of a Home

::example{id=home-devices}

## Customization

### Tailwind CSS

::example{id=energy-flow-custom-styles}

### Global CSS

```css
@layer components {
  .energy-flow {
    --energy-flow-sun: #ea580c;
    --energy-flow-battery: #0d9488;
  }

  .energy-flow__place {
    box-shadow: none;
  }
}
```

## Decisions

- Sun, battery, grid, home and a car. A place no moment speaks about is not drawn, and it comes when a later `moments` speaks about it. More than one battery or car: add them up. Other large users belong to `home`.
- You give what each place does, the streams follow: the sun runs the home first, then fills the battery, the rest is sold. The battery helps before the grid does.
- `grid` may be left out: it is what is missing or left over. With `isOffGrid` it is not drawn.
- The width of a stream is its power, on one scale for the whole day. Nothing is thinner than 2 px, less than 0.05 kW is nothing.
- What is later than `now` is pale and begins with "Expected".
- A finger moves the time from where it is, it does not jump under it. Let go near now and it is now. Any other moment stays until Now is pressed.
- A change of `at` runs through all the time between, like a press on Now.
- Content of your own is not written over: read the moment from the function child or from `useEnergyFlow()`.
- Dots drift in the direction of the power for six seconds, then rest. A touch wakes them. No script runs for that.

## Styling Reference

### CSS Classes

- `.energy-flow` - The component.
- `.energy-flow__picture`, `.energy-flow__stream`, `.energy-flow__ribbon`, `.energy-flow__dots`, `.energy-flow__place` - The streams and the places.
- `.energy-flow__icon`, `.energy-flow__value`, `.energy-flow__name`, `.energy-flow__store` - In a place.
- `.energy-flow__head`, `.energy-flow__time`, `.energy-flow__text`, `.energy-flow__now` - The line of words.
- `.energy-flow__day`, `.energy-flow__light`, `.energy-flow__use`, `.energy-flow__future`, `.energy-flow__dot`, `.energy-flow__hours` - The day.

### CSS Variables

- `--energy-flow-sun`, `--energy-flow-battery`, `--energy-flow-grid` - Colors of the streams. The pale ribbon and its dots are mixed from them.
- `--energy-flow-surface` - What it lies on. Set it when that is not `--surface`.

### Data Attributes

- `[data-away]` - Another moment than now.
- `[data-dragging]` - While a finger moves the time.
- `[data-energy-place]`, `[data-idle]` - A place, and one nothing goes through.
- `[data-energy-stream]`: `sunHome`, `sunBattery`, `sunGrid`, `batteryHome`, `batteryGrid`, `gridHome`, `gridBattery`, `homeCar`.
- `[data-slot]`: `energy-flow`, `energy-flow-picture`, `energy-flow-place`, `energy-flow-head`, `energy-flow-time`, `energy-flow-text`, `energy-flow-now`, `energy-flow-day`, `energy-flow-hours`.

## API Reference

See the [full module API](/api/rivetjs/ui/energy-flow/) for every named export and prop type.

| Prop        | Type                           | Default          | Description                                                |
| ----------- | ------------------------------ | ---------------- | ---------------------------------------------------------- |
| `moments`   | `EnergyMoment[]`               | -                | The day in the order of time, in kilowatts                 |
| `now`       | `number`                       | -                | Milliseconds since 1970. What is later is expected         |
| `at`        | `number \| null`               | -                | The moment shown, `null` is now. A change runs there       |
| `from`      | `number`                       | first moment     | Start of the day shown                                     |
| `to`        | `number`                       | last moment      | End of it                                                  |
| `timeZone`  | `string`                       | `"UTC"`          | Where the home is                                          |
| `isOffGrid` | `boolean`                      | `false`          | There is no grid                                           |
| `describe`  | `(moment, flows) => string`    | -                | Your own sentence for a moment                             |
| `onScrub`   | `(at: number \| null) => void` | -                | The moment somebody looks at, `null` when it is now again  |
| `locale`    | `string`                       | nearest provider | Language of numbers and times                              |
| `labels`    | `Partial<EnergyFlowLabels>`    | English          | Every word, see below                                      |
| `children`  | `Content \| (flow) => …`       | all parts        | The layout. A function gets the state of `useEnergyFlow()` |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in it keeps ours from running.

| Part                    | `children`                                                      | Default                                |
| ----------------------- | --------------------------------------------------------------- | -------------------------------------- |
| `EnergyFlow.Picture`    | `(place) => Content`, one place. The streams are ours           | `Place`                                |
| `EnergyFlow.Place`      | `Content`, or a function of the state below. Needs `place`      | `PlaceIcon`, `PlaceValue`, `PlaceName` |
| `EnergyFlow.PlaceIcon`  | `Content`, or the same function                                 | An icon for the place                  |
| `EnergyFlow.PlaceValue` | `Content`, or the same function                                 | "2.4 kW"                               |
| `EnergyFlow.PlaceName`  | `Content`, or the same function                                 | The name, for a battery its charge     |
| `EnergyFlow.Head`       | `Content`, or a function of the state of `useEnergyFlow()`      | `Time`, `Text`, `NowButton`            |
| `EnergyFlow.Time`       | `Content`, or the same function                                 | The time                               |
| `EnergyFlow.Text`       | `Content`, or the same function                                 | The sentence                           |
| `EnergyFlow.NowButton`  | `Content`, or a function of `{ isNow, goNow, defaultChildren }` | "Now"                                  |
| `EnergyFlow.Day`        | - The slider: its curve is drawn from `moments`                 | -                                      |
| `EnergyFlow.Hours`      | -                                                               | The hours under the day                |

| State of a place    | Type                  | Description                                         |
| ------------------- | --------------------- | --------------------------------------------------- |
| `place()`           | `EnergyPlace`         | `"sun"`, `"battery"`, `"grid"`, `"home"` or `"car"` |
| `value()`, `text()` | `number`, `string`    | Its power, and the same in words                    |
| `store()`           | `number \| undefined` | How full a battery is, 0 to 1                       |
| `storeText()`       | `string \| undefined` | The same in words                                   |
| `isIdle()`          | `boolean`             | Nothing goes through it                             |
| `defaultChildren()` | `Content`             | What we draw                                        |

### useEnergyFlow

For a component of yours inside. It changes with every picture while the time runs.

| State or action       | Type                           | Description                                               |
| --------------------- | ------------------------------ | --------------------------------------------------------- |
| `at()`, `isNow()`     | `number`, `boolean`            | The moment that is seen                                   |
| `moment()`            | `EnergyMoment`                 | Its values, between the two measured ones around it       |
| `flows()`             | `Record<EnergyStream, number>` | Kilowatts in each stream: `sunHome`, `gridHome` and so on |
| `time()`, `text()`    | `string`                       | The words for it                                          |
| `look(at)`, `goNow()` |                                | Runs to a moment, or back to now                          |

### Labels

| Label                                   | Default                                                                           |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| `sun`, `battery`, `grid`, `home`, `car` | "Sun", "Battery", "Grid", "Home", "Car"                                           |
| `power(value)`                          | "2.4 kW"                                                                          |
| `sells`                                 | "Battery full, the rest is sold"                                                  |
| `fills`                                 | "Sun runs the home and fills the battery"                                         |
| `shares`                                | "Sun and battery share the work"                                                  |
| `sunOnly`, `batteryOnly`, `gridOnly`    | "The sun runs the home", "The battery runs the home", "Power comes from the grid" |
| `expected(text)`                        | "Expected: the battery runs the home"                                             |
| `now`                                   | "Now"                                                                             |
| `day`                                   | "Time of day", the name of the slider                                             |

## Accessibility

- The day is a slider in steps of half an hour: arrow keys, a larger step with Shift, Page Up or Page Down, Home, End. It says the time and the sentence: "7:30 PM. Expected: the battery runs the home".
- Every place has its number in words. The streams are hidden from screen readers.
- With reduced motion the dots stand still and the time changes at once.

## Related Components

- [DeviceTile](/components/device-tile/): What uses the power, and a switch for it.
- [SensorTile](/components/sensor-tile/): Other things a home measures.
- [CashflowLine](/components/cashflow-line/): The same idea for money.
