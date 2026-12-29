// Ported from HeroUI v3.2.6 packages/react/src/components/slider/slider.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  Slider as SliderPrimitive,
  SliderFill as SliderFillPrimitive,
  SliderOutput as SliderOutputPrimitive,
  SliderStateContext,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
  getThumbValueLabel,
  sliderMotion,
  sliderValues,
} from "@rivetjs/cdk/slider";
import type {
  SliderFillProps as SliderFillPrimitiveProps,
  SliderFillRenderProps,
  SliderMotion,
  SliderOutputProps as SliderOutputPrimitiveProps,
  SliderProps as SliderPrimitiveProps,
  SliderRenderProps,
  SliderState,
  SliderThumbProps as SliderThumbPrimitiveProps,
  SliderThumbRenderProps,
  SliderTrackProps as SliderTrackPrimitiveProps,
  SliderTrackRenderProps,
} from "@rivetjs/cdk/slider";
import { untrack, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SliderVariants } from "../../../styles/src/components/slider/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { LabelRoot } from "../label/label.tsx";
import { isFilledFromStart, isFilledToEnd, slotsFor, slotsOf } from "./shared.ts";
import { DEV } from "#dev";

/** What an app passes to `Slider`: the value, its range, and how it looks and moves. */
interface SliderRootProps<T extends number | number[] = number | number[]>
  extends SliderPrimitiveProps<T>, SliderVariants {
  /**
   * Whether thumbs travel to a new place, digits roll and the track gives at its end. The value is there at once either way. Read
   * once at mount.
   *
   * @default true
   */
  isAnimated?: boolean;
  /**
   * The value beside the finger while a thumb is pulled. Thumbs with content of their own never have it. Needs `isAnimated`. Read once
   * at mount.
   *
   * @default true
   */
  showBubble?: boolean;
  /** The words above the track. Only without `children`, when all the other parts are drawn too. */
  label?: Content;
}

/** Where the motion finds the colour of the track. */
const FILL = '[data-slot="slider-fill"]';
const MOTION = sliderMotion({ fill: FILL, bubbleClass: "value-bubble" });
const NO_BUBBLE = sliderMotion({ fill: FILL, hasBubble: false });

/** Picks the motion once, when the slider is made. `undefined` leaves it out. */
const motionOf = (local: Pick<SliderRootProps, "isAnimated" | "showBubble">): SliderMotion | undefined => {
  if (local.isAnimated === false) return undefined;
  return local.showBubble === false ? NO_BUBBLE : MOTION;
};

/** How many thumbs the value asks for: one for a number, one for each number of a list. Read once. */
const countThumbs = (given: Pick<SliderRootProps, "value" | "defaultValue">): number => {
  const start = untrack(() => {
    const value = (given.value ?? given.defaultValue) as unknown;
    return typeof value === "function" ? (value as () => unknown)() : value;
  });
  return Array.isArray(start) ? start.length : 1;
};

