import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Sparkle } from "lucide";

import { effortSliderVariants } from "../../../styles/src/components/effort-slider/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { SliderFill, SliderThumb, SliderTrack } from "../slider/slider.tsx";
import type { SliderThumbProps, SliderTrackProps } from "../slider/slider.tsx";
import { useEffort } from "./context.ts";
import type { EffortLevel } from "./levels.ts";

const SLOTS = effortSliderVariants();

/** Props of the line, which takes all props of a slider track. */
export interface EffortSliderTrackProps extends Omit<SliderTrackProps, "children" | "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Stands on the line in place of the thumb. */
  children?: Content;
}

/** The line with a dot for every level and the thumb. */
export const EffortSliderTrack = (props: EffortSliderTrackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { level, levels } = useEffort("EffortSlider.Track");
  const count = untrack(levels).length - 1;
  /** Place of the chosen level on the line. */
  const at = (): number => levels().indexOf(level());
  return (
    <SliderTrack {...rest} class={composeSlotClassName(SLOTS.track, local.class)}>
      <SliderFill />
      <span aria-hidden="true" class={SLOTS.light()}>
        <span class={SLOTS.shine()} data-effort-shine="" />
      </span>
      {Array.from({ length: count }, (_, i) => (
        <span
          aria-hidden="true"
          class={SLOTS.star()}
          data-effort-star=""
          data-filled={i <= at() ? "true" : undefined}
          data-large={i % 3 === 1 ? "true" : undefined}
          style={{ "inset-inline-start": `${(i / count) * 100}%`, "--effort-place": String(i / count) }}
        >
          <Icon icon={Sparkle} size={9} />
        </span>
      ))}
      {local.children ?? <EffortSliderThumb />}
    </SliderTrack>
  );
};

/** Props of the knob, which takes all props of a slider thumb. */
export interface EffortSliderThumbProps extends Omit<SliderThumbProps, "children"> {
  /** Inside the knob. The first `svg` is also what flies when the last level is reached. @default a sparkle, seen on the last level */
  children?: Content | ((level: () => EffortLevel) => Content);
}

/** The knob that is pulled along the line. */
export const EffortSliderThumb = (props: EffortSliderThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children"]);
  const { level } = useEffort("EffortSlider.Thumb");
  return (
    <SliderThumb {...rest}>
      <span class={SLOTS.knob()} data-effort-thumb="">
        {local.children === undefined ? (
          <Icon icon={Sparkle} size={12} />
        ) : (
          renderChildren(local.children, level)
        )}
      </span>
    </SliderThumb>
  );
};
