---
title: MicSelector
description: "A microphone picker with mute, a level meter and every permission state."
template: reference
status: experimental
related: [components/speech-input, components/waveform, components/list-box, components/popover, showcase/voice]
---

Let people pick a microphone, check that it hears them and mute it. When something is in the way, a missing permission or an unplugged headset, the list says so in plain words and offers the next step.

## Usage

::example{id=mic-selector-basic}

The microphone opens only after "Allow microphone" is pressed, or when the list opens and the visitor allowed it earlier. It is let go when the list closes.

## Anatomy

Without children the control renders the parts its `variant` needs. Write them out to change the order or the content.

```tsx
import { MicSelector } from "@rivetjs/ui/mic-selector";

export default () => (
  <MicSelector>
    <MicSelector.MuteButton />
    <MicSelector.Trigger />
    <MicSelector.Popover>
      <MicSelector.List />
      <MicSelector.LevelMeter />
      <MicSelector.Status />
    </MicSelector.Popover>
  </MicSelector>
);
```

`MicSelector.List` takes a function that renders one row; return a `MicSelector.Item` with your own content.

## Examples

### Variants

::example{id=mic-selector-variants}

`split` puts mute and picker in one control, `select` fills its box like a form field, `icon` is a single round button.

### Settings

::example{id=mic-selector-settings}

On a settings page there is room for the meter and the advice. Put `LevelMeter` and `Status` next to the trigger and keep only the list in the popover. The meter moves while the list is open; "Allow microphone" beside a closed list only asks and fills in the names. On a card, `variant="tertiary"` on the trigger sets it off from the background.

### Call controls

::example{id=mic-selector-call-footer}

At the bottom of a call the list opens upwards. `isMuted` takes a Signal, so the rest of the call can read it.

### Permission states

::example{id=mic-selector-states}

Each status has its own sentence. Replace any of them with `labels`.

## With other components

Give `deviceId` of a [SpeechInput](/components/speech-input/) the same Signal and both use one microphone. The [example](/components/speech-input/#with-a-microphone-picker) shows it.

In a call you have a stream already. Pass it as `stream`: the selector reads its level, opens nothing itself and never stops your stream.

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

[Button](/components/button/) props. Children replace the content.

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
| `children` | Item | `Content`                 | Replaces icon, name and note |

### MicSelector.LevelMeter, MicSelector.Status

`div` attributes. The meter hides while there is no level; the status is empty while the microphone works.

## Accessibility

- The trigger's name holds the picked microphone: "Microphone: AirPods Pro". An unplugged one adds "disconnected", and `variant="icon"` adds "muted" while you are muted.
- The list is a listbox in a dialog. Arrow keys move, Enter or Space picks, Escape closes and returns to the trigger.
- The meter has `role="meter"` and updates its value five times a second. Too loud is written next to the bar, not only shown in red.
- Status text sits in one polite live region.

## Related Components

- [SpeechInput](/components/speech-input/)
- [Waveform](/components/waveform/)
- [ListBox](/components/list-box/)
- [Popover](/components/popover/)
