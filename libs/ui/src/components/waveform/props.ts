import type { VoiceSource } from "@rivetjs/cdk/voice";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { Given } from "../../utils/given.ts";
import type { PartProps } from "../../utils/part-props.ts";
import type { WaveformSpacing, WaveformState } from "./waveform-context.ts";

/** How a waveform looks, whether it shows a recording or a voice. */
export interface WaveformLook {
  /** Height: `"sm"` 24 px, `"md"` 32 px, `"lg"` 40 px. @default "md" */
  size?: "sm" | "md" | "lg";
  /** Color of the lit bars. `"current"` takes the text color around it. @default "accent" */
  color?: "accent" | "default" | "current";
  /** Space between the bars. `"tight"`: thin bars close together, and more of them. Read once. @default "default" */
  spacing?: WaveformSpacing;
}

/** What an app passes to `Waveform`. Some props belong to a recording (static) and some to a voice (live). */
export interface WaveformRootProps extends Omit<PartProps<"div">, "color" | "onChange">, WaveformLook {
  /**
   * `"static"`: a recording with a position. `"live"`: a voice now. Read once.
   *
   * @default "static"
   */
  variant?: "live" | "static";
  /**
   * Number of bars. Static: at most 96. Live: up to 8 bars show the tone now, more show the last seconds. Read once.
   *
   * @default 64 (static), 40 (live); 96 and 72 with `spacing="tight"`
   */
  barCount?: number;
  /** Live: what the bars show. A change blends into the next state. @default "idle" */
  state?: WaveformState;
  /** Live: level to follow, from `@rivetjs/cdk/voice`. Without `voice` and `stream` the bars move on their own. */
  voice?: VoiceSource;
  /** Live: a microphone or call stream to follow. It is read, never stopped. */
  stream?: MediaStream;
  /** Static: loudness of the recording in equal parts, 0 to 1 (`getAudioPeaks`). Any number of them. Wins over `src`. */
  peaks?: readonly number[];
  /**
   * Static: the recording itself, as an address or a file. Without `peaks` the browser reads the bars and the length from it once
   * the waveform is on screen. Files over 20 MB are left alone.
   */
  src?: string | Blob;
  /** Static: length of the recording in seconds. Without it the length comes from `src`. */
  duration?: number;
  /** Static: current time in seconds (controlled). */
  value?: Given<number>;
  /** Static: time in seconds at the start. @default 0 */
  defaultValue?: number;
  /** Static: the time changed, also while dragging. */
  onChange?: (time: number) => void;
  /** Static: the time was chosen: pointer released, key pressed. */
  onChangeEnd?: (time: number) => void;
  /** Static: what the slider says about the position, for your language. @default "0:42 of 2:18" */
  valueText?: (time: number, duration: number) => string;
  /**
   * Static: what the bubble over the pointer says. `time` is an accessor: seconds under the pointer, or the position when the keyboard
   * moves it. `null`: no bubble. @default the time, "1:09"
   */
  tip?: null | ((time: () => number) => Content);
  /** Static: the position cannot be changed. @default false */
  isDisabled?: boolean;
  /** `Waveform.Bars` and `Waveform.Playhead`, or anything of yours. @default Waveform.Bars */
  children?: Content;
}
