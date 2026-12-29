---
title: Microphone selector
description: "Microphone list, permission states, mute and a preview level."
template: guide
status: experimental
related: [foundations/voice, foundations/speech-input, components/listbox, components/popover]
---

`@rivetjs/cdk/mic-selector` keeps the state behind a microphone picker: which devices there are, which one is picked, what the browser allowed, and whether the visitor is muted. You supply the markup. Nothing runs before the first press.

## Import and example

```tsx check
import { onCleanup } from "@rivetjs/reactivity";
import { createMicSelectorState, disposeMicSelector, micOptions, micStatus, openMicList, requestMicrophone, selectMicrophone } from "@rivetjs/cdk/mic-selector";

export function MicrophonePicker() {
  const state = createMicSelectorState({ onDeviceChange: (id) => console.log("Save", id) });
  onCleanup(() => disposeMicSelector(state));
  return (
    <fieldset>
      <legend>Microphone</legend>
      <button
        type="button"
        onClick={() => {
          openMicList(state);
          requestMicrophone(state);
        }}
      >
        Show microphones
      </button>
      {micOptions(state).map((option) => (
        <button type="button" onClick={() => selectMicrophone(state, option.id)}>
          {option.device?.label ?? "System default"}
          {option.isDisconnected ? " (disconnected)" : ""}
        </button>
      ))}
      <p role="status">{micStatus(state) === "denied" ? "Allow the microphone in the site settings." : ""}</p>
    </fieldset>
  );
}
```

## Status

| Status | Meaning | Way out |
| --- | --- | --- |
| `prompt` | The browser did not ask yet | `requestMicrophone` from a press |
| `requesting` | The browser is asking | Wait for the visitor |
| `ready` | The microphone works | - |
| `denied` | The visitor or the system said no | Site settings, then `requestMicrophone` |
| `empty` | No microphone is connected | Connect one; the list updates itself |
| `unavailable` | It does not start, or the picked one is unplugged | Try again or pick another |
| `unsupported` | No HTTPS, or the browser cannot record | - |

## Behavior

- `openMicList` never raises the browser's question. When the visitor allowed the microphone before, the preview starts by itself.
- The preview stream is open only while the list is open and the visitor is not muted. It is stopped when the list closes.
- A `stream` you pass in stays yours: it is read for the level and never stopped.
- With `stream`, `voice`, or `devices` and no `getStream`, the selector opens nothing at all.
- A picked device that is unplugged stays in `micOptions` with its last name and `isDisconnected: true`. Plugged in again, it carries on.

## API

| Export | Signature / default | Behavior |
| --- | --- | --- |
| `createMicSelectorState` | `(props = {}) => MicSelectorState` | Creates the state. `props` is read live, so getters work. |
| `micStatus` | `(state) => MicrophoneStatus` | Where the microphone stands. Tracked. |
| `micDevices` | `(state) => MicrophoneDevice[] \| null` | Connected devices, `null` until they are known. |
| `micDeviceId` | `(state) => string \| null` | Picked id, `null` for the system default. |
| `micSelection` | `(state) => MicrophoneOption` | The picked option with its device. |
| `micOptions` | `(state) => MicrophoneOption[]` | Rows of the list: system default, devices, and an unplugged choice. |
| `isMicMuted`, `isMicListOpen`, `isMicDisconnected`, `hasMicLevel` | `(state) => boolean` | Tracked checks. |
| `setMicListOpen` | `(state, isOpen) => void` | Changes the open state and calls `onOpenChange`. |
| `openMicList`, `closeMicList` | `(state) => void` | Call when the list appears and when it goes away. |
| `requestMicrophone` | `(state) => void` | Asks for the microphone or tries again. Call it from a press. |
| `selectMicrophone` | `(state, id: string \| null) => void` | Picks a device. |
| `setMicMuted`, `toggleMicMuted` | `(state, isMuted?) => void` | Mutes and lets go of the preview. |
| `micVoice` | `(state) => VoiceSource` | The level for a drawing; silence while muted. |
| `drawMicMeter` | `(element, voice, isLive, options?) => () => void` | Lights the `[data-segment]` children, updates `aria-valuenow` five times a second, sets `data-clipping` when the input is too loud. Returns the stopper. |
| `wakeMicMeter` | `(element) => void` | Starts a meter that went to sleep in silence. |
| `disposeMicSelector` | `(state) => void` | Stops everything it opened. Call it on cleanup. |

### Options

| Option | Default | Description |
| --- | --- | --- |
| `deviceId`, `defaultDeviceId`, `onDeviceChange` | `null` | Picked device: value, Signal or accessor |
| `isMuted`, `defaultMuted`, `onMuteChange` | `false` | Muted or not |
| `isOpen`, `defaultOpen`, `onOpenChange` | `false` | Whether the list is open |
| `devices` | - | Your own device list |
| `getStream` | `getUserMedia` | Opens the preview stream |
| `stream` | - | A stream your app has open already |
| `voice` | - | Level source in place of a stream |
| `status`, `onStatusChange`, `onError` | - | Fixed status, status changes, browser errors |
| `isDisabled` | `false` | Ignores every action |

## Accessibility

Give the meter `role="meter"` with a name and a 0 to 100 range. `drawMicMeter` writes the value and says "Too loud" in `aria-valuetext`; pass `clippingText` and `valueText` in your language and show the same words next to the bar, so red is not the only sign. Put the explanation of a status into one polite live region.
