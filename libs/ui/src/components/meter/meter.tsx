// Ported from HeroUI v3.2.6 packages/react/src/components/meter/meter.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { MeterProps as MeterPrimitiveProps, MeterRenderProps } from "@rivetjs/cdk/meter";
import { Meter as MeterPrimitive, progressMotion } from "@rivetjs/cdk/meter";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { MeterVariants } from "../../../styles/src/components/meter/index.ts";
import { meterVariants } from "../../../styles/src/components/meter/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, liveClass, renderChildren, splitLive } from "../../utils/live.tsx";
import type { AsElement, BarFillProps, BarOutputProps, BarTrackProps } from "../../utils/value-bar.tsx";
import { BarContext, barFill, barOutput, barTrack } from "../../utils/value-bar.tsx";

/** The functions that give the class of each part. */
type MeterSlots = ReturnType<typeof meterVariants>;

const SLOTS: Record<string, MeterSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (color: MeterVariants["color"], size: MeterVariants["size"]): MeterSlots =>
  (SLOTS[`${color}|${size}`] ??= meterVariants({ color, size }));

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
  const cls = liveClass(hasLiveProp(local, STYLE_PROPS), classOf);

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
          /** The classes of the parts for the look of now. */
          slots: () => slotsFor(local.color, local.size),
        };
        return (
          <Provider token={BarContext} value={context}>
            {renderChildren(local.children, values)}
          </Provider>
        );
      }}
    </MeterPrimitive>
  );
};

/** Props of the number above the bar. */
interface MeterOutputProps<E extends keyof JSX.IntrinsicElements = "span"> extends BarOutputProps<E> {}

/** Props of the number that is drawn as a `span`, the default. */
type MeterOutputSpanProps = AsElement<MeterOutputProps, "span">;

/** The value in figures, above the end of the bar. Leave it out when the bar alone says enough. */
const MeterOutput = barOutput("meter-output");

/** Props of the ground that the bar lies on. */
interface MeterTrackProps<E extends keyof JSX.IntrinsicElements = "div"> extends BarTrackProps<E> {}

/** Props of the ground that is drawn as a `div`, the default. */
type MeterTrackDivProps = AsElement<MeterTrackProps, "div">;

/** The ground of the bar over the whole width, which stands for the largest value. */
const MeterTrack = barTrack("meter-track");

/** Props of the colored bar. */
interface MeterFillProps<E extends keyof JSX.IntrinsicElements = "div"> extends BarFillProps<E> {}

/** Props of the colored bar that is drawn as a `div`, the default. */
type MeterFillDivProps = AsElement<MeterFillProps, "div">;

/** The colored bar, which reaches as far as the value. */
const MeterFill = barFill("meter-fill", "--meter-value");

export { MeterRoot, MeterOutput, MeterTrack, MeterFill, BarContext as MeterContext };

export type {
  MeterRootProps,
  MeterOutputProps,
  MeterTrackProps,
  MeterFillProps,
  MeterOutputSpanProps,
  MeterTrackDivProps,
  MeterFillDivProps,
};
