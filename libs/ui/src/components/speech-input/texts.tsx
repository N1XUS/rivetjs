import { formatDuration } from "@rivetjs/cdk/voice";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { slotContent } from "../../utils/slot-content.ts";
import { hiddenUnless, isHold, slotsFor, useSpeech } from "./context.ts";
import { stepText } from "./step-text.ts";
import type { SpeechInputSlot } from "./types.ts";

/** Props of the texts, which take every attribute of a `span`. */
export interface SpeechInputTextProps extends ElementProps<"span"> {
  /** Words or markup of yours, or a function of the state. What a screen reader hears stays with `labels`. */
  children?: SpeechInputSlot;
}

/** The hint, the sentence of a step, or the last text. */
export const SpeechInputLabel = (props: SpeechInputTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("SpeechInput.Label");
  const { controls, label, variant } = context;
  /** Writes the sentence of the step, or the hint when there is none. */
  const text = (): string => stepText(context) || label(isHold(context) ? "holdHint" : "hint");
  /** The composer has its own placeholder: there the label only speaks while something happens. */
  const isShown = (): boolean => {
    const status = controls.status();
    if (status === "recording") return false;
    return variant === "capsule" || (status !== "idle" && status !== "ready");
  };
  return (
    <span
      {...rest}
      class={composeSlotClassName(slotsFor(variant).label, local.class)}
      data-hidden={hiddenUnless(isShown())}
      data-hint={controls.status() === "idle" ? "true" : undefined}
      data-slot="speech-input-label"
    >
      {local.children === undefined
        ? text()
        : slotContent(context.controls, local.children, () => <>{text()}</>)}
    </span>
  );
};

/** The clock of the recording, and the countdown before it stops by itself. */
export const SpeechInputTimer = (props: SpeechInputTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("SpeechInput.Timer");
  const { controls, label, variant } = context;
  /** Tells whether the recording stops by itself in a moment. */
  const isStopping = (): boolean => controls.countdown() > 0;
  /** Writes the time, or the seconds that are left. */
  const text = (): string =>
    isStopping() ? label("stopping")(controls.countdown()) : formatDuration(controls.seconds());
  return (
    <span
      role="timer"
      {...rest}
      class={composeSlotClassName(slotsFor(variant).timer, local.class)}
      data-hidden={hiddenUnless(controls.status() === "recording")}
      data-slot="speech-input-timer"
      data-stopping={isStopping() ? "true" : undefined}
    >
      {local.children === undefined
        ? text()
        : slotContent(context.controls, local.children, () => <>{text()}</>)}
    </span>
  );
};
