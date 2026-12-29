import { untrack } from "@rivetjs/reactivity";

import { microphoneStatusOf } from "../voice/index.ts";
import { hasSpeech, startClock } from "./clock.ts";
import { focusPart } from "./focus-part.ts";
import { closeInput, openStream, recordStream, voiceOf } from "./input.ts";
import type { OpenStream } from "./input.ts";
import { goTo, isSpeechActive } from "./state.ts";
import type { SpeechRoot, SpeechState } from "./types.ts";

/** Asks for the microphone and records. Call it from a press; `root` holds the parts focus moves between. */
export async function startSpeech(state: SpeechState, root?: SpeechRoot): Promise<void> {
  const { props, run } = state;
  if (props.isDisabled || isSpeechActive(untrack(state.step))) return;
  const turn = ++run.turn;
  run.take = undefined;
  state.text.set("");
  state.seconds.set(0);
  state.countdown.set(0);
  goTo(state, "requesting");
  try {
    // Nothing to wait for with a stream of the app: it records within the press.
    const opened: OpenStream = props.stream ? { stream: props.stream } : await openStream(props);
    const { stream, close } = opened;
    if (turn !== run.turn) return close?.();
    run.close = close;
    // Unplugged in the middle of a sentence: keep what was said.
    if (stream) recordStream(state, stream, () => void (run.turn === turn && finishSpeech(state, root)));
    startClock(state, !!stream, () => void finishSpeech(state, root));
    goTo(state, "recording");
    props.onStart?.({ stream, voice: voiceOf(state) });
    // A held button keeps the focus.
    if (!run.letGo) focusPart(root, "confirm");
  } catch (error) {
    if (turn !== run.turn) return;
    run.recorder?.cancel();
    closeInput(run);
    goTo(state, microphoneStatusOf(error) === "denied" ? "denied" : "unavailable");
    props.onError?.(error);
    focusPart(root, "trigger");
  }
}

/** Stops the recording and transcribes it. A recording without speech is not sent. */
export async function finishSpeech(state: SpeechState, root?: SpeechRoot): Promise<void> {
  const { props, run } = state;
  if (untrack(state.step) !== "recording") return;
  const turn = ++run.turn;
  state.countdown.set(0);
  if (!hasSpeech(state)) {
    run.recorder?.cancel();
    closeInput(run);
    goTo(state, "no-speech");
    return focusPart(root, "trigger");
  }
  const seconds = (performance.now() - run.startedAt) / 1000;
  const recording = run.recorder?.stop() ?? { audio: new Blob([]), duration: seconds };
  closeInput(run);
  goTo(state, "transcribing");
  try {
    const take = await recording;
    if (turn !== run.turn) return;
    run.take = take;
  } catch (error) {
    if (turn !== run.turn) return;
    goTo(state, "unavailable");
    props.onError?.(error);
    return focusPart(root, "trigger");
  }
  await transcribe(state, root);
}

/** Sends the recording to the transcriber of the app, and shows what comes back. */
async function transcribe(state: SpeechState, root: SpeechRoot): Promise<void> {
  const { props, run } = state;
  const turn = ++run.turn;
  const abort = (run.abort = new AbortController());
  goTo(state, "transcribing");
  try {
    const text = await props.onTranscribe({ ...run.take!, signal: abort.signal });
    if (turn !== run.turn) return;
    run.take = undefined;
    if (!text.trim()) goTo(state, "no-speech");
    else {
      state.text.set(text);
      goTo(state, "ready");
      props.onText?.(text);
    }
  } catch (error) {
    if (turn !== run.turn) return;
    goTo(state, "failed");
    props.onError?.(error);
  }
  focusPart(root, "trigger");
}

/** Throws the recording or the transcription away. After an error it only clears the message. */
export function cancelSpeech(state: SpeechState, root?: SpeechRoot): void {
  const step = untrack(state.step);
  if (step === "idle" || step === "ready") return;
  disposeSpeech(state);
  state.countdown.set(0);
  goTo(state, "idle");
  if (isSpeechActive(step) || step === "failed") state.props.onCancel?.();
  focusPart(root, "trigger");
}

/** Sends the kept audio again after a failed transcription; otherwise records again. */
export function retrySpeech(state: SpeechState, root?: SpeechRoot): void {
  if (state.props.isDisabled) return;
  if (untrack(state.step) === "failed" && state.run.take) void transcribe(state, root);
  else void startSpeech(state, root);
}

/** Stops everything without calling back. Call it when the component goes away. */
export function disposeSpeech({ run }: SpeechState): void {
  run.turn++;
  run.abort?.abort();
  run.recorder?.cancel();
  closeInput(run);
  run.take = undefined;
}
