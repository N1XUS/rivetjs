// Waveform: audio as bars. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - `variant="static"` (default): a recording. The server renders the bars from `peaks`; hovering shows the time, pressing,
//   dragging and the keyboard seek (waveform-static.tsx). No script before the first use. With `src` and no `peaks` the bars
//   are flat until the waveform is on screen and has read the file.
// - `variant="live"`: a voice now. Named image; bars follow `voice` or `stream` while on screen (waveform-live.tsx).
// - The bar count is fixed on the server. Bars that do not fit are hidden by CSS, evenly for a recording and oldest first
//   for a live voice.
import { createScrubber } from "@rivetjs/cdk/audio-player";
import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { createAudioShape } from "@rivetjs/cdk/voice";
import type { VoiceSource } from "@rivetjs/cdk/voice";
import { untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { barCountOf, readingOf, SLOTS, WaveformContext, type WaveformContextValue, type WaveformSpacing, type WaveformState } from "./waveform-context.ts";
import { WaveformLiveBars } from "./waveform-live.tsx";
import { WaveformPlayhead, WaveformStaticBars, WaveformTrack } from "./waveform-static.tsx";

const LABELS: Record<WaveformState, string> = {
  idle: "No sound",
  listening: "Listening",
  processing: "Processing",
  muted: "Muted",
  playing: "Playing",
};

/* -------------------------------------------------------------------------------------------------
 * Waveform Root
 * -----------------------------------------------------------------------------------------------*/
interface WaveformRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "onChange"> {
  /**
   * `"static"`: a recording with a position. `"live"`: a voice now. Read once.
   *
   * @default "static"
   */
  variant?: "live" | "static";
  /** Height: `"sm"` 24 px, `"md"` 32 px, `"lg"` 40 px. @default "md" */
  size?: "sm" | "md" | "lg";
  /** Colour of the lit bars. `"current"` takes the text colour around it. @default "accent" */
  color?: "accent" | "default" | "current";
  /**
   * Number of bars. Static: at most 96. Live: up to 8 bars show the tone now, more show the last seconds. Read once.
   *
   * @default 64 (static), 40 (live); 96 and 72 with `spacing="tight"`
   */
  barCount?: number;
  /** Space between the bars. `"tight"`: thin bars close together, and more of them. Read once. @default "default" */
  spacing?: WaveformSpacing;
  /** Live: what the bars show. A change blends into the next state. @default "idle" */
  state?: WaveformState;
  /** Live: level to follow, from `@rivetjs/cdk/voice`. Without `voice` and `stream` the bars move on their own. */
  voice?: VoiceSource;
  /** Live: a microphone or call stream to follow. It is read, never stopped. */
  stream?: MediaStream;
  /** Static: loudness of the recording in equal parts, 0–1 (`getAudioPeaks`). Any number of them. Wins over `src`. */
  peaks?: readonly number[];
  /**
   * Static: the recording itself, as an address or a file. Without `peaks` the browser reads the bars and the length from it once
   * the waveform is on screen. Files over 20 MB are left alone.
   */
  src?: string | Blob;
  /** Static: length of the recording in seconds. Without it the length comes from `src`. */
  duration?: number;
  /** Static: current time in seconds (controlled). */
  value?: number | Signal<number> | (() => number);
  /** Static: time in seconds at the start. @default 0 */
  defaultValue?: number;
  /** Static: the time changed, also while dragging. */
  onChange?: (time: number) => void;
  /** Static: the time was chosen: pointer released, key pressed. */
  onChangeEnd?: (time: number) => void;
  /** Static: what the slider says about the position, for your language. @default "0:42 of 2:18" */
  valueText?: (time: number, duration: number) => string;
  /** Static: the position cannot be changed. @default false */
  isDisabled?: boolean;
  class?: string;
  children?: Content;
}

const LIVE_KEYS = ["variant", "size", "color", "barCount", "spacing", "state", "voice", "stream", "class", "children", "aria-label"] as const;
const STATIC_KEYS = [
  "variant",
  "size",
  "color",
  "barCount",
  "spacing",
  "peaks",
  "src",
  "duration",
  "value",
  "defaultValue",
  "onChange",
  "onChangeEnd",
  "valueText",
  "isDisabled",
  "class",
  "children",
  "aria-label",
] as const;

const WaveformLive = (props: WaveformRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, LIVE_KEYS);
  const state = (): WaveformState => local.state ?? "idle";
  const context: WaveformContextValue = {
    isLive: true,
    barCount: barCountOf(local.barCount, local.spacing, true),
    spacing: local.spacing,
    state,
    voice: () => local.voice,
    stream: () => local.stream,
  };
  const body = () => (
    <div
      {...(rest as JSX.IntrinsicElements["div"])}
      role="img"
      aria-label={local["aria-label"] ?? LABELS[state()]}
      class={composeSlotClassName(SLOTS.base, local.class, { size: local.size, color: local.color, spacing: local.spacing })}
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

const WaveformStatic = (props: WaveformRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, STATIC_KEYS);
  const value = controllable<number>(accessorIfLive(local, "value") as number | (() => number) | undefined, local.defaultValue ?? 0, (time) =>
    local.onChange?.(time),
  );
  const audio = createAudioShape({ source: () => (local.peaks ? undefined : local.src) });
  // A waveform that never had a file starts nothing.
  if ("src" in props) clientEffect(audio.load, { when: "visible" });
  const duration = () => local.duration ?? audio.shape()?.duration ?? 0;
  const disabled = () => local.isDisabled === true;
  let before: number | undefined;
  const scrubber = createScrubber({
    position: () => controlledValue(value),
    duration,
    isDisabled: disabled,
    onScrub: (time) => {
      before ??= untrack(value.value);
      setControlledValue(value, time);
    },
    onCommit: (time) => {
      before = undefined;
      setControlledValue(value, time);
      local.onChangeEnd?.(time);
    },
    onCancel: () => {
      if (before !== undefined) setControlledValue(value, before);
      before = undefined;
    },
  });
  const barCount = barCountOf(local.barCount, local.spacing);
  const body = () => (
    <WaveformTrack
      {...(rest as JSX.IntrinsicElements["div"])}
      scrubber={scrubber}
      time={value.value}
      duration={duration}
      progress={() => (duration() ? Math.min(1, value.value() / duration()) : 0)}
      disabled={disabled}
      barCount={barCount}
      size={local.size}
      spacing={local.spacing}
      color={local.color}
      valueText={local.valueText}
      class={local.class}
      aria-label={local["aria-label"]}
    >
      {local.children ?? <WaveformStaticBars />}
    </WaveformTrack>
  );
  return (
    <Provider
      token={WaveformContext}
      value={{
        isLive: false,
        barCount,
        spacing: local.spacing,
        peaks: () => local.peaks ?? audio.shape()?.peaks,
        reading: () => readingOf(audio, !local.peaks && !!local.src),
      }}
    >
      {body()}
    </Provider>
  );
};

const WaveformRoot = (props: WaveformRootProps): JSX.Element => (props.variant === "live" ? <WaveformLive {...props} /> : <WaveformStatic {...props} />);

/* -------------------------------------------------------------------------------------------------
 * Waveform Bars
 * -----------------------------------------------------------------------------------------------*/
type WaveformBarsProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & { class?: string };

const WaveformBars = (props: WaveformBarsProps): JSX.Element => {
  const context = useContext(WaveformContext);
  return context.isLive ? <WaveformLiveBars {...props} /> : <WaveformStaticBars {...props} />;
};

export { WaveformBars, WaveformPlayhead, WaveformRoot };
export type { WaveformBarsProps, WaveformBarsProps as WaveformPlayheadProps, WaveformRootProps, WaveformSpacing, WaveformState };
