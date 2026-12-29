---
title: MicSelector
description: "A microphone picker with mute, a level meter and every permission state."
template: reference
status: experimental
related: [components/speech-input, components/waveform, components/list-box, components/popover, showcase/voice]
---

Let people pick a microphone, check that it hears them and mute it. When something is in the way, a missing permission or an unplugged headset, the list says so in plain words and offers the next step.

## Usage

```tsx
import { MicSelector } from "@rivetjs/ui/mic-selector";
```

::example{id=mic-selector-basic}

The microphone opens only after "Allow microphone" is pressed, or when the list opens and the visitor allowed it earlier. It is let go when the list closes.

## Anatomy

Without children the control renders the parts its `variant` needs. Write them out to change the order or the content.

```tsx
import { MicSelector } from "@rivetjs/ui/mic-selector";

export default () => (
  <MicSelector>
    <MicSelector.MuteButton />
    <MicSelector.Trigger>
      <MicSelector.Alert />
      <MicSelector.Value />
      <MicSelector.Indicator />
    </MicSelector.Trigger>
    <MicSelector.Popover>
      <MicSelector.List>{(option) => <MicSelector.Item option={option} />}</MicSelector.List>
      <MicSelector.Footer>
        <MicSelector.LevelMeter />
        <MicSelector.Status />
      </MicSelector.Footer>
    </MicSelector.Popover>
  </MicSelector>
);
```

A function as the child of `Trigger`, `Item` or `Status` gets the state and `defaultChildren()`, what we draw there.

## Examples

### Variants

::example{id=mic-selector-variants}

`split` puts mute and picker in one control, `select` fills its box like a form field, `icon` is a single round button.

### Settings

::example{id=mic-selector-settings}

On a settings page there is room for the meter and the advice. Put `LevelMeter` and `Status` next to the trigger and keep only the list in the popover. The meter moves while the list is open; "Allow microphone" beside a closed list only asks and fills in the names. On a card, `variant="tertiary"` on the trigger sets it off from the background.

### Disabled

::example{id=mic-selector-disabled}

### Controlled

::example{id=mic-selector-controlled}

### Custom item

::example{id=mic-selector-custom-item}

### Custom layout

::example{id=mic-selector-custom-layout}

### Call controls

::example{id=mic-selector-call-footer}

At the bottom of a call the list opens upwards. `isMuted` takes a Signal, so the rest of the call can read it.

### Permission states

::example{id=mic-selector-states}

Each status has its own sentence. Replace any of them with `labels`.

## Customization

### Tailwind CSS

::example{id=mic-selector-custom-styles}

### Global CSS

```css
@layer components {
  .mic-selector__popover {
    @apply rounded-lg;
  }

  .mic-selector__segment[data-on] {
    @apply bg-accent;
  }
}
```

## Decisions

- The browser is asked only by "Allow microphone". Opening the list alone never raises its question.
- In a call you have a stream already. Pass it as `stream`: the selector reads its level, opens nothing itself and never stops your stream. `getStream` opens one your way; that one is stopped for you.
- `onError` gets the browser's error behind "denied", "empty", "unavailable" and "unsupported"; the status has its own words for each.
- Mute and picker share an edge only when they stand side by side, in either order.
- The words of a state are added to the name as you write them. Give `disconnectedState` and `mutedState` the form that fits inside a sentence.

## Styling Reference

### CSS Classes

- `.mic-selector` - The control; `--split`, `--select`, `--icon`.
- `.mic-selector__mute-button`, `.mic-selector__mute-icon`, `.mic-selector__bars` - Mute with its small level.
- `.mic-selector__trigger`, `.mic-selector__value`, `.mic-selector__indicator`, `.mic-selector__alert-icon` - Opens the list.
- `.mic-selector__popover`, `.mic-selector__dialog`, `.mic-selector__foot` - The floating panel.
- `.mic-selector__item`, `.mic-selector__item-icon`, `.mic-selector__item-text` - One microphone.
- `.mic-selector__level`, `.mic-selector__level-label`, `.mic-selector__segments`, `.mic-selector__segment` - The meter.
- `.mic-selector__status`, `.mic-selector__status-icon`, `.mic-selector__status-text`, `.mic-selector__status-action` - What is wrong and the way out.

