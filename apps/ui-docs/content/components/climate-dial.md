---
title: ClimateDial
description: "A thermostat: a dial for what you ask, a dot for what the room has. At rest the ring is the plan of the day."
template: reference
status: experimental
related: [components/radial-dial, components/number-stepper, components/veil, components/home-plan]
---

Use it for the temperature of a room. The handle is what you ask for, the dot is what the room has, and the colored marks between them are the way still to go. For a value without a "now", such as a timer, use [RadialDial](/components/radial-dial/).

## Usage

::example{id=climate-dial-basic}

## Anatomy

```tsx
import { ClimateDial } from "@rivetjs/ui/climate-dial";

export default () => (
  <ClimateDial
    label="Living room temperature"
    defaultValue={21}
    room={19.5}
    plan={[
      { at: 7, value: 21, name: "for the day" },
      { at: 23, value: 18, name: "for the night" },
    ]}
  />
);
```

## Examples

### Without a plan

::example{id=climate-dial-simple}

Without `plan` the ring is always a dial.

### A slow thermostat

::example{id=climate-dial-answer}

Give the dial what is set (`value`), what was asked (`asked`) and whether the last request got no answer (`isUnanswered`). `createDevice` of [`@rivetjs/cdk/device`](https://cdk.rivetjs.severyn.pro/foundations/device/) keeps all three.

## Decisions

- When the room is right and nobody touches it, the ring becomes the day after 1.3 seconds: 48 half hours, midnight at the bottom, noon on top. A mark is as long as that hour is warm.
- The first tap on the ring at rest only brings the dial back. A turn counts from the first touch. A finger that starts in the middle scrolls the page.
- What you set by hand holds until the next change of the plan, and the ring shows it like that.
- Warm light rises while it heats, cool light sinks while it cools. When it is right, a quiet green slows down and stands still after about six seconds.
- `onChange` runs with every half degree the handle passes. Send in `onChangeEnd`.
- The dial does not guess how long it takes. Give `minutesLeft` if you know it.

## With other components

- [HomePlan](/components/home-plan/): The temperature of every room, as `roomText`.
- [BlindControl](/components/blind-control/): The sun in the same room.

## Styling Reference

### CSS Classes

- `.climate-dial` - The card.
- `.climate-dial__rise`, `.climate-dial__sink` - The light behind, each a [Veil](/components/veil/).
- `.climate-dial__ring`, `.climate-dial__dial`, `.climate-dial__inside`, `.climate-dial__dot` - The dial, its second line and the room.
- `.climate-dial__day`, `.climate-dial__hour`, `.climate-dial__time` - The day.
- `.climate-dial__row`, `.climate-dial__button`, `.climate-dial__text`, `.climate-dial__status`, `.climate-dial__below`, `.climate-dial__retry` - The words between two buttons.

### CSS Variables

- `--climate-dial-warm`, `--climate-dial-cool`, `--climate-dial-calm` - Handle and marks while it heats, cools and holds.
- `--climate-dial-day-warm`, `--climate-dial-day-cold` - The warmest and the coldest hour of the plan.
- `--climate-dial-mark` - A mark without a color.

### Data Attributes

- `[data-mode="heat" | "cool" | "hold"]` - What it does.
- `[data-resting="true"]` - The ring is the day.
- `[data-face="ok" | "asked" | "unanswered"]` - How the thermostat stands.
- `[data-slot]`: `climate-dial`, `climate-dial-room`, `climate-dial-dot`, `climate-dial-day`, `climate-dial-status`, `climate-dial-hint`, `climate-dial-retry`.

## API Reference

See the [full module API](/api/rivetjs/ui/climate-dial/) for every named export and prop type.

| Prop           | Type                                    | Default   | Description                                                       |
| -------------- | --------------------------------------- | --------- | ----------------------------------------------------------------- |
| `label`        | `string`                                | -         | What it is for                                                    |
| `value`        | `number \| Signal<number> \| () => number` | -      | The temperature that is set. A signal is written too              |
| `defaultValue` | `number`                                | `21`      | The first temperature, when nobody holds it                       |
| `asked`        | `number \| () => number \| undefined`   | -         | What was asked and is not set yet                                 |
| `isUnanswered` | `boolean \| () => boolean`              | `false`   | The thermostat did not answer                                     |
| `onChange`     | `(value: number) => void`               | -         | With every step the handle passes                                 |
| `onChangeEnd`  | `(value: number) => void`               | -         | The dial has stopped, or a button was pressed                     |
| `onRetry`      | `() => void`                            | -         | "Try again" was pressed                                           |
| `room`         | `number \| () => number`                | -         | The temperature of the room                                       |
| `minutesLeft`  | `number \| () => number \| undefined`   | -         | Minutes until the room is there                                   |
| `plan`         | `ClimateDialStep[]`                     | -         | `{ at, value, name }`: from which hour, how warm, and what for    |
| `time`         | `number \| () => number`                | the clock | Hour of the day, 17.5 is half past five                           |
| `min`, `max`   | `number`                                | `10`, `30` | The ends of the dial                                             |
| `step`         | `number`                                | `0.5`     | The dial stops on these                                           |
| `hasVeil`      | `boolean`                               | `true`    | The light behind the dial                                         |
| `labels`       | `Partial<ClimateDialLabels>`            | English   | Every word, also how a time is written                            |
| `isDisabled`   | `boolean`                               | `false`   | Nothing can be changed                                            |
| `isSilent`     | `boolean`                               | `false`   | No ticks in the hand                                              |

Without `time` the server does not know the hour of the person, so the page starts as a dial and becomes the day when it is seen.

## Accessibility

- The dial is a native range input: arrow keys, Page Up and Page Down, Home and End. It says the temperature it was set to.
- The keyboard on it brings the dial back, as a mouse over it does.
- A `role="status"` line says "Warming up", "Just right" and "No answer". It does not read the plan.
- With reduced motion the faces change at once and the light stands still.

## Related Components

- [RadialDial](/components/radial-dial/): The dial on its own.
- [NumberStepper](/components/number-stepper/): The two buttons on their own.
