// Ported from react-aria-components `ColorArea` (packages/react-aria-components/src/ColorArea.tsx), Apache-2.0, © Adobe.
// A color area allows users to adjust two channels of an RGB, HSL or HSB color value against a two-dimensional
// gradient background. Children: `<ColorThumb />`.
// Rivet:
// - state = `createColorAreaState` (`@rivetjs/cdk/color`: plain signals + JSON); `value` = plain value or
//   two-way Signal (string | Color); the hook-local state = `createColorAreaInteraction()`; refs = `ref()`.
// - handlers are inline arrows over the `./behaviour.tsx` free functions (resumable: drag / keys work on a
//   resumed page); the gradient background is an inline style from JS (`colorAreaStyle`).
// - render props are accessors (`isDisabled()`); `state` is the serializable state object.
// - `values` / `defaultValues` (Rivet): several colors, one `<ColorThumb index>` each. Every one is an ordinary area state with its
//   own inputs and drag (two fingers can hold two of them); a press takes the closest. `soloIndex` puts the others to rest on one.
// `render` (RAC DOMRenderProps): given, the attributes object (reactive entries are accessors) goes to `render(attrs, renderProps)` instead of the default element.
import { ColorAreaContext, ColorAreaStateContext } from "./contexts.ts";
import { ref as createRef } from "@rivetjs/runtime/dom";
import { createColorAreaDots, createColorAreaState, getColorAreaDisplayColor, type ColorAreaState } from "../color/area-state.ts";
import { useLocale } from "@rivetjs/cdk/i18n";
import { type DOMRenderProps } from "../utils/render.ts";
import { globalDOMProps, type GlobalDOMAttributes } from "../utils/dom-props.ts";
import { Provider, mergeRefValues, contextProps, renderPropsOf, type RefValue, type RenderProps, type SlotProps } from "../slots/index.tsx";
import { InternalColorThumbContext, type InternalColorThumbContextValue } from "../color-thumb/index.tsx";
import {
  colorAreaGroupLabels,
  colorAreaInputChange,
  colorAreaInputFocus,
  colorAreaInputHidden,
  colorAreaInputLabels,
  colorAreaInputRange,
  colorAreaInputStyle,
  colorAreaInputTabIndex,
  colorAreaInputValue,
  colorAreaInputValueText,
  colorAreaPointerDown,
  colorAreaRoleDescription,
  colorAreaStyle,
  colorAreaThumbFocusIn,
  colorAreaThumbFocusOut,
  colorAreaThumbKeyDown,
  COLOR_AREA_KEYS,
  colorAreaThumbPointerDown,
  colorAreaThumbPlace,
  colorAreaThumbStyle,
  createColorAreaInteraction,
  nearestColorAreaDot,
  type AriaColorAreaOptions,
  type AriaColorAreaProps,
  type ColorAreaDot,
} from "./behaviour.tsx";
import { untrack } from "@rivetjs/reactivity";
import { liveAssign, liveOptions } from "../utils/live.tsx";
import { read, type MaybeAccessor } from "../interactions/utils.ts";
import { isColorAreaDisabled, isOneWay } from "../color/area-state.ts";

export * from "./behaviour.tsx";
export { ColorAreaLine, type ColorAreaLineProps } from "./line.tsx";

export interface ColorAreaRenderProps {
  /**
   * Whether the color area is disabled.
   *
   * @selector [data-disabled]
   */
  isDisabled: () => boolean;
  /** State of the color area. */
  state: ColorAreaState;
}

export interface ColorAreaProps
  extends
    AriaColorAreaProps,
    RenderProps<ColorAreaRenderProps>,
    DOMRenderProps<"div", ColorAreaRenderProps>,
    SlotProps,
    Omit<GlobalDOMAttributes<HTMLDivElement>, "style"> {
  /**
   * The CSS class for the element. A function may be provided to compute the class based on component state.
   *
   * @default 'rv-ColorArea'
   */
  class?: RenderProps<ColorAreaRenderProps>["class"];
  ref?: RefValue<HTMLDivElement>;
}

const OWNED = ["style", "id", "onPointerDown", "render"] as const;

/** `data-disabled` of a live `isDisabled` (a returned arrow: resumable symbol; goes into the spread bag). */
function liveDisabledAttr(state: ColorAreaState): () => "true" | undefined {
  return () => (isColorAreaDisabled(state) ? "true" : undefined);
}

interface Dot extends ColorAreaDot {
  readonly thumb: InternalColorThumbContextValue;
}

/**
 * A color area allows users to adjust two channels of an RGB, HSL or HSB color value against a
 * two-dimensional gradient background.
 */
