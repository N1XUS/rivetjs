// CellSlider: a slider that is a whole cell of a settings list, or a tile. Specs: docs/design/specs/2026-12-24-home-components-design.md
// (tap, asked, square); `LightTile` is a preset of it.
// - Root = cdk `Slider` (value / defaultValue / two-way Signal / onChange / onChangeEnd, minValue / maxValue / step,
//   formatOptions, valueLabel, isDisabled; stepped sliders drag freely and snap with an animated release, cdk `snap`). Context
//   `rv-ui-cell-slider` `{ inCell, variant, cell }`.
// - Track = cdk `SliderTrack` stretched over the whole cell (pointer down anywhere moves the value), Fill = cdk `SliderFill`
//   (accent tint), Thumb = cdk `SliderThumb` (focusable hidden range input; drawn as a thin pill at the fill edge). Label =
//   cdk `Label` and Output = cdk `SliderOutput` (default: the thumb value labels) sit above the track with
//   `pointer-events: none`, so presses on them reach the track.
// - Shorthand (identity spec §4.2, plan T22): no children = Track(Fill, Thumb) + `icon` + Label (`label`) + Output.
// - `tap="toggle"`: the track is grabbed where the finger is and moves from where it stands (`attachSliderGrab`), a tap turns the cell
//   off and back on. `asked` / `isUnanswered`: the cell stands on what was asked, pale, and is full up to what is true.
//   In both cases the fill is a clipped layer as wide as the cell (`--cell-slider-level`, `--cell-slider-true`), so a gradient stays
//   where it is, and the pill is drawn inside the fill, never over the edge of the cell.
import { deviceFace, wantedOf, type DeviceFace } from "@rivetjs/cdk/device";
import { clamp, tick, type Gesture } from "@rivetjs/cdk/gestures";
import { Label as LabelPrimitive } from "@rivetjs/cdk/label";
import type { LabelProps as LabelPrimitiveProps } from "@rivetjs/cdk/label";
import {
  Slider as SliderPrimitive,
  SliderFill as SliderFillPrimitive,
  SliderOutput as SliderOutputPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderStateContext,
  SliderTrack as SliderTrackPrimitive,
  getThumbPositionPercent,
  getThumbValueLabel,
  isSliderDisabled,
  isThumbDragging,
  isThumbSnapping,
  setThumbDragging,
  setThumbValue,
  sliderMax,
  sliderMin,
  sliderValues,
} from "@rivetjs/cdk/slider";
import type {
  SliderFillProps as SliderFillPrimitiveProps,
  SliderFillRenderProps,
  SliderOutputProps as SliderOutputPrimitiveProps,
  SliderProps as SliderPrimitiveProps,
  SliderRenderProps,
  SliderState,
  SliderThumbProps as SliderThumbPrimitiveProps,
  SliderThumbRenderProps,
  SliderTrackProps as SliderTrackPrimitiveProps,
  SliderTrackRenderProps,
} from "@rivetjs/cdk/slider";
import { attachSliderGrab } from "@rivetjs/cdk/slider/grab";
import { batch, createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";
import { cellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { DEV } from "#dev";

/* -------------------------------------------------------------------------------------------------
 * CellSlider Context
 * -----------------------------------------------------------------------------------------------*/
/** A cell that is more than a slider: it is grabbed anywhere, or a device stands behind it. */
interface Cell {
  isToggle: boolean;
  hasDevice: boolean;
  onValue: () => number | undefined;
  keyStep: () => number | undefined;
  /** What is true, as a value of the slider. */
  truth: () => number;
  face: () => DeviceFace;
  retry: () => (() => void) | undefined;
  /** Letters of the label, when it is a text. */
  letters: number;
}

interface CellSliderContext {
  /** Set inside a CellSlider. */
  inCell?: true;
  /** Only with `tap="toggle"`, `asked` or `isUnanswered`. */
  cell?: Cell;
  variant?: CellSliderVariants["variant"];
}

const CellSliderContext = createContext<CellSliderContext>({});

type Slots = ReturnType<typeof cellSliderVariants>;

/** Module-level memo per `variant` (tv slot functions are pure). */
const SLOTS: Record<string, Slots> = {};
const slotsFor = (variant: CellSliderVariants["variant"]): Slots => (SLOTS[String(variant)] ??= cellSliderVariants({ variant }));
const slotsOf = (context: CellSliderContext): Slots => slotsFor(context.variant);

/* -------------------------------------------------------------------------------------------------
 * CellSlider Root
 * -----------------------------------------------------------------------------------------------*/
interface CellSliderRootProps extends Omit<SliderPrimitiveProps<number>, "orientation">, CellSliderVariants {
  /** Shorthand (no children): the Label; the Track, Fill, Thumb and Output render too. */
  label?: Content;
  /** Shorthand: before the label, above it in a square. */
  icon?: Content;
  /**
   * What a tap does. `"jump"`: the value goes to where the finger is. `"toggle"`: off, and back to what it was; the cell is then
   * grabbed anywhere and moves from where it stands, and Enter and Space do what a tap does.
   *
   * @default "jump"
   */
  tap?: "jump" | "toggle";
  /** With `tap="toggle"`: where a tap turns it on when nothing is known of before. @default maxValue */
  onValue?: number;
  /** With `tap="toggle"`: how far an arrow key goes. @default step */
  keyStep?: number;
  /**
   * For a slow device: what was asked and is not true yet. The cell stands on it, pale, and is full up to `value`. Left out or
   * `undefined`, nothing is on its way.
   */
  asked?: number | (() => number | undefined);
  /** The device did not answer. `value` is still what is true. */
  isUnanswered?: boolean | (() => boolean);
  /** With `tap="toggle"`: a tap on a cell without an answer asks again. */
  onRetry?: () => void;
}

const LOCAL = ["asked", "children", "class", "icon", "isUnanswered", "keyStep", "label", "onRetry", "onValue", "shape", "tap", "variant"] as const;
const read = <T,>(value: T | (() => T) | undefined): T | undefined => (typeof value === "function" ? (value as () => T)() : value);

const CellSliderRoot = (props: CellSliderRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, LOCAL);
  if (DEV && local.children !== undefined) DEV.shorthandIgnored("CellSlider", local, ["label"]);
  const isToggle = untrack(() => local.tap === "toggle");
  const hasDevice = "asked" in props || "isUnanswered" in props;
  const device = hasDevice ? deviceValue(props) : undefined;
  const cell: Cell | undefined =
    isToggle || device
      ? {
          isToggle,
          hasDevice,
          onValue: () => local.onValue,
          keyStep: () => local.keyStep,
          truth: () => device?.truth() ?? 0,
          face: () => device?.face() ?? "ok",
          retry: () => local.onRetry,
          letters: untrack(() => (typeof local.label === "string" ? local.label.length : 0)),
        }
      : undefined;
  const contextValue: CellSliderContext = hasLiveProp(local, ["variant"])
    ? {
        inCell: true,
        cell,
        get variant() {
          return local.variant;
        },
      }
    : { inCell: true, cell, variant: local.variant };
  const classOf = (): string | ((values: SliderRenderProps) => string) =>
    composeTwRenderProps(local.class as never, cellSliderVariants({ shape: local.shape, variant: local.variant }).base());
  const cls = hasLiveProp(local, ["class", "shape", "variant"]) ? (values: SliderRenderProps) => renderClass(classOf(), values) : classOf();
  const deviceProps = device ? { value: device.wanted, defaultValue: undefined, onChange: device.change } : undefined;

  // A function: Rivet JSX builds nodes eagerly, so the slider is created inside the provider.
  const content = () => (
    <SliderPrimitive
      data-slot="cell-slider"
      data-face={cell ? cell.face() : undefined}
      data-tap={isToggle ? "toggle" : undefined}
      {...(rest as object)}
      {...(deviceProps as object)}
      orientation="horizontal"
      class={cls as never}
    >
      {local.children !== undefined ? (
        (local.children as Content)
      ) : (
        <>
          <CellSliderTrack>
            <CellSliderFill />
            <CellSliderThumb />
          </CellSliderTrack>
          {local.icon !== undefined && <CellSliderIcon>{local.icon}</CellSliderIcon>}
          {local.label !== undefined && <CellSliderLabel>{local.label}</CellSliderLabel>}
          <CellSliderOutput />
        </>
      )}
    </SliderPrimitive>
  );
  return (
    <Provider token={CellSliderContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** `value` is what is true and `asked` what is not yet: the slider stands on `asked ?? value` and writes only what it is given to write. */
function deviceValue(props: CellSliderRootProps) {
  const own = signal(untrack(() => props.defaultValue ?? props.minValue ?? 0));
  const truth = (): number => read(props.value as number | Signal<number> | (() => number) | undefined) ?? own();
  const state = () => ({ value: truth(), asked: read(props.asked), isUnanswered: read(props.isUnanswered) });
  return {
    truth,
    wanted: (): number => wantedOf(state()),
    face: (): DeviceFace => deviceFace(state()),
    change: (next: number): void => {
      const given = untrack(() => props.value) as unknown;
      if (given === undefined) own.set(next);
      else if (typeof given === "function" && "set" in given) (given as Signal<number>).set(next);
      props.onChange?.(next);
    },
  };
}

/**
 * Where the cell stands and what is true, 0 to 1. Unless an answer is awaited these are one place, also between two steps: the pill
 * follows the finger there, and the fill goes with it.
 */
const levels = (state: SliderState, cell: Cell): Record<string, string> => {
  const min = sliderMin(state);
  const level = getThumbPositionPercent(state, 0);
  const truth = cell.face() === "asked" ? clamp((cell.truth() - min) / (sliderMax(state) - min || 1), 0, 1) : level;
  return { "--cell-slider-level": level.toFixed(4), "--cell-slider-true": truth.toFixed(4) };
};

/* -------------------------------------------------------------------------------------------------
 * CellSlider Icon / Label / Output
 * -----------------------------------------------------------------------------------------------*/
interface CellSliderLabelProps extends LabelPrimitiveProps {}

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

interface CellSliderIconProps {
  children?: Content;
  class?: string;
}

const CellSliderIcon = (props: CellSliderIconProps): JSX.Element => {
  const context = useContext(CellSliderContext);
  const state = useContext(SliderStateContext);
  const { cell } = context;
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context).icon, props.class)}
      data-off={cell && state && Number(levels(state, cell)["--cell-slider-true"]) < 0.02 ? "true" : undefined}
      data-slot="cell-slider-icon"
    >
      {props.children}
    </span>
  );
};

