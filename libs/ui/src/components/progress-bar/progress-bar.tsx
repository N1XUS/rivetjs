// Ported from HeroUI v3.2.6 packages/react/src/components/progress-bar/progress-bar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  ProgressBarProps as ProgressBarPrimitiveProps,
  ProgressBarRenderProps,
} from "@rivetjs/cdk/progress-bar";
import { ProgressBar as ProgressBarPrimitive, progressMotion } from "@rivetjs/cdk/progress-bar";
import type { Context } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { ProgressBarVariants } from "../../../styles/src/components/progress-bar/index.ts";
import { progressBarVariants } from "../../../styles/src/components/progress-bar/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, liveClass, renderChildren, splitLive } from "../../utils/live.tsx";
import type { AsElement, BarFillProps, BarOutputProps, BarTrackProps } from "../../utils/value-bar.tsx";
import { BarContext, barFill, barOutput, barTrack } from "../../utils/value-bar.tsx";

/** Connects the progress bar with the parts inside: the one of all bars, which here also knows an unknown end. */
const ProgressBarContext = BarContext as Context<BarContext & { state?: ProgressBarRenderProps }>;

/** The functions that give the class of each part. */
type ProgressBarSlots = ReturnType<typeof progressBarVariants>;

const SLOTS: Record<string, ProgressBarSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (color: ProgressBarVariants["color"], size: ProgressBarVariants["size"]): ProgressBarSlots =>
  (SLOTS[`${color}|${size}`] ??= progressBarVariants({ color, size }));

/** Props of the progress bar, with the value and the range that it stands in. */
interface ProgressBarRootProps extends Omit<ProgressBarPrimitiveProps, "motion">, ProgressBarVariants {
  /**
   * The bar runs to a new value and the number counts along. The value is there at once either way. Read
   * once.
   * @default true
   */
  isAnimated?: boolean;
  /**
   * The work has stopped before its end: the bar stays where it got to and turns red, also when the value was unknown.
   * @default false
   */
  isFailed?: boolean;
}

const MOTION = progressMotion({
  fill: "[data-slot=progress-bar-fill]",
  output: "[data-slot=progress-bar-output]",
});

const STYLE_PROPS = ["class", "color", "size"] as const;
const OWN_PROPS = [
  "children",
  ...STYLE_PROPS,
  "value",
  "minValue",
  "maxValue",
  "valueLabel",
  "isIndeterminate",
  "isAnimated",
  "isFailed",
] as const;

/**
 * Shows how far some work has come, or with `isIndeterminate` that it goes on. Name it with a `Label` or
 * `aria-label`.
 */
const ProgressBarRoot = (props: ProgressBarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  /** Our class and the one of the app, which may depend on the value. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class, slotsFor(local.color, local.size).base());
  const cls = liveClass(hasLiveProp(local, STYLE_PROPS), classOf);

  return (
    <ProgressBarPrimitive
      data-slot="progress-bar"
      data-failed={local.isFailed ? "true" : undefined}
      {...rest}
      motion={local.isAnimated === false ? undefined : MOTION}
      value={local.value as never}
      minValue={local.minValue as never}
      maxValue={local.maxValue as never}
      valueLabel={local.valueLabel as never}
      isIndeterminate={(local.isFailed ? false : local.isIndeterminate) as never}
      class={cls as never}
    >
      {(values: ProgressBarRenderProps) => {
        const context = {
          /** As given to the progress bar, which may change later. */
          get color() {
            return local.color;
          },
          /** As given to the progress bar, which may change later. */
          get size() {
            return local.size;
          },
          state: values,
          /** The classes of the parts for the look of now. */
          slots: () => slotsFor(local.color, local.size),
        };
        return (
          <Provider token={BarContext} value={context}>
            {renderChildren(local.children, values)}
          </Provider>
        );
      }}
    </ProgressBarPrimitive>
  );
};

/** Props of the number above the bar. */
interface ProgressBarOutputProps<E extends keyof JSX.IntrinsicElements = "span"> extends BarOutputProps<E> {}

/** Props of the number that is drawn as a `span`, the default. */
type ProgressBarOutputSpanProps = AsElement<ProgressBarOutputProps, "span">;

/** The value in figures, above the end of the bar. Leave it out when the bar alone says enough. */
const ProgressBarOutput = barOutput("progress-bar-output");

/** Props of the ground that the bar lies on. */
interface ProgressBarTrackProps<E extends keyof JSX.IntrinsicElements = "div"> extends BarTrackProps<E> {}

/** Props of the ground that is drawn as a `div`, the default. */
type ProgressBarTrackDivProps = AsElement<ProgressBarTrackProps, "div">;

/** The ground of the bar over the whole width, which stands for finished work. */
const ProgressBarTrack = barTrack("progress-bar-track");

/** Props of the colored bar. */
interface ProgressBarFillProps<E extends keyof JSX.IntrinsicElements = "div"> extends BarFillProps<E> {}

/** Props of the colored bar that is drawn as a `div`, the default. */
type ProgressBarFillDivProps = AsElement<ProgressBarFillProps, "div">;

/**
 * The colored bar, which reaches as far as the value. While the end is unknown a piece of it runs across
 * again and again.
 */
const ProgressBarFill = barFill("progress-bar-fill", "--progress-bar-value");

export { ProgressBarRoot, ProgressBarOutput, ProgressBarTrack, ProgressBarFill, ProgressBarContext };

export type {
  ProgressBarRootProps,
  ProgressBarOutputProps,
  ProgressBarTrackProps,
  ProgressBarFillProps,
  ProgressBarOutputSpanProps,
  ProgressBarTrackDivProps,
  ProgressBarFillDivProps,
};
