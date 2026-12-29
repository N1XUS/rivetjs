/** The words of the control. Each one that is missing stays English. */
export interface SpeechInputLabels {
  /** Name of the control and of the microphone button. */
  dictate: string;
  /** Beside the button before the first dictation. */
  hint: string;
  /** The same in hold mode. */
  holdHint: string;
  /** While the browser asks for the microphone. */
  allow: string;
  /** Said when the recording starts. */
  recording: string;
  /** Name of the button that ends the recording. */
  stop: string;
  /** Name of the button that throws the dictation away. */
  cancel: string;
  /** While the text is on its way. */
  transcribing: string;
  /** On the button that shows up after an error. */
  tryAgain: string;
  /** The visitor or the system said no. */
  denied: string;
  /** The recording had no words in it. */
  noSpeech: string;
  /** There is no microphone, or it does not start. */
  unavailable: string;
  /** Your transcriber rejected the recording. */
  failed: string;
  /** Countdown before the recording stops by itself. */
  stopping: (seconds: number) => string;
}

export const DEFAULT_LABELS: SpeechInputLabels = {
  dictate: "Dictate",
  hint: "Press the mic and speak",
  holdHint: "Hold the mic and speak",
  allow: "Allow microphone",
  recording: "Recording",
  stop: "Stop recording",
  cancel: "Cancel dictation",
  transcribing: "Transcribing…",
  tryAgain: "Try again",
  denied: "Microphone access is off",
  noSpeech: "No speech detected",
  unavailable: "Microphone unavailable",
  failed: "Could not transcribe",
  stopping: (seconds) => `Stopping in ${seconds}`,
};
