import { untrack } from "@rivetjs/reactivity";

import { controlledValue, setControlledValue } from "../interactions/controllable.ts";
import {
  dropPreview,
  isPassive,
  openPreview,
  refreshDevices,
  releaseMicrophone,
  rememberDevice,
  report,
  startIfAllowed,
  watchDevices,
} from "./preview.ts";
import type { MicSelectorState } from "./types.ts";

/** Opens or closes the list. The part that shows it calls `openMicList` when it appears and `closeMicList` when it goes. */
export function setMicListOpen(state: MicSelectorState, isOpen: boolean): void {
  if (!isOpen || !state.props.isDisabled) setControlledValue(state.open, isOpen);
}

/** Call when the list appears: reads the devices, and shows the level if the visitor allowed the microphone before. */
export function openMicList(state: MicSelectorState): void {
  const { props, run } = state;
  if (run.isOpen || props.isDisabled) return;
  run.isOpen = true;
  rememberDevice(state);
  if (props.devices && !props.getStream) return;
  watchDevices(state);
  void refreshDevices(state);
  if (!isPassive(state)) void startIfAllowed(state);
}

/** Call when the list goes away: stops the preview stream. The page keeps watching for unplugged devices. */
export function closeMicList(state: MicSelectorState): void {
  if (!state.run.isOpen) return;
  state.run.isOpen = false;
  releaseMicrophone(state);
}

/**
 * Asks for the microphone, or tries again. Call it from a press. With the list closed the stream is stopped at once: what
 * stays is the permission and the names of the devices.
 */
export const requestMicrophone = (state: MicSelectorState): void => {
  if (!state.props.isDisabled) void openPreview(state);
};

/** Picks a device; `null` picks the system default. */
export function selectMicrophone(state: MicSelectorState, id: string | null): void {
  if (state.props.isDisabled || id === controlledValue(state.device)) return;
  setControlledValue(state.device, id);
  rememberDevice(state);
  const answer = untrack(state.answer);
  if (state.run.isOpen && (answer === "ready" || answer === "unavailable")) void openPreview(state);
  report(state);
}

/** Mutes or unmutes. Muted means muted: the preview lets go of the microphone too. */
export function setMicMuted(state: MicSelectorState, isMuted: boolean): void {
  if (state.props.isDisabled) return;
  setControlledValue(state.muted, isMuted);
  if (isMuted) releaseMicrophone(state);
  else if (state.run.isOpen && !isPassive(state)) void startIfAllowed(state);
}

/** Mutes when the microphone is on, and turns it on otherwise. */
export const toggleMicMuted = (state: MicSelectorState): void =>
  setMicMuted(state, !controlledValue(state.muted));

/** Stops everything the selector opened. Call it when the component goes away. */
export function disposeMicSelector(state: MicSelectorState): void {
  const { run } = state;
  run.isOpen = false;
  dropPreview(state);
  run.unwatch?.();
  run.unwatch = undefined;
}
