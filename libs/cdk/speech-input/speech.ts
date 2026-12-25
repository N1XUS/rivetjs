// Dictation behaviour: press or hold to record, stop by hand, on silence or after a time limit, hand the audio to your
// transcriber, and take care of everything that can go wrong on the way.
//
//   idle → requesting → recording → transcribing → ready
//              ↓            ↓            ↓
//   denied / unavailable  no-speech   failed (the audio is kept: `retrySpeech` sends it again)
//
// - State = signals + free functions (`createSpeechState`, `startSpeech`, `finishSpeech`, `cancelSpeech`, …); the styled layer
//   (`@rivetjs/ui/speech-input`) or your own markup reads it. Nothing runs before the first press, no microphone opens without one.
// - Every start, stop and cancel gets a new `turn`: an answer that belongs to an older turn (a permission given after Cancel,
//   a transcription that arrives late) is thrown away.
// - A stream opened here is stopped the moment the recording ends, before the transcription. A stream passed in
//   (`stream`) is read and never stopped.
// - Focus: parts are found by `[data-speech-trigger]` and `[data-speech-confirm]` inside the root. Focus moves only when it is
//   inside the root or nowhere, never away from a field the visitor went to.
import { signal, untrack, type Signal } from "@rivetjs/reactivity";
import { moveFocus } from "../gestures/focus.ts";
import { canonicalKeyboardShortcut, keyboardEventToCanonicalShortcut, parseKeyboardShortcut } from "../keys/shortcuts.ts";
import {
  followStream,
  microphoneConstraints,
  microphoneStatusOf,
  openMicrophone,
  recordVoice,
  type VoiceFrame,
  type VoiceInput,
  type VoiceRecorder,
  type VoiceRecording,
  type VoiceSource,
} from "../voice/index.ts";

export type SpeechInputStatus = "idle" | "requesting" | "recording" | "transcribing" | "ready" | "denied" | "no-speech" | "unavailable" | "failed";
export type SpeechInputMode = "toggle" | "hold";

export interface SpeechTake extends VoiceRecording {
  /** Aborted when the visitor cancels: pass it to `fetch`. */
  signal: AbortSignal;
}

/** What a recording that just started reads from. */
export interface SpeechStart {
  /** `null` when `getStream` gave none. */
  stream: MediaStream | null;
  /** The level, for an effect that follows the voice. */
  voice: VoiceSource;
}

export interface SpeechStateProps {
  /** `"toggle"`: one press starts, the next one stops. `"hold"`: records while the button is down. @default "toggle" */
  mode?: SpeechInputMode;
  /** Stops after this many milliseconds without speech, with a countdown over the last three seconds. Off by default. */
  silenceTimeout?: number;
  /** Longest recording in milliseconds. @default 300000 */
  maxDuration?: number;
  /** Turns the audio into text. Reject to show the "try again" state; return an empty string for "no speech". */
  onTranscribe: (take: SpeechTake) => string | Promise<string>;
  /** The text of the dictation that counts: never called for a canceled or replaced one. */
  onText?: (text: string) => void;
  /** Microphone to record from; `null` is the system default. */
  deviceId?: string | null;
  /**
   * Opens the stream in place of `getUserMedia`. It is stopped after the recording. Return `null` to record nothing (a demo,
   * or a recogniser that listens by itself): `audio` is then an empty Blob and the level comes from `voice`.
   */
  getStream?: (constraints: MediaStreamConstraints) => Promise<MediaStream | null>;
  /** A stream your app has open already. It is recorded and never stopped. */
  stream?: MediaStream | null;
  /** Where the level comes from in place of the stream. */
  voice?: VoiceSource;
  /** Shows this status in place of the real one. */
  status?: SpeechInputStatus;
  /** @default false */
  isDisabled?: boolean;
  onStart?: (start: SpeechStart) => void;
  /** The visitor threw the dictation away. */
  onCancel?: () => void;
  onStatusChange?: (status: SpeechInputStatus) => void;
  /** The browser's error, or what `onTranscribe` rejected with. */
  onError?: (error: unknown) => void;
}

interface Run {
  turn: number;
  /** Stops the stream; empty for a stream of the app. */
  close: (() => void) | undefined;
  input: VoiceInput | undefined;
  read: VoiceSource | undefined;
  recorder: VoiceRecorder | undefined;
  /** Stops listening for an unplugged device. */
  unwatch: (() => void) | undefined;
  abort: AbortController | undefined;
  timer: ReturnType<typeof setInterval> | undefined;
  startedAt: number;
  tickedAt: number;
  /** Milliseconds since the last speech. */
  silentFor: number;
  heardFor: number;
  /** Kept after a failed transcription. */
  take: VoiceRecording | undefined;
  /** Removes the listeners of a hold. */
  letGo: (() => void) | undefined;
}

