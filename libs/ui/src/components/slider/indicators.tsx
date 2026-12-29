// Ported from the HeroUI `v3` branch @ e5feb0a3 packages/react/src/components/slider/slider.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { useLocale } from "@rivetjs/cdk/i18n";
import {
  SliderStateContext,
  getFormattedValue,
  getValuePercent,
  isSliderDisabled,
  sliderMax,
  sliderMin,
  sliderStep,
} from "@rivetjs/cdk/slider";
import type { SliderState } from "@rivetjs/cdk/slider";
import { untrack, useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { readGiven } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import { EPSILON, fillRange, slotsFor, slotsOf, valueRange } from "./shared.ts";
import type { Range } from "./shared.ts";

/** What dots and labels have to know of the slider to find their place on it. */
interface Scale {
  /** The slider they belong to. */
  state: SliderState;
  /** Which way the page reads: from right to left the smallest value stands right. */
  direction: "ltr" | "rtl";
  /** The smallest value of the slider, read once. */
  min: number;
  /** The largest value of the slider, read once. */
  max: number;
  /** The coloured part of the track, by which a dot or a label is filled or not. */
  filled: (state: SliderState) => Range;
}

/** The side from which the place of a dot or a label is measured. */
const sideOf = ({ state, direction }: Scale): "bottom" | "left" | "right" => {
  if (state.orientation === "vertical") return "bottom";
  return direction === "rtl" ? "right" : "left";
};

/** Place and state of a dot or a label that stands at `value`. */
function indicatorProps(scale: Scale, value: number) {
  const { state, min, max } = scale;
  const percent = min === max ? 0 : getValuePercent(state, value);
  /** Whether it lies on the coloured part, whose two ends count too. */
  const isFilled = (): boolean => {
    const [start, end] = scale.filled(state);
    return percent >= start - EPSILON && percent <= end + EPSILON;
  };
  return {
    "data-disabled": disabledOf(state),
    /** For the styles: it lies on the colour and needs another one itself. */
    "data-filled": () => isFilled() || undefined,
    "data-value": value,
    position: { [sideOf(scale)]: `${percent * 100}%` } as Record<string, string>,
  };
}

/** `data-disabled` of a dot or a label: a function when the slider can be disabled later. */
const disabledOf = (state: SliderState): true | undefined | (() => true | undefined) =>
  state.disabled ? () => isSliderDisabled(state) || undefined : state.isDisabled || undefined;

/** Counts the digits after the point, also in numbers such as `1e-7`. */
function getDecimalPlaces(value: number): number {
  const [coefficient, exponent = "0"] = value.toString().split("e");
  return Math.max(0, (coefficient!.split(".")[1]?.length ?? 0) - Number(exponent));
}

/** More dots than this are not drawn at all: nobody can tell them apart. */
const MOST_DOTS = 1000;

/** How many dots the range has, one per step. 0 when it makes no sense or has too many. */
function countDots(min: number, max: number, step: number): number {
  const isSound = [min, max, step].every(Number.isFinite) && max >= min && step > 0;
  if (!isSound) return 0;
  const steps = (max - min) / step;
  // (0.3 - 0) / 0.1 is a little less than 3: the last dot must not get lost.
  const count = Math.floor(steps + Number.EPSILON * Math.max(1, steps) * 4) + 1;
  return count <= MOST_DOTS ? count : 0;
}

/** Props of our own for the dots, whatever element holds them. */
interface SliderStepsProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Takes none: the dots are made here, one per step. */
  children?: never;
}

/** Props of the dots, together with everything a `div` takes. */
type SliderStepsDivProps = SliderStepsProps &
  Omit<JSX.IntrinsicElements["div"], keyof SliderStepsProps | "children">;

/**
 * A dot at each step. Stands in `Slider.Track`. Range and step are read once. Draws nothing for a range that makes no sense or
 * has more than 1,000 steps.
 */
const SliderSteps = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SliderStepsProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as unknown as SliderStepsDivProps, ["class"]);
  const state = useContext(SliderStateContext);
  if (!state) return null as unknown as JSX.Element;
  const { direction } = useLocale();
  const [min, max, step] = untrack(() => [sliderMin(state), sliderMax(state), sliderStep(state)]);
  const count = countDots(min, max, step);
  if (count === 0) return null as unknown as JSX.Element;
  const precision = Math.max(getDecimalPlaces(min), getDecimalPlaces(step));
  const scale: Scale = { state, direction, min, max, filled: fillRange };
  const slots = slotsFor();

  return (
    <dom.div
      class={composeSlotClassName(slots.steps, local.class)}
      data-direction={direction}
      data-disabled={disabledOf(state)}
      data-orientation={state.orientation}
      data-slot="slider-steps"
      {...rest}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, index) => {
        // Rounded, as 3 * 0.1 is 0.30000000000000004.
        const raw = min + index * step;
        const value = Math.min(max, precision <= 100 ? Number(raw.toFixed(precision)) : raw);
        const dot = indicatorProps(scale, value);
        return (
          <span
            class={slots.step()}
            data-slot="slider-step"
            data-disabled={readGiven(dot["data-disabled"])}
            data-filled={dot["data-filled"]()}
            data-value={value}
            style={dot.position}
          />
        );
      })}
    </dom.div>
  );
};

/** Props of our own for the row of labels, whatever element holds them. */
interface SliderMarksProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the row of labels, together with everything a `div` takes. */
type SliderMarksDivProps = SliderMarksProps & Omit<JSX.IntrinsicElements["div"], keyof SliderMarksProps>;

/** The row for the labels at the track, each of them a `Slider.Mark`. Stands after `Slider.Track`. */
const SliderMarks = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SliderMarksProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SliderMarksDivProps, ["class"]);
  const state = useContext(SliderStateContext);
  const { direction } = useLocale();

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(state)?.marks, local.class)}
      data-direction={direction}
      data-disabled={state ? disabledOf(state) : undefined}
      data-orientation={state?.orientation}
      data-slot="slider-marks"
      dir={direction}
      {...rest}
    />
  );
};

/** Props of our own for one label, whatever element it is drawn as. */
interface SliderMarkProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Where the label stands. One outside of the range of the slider is not drawn. */
  value: number;
}

/** Props of one label, together with everything a `div` takes. */
type SliderMarkDivProps = SliderMarkProps & Omit<JSX.IntrinsicElements["div"], keyof SliderMarkProps>;

/** One label at the track, in `Slider.Marks`. Without `children` it says its value, written as the slider writes it. */
const SliderMark = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SliderMarkProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as unknown as SliderMarkDivProps, [
    "children",
    "class",
    "style",
    "value",
  ]);
  const state = useContext(SliderStateContext);
  const value = local.value;
  if (!state) return null as unknown as JSX.Element;
  const [min, max] = untrack(() => [sliderMin(state), sliderMax(state)]);
  if (!Number.isFinite(value) || value < min || value > max) return null as unknown as JSX.Element;
  const { direction } = useLocale();
  const scale: Scale = { state, direction, min, max, filled: valueRange };
  const { position, ...attrs } = indicatorProps(scale, value);

  return (
    <dom.div
      class={composeSlotClassName(slotsFor().mark, local.class)}
      data-slot="slider-mark"
      {...attrs}
      {...rest}
      style={{ ...(local.style as Record<string, string> | undefined), ...position }}
    >
      {local.children ?? getFormattedValue(state, value)}
    </dom.div>
  );
};

export { SliderSteps, SliderMarks, SliderMark };

export type { SliderStepsProps, SliderMarksProps, SliderMarkProps };