interface CellSliderOutputProps extends SliderOutputPrimitiveProps {}

const CellSliderOutput = (props: CellSliderOutputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CellSliderContext);
  const classOf = (): string | ((values: SliderRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).output());
  const cls = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"]) ? (values: SliderRenderProps) => renderClass(classOf(), values) : classOf();
  const state = useContext(SliderStateContext);
  const children =
    local.children !== undefined ? (
      local.children
    ) : context.cell && state ? (
      <StatusLine words={getThumbValueLabel(state, 0)} isInstant={isThumbDragging(state, 0)} />
    ) : (
      ({ state }: SliderRenderProps) =>
        sliderValues(state)
          .map((_, i) => getThumbValueLabel(state, i))
          .join(" – ")
    );
  return <SliderOutputPrimitive data-slot="cell-slider-output" {...(rest as object)} class={cls as never} children={children as never} />;
};

/* -------------------------------------------------------------------------------------------------
 * CellSlider Track / Fill / Thumb
 * -----------------------------------------------------------------------------------------------*/
interface CellSliderTrackProps extends SliderTrackPrimitiveProps {}

const TRACK_STYLE = { position: "absolute", inset: "0" } as const;

const CellSliderTrack = (props: CellSliderTrackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSliderContext);
  const classOf = (): string | ((values: SliderTrackRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).track());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"]) ? (values: SliderTrackRenderProps) => renderClass(classOf(), values) : classOf();
  const { cell } = context;
  if (cell?.isToggle)
    return (
      <CellSliderGrab cell={cell} class={composeSlotClassName(slotsOf(context).track, local.class as string | undefined)}>
        {(rest as { children?: Content }).children}
      </CellSliderGrab>
    );
  const state = useContext(SliderStateContext);
  if (cell && state)
    return (
      <SliderTrackPrimitive
        data-slot="cell-slider-track"
        {...(rest as object)}
        class={cls as never}
        style={(() => ({ ...TRACK_STYLE, ...levels(state, cell) })) as never}
      />
    );
  // The cdk track bag sets `position: relative` inline: the cell track covers the whole cell (`absolute`, inset 0).
  return <SliderTrackPrimitive data-slot="cell-slider-track" style={TRACK_STYLE} {...(rest as object)} class={cls as never} />;
};

