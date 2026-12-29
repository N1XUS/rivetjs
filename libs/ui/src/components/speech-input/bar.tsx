import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import {
  SpeechInputCancelButton,
  SpeechInputConfirmButton,
  SpeechInputRetryButton,
  SpeechInputTrigger,
} from "./buttons.tsx";
import { slotsFor, useSpeech } from "./context.ts";
import { SpeechInputLabel, SpeechInputTimer } from "./texts.tsx";
import { SpeechInputWaveform } from "./waveform.tsx";

/** Props of the row of parts, which takes every attribute of a `div`. */
export interface SpeechInputBarProps extends PartProps<"div"> {
  /**
   * `"fixed"`: every part has its place, whatever order it is written in, and parts trade places with a fade. `"free"`: one row in the
   * order of the markup, with elements of yours between the parts; a part that is not needed takes no room.
   *
   * @default "fixed"
   */
  layout?: "fixed" | "free";
}

/** The row of buttons, texts and bars. All of them are in it, and show themselves when they are needed. */
export const SpeechInputBar = (props: SpeechInputBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "layout"]);
  const { variant } = useSpeech("SpeechInput.Bar");
  return (
    <div
      {...rest}
      class={composeSlotClassName(slotsFor(variant).bar, local.class)}
      data-layout={local.layout === "free" ? "free" : undefined}
      data-slot="speech-input-bar"
    >
      {local.children ?? (
        <>
          <SpeechInputTrigger />
          <SpeechInputCancelButton />
          <SpeechInputLabel />
          <SpeechInputWaveform />
          <SpeechInputTimer />
          <SpeechInputRetryButton />
          <SpeechInputConfirmButton />
        </>
      )}
    </div>
  );
};