### Data Attributes

- `[data-status]` on the root - `prompt`, `requesting`, `ready`, `denied`, `empty`, `unavailable`, `unsupported`.
- `[data-muted="true"]`, `[data-open="true"]`, `[data-disabled="true"]` on the root.
- `[data-disconnected="true"]` on an item - The picked microphone is unplugged.
- `[data-clipping]` on the segments - The input is too loud.
- `[data-on]` on a segment - Lit.

## API Reference

See the [full module API](/api/rivetjs/ui/mic-selector/) for every named export.

### MicSelector

A `div` with `role="group"`. It also takes `div` attributes.

| Prop              | Type                                    | Default   | Description                                      |
| ----------------- | --------------------------------------- | --------- | ------------------------------------------------ |
| `variant`         | `"split" \| "select" \| "icon"`         | `"split"` | Shape of the control                             |
| `deviceId`        | `string \| null \| Signal`              | -         | Picked microphone, `null` for the system default |
| `defaultDeviceId` | `string \| null`                        | `null`    | Picked at first                                  |
| `onDeviceChange`  | `(id, device?) => void`                 | -         | Another microphone was picked                    |
| `isMuted`         | `boolean \| Signal`                     | -         | Muted or not                                     |
| `defaultMuted`    | `boolean`                               | `false`   | Muted at first                                   |
| `onMuteChange`    | `(isMuted) => void`                     | -         | Mute changed                                     |
| `isOpen`          | `boolean \| Signal`                     | -         | Whether the list is open                         |
| `defaultOpen`     | `boolean`                               | `false`   | Open at first                                    |
| `onOpenChange`    | `(isOpen) => void`                      | -         | The list opened or closed                        |
| `devices`         | `MicrophoneDevice[]`                    | -         | Your own list; the browser is not asked          |
| `getStream`       | `(constraints) => Promise<MediaStream>` | browser   | Opens the preview stream; it is stopped for you  |
| `stream`          | `MediaStream`                           | -         | A stream you have already; read, never stopped   |
| `voice`           | `VoiceSource`                           | -         | Level from somewhere else, such as a demo voice  |
| `status`          | `MicrophoneStatus`                      | found out | Shows this status                                |
| `onStatusChange`  | `(status) => void`                      | -         | The status changed                               |
| `onError`         | `(error) => void`                       | -         | The browser's error                              |
| `isDisabled`      | `boolean`                               | `false`   | Turns the control off                            |
| `labels`          | `Partial<MicSelectorLabels>`            | English   | Your own texts                                   |

### MicSelector.MuteButton, MicSelector.Trigger

[Button](/components/button/) props. Children replace the content; the name for a screen reader stays.

| State of `Trigger`                          | Type      | Description                        |
| ------------------------------------------- | --------- | ---------------------------------- |
| `name()`                                    | `string`  | Name of the picked microphone      |
| `isDisconnected()`, `isMuted()`, `isOpen()` | `boolean` | Unplugged, muted, the list is open |
| `defaultChildren()`                         | `Content` | `Alert`, `Value` and `Indicator`   |

`MicSelector.Alert` is there only while the picked microphone is unplugged, `MicSelector.Value` holds its name, `MicSelector.Indicator` the arrow. They take the attributes of a `span`.

### MicSelector.Popover

| Prop        | Type        | Default          | Description        |
| ----------- | ----------- | ---------------- | ------------------ |
| `placement` | `Placement` | `"bottom start"` | Side and alignment |
| `offset`    | `number`    | `8`              | Gap to the control |

### MicSelector.List, MicSelector.Item

| Prop       | Part | Type                      | Description                  |
| ---------- | ---- | ------------------------- | ---------------------------- |
| `children` | List | `(option) => JSX.Element` | Renders one row              |
| `option`   | Item | `MicrophoneOption`        | The row's microphone         |
| `icon`     | Item | `Content \| null`         | Your icon, `null` for none   |
| `children` | Item | `Content`, or a function  | Replaces icon, name and note |