/** Released below this share of the way, the cell is off. */
const OFF = 0.04;
/** Turned off from less than this, "back on" means `onValue`: nobody wants 3% again. */
const DIM = 0.05;

/** The track of `tap="toggle"`: the finger takes it where it is. */
const CellSliderGrab = (props: { cell: Cell; class?: string; children?: Content }): JSX.Element => {
  const state = useContext(SliderStateContext)!;
  const { cell } = props;
  const track = createRef<HTMLDivElement>();
  let back: number | undefined;
  const value = (): number => untrack(() => sliderValues(state)[0]!);
  /** Where it goes when it is turned on again. */
  const remember = (): void => {
    const now = value();
    const min = sliderMin(state);
    if (now - min > DIM * (sliderMax(state) - min)) back = now;
  };
  // In one step: nobody sees it "dragging", or the words would change at once.
  const put = (next: number): void =>
    batch(() => {
      setThumbDragging(state, 0, true);
      setThumbValue(state, 0, next);
      setThumbDragging(state, 0, false);
    });
  const press = (): void =>
    untrack(() => {
      if (isSliderDisabled(state)) return;
      tick(8);
      const retry = cell.face() === "unanswered" ? cell.retry() : undefined;
      if (retry) return retry();
      const min = sliderMin(state);
      if (value() <= min) return put(back ?? cell.onValue() ?? sliderMax(state));
      remember();
      put(min);
    });
  let grab: Gesture | undefined;
  const attach = (): Gesture | undefined => {
    const element = untrack(track);
    return element && (grab ??= attachSliderGrab(element, state, { body: element.parentElement, startsBelow: OFF, onGrab: remember, onTap: press }));
  };
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => grab?.destroy());
  const key = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) press();
      return;
    }
    const step = untrack(cell.keyStep);
    const sideways = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const way = sideways === undefined ? { ArrowUp: 1, ArrowDown: -1 }[event.key] : sideways * (getComputedStyle(track()!).direction === "rtl" ? -1 : 1);
    if (!step || !way || untrack(() => isSliderDisabled(state))) return;
    event.preventDefault();
    event.stopPropagation();
    // To the next whole step, also from a value in between.
    put(untrack(() => sliderMin(state) + Math.round((value() - sliderMin(state)) / step + way) * step));
    remember();
  };
  return (
    <div
      ref={track}
      class={props.class}
      data-dragging={isThumbDragging(state, 0) ? "true" : undefined}
      data-slot="cell-slider-track"
      data-snapping={isThumbSnapping(state, 0) ? "true" : undefined}
      style={{ touchAction: "pan-y", ...levels(state, cell) }}
      onKeyDownCapture={key}
      onPointerDown={(event) => attach()?.press(event)}
    >
      {props.children}
    </div>
  );
};

