import type { SpeechInputStatus } from "@rivetjs/cdk/speech-input";

import type { SpeechInputContextValue } from "./context.ts";

/** Label of each step that is a sentence. The other steps speak through other parts. */
const STEP_LABELS = {
  requesting: "allow",
  transcribing: "transcribing",
  denied: "denied",
  "no-speech": "noSpeech",
  unavailable: "unavailable",
  failed: "failed",
} as const;

/** Tells whether a step has a sentence of its own. */
const hasSentence = (status: SpeechInputStatus): status is keyof typeof STEP_LABELS => status in STEP_LABELS;

/** The sentence of a step, `""` for the steps that speak through other parts. */
export const stepText = ({ controls, label }: SpeechInputContextValue): string => {
  const status = controls.status();
  if (status === "ready") return controls.text();
  return hasSentence(status) ? label(STEP_LABELS[status]) : "";
};

/** Creates what a screen reader hears at each step, once. */
export function createAnnouncement(context: SpeechInputContextValue): () => string {
  const { controls, label } = context;
  /** The number the countdown began with. It is said then, not every second. */
  let first = 0;
  return () => {
    const isRecording = controls.status() === "recording";
    const left = isRecording ? controls.countdown() : 0;
    first = left > 0 ? first || left : 0;
    if (!isRecording) return stepText(context);
    return first > 0 ? label("stopping")(first) : label("recording");
  };
}
