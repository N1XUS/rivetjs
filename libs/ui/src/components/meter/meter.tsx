// Ported from HeroUI v3.2.6 packages/react/src/components/meter/meter.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { MeterProps as MeterPrimitiveProps, MeterRenderProps } from "@rivetjs/cdk/meter";
import { Meter as MeterPrimitive, progressMotion } from "@rivetjs/cdk/meter";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { MeterVariants } from "../../../styles/src/components/meter/index.ts";
import { meterVariants } from "../../../styles/src/components/meter/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

/** What the meter shares with its parts. Empty for parts that stand outside of a `Meter`. */
interface MeterContext {
  /** The color of the bar, as the meter says. */
  color?: MeterVariants["color"];
  /** How thick the bar is, as the meter says. */
  size?: MeterVariants["size"];
  /** The value as a share in percent and as a text, both as functions. Set inside of a `Meter`. */
  state?: MeterRenderProps;
}

/** Connects the meter with the parts inside. */
const MeterContext = createContext<MeterContext>({});

/** The functions that give the class of each part. */
type MeterSlots = ReturnType<typeof meterVariants>;

const SLOTS: Record<string, MeterSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (color: MeterVariants["color"], size: MeterVariants["size"]): MeterSlots =>
  (SLOTS[`${color}|${size}`] ??= meterVariants({ color, size }));

/**
 * The classes for a part, `undefined` outside of a `Meter`. Read in the class of the part, so that a new look
 * reaches it.
 */
const slotsOf = (context: MeterContext): MeterSlots | undefined =>
  context.state === undefined ? undefined : slotsFor(context.color, context.size);

/** Props of the meter, with the value and the range that it stands in. */
interface MeterRootProps extends Omit<MeterPrimitiveProps, "motion">, MeterVariants {
  /**
   * The bar runs to a new value and the number counts along. The value is there at once either way. Read
   * once.
   * @default true
   */
  isAnimated?: boolean;
}

const MOTION = progressMotion({ fill: "[data-slot=meter-fill]", output: "[data-slot=meter-output]" });

const STYLE_PROPS = ["class", "color", "size"] as const;
const OWN_PROPS = [
  "children",
  ...STYLE_PROPS,
  "value",
  "minValue",
  "maxValue",
  "valueLabel",
  "isAnimated",
] as const;

/**
 * Shows how much of something there is, such as used storage or a charge. For work that goes on take a
 * `ProgressBar`. Name it with a `Label` or `aria-label`.
 */
const MeterRoot = (props: MeterRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  /** Our class and the one of the app, which may depend on the value. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class, slotsFor(local.color, local.size).base());
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: unknown) => renderClass(classOf(), values)
    : classOf();

  return (
    <MeterPrimitive
      data-slot="meter"
      {...rest}
      motion={local.isAnimated === false ? undefined : MOTION}
      value={local.value as never}
      minValue={local.minValue as never}
      maxValue={local.maxValue as never}
      valueLabel={local.valueLabel as never}
      class={cls as never}
    >
      {(values: MeterRenderProps) => {
        const context = {
          /** As given to the meter, which may change later. */
          get color() {
            return local.color;
          },
          /** As given to the meter, which may change later. */
          get size() {
            return local.size;
          },
          state: values,
        };
        return (
          <Provider token={MeterContext} value={context}>
            {typeof local.children === "function" && !isSlot(local.children)
              ? (local.children as (v: MeterRenderProps) => Content)(values)
              : (local.children as Content)}
          </Provider>
        );
      }}
    </MeterPrimitive>
  );
};

/** Props of the number above the bar. */
interface MeterOutputProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A text of yours in place of the number, such as "3 of 5 GB". @default the value, such as "60%" */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the number that is drawn as a `span`, the default. */
type MeterOutputSpanProps = MeterOutputProps & Omit<JSX.IntrinsicElements["span"], keyof MeterOutputProps>;

/** The value in figures, above the end of the bar. Leave it out when the bar alone says enough. */
const MeterOutput = <E extends keyof JSX.IntrinsicElements = "span">(
  props: MeterOutputProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as MeterOutputSpanProps, ["children", "class"]);
  const context = useContext(MeterContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.output, local.class)}
      data-slot="meter-output"
      {...rest}
    >
      {local.children ?? context.state?.valueText()}
    </dom.span>
  );
};

/** Props of the ground that the bar lies on. */
interface MeterTrackProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The `Meter.Fill`, which is the bar itself. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the ground that is drawn as a `div`, the default. */
type MeterTrackDivProps = MeterTrackProps & Omit<JSX.IntrinsicElements["div"], keyof MeterTrackProps>;

/** The ground of the bar over the whole width, which stands for the largest value. */
const MeterTrack = <E extends keyof JSX.IntrinsicElements = "div">(
  props: MeterTrackProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as MeterTrackDivProps, ["class"]);
  const context = useContext(MeterContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.track, local.class)}
      data-slot="meter-track"
      {...rest}
    />
  );
};

/** Props of the colored bar. */
interface MeterFillProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<E, undefined> {
  /** Content inside of the bar, which grows and shrinks with it. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Styles of yours for the bar. How far it reaches is set by the value. */
  style?: JSX.IntrinsicElements["div"]["style"];
}

/** Props of the colored bar that is drawn as a `div`, the default. */
type MeterFillDivProps = MeterFillProps & Omit<JSX.IntrinsicElements["div"], keyof MeterFillProps>;

/** The colored bar, which reaches as far as the value. */
const MeterFill = <E extends keyof JSX.IntrinsicElements = "div">(
  props: MeterFillProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as MeterFillDivProps, ["class", "style"]);
  const context = useContext(MeterContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.fill, local.class)}
      data-slot="meter-fill"
      style={{
        ...local.style,
        "--meter-value": context.state?.percentage() ?? 0,
      }}
      {...rest}
    />
  );
};

export { MeterRoot, MeterOutput, MeterTrack, MeterFill, MeterContext };

export type {
  MeterRootProps,
  MeterOutputProps,
  MeterTrackProps,
  MeterFillProps,
  MeterOutputSpanProps,
  MeterTrackDivProps,
  MeterFillDivProps,
};
