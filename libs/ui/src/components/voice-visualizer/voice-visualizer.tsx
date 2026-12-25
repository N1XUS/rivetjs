// VoiceVisualizer: a few bars that show what a voice app does now. Spec:
// docs/design/specs/2026-12-23-voice-components-design.md.
// - The server renders the bars of the state at rest; `drawVoiceBars` of `@rivetjs/cdk/voice` moves them while they are on
//   screen. An idle visualizer needs no script: a change of `state` starts it.
// - The state is said once, politely, as text for screen readers; the bars are decoration.
import { drawVoiceBars, followStream, stopVoiceBars, voiceBarAt } from "@rivetjs/cdk/voice";
import type { VoiceInput, VoiceSource } from "@rivetjs/cdk/voice";
import { createContext, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { voiceVisualizerVariants } from "../../../styles/src/components/voice-visualizer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = voiceVisualizerVariants();

type VoiceVisualizerState = "idle" | "connecting" | "listening" | "thinking" | "speaking";

const LABELS: Record<VoiceVisualizerState, string> = {
  idle: "Idle",
  connecting: "Connecting",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
};

interface VoiceVisualizerContextValue {
  barCount: number;
  state: () => VoiceVisualizerState;
  voice: () => VoiceSource | undefined;
  stream: () => MediaStream | undefined;
}

const VoiceVisualizerContext = createContext<VoiceVisualizerContextValue>({
  barCount: 5,
  state: () => "idle",
  voice: () => undefined,
  stream: () => undefined,
});

/* -------------------------------------------------------------------------------------------------
 * VoiceVisualizer Root
 * -----------------------------------------------------------------------------------------------*/
interface VoiceVisualizerRootProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** What the bars show. A change blends into the next state. @default "idle" */
  state?: VoiceVisualizerState;
  /** `"sm"` 20 × 16 px, `"md"` 40 × 32 px, `"lg"` 96 × 64 px. @default "md" */
  size?: "sm" | "md" | "lg";
  /** `"current"` takes the text colour around it. @default "default" */
  color?: "accent" | "default" | "current";
  /** Number of bars, up to 8. Read once. @default 5 */
  barCount?: number;
  /** Space between the bars. @default "default" */
  spacing?: "default" | "tight";
  /** Level to follow while listening or speaking, from `@rivetjs/cdk/voice`. Without `voice` and `stream` the bars move on their own. */
  voice?: VoiceSource;
  /** A microphone or call stream to follow. It is read, never stopped. */
  stream?: MediaStream;
  /** Dimmed and still. @default false */
  isDisabled?: boolean;
  /**
   * What screen readers hear when the state changes. An empty string says nothing: use it when the page says the state in
   * text already, or shows many visualizers at once.
   *
   * @default the name of the state, e.g. "Listening"
   */
  statusLabel?: string;
  class?: string;
  children?: Content;
}

const VoiceVisualizerRoot = (props: VoiceVisualizerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "state",
    "size",
    "color",
    "barCount",
    "spacing",
    "voice",
    "stream",
    "isDisabled",
    "statusLabel",
    "class",
    "children",
  ]);
  const state = (): VoiceVisualizerState => (local.isDisabled ? "idle" : (local.state ?? "idle"));
  const context: VoiceVisualizerContextValue = {
    barCount: Math.min(8, Math.max(1, Math.round(local.barCount ?? 5))),
    state,
    voice: () => local.voice,
    stream: () => local.stream,
  };
  const label = () => local.statusLabel ?? LABELS[state()];
  const body = () => (
    <span
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class, { size: local.size, color: local.color, spacing: local.spacing })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-slot="voice-visualizer"
      data-state={state()}
    >
      {local.children ?? <VoiceVisualizerBars />}
      <span role="status" class={SLOTS.status()} data-slot="voice-visualizer-status">
        {label()}
      </span>
    </span>
  );
  return (
    <Provider token={VoiceVisualizerContext} value={context}>
      {body()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * VoiceVisualizer Bars
 * -----------------------------------------------------------------------------------------------*/
type VoiceVisualizerBarsProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & { class?: string };

const VoiceVisualizerBars = (props: VoiceVisualizerBarsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(VoiceVisualizerContext);
  const count = context.barCount;
  const bars = createRef<HTMLSpanElement>();
  let input: VoiceInput | undefined;
  let followed: MediaStream | undefined;
  clientEffect(
    () => {
      const element = bars();
      if (!element) return;
      const stream = context.stream();
      if (stream !== followed) {
        input?.stop();
        followed = stream;
        input = stream && followStream(stream);
      }
      drawVoiceBars(element, { state: context.state(), voice: context.voice() ?? input?.read });
    },
    { when: untrack(context.state) === "idle" ? "interaction" : "visible" },
  );
  onCleanup(() => {
    input?.stop();
    const element = bars();
    if (element) stopVoiceBars(element);
  });
  const first = untrack(context.state);
  const at = (index: number) => {
    const { height, light } = voiceBarAt(first, index, count);
    return { "--bar": String(height), "--bar-light": String(light) };
  };
  return (
    <span
      {...rest}
      ref={bars}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.bars, local.class)}
      data-slot="voice-visualizer-bars"
      data-state={context.state()}
    >
      {Array.from({ length: count }, (_, i) => (
        <span class="voice-visualizer__bar" style={at(i)} />
      ))}
    </span>
  );
};

export { VoiceVisualizerBars, VoiceVisualizerRoot };
export type { VoiceVisualizerBarsProps, VoiceVisualizerRootProps, VoiceVisualizerState };
