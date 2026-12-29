---
title: ClimateDial
description: "A thermostat: a dial for what you ask, a dot for what the room has. At rest the ring is the plan of the day."
template: reference
status: experimental
related: [components/radial-dial, components/number-stepper, components/veil, components/home-plan]
---

Use it for the temperature of a room. The handle is what you ask for, the dot is what the room has, and the colored marks between them are the way still to go. For a value without a "now", such as a timer, use [RadialDial](/components/radial-dial/).

## Usage

```tsx
import { ClimateDial } from "@rivetjs/ui/climate-dial";
```

::example{id=climate-dial-basic}

## Anatomy

```tsx
<ClimateDial label="Living room temperature" defaultValue={21} room={19.5}>
  <ClimateDial.Light />
  <ClimateDial.Dial>
    <ClimateDial.Inside />
  </ClimateDial.Dial>
  <ClimateDial.Stepper>
    <ClimateDial.DecrementButton />
    <ClimateDial.Text>
      <ClimateDial.Status>
        <ClimateDial.StatusIcon />
        Warming up
      </ClimateDial.Status>
      <ClimateDial.Hint>
        <ClimateDial.RetryButton />
      </ClimateDial.Hint>
    </ClimateDial.Text>
    <ClimateDial.IncrementButton />
  </ClimateDial.Stepper>
</ClimateDial>
```

Without children all of it is there. Each part without children draws what stands in it above.

`plan` is a list of `ClimateDialStep`:

| Field   | Type     | Description                                        |
| ------- | -------- | -------------------------------------------------- |
| `at`    | `number` | From this hour on, 0 to 24. 6.5 is half past six   |
| `value` | `number` | The temperature                                    |
| `name`  | `string` | What for: "for the night". Stands after "Then 18°" |

## Examples

### States

::example{id=climate-dial-states}

### Without a Plan

::example{id=climate-dial-simple}

Without `plan` the ring is always a dial.

### Disabled

::example{id=climate-dial-disabled}

### Controlled

::example{id=climate-dial-controlled}

A signal as `value` is written too, then `onChange` is not needed. `hasVeil={false}` leaves out the light.

### Fahrenheit

::example{id=climate-dial-fahrenheit}

The dial counts in the unit you give it. `formatDegrees` and `formatHour` write it.

### Languages

::example{id=climate-dial-languages}

### Custom Icon

::example{id=climate-dial-custom-icon}

### Custom Inside

::example{id=climate-dial-custom-inside}

### Custom Layout

::example{id=climate-dial-custom-layout}

`set` and `step` do what the buttons do: they stay inside `min` and `max` and call `onChange` and `onChangeEnd`.

### A Slow Thermostat

::example{id=climate-dial-answer}

Give the dial what is set (`value`), what was asked (`asked`) and whether the last request got no answer (`isUnanswered`). `createDevice` of [`@rivetjs/cdk/device`](site:cdk/foundations/device/) keeps all three.

## Customization

### Tailwind CSS

::example{id=climate-dial-custom-styles}

### Global CSS

```css
@layer components {
  .climate-dial {
    --climate-dial-warm: #8b5cf6;
    --climate-dial-day-warm: #c4b5fd;
  }

  .climate-dial__button {
    border-radius: 12px;
  }
}
```

The dial is as wide as the card lets it be, up to 288 px.

## Decisions

- When the room is right and nobody touches it, the ring becomes the day after 1.3 seconds: 48 half hours, midnight at the bottom, noon on top. A mark is as long as that hour is warm.
- The first tap on the ring at rest only brings the dial back. A turn counts from the first touch. A finger that starts in the middle scrolls the page.
- What you set by hand holds until the next change of the plan, and the ring shows it like that.
- Warm light rises while it heats, cool light sinks while it cools. When it is right, a quiet green slows down and stands still after about six seconds.
- `onChange` runs with every half degree the handle passes. Send in `onChangeEnd`.
- The dial does not guess how long it takes. Give `minutesLeft` if you know it.
- With `isDisabled` nothing changes the temperature, `set`, `step` and `retry` neither.
- A phone ticks in the hand with every step. `isSilent` stops that.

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
- `[data-slot]`: `climate-dial`, `climate-dial-dial`, `climate-dial-room`, `climate-dial-dot`, `climate-dial-day`, `climate-dial-text`, `climate-dial-status`, `climate-dial-hint`, `climate-dial-retry`.

## API Reference

See the [full module API](/api/rivetjs/ui/climate-dial/) for every named export and prop type.

### ClimateDial

