import { untrack } from "@rivetjs/reactivity";

import type { MicrophoneDevice, MicrophoneStatus } from "../voice/index.ts";
import type { MicrophoneOption, MicSelectorState } from "./types.ts";

/** Connected devices, `null` until they are known. */
export const micDevices = (state: MicSelectorState): readonly MicrophoneDevice[] | null =>
  state.props.devices ?? state.found();

/** The connected device with this id, or the default one for `null`. Not tracked. */
export const micDeviceOf = (state: MicSelectorState, id: string | null): MicrophoneDevice | undefined =>
  untrack(() => micDevices(state))?.find((device) => (id === null ? device.isDefault : device.id === id));

/** The picked id, `null` for the system default. */
export const micDeviceId = (state: MicSelectorState): string | null => state.device.value() ?? null;

/** Whether the microphone is muted, by the app or here. */
export const isMicMuted = (state: MicSelectorState): boolean => state.muted.value() === true;

/** Whether the list of devices is open. */
export const isMicListOpen = (state: MicSelectorState): boolean => state.open.value() === true;

/** The picked device is not connected. `false` while the devices are not known. */
export function isMicDisconnected(state: MicSelectorState): boolean {
  const id = micDeviceId(state);
  const devices = micDevices(state);
  return id !== null && !!devices && !devices.some((device) => device.id === id);
}

/** The picked option: the system default, a connected device, or the last known name of an unplugged one. */
export function micSelection(state: MicSelectorState): MicrophoneOption {
  const id = micDeviceId(state);
  if (id === null) return defaultOption(state);
  const seen = state.seen();
  const connected = micDevices(state)?.find((device) => device.id === id);
  const device = connected ?? (seen?.id === id ? seen : undefined);
  return { id, device, isDisconnected: isMicDisconnected(state) };
}

/** The rows of the list: the system default, every device, and the picked one also while it is unplugged. */
export function micOptions(state: MicSelectorState): MicrophoneOption[] {
  const options = [defaultOption(state)];
  for (const device of micDevices(state) ?? [])
    options.push({ id: device.id, device, isDisconnected: false });
  const picked = micSelection(state);
  if (picked.isDisconnected) options.push(picked);
  return options;
}

/** The row that leaves the choice to the system. */
const defaultOption = (state: MicSelectorState): MicrophoneOption => ({
  id: null,
  device: micDevices(state)?.find((device) => device.isDefault),
  isDisconnected: false,
});

/** Where the permission and the picked device stand. */
export function micStatus(state: MicSelectorState): MicrophoneStatus {
  const { status, devices, stream, voice } = state.props;
  if (status) return status;
  const answer = state.answer();
  if (devices && !devices.length) return "empty";
  // The app brought the devices or the level: there is nothing to ask the visitor.
  const known = answer === "prompt" && (devices || stream || voice) ? "ready" : answer;
  return known === "ready" && isMicDisconnected(state) ? "unavailable" : known;
}

/** Whether there is a level to show right now. */
export const hasMicLevel = (state: MicSelectorState): boolean =>
  !isMicMuted(state) && !!(state.props.voice || state.props.stream || state.previewing());