| State of `Item`     | Type                                                 | Description                    |
| ------------------- | ---------------------------------------------------- | ------------------------------ |
| `name`, `note`      | `string`                                             | The two lines of the row       |
| `kind`              | `"built-in" \| "headset" \| "external" \| undefined` | What it is, when that is known |
| `isDisconnected`    | `boolean`                                            | Picked, but unplugged          |
| `defaultChildren()` | `Content`                                            | What we draw                   |

### MicSelector.Footer, MicSelector.LevelMeter, MicSelector.Status

`div` attributes. The meter hides while there is no level; the status is empty while the microphone works.

| State of `Status`   | Type                            | Description                                                                |
| ------------------- | ------------------------------- | -------------------------------------------------------------------------- |
| `status()`          | `MicrophoneStatus \| undefined` | What is wrong; `undefined` when nothing is. `"ready"` with a text is muted |
| `text()`            | `string`                        | What to say about it                                                       |
| `action()`          | `string \| undefined`           | Label of the button that helps, when one does                              |
| `press()`           |                                 | What that button does                                                      |
| `defaultChildren()` | `Content`                       | Icon, text and button                                                      |

### useMicSelector

For a component of yours inside.

| State or action                             | Type                           | Description                                       |
| ------------------------------------------- | ------------------------------ | ------------------------------------------------- |
| `selected()`, `options()`                   | `MicrophoneOption`, and a list | The picked microphone, the rows of the list       |
| `status()`                                  | `MicrophoneStatus`             | Where the permission stands                       |
| `isMuted()`, `isOpen()`, `isDisconnected()` | `boolean`                      | Muted, the list is open, unplugged                |
| `select(id)`                                |                                | Picks a microphone, `null` for the system default |
| `toggleMuted()`, `setOpen(isOpen)`          |                                | Mute, and the list                                |
| `request()`                                 |                                | Asks the browser. Call it in a press              |

### Labels

| Label                | Default                                                                                        |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| `microphone`         | "Microphone"                                                                                   |
| `systemDefault`      | "System default"                                                                               |
| `mute`               | "Mute microphone"                                                                              |
| `unmute`             | "Unmute microphone"                                                                            |
| `input`              | "Input"                                                                                        |
| `inputLevel`         | "Input level"                                                                                  |
| `tooLoud`            | "Too loud"                                                                                     |
| `level(percent)`     | "42%"                                                                                          |
| `builtIn`            | "Built in"                                                                                     |
| `headset`            | "Headset"                                                                                      |
| `external`           | "External"                                                                                     |
| `disconnected`       | "Disconnected"                                                                                 |
| `disconnectedState`  | "disconnected"                                                                                 |
| `allow`              | "Allow microphone"                                                                             |
| `tryAgain`           | "Try again"                                                                                    |
| `mutedState`         | "muted"                                                                                        |
| `prompt`             | "Allow the microphone to see your devices and check the level."                                |
| `requesting`         | "Your browser is asking. Choose Allow to go on."                                               |
| `muted`              | "You are muted. Unmute to check the level."                                                    |
| `denied`             | "Microphone access is off. Allow it in the site settings next to the address, then try again." |
| `empty`              | "No microphone found. Connect one and it shows up here."                                       |
| `unavailable`        | "The microphone does not start. Another app may be using it."                                  |
| `unsupported`        | "This page cannot use a microphone. Open it over HTTPS or in another browser."                 |
| `notConnected(name)` | "Yeti Nano is not connected. Connect it again or pick another microphone."                     |

## Accessibility

- The trigger's name holds the picked microphone: "Microphone: AirPods Pro". An unplugged one adds "disconnected", and `variant="icon"` adds "muted" while you are muted.
- The list is a listbox in a dialog. Arrow keys move, Enter or Space picks, Escape closes and returns to the trigger.
- The meter has `role="meter"` and updates its value five times a second. Too loud is written next to the bar, not only shown in red.
- Status text sits in one polite live region.

## Related Components

- [SpeechInput](/components/speech-input/#with-a-microphone-picker): Give both one Signal as `deviceId`, and they use one microphone.
- [Waveform](/components/waveform/): A larger level.
- [ListBox](/components/list-box/): Its list, for anything else.
- [Popover](/components/popover/): The panel.
