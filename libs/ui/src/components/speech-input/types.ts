import type { SpeechInputStatus } from "@rivetjs/cdk/speech-input";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { SpeechInputVariants } from "../../../styles/src/components/speech-input/index.ts";

/** Whether the control stands alone, or is a button in the toolbar of a message field. */
export type SpeechInputVariant = NonNullable<SpeechInputVariants["variant"]>;

/** What the control knows and can do. A function child gets the same. */
export interface SpeechInputControls {
  /** Where the dictation stands right now. */
  status: () => SpeechInputStatus;
  /** Whole seconds of the running recording. */
  seconds: () => number;
  /** Seconds until the recording stops by itself, 0 when it does not. */
  countdown: () => number;
  /** The text of the last dictation, empty before it. */
  text: () => string;
  /** Asks for the microphone and records. Call it in the event of a press, or the browser may refuse. */
  start: () => void;
  /** Ends the recording and transcribes it. */
  finish: () => void;
  /** Throws the dictation away. After an error it clears the message. */
  cancel: () => void;
  /** Sends the kept audio again after a failed transcription, otherwise records again. */
  retry: () => void;
}

/** What the function child of a part gets beside the controls. */
interface SlotDrawing {
  /** Draws what we would, to put something beside it. */
  defaultChildren: () => Content;
}

/** Content of yours, or a function of the state. `defaultChildren()` is our drawing. */
export type SpeechInputSlot = Content | ((speech: SpeechInputControls & SlotDrawing) => Content);
