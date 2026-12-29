import { Label as LabelPrimitive } from "@rivetjs/cdk/label";
import type { LabelProps as LabelPrimitiveProps } from "@rivetjs/cdk/label";
import {
  SliderFill as SliderFillPrimitive,
  SliderOutput as SliderOutputPrimitive,
  SliderStateContext,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
  getThumbValueLabel,
  isThumbDragging,
  sliderValues,
} from "@rivetjs/cdk/slider";
import type {
  SliderFillProps as SliderFillPrimitiveProps,
  SliderFillRenderProps,
  SliderOutputProps as SliderOutputPrimitiveProps,
  SliderRenderProps,
  SliderThumbProps as SliderThumbPrimitiveProps,
  SliderThumbRenderProps,
  SliderTrackProps as SliderTrackPrimitiveProps,
  SliderTrackRenderProps,
} from "@rivetjs/cdk/slider";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { CellSliderContext, levelsOf, slotsOf } from "./context.ts";
import { CellSliderGrab } from "./grab.tsx";

// @rivet-class-resolvers slotsOf

/** Props of the words that name the cell. */
interface CellSliderLabelProps extends LabelPrimitiveProps {}

/** The name of the cell, on the track. A press on it reaches the track. */
const CellSliderLabel = (props: CellSliderLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSliderContext);
  return (
    <LabelPrimitive
      data-slot="cell-slider-label"
      {...(rest as object)}
      class={composeSlotClassName(slotsOf(context).label, local.class as string | undefined)}
    />
  );
};

/** Props of the place for an icon. */
interface CellSliderIconProps {
  /** The icon, as a rule an `Icon` of `@rivetjs/kit`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Below this share the cell counts as empty, and its icon is drawn pale. */
const EMPTY = 0.02;

/** The icon before the label, above it in a square. Hidden from screen readers. */
const CellSliderIcon = (props: CellSliderIconProps): JSX.Element => {
  const context = useContext(CellSliderContext);
  const state = useContext(SliderStateContext);
  const { cell } = context;
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context).icon, props.class)}
      data-off={
        cell && state && Number(levelsOf(state, cell)["--cell-slider-true"]) < EMPTY ? "true" : undefined
      }
      data-slot="cell-slider-icon"
    >
      {props.children}
    </span>
  );
};

/** Props of the value as text. */
interface CellSliderOutputProps extends SliderOutputPrimitiveProps {}

/** The value as text, as the slider writes it. */
const valueAsText = ({ state }: SliderRenderProps): string =>
  sliderValues(state)
    .map((_, index) => getThumbValueLabel(state, index))
    .join(" – ");

/** The value as text at the end of the cell. In a cell that is tapped or has a device its words change with motion. */
const CellSliderOutput = (props: CellSliderOutputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CellSliderContext);
  const state = useContext(SliderStateContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context).output());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"])
      ? (values: SliderRenderProps) => renderClass(classOf(), values)
      : classOf();
  /** What the app wrote, else words that move, else plain text. */
  const contentOf = (): unknown => {
    if (local.children !== undefined) return local.children;
    if (!context.cell || !state) return valueAsText;
    return <StatusLine words={getThumbValueLabel(state, 0)} isInstant={isThumbDragging(state, 0)} />;
  };
  const content = contentOf();
  return (
    <SliderOutputPrimitive
      data-slot="cell-slider-output"
      {...(rest as object)}
      class={cls as never}
      children={content as never}
    />
  );
};

/** Props of the surface that is pressed and pulled. */
interface CellSliderTrackProps extends SliderTrackPrimitiveProps {}

/** Lays the track over the whole cell. The cdk track says `relative` in its own style, so a class cannot do it. */
const TRACK_STYLE = { position: "absolute", inset: "0" } as const;

/** The surface that is pressed and pulled. It lies over the whole cell. */
const CellSliderTrack = (props: CellSliderTrackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSliderContext);
  const state = useContext(SliderStateContext);
  const { cell } = context;
  if (cell?.isToggle)
    return (
      <CellSliderGrab
        cell={cell}
        class={composeSlotClassName(slotsOf(context).track, local.class as string | undefined)}
      >
        {rest.children as Content}
      </CellSliderGrab>
    );
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderTrackRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context).track());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"])
      ? (values: SliderTrackRenderProps) => renderClass(classOf(), values)
      : classOf();
  if (cell && state)
    return (
      <SliderTrackPrimitive
        data-slot="cell-slider-track"
        {...(rest as object)}
        class={cls as never}
        style={(() => ({ ...TRACK_STYLE, ...levelsOf(state, cell) })) as never}
      />
    );
  return (
    <SliderTrackPrimitive
      data-slot="cell-slider-track"
      style={TRACK_STYLE}
      {...(rest as object)}
      class={cls as never}
    />
  );
};

/** Props of the coloured part of the cell. */
interface CellSliderFillProps extends SliderFillPrimitiveProps {}

/** The coloured part, up to the value. A cell that is tapped or has a device draws its pill in here too. */
const CellSliderFill = (props: CellSliderFillProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSliderContext);
  const { cell } = context;
  if (cell) {
    const slots = slotsOf(context);
    return (
      <span
        aria-hidden="true"
        class={composeSlotClassName(slots.levels, local.class as string | undefined)}
        data-slot="cell-slider-levels"
      >
        {cell.hasDevice ? <span class={slots.asked()} data-slot="cell-slider-asked" /> : null}
        <span class={slots.level()} data-slot="cell-slider-fill" />
        <span class={slots.gripFrame()} style={{ "--cell-slider-letters": String(cell.letters) }}>
          <span class={slots.grip()} data-slot="cell-slider-grip" />
        </span>
      </span>
    );
  }
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderFillRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context).fill());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"])
      ? (values: SliderFillRenderProps) => renderClass(classOf(), values)
      : classOf();
  return <SliderFillPrimitive data-slot="cell-slider-fill" {...(rest as object)} class={cls as never} />;
};

/** Props of the pill at the edge of the fill. */
interface CellSliderThumbProps extends SliderThumbPrimitiveProps {}

/** The pill at the edge of the fill. It takes the focus and the keys. */
const CellSliderThumb = (props: CellSliderThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSliderContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SliderThumbRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context).thumb());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"])
      ? (values: SliderThumbRenderProps) => renderClass(classOf(), values)
      : classOf();
  return <SliderThumbPrimitive data-slot="cell-slider-thumb" {...(rest as object)} class={cls as never} />;
};

export {
  CellSliderIcon,
  CellSliderLabel,
  CellSliderOutput,
  CellSliderTrack,
  CellSliderFill,
  CellSliderThumb,
};
export type {
  CellSliderIconProps,
  CellSliderLabelProps,
  CellSliderOutputProps,
  CellSliderTrackProps,
  CellSliderFillProps,
  CellSliderThumbProps,
};
