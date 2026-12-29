// Ported from HeroUI v3.2.6 packages/react/src/components/progress-circle/progress-circle.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { percentageOfProps } from "@rivetjs/cdk/progress-bar/behaviour";
import type {
  ProgressBarProps as ProgressBarPrimitiveProps,
  ProgressBarRenderProps,
} from "@rivetjs/cdk/progress-bar";
import { ProgressBar as ProgressBarPrimitive, progressMotion } from "@rivetjs/cdk/progress-bar";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { Check } from "lucide";

import type { ProgressCircleVariants } from "../../../styles/src/components/progress-circle/index.ts";
import { progressCircleVariants } from "../../../styles/src/components/progress-circle/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { renderClass, hasLiveProp, splitLive, renderChildren } from "../../utils/live.tsx";

const STROKE_WIDTH = 4;
const CENTER = 18;
const RADIUS = CENTER - STROKE_WIDTH / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** What the circle shares with its parts. Empty for parts that stand outside of a `ProgressCircle`. */
interface ProgressCircleContext {
  /** The color of the arc, as the circle says. */
  color?: ProgressCircleVariants["color"];
  /** How large the circle is, as the circle says. */
  size?: ProgressCircleVariants["size"];
  /**
   * The value as a share in percent and as a text, and whether the end is unknown, all as functions. Set
   * inside of a `ProgressCircle`.
   */
  state?: ProgressBarRenderProps;
}

/** Connects the circle with the parts inside. */
const ProgressCircleContext = createContext<ProgressCircleContext>({});

/** The functions that give the class of each part. */
type ProgressCircleSlots = ReturnType<typeof progressCircleVariants>;

const SLOTS: Record<string, ProgressCircleSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (
  color: ProgressCircleVariants["color"],
  size: ProgressCircleVariants["size"],
): ProgressCircleSlots => (SLOTS[`${color}|${size}`] ??= progressCircleVariants({ color, size }));

/**
 * The classes for a part, `undefined` outside of a `ProgressCircle`. Read in the class of the part, so that a
 * new look reaches it.
 */
const slotsOf = (context: ProgressCircleContext): ProgressCircleSlots | undefined =>
  context.state === undefined ? undefined : slotsFor(context.color, context.size);

/** Props of the circle, with the value and the range that it stands in. */
interface ProgressCircleRootProps extends Omit<ProgressBarPrimitiveProps, "motion">, ProgressCircleVariants {
  /**
   * The arc runs to a new value and the number counts along. The value is there at once either way. Read
   * once.
   * @default true
   */
  isAnimated?: boolean;
  /**
   * The work has stopped before its end: the arc stays where it got to and turns red, also when the value was unknown.
   * @default false
   */
  isFailed?: boolean;
}

const MOTION = progressMotion({
  kind: "ring",
  fill: "[data-slot=progress-circle-fill-circle]",
  output: "[data-slot=progress-circle-output]",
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
 * Shows as a ring how far some work has come, or with `isIndeterminate` that it goes on. Name it with
 * `aria-label`.
 */
const ProgressCircleRoot = (props: ProgressCircleRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  /** Our class and the one of the app, which may depend on the value. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class, slotsFor(local.color, local.size).base());
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: unknown) => renderClass(classOf(), values)
    : classOf();

  return (
    <ProgressBarPrimitive
      data-slot="progress-circle"
      data-complete={!local.isIndeterminate && percentageOfProps(local as never) >= 100 ? "true" : undefined}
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
          /** As given to the circle, which may change later. */
          get color() {
            return local.color;
          },
          /** As given to the circle, which may change later. */
          get size() {
            return local.size;
          },
          state: values,
        };
        return (
          <Provider token={ProgressCircleContext} value={context}>
            {renderChildren(local.children, values)}
          </Provider>
        );
      }}
    </ProgressBarPrimitive>
  );
};

/** Props of the drawing that holds the ring. */
interface ProgressCircleTrackProps<E extends keyof JSX.IntrinsicElements = "svg"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The `TrackCircle`, then the `FillCircle` on it, and a `Check` when the end should show one. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the drawing that is an `svg`, the default. */
type ProgressCircleTrackSvgProps = ProgressCircleTrackProps &
  Omit<JSX.IntrinsicElements["svg"], keyof ProgressCircleTrackProps>;

/** The drawing that holds ring, arc and check. It turns while the end is unknown. */
const ProgressCircleTrack = <E extends keyof JSX.IntrinsicElements = "svg">(
  props: ProgressCircleTrackProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ProgressCircleTrackSvgProps, ["class"]);
  const context = useContext(ProgressCircleContext);

  return (
    <dom.svg
      class={composeSlotClassName(slotsOf(context)?.track, local.class)}
      data-slot="progress-circle-track"
      fill="none"
      viewBox={`0 0 ${CENTER * 2} ${CENTER * 2}`}
      {...rest}
    />
  );
};

/** Props of the pale ring below the arc. */
interface ProgressCircleTrackCircleProps<
  E extends keyof JSX.IntrinsicElements = "circle",
