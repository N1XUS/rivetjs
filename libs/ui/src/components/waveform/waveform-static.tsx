import type { Scrubber } from "@rivetjs/cdk/audio-player";
import { fitPeaks, formatDuration } from "@rivetjs/cdk/voice";
import { computed, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import type { WaveformLook } from "./props.ts";
import { SLOTS, WaveformContext } from "./waveform-context.ts";

/** Keys that the slider handles. The page holds them while its code loads. */
const SLIDER_KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End";
/** The same in a player, where Space, K and M do something too. */
const PLAYER_KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End Space k K m M";

/** The numbers of bars that waveform.css has steps for: in a narrow box it hides some, evenly. */
const DENSITIES = [24, 32, 48, 64];

/** Picks the steps for this many bars. Up to 24 fit everywhere, so none of them goes. */
const densityOf = (count: number): number => DENSITIES.find((most) => count <= most) ?? 96;

/** Height of a bar while the file is read. */
const FLAT = 0;
/** Height of a bar when there are no peaks. */
const LOW = 0.3;

/** The bars of a recording, from its peaks. */
export const WaveformStaticBars = (props: ElementProps<"div">): JSX.Element => {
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
        <span
          class="waveform__bar"
          style={{
            "--i": String(i),
            "--bar": String(heights()?.[i] ?? (context.reading?.() === "true" ? FLAT : LOW)),
          }}
        />
      ))}
    </div>
  );
};

/** The line at the current position. Optional: the lit bars show it already. */
export const WaveformPlayhead = (props: ElementProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      {...rest}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.playhead, local.class)}
      data-slot="waveform-playhead"
    />
  );
};

/** Says the time in words: both times, or only the first while the length is unknown. */
const positionText = (time: number, duration: number): string =>
  duration ? `${formatDuration(time)} of ${formatDuration(duration)}` : formatDuration(time);

/** Props of the slider under the bars. `Waveform` and `AudioPlayer.Waveform` fill them in, each from its own position. */
interface WaveformTrackProps extends Omit<PartProps<"div">, "color">, WaveformLook {
  /** Pointer and keys, which move the position. */
  scrubber: Scrubber;
  /** The current time in seconds. */
  time: () => number;
  /** Length of the recording in seconds, 0 while it is unknown. */
  duration: () => number;
  /** How much is played, 0 to 1. Without it the track takes `--audio-progress`, which a player writes each frame. */
  progress?: () => number;
  /** Tells whether the position cannot be changed. */
  disabled: () => boolean;
  /** How many bars there are, for the CSS. */
  barCount: number;
  /** What the slider says about the position. @default "0:42 of 2:18" */
  valueText?: (time: number, duration: number) => string;
  /** What the bubble says, `null` for none. @default the time under the pointer */
  tip?: null | ((time: () => number) => Content);
  /** Tells that Space, K and M do something here. */
  hasPlayerKeys?: boolean;
}

/**
 * The bars with a slider. It is a native range input under them, so that assistive technology on touch screens can move it too.
 */
export const WaveformTrack = (props: WaveformTrackProps): JSX.Element => {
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
    "tip",
    "hasPlayerKeys",
    "class",
    "children",
    "style",
    "aria-label",
  ]);
  const { scrubber, time, duration, progress, disabled } = local;
  /** Says the position to screen readers. */
  const spoken = () => (local.valueText ?? positionText)(time(), duration());
  /** The time under the pointer, or the position when no pointer is there. */
  const pointed = () => scrubber.hovered() ?? time();
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class, {
        size: local.size,
        color: local.color,
        spacing: local.spacing,
      })}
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
        data-rk={local.hasPlayerKeys ? PLAYER_KEYS : SLIDER_KEYS}
        data-slot="waveform-input"
        disabled={disabled()}
        min={0}
        max={duration() || 1}
        step="any"
        value={time()}
        onKeyDown={(event) => scrubber.onKeyDown(event)}
        onInput={(event) => scrubber.onInput(event)}
      />
      <span
        aria-hidden="true"
        class={SLOTS.tip()}
        data-slot="waveform-tip"
        hidden={local.tip === null ? true : undefined}
      >
        {local.tip ? renderChildren(local.tip, pointed) : formatDuration(pointed())}
      </span>
    </div>
  );
};
