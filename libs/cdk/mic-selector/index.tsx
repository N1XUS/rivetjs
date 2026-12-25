// Microphone selector behaviour: which devices there are, which one is picked, where the permission stands, mute, and a
// level to look at while the list is open.
// - State = signals + free functions (`createMicSelectorState`, `openMicList`, `selectMicrophone`, …); the styled layer
//   (`@rivetjs/ui/mic-selector`) or your own markup reads it. Nothing runs before the first press.
// - The preview stream exists only while the list is open, nobody muted and the visitor allowed the microphone before.
//   Opening the list never raises the browser's question by itself: `requestMicrophone` does, from its own button.
// - A stream passed in (`stream`) belongs to the app: it is read, never stopped. A stream opened here is always stopped.
// - Streams, watchers and timers live in `run`, outside the signals: they are never part of a server-rendered page.
import { signal, untrack, type Signal } from "@rivetjs/reactivity";
import { prefersStill, startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { controllable, controlledValue, setControlledValue, type ControlledState } from "../interactions/controllable.ts";
import { liveAt } from "../utils/live.tsx";
import {
  followStream,
  listMicrophones,
  microphonePermission,
  microphoneStatusOf,
  openMicrophone,
  watchMicrophones,
  type Microphone,
  type MicrophoneDevice,
  type MicrophoneOptions,
  type MicrophoneStatus,
  type VoiceFrame,
  type VoiceInput,
  type VoiceSource,
} from "../voice/index.ts";
import { hasRecentPress } from "./recent-press.ts";

export type { MicrophoneDevice, MicrophoneStatus } from "../voice/index.ts";

export interface MicSelectorStateProps {
  /** Picked device, `null` for the system default: a value, a two-way Signal or an accessor. */
  deviceId?: string | null | Signal<string | null> | (() => string | null);
  /** Device picked at first. @default null */
  defaultDeviceId?: string | null;
  /** Called with the id to store, and the device when it is connected. */
  onDeviceChange?: (deviceId: string | null, device?: MicrophoneDevice) => void;
  /** Muted or not: a value, a two-way Signal or an accessor. */
  isMuted?: boolean | Signal<boolean> | (() => boolean);
  /** @default false */
  defaultMuted?: boolean;
  onMuteChange?: (isMuted: boolean) => void;
  /** Your own device list. The selector then asks the browser for nothing. */
  devices?: readonly MicrophoneDevice[];
  /** Opens the preview stream in place of `getUserMedia`. The selector stops it when the list closes. */
  getStream?: MicrophoneOptions["getStream"];
  /** The stream your app uses already, for the level. It stays yours: it is never stopped. */
  stream?: MediaStream | null;
  /** Where the level comes from in place of a stream (`simulateVoice()` for a demo). */
  voice?: VoiceSource;
  /** Whether the list is open: a value, a two-way Signal or an accessor. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** Shows this status in place of the one found out. */
  status?: MicrophoneStatus;
  onStatusChange?: (status: MicrophoneStatus) => void;
  /** The browser's error behind `"denied"`, `"empty"`, `"unavailable"` and `"unsupported"`. */
  onError?: (error: unknown) => void;
  /** @default false */
  isDisabled?: boolean;
}

interface Run {
  isOpen: boolean;
  /** Changes with every opening of a stream: an answer that comes too late is thrown away. */
  turn: number;
  preview: Microphone | undefined;
  /** Level of the preview or of the app's stream. */
  input: VoiceInput | undefined;
  followed: MediaStream | undefined;
  unwatch: (() => void) | undefined;
  reported: MicrophoneStatus;
}

export interface MicSelectorState {
  readonly props: MicSelectorStateProps;
  readonly device: ControlledState<string | null>;
  readonly muted: ControlledState<boolean>;
  readonly open: ControlledState<boolean>;
  /** @internal What the browser said last. */
  readonly answer: Signal<MicrophoneStatus>;
  /** @internal Connected devices; `null` until they were listed. */
  readonly found: Signal<readonly MicrophoneDevice[] | null>;
  /** @internal The picked device as it was seen last: its name stays when it is unplugged. */
  readonly seen: Signal<MicrophoneDevice | null>;
  /** @internal Whether a preview stream is open. */
  readonly previewing: Signal<boolean>;
  /** @internal */
  readonly run: Run;
}

/** One row of the list. */
export interface MicrophoneOption {
  /** `null` is the system default. */
  id: string | null;
  /** The device behind it; `undefined` while the default is not known. */
  device: MicrophoneDevice | undefined;
  /** The picked device is unplugged: it stays in the list, so the choice is not lost without a word. */
  isDisconnected: boolean;
}

/** Selector state. `props` is read live: pass an object with getters to change options later. */
export function createMicSelectorState(props: MicSelectorStateProps = {}): MicSelectorState {
  const state: MicSelectorState = {
    props,
    device: controllable<string | null>(liveAt(props, "deviceId") as MicSelectorStateProps["deviceId"], untrack(() => props.defaultDeviceId) ?? null, (id) =>
      props.onDeviceChange?.(id, micDeviceOf(state, id)),
    ),
    muted: controllable<boolean>(liveAt(props, "isMuted") as MicSelectorStateProps["isMuted"], untrack(() => props.defaultMuted) ?? false, (value) =>
      props.onMuteChange?.(value),
    ),
    open: controllable<boolean>(liveAt(props, "isOpen") as MicSelectorStateProps["isOpen"], untrack(() => props.defaultOpen) ?? false, (value) =>
      props.onOpenChange?.(value),
    ),
    answer: signal<MicrophoneStatus>("prompt"),
    found: signal<readonly MicrophoneDevice[] | null>(null),
    seen: signal<MicrophoneDevice | null>(null),
    previewing: signal(false),
    run: { isOpen: false, turn: 0, preview: undefined, input: undefined, followed: undefined, unwatch: undefined, reported: "prompt" },
  };
  state.run.reported = untrack(() => micStatus(state));
  return state;
}

/* ---------------------------------------------------------------------------------------------
 * Reading (tracked: use in bindings)
 * -------------------------------------------------------------------------------------------*/

/** Connected devices, `null` until they are known. */
export const micDevices = (state: MicSelectorState): readonly MicrophoneDevice[] | null => state.props.devices ?? state.found();

const micDeviceOf = (state: MicSelectorState, id: string | null): MicrophoneDevice | undefined =>
  untrack(() => micDevices(state))?.find((device) => (id === null ? device.isDefault : device.id === id));

/** The picked id, `null` for the system default. */
export const micDeviceId = (state: MicSelectorState): string | null => state.device.value() ?? null;

export const isMicMuted = (state: MicSelectorState): boolean => state.muted.value() === true;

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
  const devices = micDevices(state);
  if (id === null) return { id, device: devices?.find((device) => device.isDefault), isDisconnected: false };
  const seen = state.seen();
  return { id, device: devices?.find((device) => device.id === id) ?? (seen?.id === id ? seen : undefined), isDisconnected: isMicDisconnected(state) };
}

