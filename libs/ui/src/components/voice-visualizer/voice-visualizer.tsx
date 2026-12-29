import { drawVoiceBars, followStream, stopVoiceBars, voiceBarAt } from "@rivetjs/cdk/voice";
import type { VoiceInput, VoiceSource } from "@rivetjs/cdk/voice";
import { createContext, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { voiceVisualizerVariants } from "../../../styles/src/components/voice-visualizer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = voiceVisualizerVariants();

/** What a voice app does now, each with a movement of its own. */
type VoiceVisualizerState = "idle" | "connecting" | "listening" | "thinking" | "speaking";

const LABELS: Record<VoiceVisualizerState, string> = {
  idle: "Idle",
  connecting: "Connecting",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
};

/** What the root shares with the bars, so that they can stand anywhere inside. */
interface VoiceVisualizerContextValue {
  /** How many bars there are, from 1 to 8. */
  barCount: number;
  /** What the bars show now. */
  state: () => VoiceVisualizerState;
  /** The level that the bars follow, if the app gave one. */
  voice: () => VoiceSource | undefined;
  /** The microphone or call that the bars follow when there is no `voice`. */
  stream: () => MediaStream | undefined;
}

const VoiceVisualizerContext = createContext<VoiceVisualizerContextValue>({
  barCount: 5,
  state: () => "idle",
  voice: () => undefined,
  stream: () => undefined,
});

/** Props of the bars and the text that says the state. */
interface VoiceVisualizerRootProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** What the voice app does now, shown by the bars. A change blends into the next state. @default "idle" */
  state?: VoiceVisualizerState;
  /** How large it is: `"sm"` 20 × 16 px, `"md"` 40 × 32 px, `"lg"` 96 × 64 px. @default "md" */
  size?: "sm" | "md" | "lg";
  /** The colour of the bars. `"current"` takes the text colour around it. @default "default" */
  color?: "accent" | "default" | "current";
  /** How many bars there are, up to 8. Read once. @default 5 */
  barCount?: number;
  /** The space between the bars, smaller with `"tight"` at every size. @default "default" */
  spacing?: "default" | "tight";
  /**
   * The level to follow while listening or speaking, from `@rivetjs/cdk/voice`. Without `voice` and `stream`
   * the bars move on their own.
   */
  voice?: VoiceSource;
  /** A microphone or call stream to follow. It is read, never stopped. */
  stream?: MediaStream;
  /** Dims the bars and keeps them still, whatever `state` says. @default false */
  isDisabled?: boolean;
  /** The names of the states in your language, all of them or some, in place of our English ones. */
  labels?: Partial<Record<VoiceVisualizerState, string>>;
  /**
   * What screen readers hear when the state changes. An empty string says nothing: use it when the page says the state in
   * text already, or shows many visualizers at once.
   *
   * @default the name of the state from `labels`, e.g. "Listening"
   */
  statusLabel?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** `VoiceVisualizer.Bars` with content of yours around it. @default VoiceVisualizer.Bars */
  children?: Content;
}

/** A few bars that show what a voice app does now, and a text that says it to screen readers. */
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
    "labels",
    "statusLabel",
    "class",
    "children",
  ]);
  /** What the bars show: nothing goes on while it is disabled. */
  const state = (): VoiceVisualizerState => (local.isDisabled ? "idle" : (local.state ?? "idle"));
  const context: VoiceVisualizerContextValue = {
    barCount: Math.min(8, Math.max(1, Math.round(local.barCount ?? 5))),
    state,
    voice: () => local.voice,
    stream: () => local.stream,
  };
  /** What screen readers hear about the state, in the words of the app or ours. */
  const label = () => local.statusLabel ?? local.labels?.[state()] ?? LABELS[state()];
  /** The markup, in a function because the bars in it read the context. */
  const body = () => (
    <span
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class, {
        size: local.size,
        color: local.color,
        spacing: local.spacing,
      })}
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

/** Props of the row of bars: the attributes of a `span` and a class. */
type VoiceVisualizerBarsProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The bars, which move while they are on the screen. They are hidden from screen readers. */
const VoiceVisualizerBars = (props: VoiceVisualizerBarsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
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
  /** How high and how light a bar stands in the first picture, before the script moves it. */
  const at = (index: number) => {
    const { height, light } = voiceBarAt(first, index, count);
    return { "--bar": String(height), "--bar-light": String(light) };
  };
  return (
    <span
      {...rest}
      ref={(element) => {
        bindRef(element, bars as never);
        bindRef(element, local.ref as never);
      }}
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
