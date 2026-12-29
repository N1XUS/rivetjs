---
title: DeviceTile
description: "A device to switch on one press. The tile grows into its details: what it used, when it goes off."
template: reference
status: experimental
related: [components/sensor-tile, components/energy-flow, components/scene-button, components/cell-switch]
---

Use it for the devices a person switches every day. One press on the round button switches, a press anywhere else opens the tile. For a long list, use [CellSwitch](/components/cell-switch/).

## Usage

```tsx
import { DeviceTile } from "@rivetjs/ui/device-tile";
```

::example{id=device-tile-basic}

## Anatomy

```tsx
<DeviceTile.Group aria-label="Devices">
  <DeviceTile name="TV" value={true} status="82 W" detail="0.32 kWh today">
    {() => (
      <>
        <DeviceTile.OpenButton />
        <DeviceTile.Icon />
        <DeviceTile.Name />
        <DeviceTile.Status />
        <DeviceTile.Extra />
        <DeviceTile.Switch />
        <DeviceTile.CloseButton />
        <DeviceTile.Panel>
          <DeviceTile.Detail />
          <DeviceTile.History aria-label="Power today" values={[0, 0.2, 0.1, 0.5]} labels={["0", "12", "Now"]} />
          <DeviceTile.Timer label="Switch off after" options={[15, 30, 60]} value={null}>
            {(minutes) => <DeviceTile.TimerOption minutes={minutes()} />}
          </DeviceTile.Timer>
        </DeviceTile.Panel>
      </>
    )}
  </DeviceTile>
</DeviceTile.Group>
```

Without a function as child the tile draws these parts itself, except `Extra`. Plain children are what stands in `Panel`, under `Detail`: usually a `History` and a `Timer`.

The parts stand at fixed places on the tile. Leave one out, draw it anew or move it with a class; the order in the markup moves nothing. Only `OpenButton` comes first: it covers the tile, and what follows lies over it.

## Examples

### Group

::example{id=device-tile-group}

### States

::example{id=device-tile-states}

### Disabled

::example{id=device-tile-disabled}

### Controlled

::example{id=device-tile-controlled}

### Finished

::example{id=device-tile-finished}

With `progress` the fill is how far the work is. `isFinished` lets the icon hop once, `status` says what to do now.

### Languages

::example{id=device-tile-languages}

### Custom Status

::example{id=device-tile-custom-status}

### Custom Timer

::example{id=device-tile-custom-timer}

`useDeviceTile` gives a component of yours the state of the tile and what can be done with it.

### Custom Layout

::example{id=device-tile-custom-layout}

`DeviceTile.Extra` holds a piece of yours. It goes along when the tile opens, and a press on it opens the tile, unless there is a button in it.

### A Home on One Screen

::example{id=home-devices}

## Customization

### Tailwind CSS

::example{id=device-tile-custom-styles}

### Global CSS

```css
@layer components {
  .device-tile {
    --device-tile-tint: color-mix(in oklab, var(--success) 24%, var(--default));
    min-height: 180px;
  }

  .device-tile__name {
    font-weight: 600;
  }
}
```

The variables are set on each tile: give them to `.device-tile`, not to the group. `--device-tile-open-height` belongs to the group.

## Decisions

- `value` is what the device said. A press calls `onChange` with the other value and changes nothing by itself.
- Asked is pale, answered is full, no answer is red with words. Return a promise from `onChange`, or set `asked` and `isUnanswered` yourself, for example from [`createDevice`](site:cdk/foundations/device/).
- A press while the device was only asked asks for the opposite.
- The tile that opens is the tile that was there: switch, words and focus stay the same ones. Press again on the way and it turns round.
- An open tile needs a group to lie over. A group with a single row grows to 420 px for it, at once.
- A tile without `children` does not open, and has no button for it. A tile with a function as child opens by an `OpenButton` or by `open()`, whatever is in it. Details that come later need such a layout.
- `preventDefault()` in your `onClick` on a part keeps ours from running.
- The times of `DeviceTile.Timer` are choices. The clock runs in your app or in the device: say in the text when it will happen and set `isTimed`.

## Styling Reference

### CSS Classes

- `.device-tile-group` - Two columns, and what an open tile lies over.
- `.device-tile` - The place of the tile. `.device-tile__face` is the tile itself.
- `.device-tile__fill` - On, or how far the work is.
- `.device-tile__icon`, `.device-tile__name`, `.device-tile__status`, `.device-tile__extra`, `.device-tile__power`, `.device-tile__ring`, `.device-tile__close` - Its parts.
- `.device-tile__panel`, `.device-tile__detail`, `.device-tile__history`, `.device-tile__bar`, `.device-tile__timer`, `.device-tile__option` - The details.

### CSS Variables

- `--device-tile-surface` - The tile.
- `--device-tile-tint` - The fill.
- `--device-tile-open-height` - Height of an open tile, on the group. 420px.

### Data Attributes