/** The rows of the list: the system default, every device, and the picked one also while it is unplugged. */
export function micOptions(state: MicSelectorState): MicrophoneOption[] {
  const devices = micDevices(state) ?? [];
  const options: MicrophoneOption[] = [{ id: null, device: devices.find((device) => device.isDefault), isDisconnected: false }];
  for (const device of devices) options.push({ id: device.id, device, isDisconnected: false });
  const picked = micSelection(state);
  if (picked.isDisconnected) options.push(picked);
  return options;
}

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
export const hasMicLevel = (state: MicSelectorState): boolean => !isMicMuted(state) && !!(state.props.voice || state.props.stream || state.previewing());

/* ---------------------------------------------------------------------------------------------
 * Level
 * -------------------------------------------------------------------------------------------*/

const SILENCE: VoiceFrame = { level: 0, bands: [0, 0, 0, 0, 0] };

/** The level as a `VoiceSource`: your `voice`, your `stream` or the preview; silence while muted. Call it while drawing. */
export function micVoice(state: MicSelectorState): VoiceSource {
  return () =>
    untrack(() => {
      const { voice, stream } = state.props;
      const run = state.run;
      if (isMicMuted(state)) return SILENCE;
      if (voice) return voice();
      if ((stream ?? undefined) !== run.followed) {
        run.input?.stop();
        run.followed = stream ?? undefined;
        run.input = stream ? followStream(stream) : undefined;
      }
      return run.input?.read() ?? SILENCE;
    });
}

export interface MicMeterOptions {
  /** What a screen reader hears while the input is too loud. @default "Too loud" */
  clippingText?: string;
}

/** How long the "too loud" mark stays after the last overload, in ms. */
const CLIP_HOLD = 1200;

/**
 * Draws the level into `element` (`role="meter"`): its `[data-segment]` children get `data-on`, `aria-valuenow` follows five
 * times a second, `data-clipping` marks an input that is too loud. Sleeps in silence, off screen and in a hidden tab;
 * `wakeMicMeter` starts it again. Returns the stopper.
 */