export interface SpeechState {
  readonly props: SpeechStateProps;
  /** @internal Where the dictation really is. */
  readonly step: Signal<SpeechInputStatus>;
  /** Whole seconds of the running recording. */
  readonly seconds: Signal<number>;
  /** Seconds until the recording stops by itself, 0 when it does not. */
  readonly countdown: Signal<number>;
  /** The last text. */
  readonly text: Signal<string>;
  /** @internal */
  readonly run: Run;
}

/** Level above which a sound counts as speech: about -42 dB. */
const SPEECH = 0.16;
/** A click or a knock is shorter than a word. */
const WORD = 120;
/** A hold shorter than this was a tap. */
const TAP = 300;
const COUNTDOWN = 3000;
/** Pauses between words do not start the countdown. */
const PAUSE = 700;
const MAX_DURATION = 300_000;
const SILENCE: VoiceFrame = { level: 0, bands: [0, 0, 0, 0, 0] };

/** Dictation state. `props` is read live: pass an object with getters to change options later. */
export function createSpeechState(props: SpeechStateProps): SpeechState {
  return {
    props,
    step: signal<SpeechInputStatus>("idle"),
    seconds: signal(0),
    countdown: signal(0),
    text: signal(""),
    run: {
      turn: 0,
      close: undefined,
      input: undefined,
      read: undefined,
      recorder: undefined,
      unwatch: undefined,
      abort: undefined,
      timer: undefined,
      startedAt: 0,
      tickedAt: 0,
      silentFor: 0,
      heardFor: 0,
      take: undefined,
      letGo: undefined,
    },
  };
}

/* ---------------------------------------------------------------------------------------------
 * Reading
 * -------------------------------------------------------------------------------------------*/

export const speechStatus = (state: SpeechState): SpeechInputStatus => state.props.status ?? state.step();

/** Asking, recording or transcribing: something is there to cancel. */
export const isSpeechActive = (status: SpeechInputStatus): boolean => status === "requesting" || status === "recording" || status === "transcribing";

/** The dictation stopped short: the visitor can try again. */
export const isSpeechStopped = (status: SpeechInputStatus): boolean =>
  status === "denied" || status === "no-speech" || status === "unavailable" || status === "failed";

/** The level of the running recording; silence between recordings. Call it while drawing. */
export const speechVoice =
  (state: SpeechState): VoiceSource =>
  () =>
    (state.run.read ?? untrack(() => (state.props.status === "recording" ? state.props.voice : undefined)))?.() ?? SILENCE;

/* ---------------------------------------------------------------------------------------------
 * Steps
 * -------------------------------------------------------------------------------------------*/

const go = (state: SpeechState, step: SpeechInputStatus): void => {
  if (untrack(state.step) === step) return;
  state.step.set(step);
  state.props.onStatusChange?.(step);
};

const now = (): number => performance.now();

/** Ends the recording side: level, timer, holds and the stream if it was opened here. */
function closeInput(run: Run): void {
  clearInterval(run.timer);
  run.input?.stop();
  run.unwatch?.();
  run.close?.();
  run.letGo?.();
  run.timer = run.input = run.close = run.read = run.recorder = run.unwatch = run.letGo = undefined;
}

function focusPart(root: HTMLElement | null | undefined, part: "trigger" | "confirm"): void {
  if (!root) return;
  // After the parts of the new step are in the page.
  setTimeout(() => {
    const active = document.activeElement;
    if (active && active !== document.body && !root.contains(active)) return;
    moveFocus(root.querySelector<HTMLElement>(`[data-speech-${part}]`));
  });
}

