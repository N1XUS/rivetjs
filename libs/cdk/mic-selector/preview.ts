import { untrack } from "@rivetjs/reactivity";

import { controlledValue } from "../interactions/controllable.ts";
import {
  followStream,
  listMicrophones,
  microphonePermission,
  microphoneStatusOf,
  openMicrophone,
  watchMicrophones,
} from "../voice/index.ts";
import type { Microphone, MicrophoneStatus } from "../voice/index.ts";
import { hasRecentPress } from "./recent-press.ts";
import { isMicDisconnected, isMicMuted, micDeviceId, micDeviceOf, micStatus } from "./selection.ts";
import type { MicSelectorState } from "./types.ts";

/** Tells the app the status when it is another one than last time. */
export function report(state: MicSelectorState): void {
  const status = untrack(() => micStatus(state));
  if (status === state.run.reported) return;
  state.run.reported = status;
  state.props.onStatusChange?.(status);
}

/** Notes what the browser said, and tells the app. */
function setAnswer(state: MicSelectorState, status: MicrophoneStatus): void {
  state.answer.set(status);
  report(state);
}

/** Tells whether the app brought its own level or its own devices: then the selector opens no stream. */
export const isPassive = ({ props }: MicSelectorState): boolean =>
  !!(props.stream || props.voice || (props.devices && !props.getStream));

/** Keeps the name of the picked device for the time after it is unplugged. */
export const rememberDevice = (state: MicSelectorState): void =>
  untrack(() => {
    const id = micDeviceId(state);
    const device = id === null ? undefined : micDeviceOf(state, id);
    if (device) state.seen.set(device);
  });

/** Starts watching for devices that come and go, once. */
export function watchDevices(state: MicSelectorState): void {
  state.run.unwatch ??= watchMicrophones(() => void refreshDevices(state));
}

/** Stops the preview, and throws away one that is still on its way. */
export function dropPreview(state: MicSelectorState): void {
  const { run } = state;
  run.turn++;
  // Also the reading of an app stream: a meter that is still shown takes it up again.
  run.input?.stop();
  run.input = run.followed = undefined;
  if (!run.preview) return;
  run.preview.stop();
  run.preview = undefined;
  state.previewing.set(false);
}

/** Lets go of the microphone on the visitor's side: a question still open counts as not asked. */
export function releaseMicrophone(state: MicSelectorState): void {
  dropPreview(state);
  if (untrack(state.answer) === "requesting") setAnswer(state, "prompt");
}

/** Opens the microphone for a level, which raises the question of the browser when it has to. */
export async function openPreview(state: MicSelectorState): Promise<void> {
  const { props, run } = state;
  if (isPassive(state) || untrack(() => isMicMuted(state))) return;
  const old = run.preview;
  const turn = ++run.turn;
  if (untrack(state.answer) !== "ready") setAnswer(state, "requesting");
  try {
    const next = await openMicrophone({
      deviceId: controlledValue(state.device),
      getStream: props.getStream,
    });
    if (turn !== run.turn) return next.stop();
    if (run.isOpen) startPreview(state, next, old);
    else {
      // Asked from a button beside a closed list: only the answer and the names were wanted.
      next.stop();
      watchDevices(state);
    }
    setAnswer(state, "ready");
    // Names and ids are readable from now on.
    await refreshDevices(state);
  } catch (error) {
    if (turn !== run.turn) return;
    dropPreview(state);
    setAnswer(state, microphoneStatusOf(error));
    props.onError?.(error);
  }
}

/** Shows the level of a new stream. The old one runs until now, so the level does not drop out while devices change. */
function startPreview(state: MicSelectorState, next: Microphone, old: Microphone | undefined): void {
  const { run } = state;
  run.input?.stop();
  old?.stop();
  run.preview = next;
  run.followed = undefined;
  run.input = followStream(next.stream);
  for (const track of next.stream.getAudioTracks())
    track.addEventListener("ended", () => void onTrackEnded(state, next));
  state.previewing.set(true);
}

/** Finds out why a preview ended by itself: unplugged, or taken away by the system. */
async function onTrackEnded(state: MicSelectorState, ended: Microphone): Promise<void> {
  const { run } = state;
  if (run.preview !== ended) return;
  dropPreview(state);
  await refreshDevices(state);
  // Unplugged: the list says so. Taken away with the device still there: it needs a new try.
  const isUnplugged = untrack(() => isMicDisconnected(state));
  if (run.isOpen && !untrack(state.previewing) && !isUnplugged) setAnswer(state, "unavailable");
}

/** Reads the devices again, and goes on when the picked one is back. */
export async function refreshDevices(state: MicSelectorState): Promise<void> {
  if (state.props.devices) return rememberDevice(state);
  const wasDisconnected = untrack(() => isMicDisconnected(state));
  const devices = await listMicrophones().catch(() => []);
  const answer = untrack(state.answer);
  // Without permission the browser hides the devices: an empty list says nothing then.
  if (!devices.length && answer !== "ready" && answer !== "empty") return;
  state.found.set(devices);
  rememberDevice(state);
  if (answer === "ready" && !devices.length) return setAnswer(state, "empty");
  report(state);
  // Plugged in again: carry on without a press, the visitor allowed it before.
  if (!state.run.isOpen || !devices.length) return;
  const isBack = wasDisconnected && !untrack(() => isMicDisconnected(state));
  if (answer === "empty" || isBack) await openPreview(state);
}

/** Opens the preview when no question would come up. */
export async function startIfAllowed(state: MicSelectorState): Promise<void> {
  const { props, run } = state;
  const answer = untrack(state.answer);
  if (answer === "ready" || answer === "unavailable" || answer === "empty") return openPreview(state);
  // The question of the browser is up already.
  if (answer === "requesting") return;
  // A `getStream` of your own has its own rules: ask only from the button.
  if (props.getStream) return;
  const turn = run.turn;
  const permission = await microphonePermission();
  if (!run.isOpen || run.turn !== turn) return;
  if (permission !== "granted") return setAnswer(state, permission === "denied" ? "denied" : "prompt");
  // Opened by the page itself (`defaultOpen`): no microphone without a press. The button in the advice opens it.
  if (!hasRecentPress()) return;
  if (!untrack(() => isMicMuted(state))) return openPreview(state);
  setAnswer(state, "ready");
  await refreshDevices(state);
}