export function drawMicMeter(element: HTMLElement, voice: VoiceSource, isLive: () => boolean, options: MicMeterOptions = {}): () => void {
  const segments = [...element.querySelectorAll<HTMLElement>("[data-segment]")];
  let shown = 0;
  let lit = 0;
  let clippedAt = -Infinity;
  let saidAt = 0;
  const say = (percent: number, isClipping: boolean): void => {
    element.setAttribute("aria-valuenow", String(percent));
    element.setAttribute("aria-valuetext", isClipping ? (options.clippingText ?? "Too loud") : `${percent}%`);
    if (isClipping !== element.hasAttribute("data-clipping")) element.toggleAttribute("data-clipping", isClipping);
  };
  startDrawing(element, {
    interval: prefersStill() ? 200 : 33,
    draw() {
      const now = performance.now();
      const live = untrack(isLive);
      const level = live ? Math.min(1, Math.max(0, voice().level)) : 0;
      // Up at once, down slowly: a peak stays long enough to be seen.
      shown += (level - shown) * (level > shown ? 0.65 : 0.2);
      if (level >= 0.98) clippedAt = now;
      const next = shown < 0.02 ? 0 : Math.min(segments.length, Math.ceil(shown * segments.length));
      if (next !== lit) {
        for (let i = Math.min(next, lit); i < Math.max(next, lit); i++) segments[i]!.toggleAttribute("data-on", i < next);
        lit = next;
      }
      const isDone = !live && lit === 0;
      if (now - saidAt >= 200 || isDone) {
        saidAt = now;
        say(isDone ? 0 : Math.round(shown * 100), live && now - clippedAt < CLIP_HOLD);
      }
      return !isDone;
    },
    resize() {},
  });
  return () => stopDrawing(element);
}

/** Draws again after the source changed (unmuted, a stream opened). */
export const wakeMicMeter = (element: Element): void => wakeDrawing(element);

/* ---------------------------------------------------------------------------------------------
 * Actions (call from handlers)
 * -------------------------------------------------------------------------------------------*/

const report = (state: MicSelectorState): void => {
  const status = untrack(() => micStatus(state));
  if (status === state.run.reported) return;
  state.run.reported = status;
  state.props.onStatusChange?.(status);
};

const answered = (state: MicSelectorState, status: MicrophoneStatus): void => {
  state.answer.set(status);
  report(state);
};

/** The app brought its own level or its own devices: the selector opens no stream. */
const isPassive = ({ props }: MicSelectorState): boolean => !!(props.stream || props.voice || (props.devices && !props.getStream));

const dropPreview = (state: MicSelectorState): void => {
  const run = state.run;
  run.turn++;
  // Also the reading of an app stream: a meter that is still shown takes it up again.
  run.input?.stop();
  run.input = run.followed = undefined;
  if (!run.preview) return;
  run.preview.stop();
  run.preview = undefined;
  state.previewing.set(false);
};

/** Lets go of the microphone on the visitor's side: a question still open counts as not asked. */
const release = (state: MicSelectorState): void => {
  dropPreview(state);
  if (untrack(state.answer) === "requesting") answered(state, "prompt");
};

const remember = (state: MicSelectorState): void =>
  untrack(() => {
    const id = micDeviceId(state);
    const device = id === null ? undefined : micDeviceOf(state, id);
    if (device) state.seen.set(device);
  });

async function preview(state: MicSelectorState): Promise<void> {
  const run = state.run;
  if (isPassive(state) || untrack(() => isMicMuted(state))) return;
  const old = run.preview;
  const turn = ++run.turn;
  if (untrack(state.answer) !== "ready") answered(state, "requesting");
  try {
    const next = await openMicrophone({ deviceId: controlledValue(state.device), getStream: state.props.getStream });
    if (turn !== run.turn) return next.stop();
    if (!run.isOpen) {
      // Asked from a button beside a closed list: only the answer and the names were wanted.
      next.stop();
      run.unwatch ??= watchMicrophones(() => void refresh(state));
      answered(state, "ready");
      return await refresh(state);
    }
    // The old stream runs until the new one is there: the level does not drop out while devices change.
    run.input?.stop();
    old?.stop();
    run.preview = next;
    run.followed = undefined;
    run.input = followStream(next.stream);
    for (const track of next.stream.getAudioTracks())
      track.addEventListener("ended", () => {
        if (run.preview !== next) return;
        dropPreview(state);
        // Unplugged: the list says so. Taken away by the system with the device still there: it needs a new try.
        void refresh(state).then(() => {
          if (run.isOpen && !untrack(state.previewing) && !untrack(() => isMicDisconnected(state))) answered(state, "unavailable");
        });
      });
    state.previewing.set(true);
    answered(state, "ready");
    // Names and ids are readable from now on.
    await refresh(state);
  } catch (error) {
    if (turn !== run.turn) return;
    dropPreview(state);
    answered(state, microphoneStatusOf(error));
    state.props.onError?.(error);
  }
}

