// A recorded Waveform: bars from peaks, and the track that seeks. Pointer and keys: `createScrubber` of
// `@rivetjs/cdk/audio-player`. The slider is a native range input under the bars, so assistive technology on touch screens
// can move it too. `WaveformTrack` is shared with `AudioPlayer.Waveform`, whose position the player writes every frame.
import { formatDuration, fitPeaks } from "@rivetjs/cdk/voice";
import type { Scrubber } from "@rivetjs/cdk/audio-player";
import { computed, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SLOTS, WaveformContext, type WaveformSpacing } from "./waveform-context.ts";

/** Keys the slider handles (held while its code loads). */
const KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End Space k K m M";
const SLIDER_KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End";

/** Bars by width are set in waveform.css for these counts. Up to 24 bars fit everywhere, so none of them goes. */
const densityOf = (count: number): number => (count <= 24 ? 24 : count <= 32 ? 32 : count <= 48 ? 48 : count <= 64 ? 64 : 96);

type BarsProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & { class?: string };

const WaveformStaticBars = (props: BarsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(WaveformContext);
  const count = context.barCount;
  const heights = computed(() => fitPeaks(context.peaks?.(), count));
  return (
    <div
      {...rest}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.bars, local.class)}
      data-density={`${densityOf(count)}${context.spacing === "tight" ? "-tight" : ""}`}
      data-reading={context.reading?.()}
      data-slot="waveform-bars"
    >
      {Array.from({ length: count }, (_, i) => (
        <span class="waveform__bar" style={{ "--i": String(i), "--bar": String(heights()?.[i] ?? (context.reading?.() === "true" ? 0 : 0.3)) }} />
      ))}
    </div>
  );
};

/** The line at the current position. Optional: the lit bars show it already. */
const WaveformPlayhead = (props: BarsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <div {...rest} aria-hidden="true" class={composeSlotClassName(SLOTS.playhead, local.class)} data-slot="waveform-playhead" />;
};

const positionText = (time: number, duration: number): string => (duration ? `${formatDuration(time)} of ${formatDuration(duration)}` : formatDuration(time));

interface WaveformTrackProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  scrubber: Scrubber;
  /** Seconds, tracked. */
  time: () => number;
  duration: () => number;
  /** 0–1. Without it the track takes `--audio-progress`. */
  progress?: () => number;
  disabled: () => boolean;
  barCount: number;
  size?: "sm" | "md" | "lg";
  spacing?: WaveformSpacing;
  color?: "accent" | "default" | "current";
  /** What the slider says about the position. @default "0:42 of 2:18" */
  valueText?: (time: number, duration: number) => string;
  /** Space, K and M do something here. */
  hasPlayerKeys?: boolean;
  class?: string;
  children?: Content;
}

const WaveformTrack = (props: WaveformTrackProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "scrubber",
    "time",
    "duration",
    "progress",
    "disabled",
    "barCount",
    "size",
    "spacing",
    "color",
    "valueText",
    "hasPlayerKeys",
    "class",
    "children",
    "style",
    "aria-label",
  ]);
  const { scrubber, time, duration, progress, disabled } = local;
  const spoken = () => (local.valueText ?? positionText)(time(), duration());
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class, { size: local.size, color: local.color, spacing: local.spacing })}
      data-audio-progress={progress ? undefined : ""}
      data-disabled={disabled() ? "true" : undefined}
      data-slot="waveform"
      data-variant="static"
      style={{
        "--waveform-bars": String(local.barCount),
        ...(progress ? { "--waveform-progress": progress().toFixed(4) } : {}),
        ...((local.style as object | undefined) ?? {}),
      }}
      onPointerDown={(event) => scrubber.onPointerDown(event)}
      onPointerMove={(event) => scrubber.onPointerMove(event)}
      onPointerUp={(event) => scrubber.onPointerUp(event)}
      onPointerCancel={(event) => scrubber.onPointerCancel(event)}
      onPointerLeave={(event) => scrubber.onPointerLeave(event)}
      onMouseDown={(event) => scrubber.onMouseDown(event)}
    >
      {local.children}
      <input
        type="range"
        class={SLOTS.input()}
        aria-label={local["aria-label"] ?? "Playback position"}
        aria-valuetext={spoken()}
        data-rk={local.hasPlayerKeys ? KEYS : SLIDER_KEYS}
        data-slot="waveform-input"
        disabled={disabled()}
        min={0}
        max={duration() || 1}
        step="any"
        value={time()}
        onKeyDown={(event) => scrubber.onKeyDown(event)}
        onInput={(event) => scrubber.onInput(event)}
      />
      <span aria-hidden="true" class={SLOTS.tip()} data-slot="waveform-tip">
        {formatDuration(scrubber.hovered() ?? time())}
      </span>
    </div>
  );
};

export { WaveformPlayhead, WaveformStaticBars, WaveformTrack };
