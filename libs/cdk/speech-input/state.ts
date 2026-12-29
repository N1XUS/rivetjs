import { signal, untrack } from "@rivetjs/reactivity";

import type { VoiceFrame, VoiceSource } from "../voice/index.ts";
import type { SpeechInputStatus, SpeechState, SpeechStateProps } from "./types.ts";

const SILENCE: VoiceFrame = { level: 0, bands: [0, 0, 0, 0, 0] };

/** A level that hears nothing, for a recording without one. */
export const silentVoice: VoiceSource = () => SILENCE;

/** Dictation state. `props` is read live: pass an object with getters to change options later. */
export function createSpeechState(props: SpeechStateProps): SpeechState {
  const state: SpeechState = {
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
  return state;
}

/** Where the dictation stands, or the status that the app shows in place of it. */
export const speechStatus = (state: SpeechState): SpeechInputStatus => state.props.status ?? state.step();

/** Asking, recording or transcribing: something is there to cancel. */
export const isSpeechActive = (status: SpeechInputStatus): boolean =>
  status === "requesting" || status === "recording" || status === "transcribing";

/** The dictation stopped short: the visitor can try again. */
export const isSpeechStopped = (status: SpeechInputStatus): boolean =>
  status === "denied" || status === "no-speech" || status === "unavailable" || status === "failed";

/** The level of the running recording; silence between recordings. Call it while drawing. */
export const speechVoice = (state: SpeechState): VoiceSource => {
  /** Reads the level of the app while it only shows a recording (`status`). */
  const shownVoice = (): VoiceSource | undefined =>
    untrack(() => (state.props.status === "recording" ? state.props.voice : undefined));
  return () => (state.run.read ?? shownVoice())?.() ?? SILENCE;
};

/** Goes to a step, and tells the app when it is another one. */
export function goTo(state: SpeechState, step: SpeechInputStatus): void {
  if (untrack(state.step) === step) return;
  state.step.set(step);
  state.props.onStatusChange?.(step);
}