export function ColorArea(props: ColorAreaProps) {
  // SELECT-B: the body stays in the component (no lowercase helper): the build's boundary facts see only a
  // component's own body, so its handlers / keyed state make an instance with no stateful caller a boundary.
  const [ctxMerged, forwarded] = contextProps(props, props.ref, ColorAreaContext);
  // Live props (P5): `isDisabled` and a controlled `value={c()}` become accessors (the state / handlers read them; the
  // value is never written); the rest of the body is read once (untracked: a prop change never re-creates the area).
  const merged = liveOptions(ctxMerged, ["isDisabled", "soloIndex", "axis"], ["value", "values"]);
  const containerRef = createRef<HTMLDivElement>();
  const { locale, direction } = useLocale();
  const list = createColorAreaDots(merged);
  const state = list ? list.create(0) : createColorAreaState(merged);
  const soloIndex = merged.soloIndex as MaybeAccessor<number | undefined>;
  // A live `isDisabled` is an accessor: the handlers stay attached and check it at event time.
  const isDisabled = merged.isDisabled as MaybeAccessor<boolean | undefined>;
  const disabledFlag = state.disabled ? liveDisabledAttr(state) : undefined;
  const dropHandlers = !disabledFlag && !!isDisabled;
  const base = {
    isDisabled,
    id: merged.id,
    "aria-label": merged["aria-label"],
    "aria-labelledby": merged["aria-labelledby"],
    "aria-describedby": merged["aria-describedby"],
    "aria-details": merged["aria-details"],
    xName: merged.xName,
    yName: merged.yName,
    form: merged.form,
    valueText: merged.valueText,
    containerRef,
    locale,
    direction,
  };

  const values: ColorAreaRenderProps = { state, isDisabled: () => isColorAreaDisabled(state) };
  const rp = renderPropsOf<ColorAreaRenderProps>(merged, { defaultClassName: "rv-ColorArea", values });
  const ownStyle = merged.style;
  const style = () => {
    const solo = list ? read(soloIndex) : undefined;
    // The field belongs to the color in play (its third channel shades it), else to the first one.
    const defaultStyle = colorAreaStyle(base, (solo !== undefined && dots[solo]?.state) || state);
    const computed = typeof ownStyle === "function" ? ownStyle({ state, isDisabled: () => isColorAreaDisabled(state), defaultStyle }) : ownStyle;
    return { ...defaultStyle, ...computed };
  };

  const dots: Dot[] = [];
  const dotOf = (index: number, state: ColorAreaState): Dot => {
    const inputXRef = createRef<HTMLInputElement>();
    const inputYRef = createRef<HTMLInputElement>();
    const label = base["aria-label"];
    const opts: AriaColorAreaOptions = {
      ...base,
      "aria-label": list && label ? `${label} ${index + 1}` : label,
      inputXRef,
      inputYRef,
      interaction: createColorAreaInteraction(),
    };
    const isMerged = () => {
      const solo = list ? read(soloIndex) : undefined;
      return solo !== undefined && solo !== index;
    };
    const seenAt = (): { options: AriaColorAreaOptions; state: ColorAreaState } => (isMerged() && dots[read(soloIndex)!]) || { options: opts, state };
    const roledescription = colorAreaRoleDescription(opts);
    const xLabels = colorAreaInputLabels(opts);
    const yLabels = colorAreaInputLabels(opts);
    // Alone in play it has no number: "Light", not "Light 2".
    const soloLabel = list && label ? colorAreaInputLabels(base)["aria-label"] : undefined;
    const labelOf = () => (soloLabel && read(soloIndex) !== undefined ? { "aria-label": soloLabel } : undefined);
    const describedBy = opts["aria-describedby"];
    const details = opts["aria-details"];
    const xInputProps = () => ({
      ...xLabels,
      ...labelOf(),
      onFocus: (e: FocusEvent) => colorAreaInputFocus(e, opts, state, "x"),
      type: "range",
      ...colorAreaInputRange(opts, state, "x"),
      "aria-roledescription": isOneWay(state) ? undefined : roledescription,
      "aria-valuetext": colorAreaInputValueText(opts, state, "x"),
      "aria-orientation": "horizontal",
      "aria-describedby": describedBy,
      "aria-details": details,
      disabled: read(isDisabled) || isMerged() || undefined,
      value: colorAreaInputValue(state, "x"),
      name: opts.xName,
      form: opts.form,
      tabIndex: colorAreaInputTabIndex(opts, "x"),
      "aria-hidden": colorAreaInputHidden(opts, "x"),
      onChange: (e: Event) => colorAreaInputChange(e, opts, state),
    });
    const yInputProps = () => ({
      ...yLabels,
      ...labelOf(),
      onFocus: (e: FocusEvent) => colorAreaInputFocus(e, opts, state, "y"),
      type: "range",
      ...colorAreaInputRange(opts, state, "y"),
      "aria-roledescription": roledescription,
      "aria-valuetext": colorAreaInputValueText(opts, state, "y"),
      "aria-orientation": "vertical",
      "aria-describedby": describedBy,
      "aria-details": details,
      disabled: read(isDisabled) || isMerged() || isOneWay(state) || undefined,
      value: colorAreaInputValue(state, "y"),
      name: opts.yName,
      form: opts.form,
      tabIndex: colorAreaInputTabIndex(opts, "y"),
      "aria-hidden": colorAreaInputHidden(opts, "y"),
      onChange: (e: Event) => colorAreaInputChange(e, opts, state),
    });
    const thumbProps: Record<string, unknown> = dropHandlers
      ? { role: "presentation" }
      : {
          role: "presentation",
          // Rivet: the keys `colorAreaThumbKeyDown` handles — held by the resume loader while the chunk loads (a cold key
          // must not step the native range inputs).
          "data-rk": COLOR_AREA_KEYS,
          onPointerDown: (e: PointerEvent) => {
            const dot = list ? nearestColorAreaDot(e, dots) : undefined;
            colorAreaThumbPointerDown(e, dot?.options ?? opts, dot?.state ?? state);
          },
          onKeyDown: (e: KeyboardEvent) => colorAreaThumbKeyDown(e, opts, state),
          onFocusIn: (e: FocusEvent) => colorAreaThumbFocusIn(e, opts),
          onFocusOut: (e: FocusEvent) => colorAreaThumbFocusOut(e, opts),
        };
    const thumb: InternalColorThumbContextValue = {
      displayColor: () => getColorAreaDisplayColor(state),
      isDragging: () => state.dragging(),
      thumbProps,
      thumbStyle: () => {
        const { options, state } = seenAt();
        return colorAreaThumbStyle(options, state);
      },
      place: () => {
        const { options, state } = seenAt();
        return colorAreaThumbPlace(options, state);
      },
      inputXRef,
      inputYRef,
      inputStyle: colorAreaInputStyle,
      xInputProps,
      yInputProps,
      isDisabled,
      isMerged,
    };
    return { options: opts, state, thumb, isGone: () => isMerged() || (!!list && index >= list.list().length) };
  };
  // All of them now, not when their thumb renders: on a resumed page a press may come before the thumbs are awake.
  dots.push(dotOf(0, state));
  const dotAt = (index: number): Dot => {
    while (list && dots.length <= index) dots.push(dotOf(dots.length, list.create(dots.length)));
    return dots[index]!;
  };
  if (list) untrack(() => dotAt(Math.max(0, list.list().length - 1)));
  const thumbContext: InternalColorThumbContextValue = list
    ? { ...dots[0]!.thumb, at: (index) => dotAt(index).thumb, count: () => list.list().length }
    : dots[0]!.thumb;

  const groupLabels = colorAreaGroupLabels(base);
  // `data-disabled` goes through the spread bag (a function attribute value outside a spread is not a server binding,
  // and an explicit attribute after the spread would override the bag's key); none is added while enabled (static).
  const disabledAttr = disabledFlag ?? (isDisabled ? "true" : undefined);
  const dom = disabledAttr ? liveAssign(globalDOMProps(merged, OWNED), { "data-disabled": disabledAttr }) : globalDOMProps(merged, OWNED);
  const { onPointerDown } = merged;
  const slot = merged.slot || undefined;
  // The container ref (RA `containerRef`) doubles as the forwarded ref.
  const ref = mergeRefValues(containerRef, forwarded);
  const children = rp.children;
  if (merged.render) {
    const attrs = {
      ...dom,
      ref: ref as never,
      id: groupLabels.id,
      "aria-label": groupLabels["aria-label"],
      "aria-labelledby": groupLabels["aria-labelledby"],
      role: "group",
      class: () => rp.class(),
      style,
      slot,
      "data-disabled": disabledAttr,
      onPointerDown: (e: PointerEvent) => {
        const dot = list ? nearestColorAreaDot(e as never, dots) : dots[0];
        if (dot) colorAreaPointerDown(e as never, dot.options, dot.state);
        onPointerDown?.(e as never);
      },
      children: () => (
        <Provider
          values={[
            [ColorAreaStateContext, state],
            [InternalColorThumbContext, thumbContext],
          ]}
        >
          {children()}
        </Provider>
      ),
    };
    return merged.render(attrs as never, values);
  }
  return (
    <div
      {...dom}
      ref={ref as never}
      id={groupLabels.id}
      aria-label={groupLabels["aria-label"]}
      aria-labelledby={groupLabels["aria-labelledby"]}
      role="group"
      class={rp.class()}
      style={style()}
      slot={slot}
      onPointerDown={(e) => {
        const dot = list ? nearestColorAreaDot(e, dots) : dots[0];
        if (dot) colorAreaPointerDown(e, dot.options, dot.state);
        onPointerDown?.(e);
      }}
    >
      <Provider
        values={[
          [ColorAreaStateContext, state],
          [InternalColorThumbContext, thumbContext],
        ]}
      >
        {children()}
      </Provider>
    </div>
  );
}

export { ColorAreaContext, ColorAreaStateContext };
