import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { WaveformRootProps } from "./props.ts";
import { barCountOf, SLOTS, WaveformContext } from "./waveform-context.ts";
import type { WaveformContextValue, WaveformState } from "./waveform-context.ts";
import { WaveformLiveBars } from "./waveform-live.tsx";

const LABELS: Record<WaveformState, string> = {
  idle: "No sound",
  listening: "Listening",
  processing: "Processing",
  muted: "Muted",
  playing: "Playing",
};

/** A voice now: an image with a name, whose bars follow the voice. */
export const WaveformLive = (props: WaveformRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "variant",
    "size",
    "color",
    "barCount",
    "spacing",
    "state",
    "voice",
    "stream",
    "class",
    "children",
    "aria-label",
  ]);
  /** Reads the state, which is quiet when nobody says. */
  const state = (): WaveformState => local.state ?? "idle";
  const context: WaveformContextValue = {
    isLive: true,
    barCount: barCountOf(local.barCount, local.spacing, true),
    spacing: local.spacing,
    state,
    voice: () => local.voice,
    stream: () => local.stream,
  };
  /** Draws the image. Called inside the provider, where the bars can read the context. */
  const body = () => (
    <div
      {...(rest as JSX.IntrinsicElements["div"])}
      role="img"
      aria-label={local["aria-label"] ?? LABELS[state()]}
      class={composeSlotClassName(SLOTS.base, local.class, {
        size: local.size,
        color: local.color,
        spacing: local.spacing,
      })}
      data-slot="waveform"
      data-state={state()}
      data-variant="live"
    >
      {local.children ?? <WaveformLiveBars />}
    </div>
  );
  return (
    <Provider token={WaveformContext} value={context}>
      {body()}
    </Provider>
  );
};
