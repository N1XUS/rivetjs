import { createScrubber } from "@rivetjs/cdk/audio-player";
import type { Scrubber } from "@rivetjs/cdk/audio-player";
import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { untrack } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";
import type { WaveformRootProps } from "./props.ts";

/** What the position needs to know about the recording. */
interface PositionOptions {
  /** Length of the recording in seconds, 0 while it is unknown. */
  duration: () => number;
  /** Tells whether the position cannot be changed. */
  isDisabled: () => boolean;
}

/** The position in the recording and what moves it. */
interface WaveformPosition {
  /** The current time in seconds. */
  time: () => number;
  /** Pointer and keys, which move the time. */
  scrubber: Scrubber;
}

/** Creates the position. A drag that is cancelled puts the time back to where it was before. */
export function createPosition(props: WaveformRootProps, options: PositionOptions): WaveformPosition {
  const given = accessorIfLive(props, "value") as number | (() => number) | undefined;
  const value = controllable<number>(given, props.defaultValue ?? 0, (time) => props.onChange?.(time));
  let before: number | undefined;
  const scrubber = createScrubber({
    position: () => controlledValue(value),
    duration: options.duration,
    isDisabled: options.isDisabled,
    onScrub(time) {
      before ??= untrack(value.value);
      setControlledValue(value, time);
    },
    onCommit(time) {
      before = undefined;
      setControlledValue(value, time);
      props.onChangeEnd?.(time);
    },
    onCancel() {
      if (before !== undefined) setControlledValue(value, before);
      before = undefined;
    },
  });
  return { time: value.value, scrubber };
}