| Prop            | Type                                              | Default    | Description                                                         |
| --------------- | ------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `label`         | `string`                                          | -          | What it is for                                                      |
| `value`         | `number \| Signal<number> \| () => number`        | -          | The temperature that is set. A signal is written too                |
| `defaultValue`  | `number`                                          | `21`       | The first temperature, when nobody holds it                         |
| `asked`         | `number \| () => number \| undefined`             | -          | What was asked and is not set yet                                   |
| `isUnanswered`  | `boolean \| () => boolean`                        | `false`    | The thermostat did not answer                                       |
| `onChange`      | `(value: number) => void`                         | -          | With every step the handle passes                                   |
| `onChangeEnd`   | `(value: number) => void`                         | -          | The dial has stopped, or a button was pressed                       |
| `onRetry`       | `() => void`                                      | -          | "Try again" was pressed                                             |
| `room`          | `number \| () => number`                          | -          | The temperature of the room                                         |
| `minutesLeft`   | `number \| () => number \| undefined`             | -          | Minutes until the room is there                                     |
| `plan`          | `ClimateDialStep[]`                               | -          | `{ at, value, name }`: from which hour, how warm, and what for      |
| `time`          | `number \| () => number`                          | the clock  | Hour of the day, 17.5 is half past five                             |
| `min`, `max`    | `number`                                          | `10`, `30` | The ends of the dial                                                |
| `step`          | `number`                                          | `0.5`      | The dial stops on these                                             |
| `hasVeil`       | `boolean`                                         | `true`     | The light behind the dial, when there are no `children`             |
| `formatDegrees` | `(value: number) => string`                       | `"21.5°"`  | A temperature in the words and, without its sign, in the dial       |
| `formatHour`    | `(hour: number) => string`                        | -          | An hour, 0 to 24. By default "17:30" in the words, "18" on the ring |
| `labels`        | `Partial<ClimateDialLabels>`                      | English    | Every word                                                          |
| `isDisabled`    | `boolean`                                         | `false`    | Nothing can be changed                                              |
| `isSilent`      | `boolean`                                         | `false`    | No ticks in the hand                                                |
| `children`      | `Content \| (state: ClimateDialState) => Content` | -          | The parts, in your order. By default `Light`, `Dial`, `Stepper`     |

Without `time` the server does not know the hour of the person, so the page starts as a dial and becomes the day when it is seen.

### Parts

Every part takes `class`, `style`, `ref` and the attributes of its element. The ring with its marks, the dot of the room and the day are drawn by `Dial`.

| Part                                 | Default children                    | Description                                                               |
| ------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------- |
| `Light`                              | -                                   | The light behind. Takes `class` and `colors: { heat, cool, hold }` only   |
| `Dial`                               | `Inside`                            | The ring. Children stand in its middle, below the number                  |
| `Inside`                             | "Room 19.5°"                        | The line below the number                                                 |
| `Stepper`                            | the two buttons with `Text` between | A [NumberStepper](/components/number-stepper/) with the value of the dial |
| `DecrementButton`, `IncrementButton` | minus, plus                         | One step. Inside `Stepper`                                                |
| `Text`                               | `Status`, `Hint`                    | The words                                                                 |
| `Status`                             | `StatusIcon` and the words          | "Warming up"                                                              |
| `StatusIcon`                         | flame, snowflake or tick            | A function gets `mode()` and `defaultChildren()`                          |
| `Hint`                               | the words, or `RetryButton`         | "About 35 min"                                                            |
| `RetryButton`                        | "Try again"                         | There only while there is no answer                                       |

### State

`children` of the root, `Dial`, `Inside`, `Stepper`, `Text`, `Status` and `Hint` may be a function. It gets `ClimateDialState`; `useClimateDial()` returns the same in a component of yours inside.

| Name                     | Type                           | Description                                       |
| ------------------------ | ------------------------------ | ------------------------------------------------- |
| `wanted()`               | `number`                       | What is asked for                                 |
| `room()`                 | `number \| undefined`          | The temperature of the room                       |
| `mode()`                 | `"heat" \| "cool" \| "hold"`   | What it does                                      |
| `minutesLeft()`          | `number \| undefined`          | Minutes until the room is there                   |
| `nextStep()`             | `ClimateDialStep \| undefined` | What the plan does next                           |
| `isResting()`            | `boolean`                      | The ring is the day                               |
| `asked()`                | `number \| undefined`          | Asked and not set yet                             |
| `isUnanswered()`         | `boolean`                      | The thermostat did not answer                     |
| `status()`, `hint()`     | `string`                       | The two lines                                     |
| `format(value)`          | `string`                       | A temperature as it is written here               |
| `set(value)`, `step(by)` | `void`                         | Asks for a temperature, or for so many steps more |
| `retry()`                | `void`                         | Asks again: calls `onRetry`                       |

### ClimateDialLabels

| Label        | Default                                       |
| ------------ | --------------------------------------------- |
| `heating`    | `"Warming up"`                                |
| `cooling`    | `"Cooling down"`                              |
| `holding`    | `"Just right"`                                |
| `room`       | `(degrees) => "Room 19.5°"`                   |
| `goal`       | `(degrees) => "To 21°"`                       |
| `left`       | `(minutes) => "About 1 h 15 min"`             |
| `hint`       | `"Turn to change"`                            |
| `until`      | `(degrees, time) => "21° until 23:00"`        |
| `then`       | `(degrees, name) => "Then 18° for the night"` |
| `unanswered` | `"No answer"`                                 |
| `retry`      | `"Try again"`                                 |
| `dial`       | the `label`, spoken for the dial              |
| `stepper`    | the `label`, spoken for the buttons           |

## Accessibility

- The dial is a native range input: arrow keys, a larger step with Shift, Page Up or Page Down, Home and End. It says the temperature it was set to.
- The keyboard on it brings the dial back, as a mouse over it does.
- A `role="status"` line says "Warming up", "Just right" and "No answer". It does not read the plan. It stays when you lay out the parts yourself.
- With reduced motion the faces change at once and the light stands still.

## Related Components

- [RadialDial](/components/radial-dial/): The dial on its own.
- [NumberStepper](/components/number-stepper/): The two buttons on their own.
- [HomePlan](/components/home-plan/): The temperature of every room, as `roomText`.
- [BlindControl](/components/blind-control/): The sun in the same room.
- [Veil](/components/veil/): The light on its own.