interface CellSliderFillProps extends SliderFillPrimitiveProps {}

const CellSliderFill = (props: CellSliderFillProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSliderContext);
  const classOf = (): string | ((values: SliderFillRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).fill());
  const { cell } = context;
  if (cell) {
    const slots = slotsOf(context);
    return (
      <span aria-hidden="true" class={composeSlotClassName(slots.levels, local.class as string | undefined)} data-slot="cell-slider-levels">
        {cell.hasDevice ? <span class={slots.asked()} data-slot="cell-slider-asked" /> : null}
        <span class={slots.level()} data-slot="cell-slider-fill" />
        <span class={slots.gripFrame()} style={{ "--cell-slider-letters": String(cell.letters) }}>
          <span class={slots.grip()} data-slot="cell-slider-grip" />
        </span>
      </span>
    );
  }
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"]) ? (values: SliderFillRenderProps) => renderClass(classOf(), values) : classOf();
  return <SliderFillPrimitive data-slot="cell-slider-fill" {...(rest as object)} class={cls as never} />;
};

interface CellSliderThumbProps extends SliderThumbPrimitiveProps {}

const CellSliderThumb = (props: CellSliderThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSliderContext);
  const classOf = (): string | ((values: SliderThumbRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).thumb());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"]) ? (values: SliderThumbRenderProps) => renderClass(classOf(), values) : classOf();
  return <SliderThumbPrimitive data-slot="cell-slider-thumb" {...(rest as object)} class={cls as never} />;
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export { CellSliderRoot, CellSliderIcon, CellSliderLabel, CellSliderOutput, CellSliderTrack, CellSliderFill, CellSliderThumb, CellSliderContext };
export type {
  CellSliderRootProps,
  CellSliderIconProps,
  CellSliderLabelProps,
  CellSliderOutputProps,
  CellSliderTrackProps,
  CellSliderFillProps,
  CellSliderThumbProps,
  SliderRenderProps as CellSliderRenderProps,
};