- `[data-state="on" | "off" | "asked" | "unanswered"]` - What is true, or what it waits for.
- `[data-open]`, `[data-closing]` - Open, and on the way back.
- `[data-finished]`, `[data-disabled]`, `[data-timed]` (on the switch).
- `[data-slot]`: `device-tile`, `device-tile-group`, `device-tile-icon`, `device-tile-name`, `device-tile-status`, `device-tile-extra`, `device-tile-switch`, `device-tile-open`, `device-tile-close`, `device-tile-panel`, `device-tile-detail`, `device-tile-history`, `device-tile-timer`, `device-tile-timer-option`.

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
| `children`     | `Content \| (tile) => …`      | -             | The details. A function draws the tile itself      |

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. `children` is `Content` or a function of the state.

| Part                     | `children`                              | Default                |
| ------------------------ | --------------------------------------- | ---------------------- |
| `DeviceTile.Group`       | The tiles, as direct children           | -                      |
| `DeviceTile.Icon`        | 24 px                                   | The `icon`             |
| `DeviceTile.Name`        | What is seen. The spoken name stays     | The `name`             |
| `DeviceTile.Status`      | Larger while open: write sizes in `em`  | The words of the state |
| `DeviceTile.Extra`       | A piece of yours. Place it with `class` | -                      |
| `DeviceTile.Switch`      | The sign on the round button            | A power sign           |
| `DeviceTile.OpenButton`  | None: it covers the tile                | -                      |
| `DeviceTile.CloseButton` | `Content`                               | A cross                |
| `DeviceTile.Panel`       | What is seen while the tile is open     | `Detail`               |
| `DeviceTile.Detail`      | The line under the large status         | The `detail`           |

### useDeviceTile

For a component of yours in the tile. A function as child gets the same.

| State                           | Type                                       | Description                                   |
| ------------------------------- | ------------------------------------------ | --------------------------------------------- |
| `value()`                       | `boolean`                                  | What is true                                  |
| `wanted()`                      | `boolean`                                  | What it was asked to be, or `value`           |
| `state()`                       | `"on" \| "off" \| "asked" \| "unanswered"` | How it stands                                 |
| `status()`                      | `string`                                   | The words                                     |
| `progress()`, `isFinished()`    | `number`, `boolean`                        | As in the props                               |
| `asked()`                       | `boolean \| undefined`                     | What it was asked to be and is not yet        |
| `isUnanswered()`                | `boolean`                                  | It did not answer. `toggle()` asks again      |
| `isOpen()`                      | `boolean`                                  | It lies over the group                        |
| `toggle()`, `open()`, `close()` | `() => void`                               | As a press on the switch, the tile, the cross |
| `defaultChildren()`             | `Content`                                  | Icon, Name, Status and Switch                 |

### DeviceTile.History

| Prop         | Type       | Default | Description                       |
| ------------ | ---------- | ------- | --------------------------------- |
| `aria-label` | `string`   | -       | What the bars show, in a sentence |
| `values`     | `number[]` | -       | Oldest first, in any unit         |
| `labels`     | `string[]` | -       | Words under the bars              |

### DeviceTile.Timer

| Prop         | Type                                | Default          | Description                                 |
| ------------ | ----------------------------------- | ---------------- | ------------------------------------------- |
| `options`    | `number[]`                          | -                | Minutes to choose from                      |
| `value`      | `number \| null`                    | -                | The chosen one                              |
| `onChange`   | `(minutes: number \| null) => void` | -                | Another one, or none: it was pressed again  |
| `optionText` | `(minutes: number) => string`       | "15 min", "1 hr" | How a time is written                       |
| `label`      | `string`                            | -                | What the times are for, or what will happen |
| `locale`     | `string`                            | nearest provider | Language of the times                       |
| `children`   | `(minutes) => Content`              | a `TimerOption`  | Draws each time of `options`                |

### DeviceTile.TimerOption

| Prop       | Type                       | Default           | Description           |
| ---------- | -------------------------- | ----------------- | --------------------- |
| `minutes`  | `number`                   | -                 | One of `options`      |
| `children` | `Content \| (option) => …` | the time in words | What is on the button |

The function gets `minutes()`, `text()`, `isChosen()`, `choose()` and `defaultChildren()`.

### DeviceTileLabels

| Label        | Default       |
| ------------ | ------------- |
| `on`         | "On"          |
| `off`        | "Off"         |
| `unanswered` | "No answer"   |
| `open(name)` | "TV, details" |
| `close`      | "Close"       |

## Accessibility

- The round button is a `switch` with the name of the device. While it was only asked it is `aria-busy`.
- The button that opens says so with `aria-expanded`. The focus goes to Close and back; Escape closes. A focus on the switch stays there.
- Behind an open tile the others cannot be reached by keys.
- "No answer" and a finished work are read by screen readers when they happen. Changing watts are not.
- With reduced motion tiles open and close at once.

## Related Components

- [CellSwitch](/components/cell-switch/): Devices as a list.
- [HomePlan](/components/home-plan/): Devices where they are.
- [SceneButton](/components/scene-button/): Several devices with one press.
- [SensorTile](/components/sensor-tile/): What the home measures.