/** A track with one or more thumbs to pull. Without `children` it draws the words, the value, the track and the thumbs itself. */
const SliderRoot = <T extends number | number[] = number | number[]>(
  props: SliderRootProps<T>,
): JSX.Element => {
  const [local, rest] = splitLive(props as unknown as SliderRootProps, [
    "class",
    "label",
    "orientation",
    "isAnimated",
    "showBubble",
  ]);
  const motion = motionOf(local);
  const hasChildren = rest.children !== undefined;
  if (DEV && hasChildren) DEV.shorthandIgnored("Slider", local, ["label"]);
  /** The class of the slider, ours and the app's together. */
  const classOf = (): string | ((values: SliderRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor().base());
  const cls = hasLiveProp(local, ["class"])
    ? (values: SliderRenderProps) => renderClass(classOf(), values)
    : classOf();

  if (hasChildren)
    return (
      <SliderPrimitive
        data-slot="slider"
        orientation={local.orientation ?? "horizontal"}
        motion={motion}
        {...(rest as object)}
        class={cls as never}
      />
    );
  const thumbs = countThumbs(rest);
  return (
    <SliderPrimitive
      data-slot="slider"
      orientation={local.orientation ?? "horizontal"}
      motion={motion}
      {...(rest as object)}
      class={cls as never}
    >
      {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
      <SliderOutput />
      <SliderTrack>
        <SliderFill />
        {Array.from({ length: thumbs }, (_, index) => (
          <SliderThumb index={index} />
        ))}
      </SliderTrack>
    </SliderPrimitive>
  );
};

/** Props of the value as text, such as `40` or `$100 – $500`. */
interface SliderOutputProps extends SliderOutputPrimitiveProps {}

/** The values of all thumbs as one text, such as `$100 – $500`. */
const valuesAsText = ({ state }: SliderRenderProps): string =>
  sliderValues(state)
    .map((_, index) => getThumbValueLabel(state, index))
    .join(" – ");

/** The value as text. Give it a function as child to write it another way. */
const SliderOutput = (props: SliderOutputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const state = useContext(SliderStateContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(state)?.output());
  const cls = hasLiveProp(local, ["class"])
    ? (values: SliderRenderProps) => renderClass(classOf(), values)
    : classOf();

  // `children` as a prop: a function between the tags would be JSX of ours, not a function for the cdk part.
  const children = local.children !== undefined ? local.children : valuesAsText;
  return (
    <SliderOutputPrimitive
      class={cls as never}
      data-slot="slider-output"
      {...(rest as object)}
      children={children as never}
    />
  );
};

/** Props of the bar that the thumbs move on. */
interface SliderTrackProps extends SliderTrackPrimitiveProps {}

/** The bar that the thumbs move on. A press on it brings the nearest thumb there. */
const SliderTrack = (props: SliderTrackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const state = useContext(SliderStateContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderTrackRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(state)?.track());
  const cls = hasLiveProp(local, ["class"])
    ? (values: SliderTrackRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <SliderTrackPrimitive
      class={cls as never}
      data-slot="slider-track"
      {...({
        /** For the styles: the rounded end at the start is coloured. */
        "data-fill-start": () => (state && isFilledFromStart(state)) || undefined,
        /** For the styles: the rounded end at the other side is coloured. */
        "data-fill-end": () => (state && isFilledToEnd(state)) || undefined,
      } as object)}
      {...(rest as object)}
    />
  );
};

/** Props of the coloured part of the track. */
interface SliderFillProps extends SliderFillPrimitiveProps {}

/** The coloured part: from the start to the thumb, or between two thumbs. */
const SliderFill = (props: SliderFillProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const state = useContext(SliderStateContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderFillRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(state)?.fill());
  const cls = hasLiveProp(local, ["class"])
    ? (values: SliderFillRenderProps) => renderClass(classOf(), values)
    : classOf();

  return <SliderFillPrimitive class={cls as never} data-slot="slider-fill" {...(rest as object)} />;
};

/** Props of one thumb. `index` says which value it moves, the first when it is left out. */
interface SliderThumbProps extends SliderThumbPrimitiveProps {}

/** The knob that is pulled, or moved with the keys while it has the focus. */
const SliderThumb = (props: SliderThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const state = useContext(SliderStateContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderThumbRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(state)?.thumb());
  const cls = hasLiveProp(local, ["class"])
    ? (values: SliderThumbRenderProps) => renderClass(classOf(), values)
    : classOf();

  return <SliderThumbPrimitive class={cls as never} data-slot="slider-thumb" {...(rest as object)} />;
};

export { SliderRoot, SliderOutput, SliderTrack, SliderFill, SliderThumb };

export type { SliderRootProps, SliderOutputProps, SliderTrackProps, SliderFillProps, SliderThumbProps };
export type {
  SliderRenderProps,
  SliderTrackRenderProps,
  SliderFillRenderProps,
  SliderThumbRenderProps,
  SliderState,
};
