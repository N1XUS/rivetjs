import {
  drawMicMeter,
  hasMicLevel,
  isMicMuted,
  micStatus,
  micVoice,
  wakeMicMeter,
} from "@rivetjs/cdk/mic-selector";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { TriangleAlert } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { slotsFor, useMic } from "./context.ts";

/** Props of the level, which takes every attribute of a `div`. */
export type MicSelectorLevelMeterProps = ElementProps<"div">;

/** One entry for each of the 16 parts that light up. */
const SEGMENTS = Array.from({ length: 16 }, (_, i) => i);

/** How loud the microphone is right now, to see that it works. */
export const MicSelectorLevelMeter = (props: MicSelectorLevelMeterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "aria-label"]);
  const { label, state, variant } = useMic("MicSelector.LevelMeter");
  const slots = slotsFor(variant);
  const meter = createRef<HTMLDivElement>();
  const voice = micVoice(state);
  clientEffect(
    () => {
      const element = meter();
      if (!element) return;
      return drawMicMeter(element, voice, () => hasMicLevel(state), {
        // Not followed: other words must not start the meter again.
        clippingText: untrack(() => label("tooLoud")),
        valueText: (percent) => label("level")(percent),
      });
    },
    { when: "visible" },
  );
  // A sleeping meter wakes when there is something to read again.
  clientEffect(
    () => {
      const element = meter();
      if (hasMicLevel(state) && element) wakeMicMeter(element);
    },
    { when: "visible" },
  );
  return (
    <div
      {...rest}
      class={composeSlotClassName(slots.level, local.class)}
      data-hidden={micStatus(state) === "ready" && !isMicMuted(state) ? undefined : "true"}
      data-slot="mic-selector-level-meter"
    >
      <span class={slots.levelLabel()} aria-hidden="true">
        <span data-text="input">{label("input")}</span>
        <span data-text="loud">
          <Icon icon={TriangleAlert} size={14} />
          {label("tooLoud")}
        </span>
      </span>
      <div
        ref={meter}
        role="meter"
        aria-label={local["aria-label"] ?? label("inputLevel")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        class={slots.segments()}
      >
        {SEGMENTS.map(() => (
          <span class={slots.segment()} data-segment="" />
        ))}
      </div>
    </div>
  );
};
