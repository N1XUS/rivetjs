// Ported from HeroUI v3.2.6 packages/react/src/components/progress-bar/progress-bar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  ProgressBarProps as ProgressBarPrimitiveProps,
  ProgressBarRenderProps,
} from "@rivetjs/cdk/progress-bar";
import { ProgressBar as ProgressBarPrimitive, progressMotion } from "@rivetjs/cdk/progress-bar";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { ProgressBarVariants } from "../../../styles/src/components/progress-bar/index.ts";
import { progressBarVariants } from "../../../styles/src/components/progress-bar/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { renderClass, hasLiveProp, splitLive, renderChildren } from "../../utils/live.tsx";

/** What the progress bar shares with its parts. Empty for parts that stand outside of a `ProgressBar`. */
interface ProgressBarContext {
  /** The color of the bar, as the progress bar says. */
  color?: ProgressBarVariants["color"];
  /** How thick the bar is, as the progress bar says. */
  size?: ProgressBarVariants["size"];
  /**
   * The value as a share in percent and as a text, and whether the end is unknown, all as functions. Set
   * inside of a `ProgressBar`.
   */
  state?: ProgressBarRenderProps;
}

/** Connects the progress bar with the parts inside. */
const ProgressBarContext = createContext<ProgressBarContext>({});

/** The functions that give the class of each part. */
type ProgressBarSlots = ReturnType<typeof progressBarVariants>;

const SLOTS: Record<string, ProgressBarSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (color: ProgressBarVariants["color"], size: ProgressBarVariants["size"]): ProgressBarSlots =>
  (SLOTS[`${color}|${size}`] ??= progressBarVariants({ color, size }));

/**
 * The classes for a part, `undefined` outside of a `ProgressBar`. Read in the class of the part, so that a
 * new look reaches it.
 */
const slotsOf = (context: ProgressBarContext): ProgressBarSlots | undefined =>
  context.state === undefined ? undefined : slotsFor(context.color, context.size);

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
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: unknown) => renderClass(classOf(), values)
    : classOf();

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
        };
        return (
          <Provider token={ProgressBarContext} value={context}>
            {renderChildren(local.children, values)}
          </Provider>
        );
      }}
    </ProgressBarPrimitive>
  );
};

/** Props of the number above the bar. */
interface ProgressBarOutputProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A text of yours in place of the number, such as "3 of 5 files". @default the value, such as "60%" */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the number that is drawn as a `span`, the default. */
type ProgressBarOutputSpanProps = ProgressBarOutputProps &
  Omit<JSX.IntrinsicElements["span"], keyof ProgressBarOutputProps>;

/** The value in figures, above the end of the bar. Leave it out when the bar alone says enough. */
const ProgressBarOutput = <E extends keyof JSX.IntrinsicElements = "span">(
  props: ProgressBarOutputProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ProgressBarOutputSpanProps, ["children", "class"]);
  const context = useContext(ProgressBarContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.output, local.class)}
      data-slot="progress-bar-output"
      {...rest}
    >
      {local.children ?? context.state?.valueText()}
    </dom.span>
  );
};

/** Props of the ground that the bar lies on. */
interface ProgressBarTrackProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The `ProgressBar.Fill`, which is the bar itself. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the ground that is drawn as a `div`, the default. */
type ProgressBarTrackDivProps = ProgressBarTrackProps &
  Omit<JSX.IntrinsicElements["div"], keyof ProgressBarTrackProps>;

/** The ground of the bar over the whole width, which stands for finished work. */
const ProgressBarTrack = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ProgressBarTrackProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ProgressBarTrackDivProps, ["class"]);
  const context = useContext(ProgressBarContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.track, local.class)}
      data-slot="progress-bar-track"
      {...rest}
    />
  );
};

/** Props of the colored bar. */
interface ProgressBarFillProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Content inside of the bar, which grows and shrinks with it. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Styles of yours for the bar. How far it reaches is set by the value. */
  style?: JSX.IntrinsicElements["div"]["style"];
}

/** Props of the colored bar that is drawn as a `div`, the default. */
type ProgressBarFillDivProps = ProgressBarFillProps &
  Omit<JSX.IntrinsicElements["div"], keyof ProgressBarFillProps>;

/**
 * The colored bar, which reaches as far as the value. While the end is unknown a piece of it runs across
 * again and again.
 */
const ProgressBarFill = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ProgressBarFillProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ProgressBarFillDivProps, ["class", "style"]);
  const context = useContext(ProgressBarContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.fill, local.class)}
      data-slot="progress-bar-fill"
      style={{
        ...local.style,
        "--progress-bar-value": context.state?.isIndeterminate()
          ? undefined
          : (context.state?.percentage() ?? 0),
      }}
      {...rest}
    />
  );
};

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