/** Asks for the microphone and records. Call it from a press; `root` holds the parts focus moves between. */
export async function startSpeech(state: SpeechState, root?: HTMLElement | null): Promise<void> {
  const { props, run } = state;
  if (props.isDisabled || isSpeechActive(untrack(state.step))) return;
  const turn = ++run.turn;
  run.take = undefined;
  state.text.set("");
  state.seconds.set(0);
  state.countdown.set(0);
  go(state, "requesting");
  try {
    let stream = props.stream ?? null;
    let close: (() => void) | undefined;
    if (!stream && props.getStream) {
      const own = await props.getStream(microphoneConstraints(props.deviceId));
      stream = own;
      if (own) close = () => own.getTracks().forEach((track) => track.stop());
    } else if (!stream) {
      const microphone = await openMicrophone({ deviceId: props.deviceId });
      stream = microphone.stream;
      close = microphone.stop;
    }
    if (turn !== run.turn) return close?.();
    run.close = close;
    if (stream) {
      run.recorder = recordVoice(stream);
      if (!props.voice) run.input = followStream(stream);
      const tracks = stream.getAudioTracks();
      // Unplugged in the middle of a sentence: keep what was said.
      const onEnded = (): void => void (run.turn === turn && finishSpeech(state, root));
      for (const track of tracks) track.addEventListener("ended", onEnded);
      // A stream of the app lives on: it must not hold on to every dictation it was used for.
      run.unwatch = () => tracks.forEach((track) => track.removeEventListener("ended", onEnded));
    }
    const read = (run.read = props.voice ?? run.input?.read ?? (() => SILENCE));
    // Without a level nobody can tell speech from silence: then everything counts as speech.
    const isDeaf = !props.voice && (!stream || typeof AudioContext !== "function");
    run.startedAt = run.tickedAt = now();
    run.silentFor = 0;
    run.heardFor = isDeaf ? WORD : 0;
    run.timer = setInterval(() => tick(state, isDeaf, root), 100);
    go(state, "recording");
    props.onStart?.({ stream, voice: read });
    if (!run.letGo) focusPart(root, "confirm");
  } catch (error) {
    if (turn !== run.turn) return;
    run.recorder?.cancel();
    closeInput(run);
    go(state, microphoneStatusOf(error) === "denied" ? "denied" : "unavailable");
    props.onError?.(error);
    focusPart(root, "trigger");
  }
}

function tick(state: SpeechState, isDeaf: boolean, root?: HTMLElement | null): void {
  const { props, run } = state;
  const at = now();
  // A hidden tab ticks once a second: one reading must not count as a second of silence.
  const passed = Math.min(250, at - run.tickedAt);
  run.tickedAt = at;
  if ((run.read?.().level ?? 0) > SPEECH) {
    run.heardFor += passed;
    run.silentFor = 0;
  } else run.silentFor += passed;

  const elapsed = at - run.startedAt;
  state.seconds.set(Math.floor(elapsed / 1000));
  const untilLimit = (props.maxDuration ?? MAX_DURATION) - elapsed;
  const untilQuiet = props.silenceTimeout && !isDeaf ? props.silenceTimeout - run.silentFor : Infinity;
  if (Math.min(untilLimit, untilQuiet) <= 0) return void finishSpeech(state, root);
  const left = Math.min(untilLimit, run.silentFor >= PAUSE ? untilQuiet : Infinity);
  state.countdown.set(left <= COUNTDOWN ? Math.ceil(left / 1000) : 0);
}

/** Stops the recording and transcribes it. A recording without speech is not sent. */
export async function finishSpeech(state: SpeechState, root?: HTMLElement | null): Promise<void> {
  const { run } = state;
  if (untrack(state.step) !== "recording") return;
  const turn = ++run.turn;
  const { recorder, startedAt } = run;
  state.countdown.set(0);
  if (run.heardFor < WORD) {
    recorder?.cancel();
    closeInput(run);
    go(state, "no-speech");
    return focusPart(root, "trigger");
  }
  const recording = recorder ? recorder.stop() : Promise.resolve({ audio: new Blob([]), duration: (now() - startedAt) / 1000 });
  closeInput(run);
  go(state, "transcribing");
  try {
    const take = await recording;
    if (turn !== run.turn) return;
    run.take = take;
  } catch (error) {
    if (turn !== run.turn) return;
    go(state, "unavailable");
    state.props.onError?.(error);
    return focusPart(root, "trigger");
  }
  await transcribe(state, root);
}

async function transcribe(state: SpeechState, root?: HTMLElement | null): Promise<void> {
  const { props, run } = state;
  const turn = ++run.turn;
  const abort = (run.abort = new AbortController());
  go(state, "transcribing");
  try {
    const text = await props.onTranscribe({ ...run.take!, signal: abort.signal });
    if (turn !== run.turn) return;
    run.take = undefined;
    if (!text.trim()) go(state, "no-speech");
    else {
      state.text.set(text);
      go(state, "ready");
      props.onText?.(text);
    }
  } catch (error) {
    if (turn !== run.turn) return;
    go(state, "failed");
    props.onError?.(error);
  }
  focusPart(root, "trigger");
}