async function refresh(state: MicSelectorState): Promise<void> {
  if (state.props.devices) return remember(state);
  const wasDisconnected = untrack(() => isMicDisconnected(state));
  const devices = await listMicrophones().catch(() => []);
  // Without permission the browser hides the devices: an empty list says nothing then.
  if (!devices.length && untrack(state.answer) !== "ready" && untrack(state.answer) !== "empty") return;
  state.found.set(devices);
  remember(state);
  const answer = untrack(state.answer);
  if (answer === "ready" && !devices.length) return answered(state, "empty");
  report(state);
  // Plugged in again: carry on without a press, the visitor allowed it before.
  if (state.run.isOpen && devices.length && (answer === "empty" || (wasDisconnected && !untrack(() => isMicDisconnected(state))))) await preview(state);
}

/** Opens or closes the list. The part that shows it calls `openMicList` when it appears and `closeMicList` when it goes. */
export function setMicListOpen(state: MicSelectorState, isOpen: boolean): void {
  if (!isOpen || !state.props.isDisabled) setControlledValue(state.open, isOpen);
}

/** Call when the list appears: reads the devices, and shows the level if the visitor allowed the microphone before. */
export function openMicList(state: MicSelectorState): void {
  const run = state.run;
  if (run.isOpen || state.props.isDisabled) return;
  run.isOpen = true;
  remember(state);
  if (state.props.devices && !state.props.getStream) return;
  run.unwatch ??= watchMicrophones(() => void refresh(state));
  void refresh(state);
  if (isPassive(state)) return;
  startIfAllowed(state);
}

/** Opens the preview when no question would come up. */
function startIfAllowed(state: MicSelectorState): void {
  const run = state.run;
  const answer = untrack(state.answer);
  if (answer === "ready" || answer === "unavailable" || answer === "empty") return void preview(state);
  // A `getStream` of your own has its own rules: ask only from the button.
  if (state.props.getStream) return;
  const turn = run.turn;
  void microphonePermission().then((permission) => {
    if (!run.isOpen || run.turn !== turn) return;
    if (permission !== "granted") return answered(state, permission === "denied" ? "denied" : "prompt");
    // Opened by the page itself (`defaultOpen`): no microphone without a press. The button in the advice opens it.
    if (!hasRecentPress()) return;
    if (!untrack(() => isMicMuted(state))) return void preview(state);
    answered(state, "ready");
    void refresh(state);
  });
}

/** Call when the list goes away: stops the preview stream. The page keeps watching for unplugged devices. */
export function closeMicList(state: MicSelectorState): void {
  if (!state.run.isOpen) return;
  state.run.isOpen = false;
  release(state);
}

/**
 * Asks for the microphone, or tries again. Call it from a press. With the list closed the stream is stopped at once: what
 * stays is the permission and the names of the devices.
 */
export const requestMicrophone = (state: MicSelectorState): void => {
  if (!state.props.isDisabled) void preview(state);
};

/** Picks a device; `null` picks the system default. */
export function selectMicrophone(state: MicSelectorState, id: string | null): void {
  if (state.props.isDisabled || id === controlledValue(state.device)) return;
  setControlledValue(state.device, id);
  remember(state);
  const answer = untrack(state.answer);
  if (state.run.isOpen && (answer === "ready" || answer === "unavailable")) void preview(state);
  report(state);
}

export function setMicMuted(state: MicSelectorState, isMuted: boolean): void {
  if (state.props.isDisabled) return;
  setControlledValue(state.muted, isMuted);
  // Muted means muted: the preview lets go of the microphone too.
  if (isMuted) release(state);
  else if (state.run.isOpen && !isPassive(state)) startIfAllowed(state);
}

export const toggleMicMuted = (state: MicSelectorState): void => setMicMuted(state, !controlledValue(state.muted));

/** Stops everything the selector opened. Call it when the component goes away. */
export function disposeMicSelector(state: MicSelectorState): void {
  const run = state.run;
  run.isOpen = false;
  dropPreview(state);
  run.input?.stop();
  run.input = undefined;
  run.followed = undefined;
  run.unwatch?.();
  run.unwatch = undefined;
}