> extends DOMRenderProps<E, undefined> {
  /** Rarely needed: elements that SVG allows in a circle, such as a `title`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the pale ring that is drawn as a `circle`, the default. */
type ProgressCircleTrackCircleCircleProps = ProgressCircleTrackCircleProps &
  Omit<JSX.IntrinsicElements["circle"], keyof ProgressCircleTrackCircleProps>;

/** The pale ring below the arc, which stands for finished work. */
const ProgressCircleTrackCircle = <E extends keyof JSX.IntrinsicElements = "circle">(
  props: ProgressCircleTrackCircleProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ProgressCircleTrackCircleCircleProps, ["class"]);
  const context = useContext(ProgressCircleContext);

  return (
    <dom.circle
      class={composeSlotClassName(slotsOf(context)?.trackCircle, local.class)}
      cx={CENTER}
      cy={CENTER}
      data-slot="progress-circle-track-circle"
      r={RADIUS}
      stroke-width={STROKE_WIDTH}
      {...rest}
    />
  );
};

/** Props of the colored arc. */
interface ProgressCircleFillCircleProps<
  E extends keyof JSX.IntrinsicElements = "circle",
> extends DOMRenderProps<E, undefined> {
  /** Rarely needed: elements that SVG allows in a circle, such as a `title`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the colored arc that is drawn as a `circle`, the default. */
type ProgressCircleFillCircleCircleProps = ProgressCircleFillCircleProps &
  Omit<JSX.IntrinsicElements["circle"], keyof ProgressCircleFillCircleProps>;

/**
 * How much of the ring the arc leaves empty: what is missing to the end, or three quarters while the end is
 * unknown.
 */
const dashOffset = (state: ProgressBarRenderProps | undefined): number => {
  const percentage = state?.percentage() ?? 0;
  const isIndeterminate = state?.isIndeterminate() ?? false;
  return isIndeterminate ? CIRCUMFERENCE * 0.75 : CIRCUMFERENCE - (percentage / 100) * CIRCUMFERENCE;
};

/** The colored arc, which starts at the top and reaches as far as the value. */
const ProgressCircleFillCircle = <E extends keyof JSX.IntrinsicElements = "circle">(
  props: ProgressCircleFillCircleProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ProgressCircleFillCircleCircleProps, ["class"]);
  const context = useContext(ProgressCircleContext);

  return (
    <dom.circle
      class={composeSlotClassName(slotsOf(context)?.fillCircle, local.class)}
      cx={CENTER}
      cy={CENTER}
      data-slot="progress-circle-fill-circle"
      r={RADIUS}
      stroke-dasharray={CIRCUMFERENCE}
      stroke-dashoffset={dashOffset(context.state)}
      stroke-linecap="round"
      stroke-width={STROKE_WIDTH}
      transform={`rotate(-90 ${CENTER} ${CENTER})`}
      {...rest}
    />
  );
};

/** Props of the check that ends the work. */
type ProgressCircleCheckProps = Omit<JSX.IntrinsicElements["path"], "class" | "d"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The line of the check from lucide, which is drawn in a box of 24. */
const CHECK = Check[0]![1].d as string;
const CHECK_SCALE = 0.68;
const CHECK_PLACE = `translate(${CENTER - 12 * CHECK_SCALE} ${CENTER - 12 * CHECK_SCALE}) scale(${CHECK_SCALE})`;

/**
 * A check that is drawn in the ring when the arc has reached the end; the number makes room for it. Goes into
 * the `Track`, after the circles.
 */
const ProgressCircleCheck = (props: ProgressCircleCheckProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(ProgressCircleContext);
  return (
    <path
      d={CHECK}
      data-slot="progress-circle-check"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width={STROKE_WIDTH}
      transform={CHECK_PLACE}
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.check, local.class)}
    />
  );
};

/** Props of the number in the middle of the ring. */
interface ProgressCircleOutputProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A text or an icon of yours in place of the number. @default the value, such as "60%" */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the number that is drawn as a `span`, the default. */
type ProgressCircleOutputSpanProps = ProgressCircleOutputProps &
  Omit<JSX.IntrinsicElements["span"], keyof ProgressCircleOutputProps>;

/** The value in figures in the middle of the ring. It stands beside the `Track`, not in it. */
const ProgressCircleOutput = <E extends keyof JSX.IntrinsicElements = "span">(
  props: ProgressCircleOutputProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ProgressCircleOutputSpanProps, ["children", "class"]);
  const context = useContext(ProgressCircleContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.output, local.class)}
      data-slot="progress-circle-output"
      {...rest}
    >
      {local.children ?? context.state?.valueText()}
    </dom.span>
  );
};

export {
  ProgressCircleRoot,
  ProgressCircleTrack,
  ProgressCircleTrackCircle,
  ProgressCircleFillCircle,
  ProgressCircleCheck,
  ProgressCircleOutput,
  ProgressCircleContext,
  CIRCUMFERENCE,
  RADIUS,
};

export type {
  ProgressCircleRootProps,
  ProgressCircleTrackProps,
  ProgressCircleTrackCircleProps,
  ProgressCircleFillCircleProps,
  ProgressCircleCheckProps,
  ProgressCircleOutputProps,
  ProgressCircleOutputSpanProps,
  ProgressCircleTrackSvgProps,
  ProgressCircleTrackCircleCircleProps,
  ProgressCircleFillCircleCircleProps,
};
