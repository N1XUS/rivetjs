import type { Signal } from "@rivetjs/reactivity";

import type { VoiceInput, VoiceRecorder, VoiceRecording, VoiceSource } from "../voice/index.ts";

/** Where a dictation stands. The last four are ways in which it stopped short. */
export type SpeechInputStatus =
  | "idle"
  | "requesting"
  | "recording"
  | "transcribing"
  | "ready"
  | "denied"
  | "no-speech"
  | "unavailable"
  | "failed";

/** Whether a press starts and the next one stops, or it records while the button is down. */
export type SpeechInputMode = "toggle" | "hold";

/** What your transcriber gets: the recording, and a way to hear that nobody waits any more. */
export interface SpeechTake extends VoiceRecording {
  /** Aborted when the visitor cancels: pass it to `fetch`. */
  signal: AbortSignal;
}

/** What a recording that just started reads from. */
export interface SpeechStart {
  /** The stream that is recorded, `null` when `getStream` gave none. */
  stream: MediaStream | null;
  /** The level, for an effect that follows the voice. */
  voice: VoiceSource;
}

/** What `createSpeechState` can be told. */
export interface SpeechStateProps {
  /** `"toggle"`: one press starts, the next one stops. `"hold"`: records while the button is down. @default "toggle" */
  mode?: SpeechInputMode;
  /** Stops after this many milliseconds without speech, with a countdown over the last three seconds. Off by default. */
  silenceTimeout?: number;
  /** Longest recording in milliseconds, then it stops by itself. @default 300000 */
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
  /** Whether no dictation can be started. @default false */
  isDisabled?: boolean;
  /** Called when the recording runs, with what it reads from. */
  onStart?: (start: SpeechStart) => void;
  /** The visitor threw the dictation away. */
  onCancel?: () => void;
  /** Called with each step that the dictation takes. */
  onStatusChange?: (status: SpeechInputStatus) => void;
  /** The browser's error, or what `onTranscribe` rejected with. */
  onError?: (error: unknown) => void;
}

/** What is open while a dictation runs. It stays outside of the signals, so a server never writes it into a page. */
export interface SpeechRun {
  /** Changes with every start, stop and cancel: an answer for an older turn is thrown away. */
  turn: number;
  /** Stops the stream; empty for a stream of the app. */
  close: (() => void) | undefined;
  /** Reads the level of the stream. */
  input: VoiceInput | undefined;
  /** The level of the running recording, wherever it comes from. */
  read: VoiceSource | undefined;
  /** Records the stream, when there is one. */
  recorder: VoiceRecorder | undefined;
  /** Stops listening for an unplugged device. */
  unwatch: (() => void) | undefined;
  /** Tells the transcriber that nobody waits any more. */
  abort: AbortController | undefined;
  /** The clock of the running recording. */
  timer: ReturnType<typeof setInterval> | undefined;
  /** When the recording began, on the clock of the page. */
  startedAt: number;
  /** When the level was read last. */
  tickedAt: number;
  /** Milliseconds since the last speech. */
  silentFor: number;
  /** Milliseconds of speech in all. */
  heardFor: number;
  /** The recording that is transcribed. Kept after a failed transcription. */
  take: VoiceRecording | undefined;
  /** Removes the listeners of a hold. */
  letGo: (() => void) | undefined;
}

/** State of one dictation control, for the functions of this module. */
export interface SpeechState {
  /** What the app told the control, read live. */
  readonly props: SpeechStateProps;
  /** Where the dictation really is, whatever `status` shows. @internal */
  readonly step: Signal<SpeechInputStatus>;
  /** Whole seconds of the running recording. */
  readonly seconds: Signal<number>;
  /** Seconds until the recording stops by itself, 0 when it does not. */
  readonly countdown: Signal<number>;
  /** The text of the last dictation, empty before it. */
  readonly text: Signal<string>;
  /** What is open while a dictation runs. @internal */
  readonly run: SpeechRun;
}

/** The element of the control, whose parts the focus moves between. */
export type SpeechRoot = HTMLElement | null | undefined;