/** Throws the recording or the transcription away. After an error it only clears the message. */
export function cancelSpeech(state: SpeechState, root?: HTMLElement | null): void {
  const { run } = state;
  const step = untrack(state.step);
  if (step === "idle" || step === "ready") return;
  run.turn++;
  run.abort?.abort();
  run.recorder?.cancel();
  closeInput(run);
  run.take = undefined;
  state.countdown.set(0);
  go(state, "idle");
  if (isSpeechActive(step) || step === "failed") state.props.onCancel?.();
  focusPart(root, "trigger");
}

/** Sends the kept audio again after a failed transcription; otherwise records again. */
export function retrySpeech(state: SpeechState, root?: HTMLElement | null): void {
  if (state.props.isDisabled) return;
  if (untrack(state.step) === "failed" && state.run.take) void transcribe(state, root);
  else void startSpeech(state, root);
}

/** One button for the whole way: start, stop, or give up while the browser is asking. */
export function toggleSpeech(state: SpeechState, root?: HTMLElement | null): void {
  const step = untrack(state.step);
  if (step === "recording") void finishSpeech(state, root);
  else if (step === "requesting") cancelSpeech(state, root);
  else void startSpeech(state, root);
}

/* ---------------------------------------------------------------------------------------------
 * Hold
 * -------------------------------------------------------------------------------------------*/

/**
 * Records until the pointer or the key is released. Letting go ends it wherever the pointer is; so do leaving the window and
 * hiding the page. A tap, or letting go while the browser is still asking, records nothing. Escape discards.
 */
export function holdSpeech(state: SpeechState, root?: HTMLElement | null): void {
  const { run } = state;
  if (state.props.isDisabled || isSpeechActive(untrack(state.step))) return;
  const end = (): void => {
    letGo();
    const isTap = now() - run.startedAt < TAP;
    if (untrack(state.step) === "recording" && !isTap) void finishSpeech(state, root);
    else if (isSpeechActive(untrack(state.step))) cancelSpeech(state, root);
  };
  const onHide = (): void => {
    if (document.visibilityState === "hidden") end();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    cancelSpeech(state, root);
  };
  const ends = ["pointerup", "pointercancel", "keyup", "pagehide"];
  const letGo = (): void => {
    run.letGo = undefined;
    for (const type of ends) window.removeEventListener(type, end, true);
    window.removeEventListener("blur", end);
    window.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("visibilitychange", onHide);
  };
  for (const type of ends) window.addEventListener(type, end, true);
  // Not in the capture phase: there it would hear every element that loses focus.
  window.addEventListener("blur", end);
  window.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("visibilitychange", onHide);
  run.letGo = letGo;
  void startSpeech(state, root);
}

/**
 * Press start on the trigger. In hold mode a pointer or a key holds; a press without a duration (a screen reader's click)
 * starts, and the next one stops.
 */
export function speechPressStart(state: SpeechState, pointerType: string, root?: HTMLElement | null): void {
  if (state.props.mode !== "hold") return;
  if (pointerType === "virtual") toggleSpeech(state, root);
  else holdSpeech(state, root);
}

/** Press on the trigger (toggle mode; hold mode answers to `speechPressStart`). */
export function speechPress(state: SpeechState, root?: HTMLElement | null): void {
  if (state.props.mode !== "hold") toggleSpeech(state, root);
}

/* ---------------------------------------------------------------------------------------------
 * Keyboard
 * -------------------------------------------------------------------------------------------*/

/** `keydown` on the root: Escape throws the dictation away (and does not close the dialog around it). */
export function speechKeyDown(event: KeyboardEvent, state: SpeechState, root?: HTMLElement | null): void {
  const step = untrack(state.step);
  if (event.key !== "Escape" || step === "idle" || step === "ready") return;
  event.preventDefault();
  event.stopPropagation();
  cancelSpeech(state, root);
}

/** `keydown` on the window for a shortcut like `"mod+shift+d"`: the same as pressing (or holding) the trigger. */
export function speechShortcutKeyDown(event: KeyboardEvent, shortcut: string, state: SpeechState, root?: HTMLElement | null): void {
  if (event.defaultPrevented || keyboardEventToCanonicalShortcut(event) !== canonicalKeyboardShortcut(parseKeyboardShortcut(shortcut))) return;
  event.preventDefault();
  if (event.repeat) return;
  if (state.props.mode === "hold") holdSpeech(state, root);
  else toggleSpeech(state, root);
}

/** Stops everything without calling back. Call it when the component goes away. */
export function disposeSpeech(state: SpeechState): void {
  const { run } = state;
  run.turn++;
  run.abort?.abort();
  run.recorder?.cancel();
  closeInput(run);
  run.take = undefined;
}
