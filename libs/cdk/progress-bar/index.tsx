// Ported from react-aria-components `ProgressBar` (packages/react-aria-components/src/ProgressBar.tsx), Apache-2.0, © Adobe.
// Progress bars show either determinate or indeterminate progress of an operation over time.
// Rivet:
// - render props are accessors (`{({ percentage, valueText }) => <div style={{ width: percentage() + "%" }} />}`);
//   `class` / `style` may be functions of them (RAC `className` → `class`).
// - the label: `<Label>` inside gets `{ id, elementType: "span" }` from `LabelContext`; `aria-labelledby` points
//   at it while it is attached (`createSlot`: server render assumes it is, when no `aria-label` / `aria-labelledby`).
// - `value` / `minValue` / `maxValue` / `valueLabel` / `isIndeterminate` accept accessors (`value={() => progress()}`):
//   the aria attributes and render props update in their bindings (the component runs once).
// `render` (RAC DOMRenderProps): given, the attributes object (reactive entries are accessors) goes to `render(attrs, renderProps)` instead of the default element.
import { untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import { type DOMRenderProps } from "../utils/render.ts";
import type { GlobalDOMAttributes } from "../utils/dom-props.ts";
import { contextProps, type ContextValue, type RefValue, type ClassNameOrFunction, type RenderProps, type SlotProps } from "../slots/index.tsx";
import { LabelContext } from "../label/index.tsx";
import { ProgressBarContext } from "./context.ts";
import type { ProgressMotion } from "./motion.ts";
import { barAttributes, barState } from "./bar-state.tsx";
import type { AriaProgressBarProps } from "./behaviour.tsx";

export { progressMotion } from "./motion.ts";
export type { ProgressMotion, ProgressMotionOptions, ProgressMover } from "./motion.ts";
export { progressBarProps, percentageOf, type AriaProgressBarProps, type ProgressBarAria } from "./behaviour.tsx";

export interface ProgressBarRenderProps {
  /** The value as a percentage between the minimum and maximum (undefined while indeterminate). */
  percentage: () => number | undefined;
  /**
   * A formatted version of the value.
   *
   * @selector [aria-valuetext]
   */
  valueText: () => string | undefined;
  /**
   * Whether the progress bar is indeterminate.
   *
   * @selector :not([aria-valuenow])
   */
  isIndeterminate: () => boolean;
}

export interface ProgressBarProps
  extends
    Omit<AriaProgressBarProps, "label">,
    RenderProps<ProgressBarRenderProps>,
    DOMRenderProps<"div", ProgressBarRenderProps>,
    SlotProps,
    Omit<GlobalDOMAttributes<HTMLDivElement>, "style"> {
  ref?: RefValue<HTMLDivElement>;
  /**
   * Moves the fill and the number to a new value (`progressMotion()`). The value is there at once
   * either way. Read once at mount.
   */
  motion?: ProgressMotion;
  /**
   * The CSS class for the element. A function may be provided to compute the class based on component state.
   *
   * @default 'rv-ProgressBar'
   */
  class?: ClassNameOrFunction<ProgressBarRenderProps>;
}

/** RAC `ProgressBarContext`: `./context.ts` (Button imports it from there). */
export { ProgressBarContext };

/**
 * Progress bars show either determinate or indeterminate progress of an operation
 * over time.
 */
export function ProgressBar(props: ProgressBarProps) {
  // Live props (P5): the value props become accessors (the bag reads them with `read` in bindings), class / style /
  // children from a live view; the rest of the body is read once (untracked).
  return untrack(() => progressBar(props));
}

function progressBar(props: ProgressBarProps) {
  const [ctxMerged, ref] = contextProps(props, props.ref, ProgressBarContext);
  const bar = barState(ctxMerged, ref, "rv-ProgressBar");
  // Read in the attribute: the name may change with the work ("Drawing" → "Sharpening").
  const ariaLabel = () => props["aria-label"] ?? bar.name;
  const content = () => (
    <Provider token={LabelContext} value={bar.labelValue}>
      {bar.rp.children()}
    </Provider>
  );
  const render = bar.merged.render;
  if (render) return render(barAttributes(bar, { role: "progressbar", ariaLabel }, content) as never, bar.values as never);
  return (
    <div
      {...bar.dom}
      ref={bar.ref as never}
      id={bar.id}
      role="progressbar"
      class={bar.rp.class()}
      style={bar.rp.style()}
      slot={bar.slot}
      aria-label={ariaLabel()}
      aria-labelledby={bar.nameOfLabel()}
      aria-describedby={bar.describedBy}
      aria-details={bar.details}
      aria-valuenow={bar.valueNow()}
      aria-valuemin={bar.valueMin()}
      aria-valuemax={bar.valueMax()}
      aria-valuetext={bar.valueText()}
    >
      <Provider token={LabelContext} value={bar.labelValue}>
        {bar.rp.children()}
      </Provider>
    </div>
  );
}
