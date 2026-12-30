// Ported from react-aria-components `Meter` (packages/react-aria-components/src/Meter.tsx), Apache-2.0, © Adobe.
// A meter represents a quantity within a known range, or a fractional value.
// Rivet:
// - render props are accessors (`{({ percentage, valueText }) => <div style={{ width: percentage() + "%" }} />}`);
//   `class` / `style` may be functions of them (RAC `className` → `class`).
// - the label: `<Label>` inside gets `{ id, elementType: "span" }` from `LabelContext`; `aria-labelledby` points
//   at it while it is attached (`createSlot`: server render assumes it is, when no `aria-label` / `aria-labelledby`).
// - `value` / `minValue` / `maxValue` / `valueLabel` accept accessors (`value={() => progress()}`):
//   the aria attributes and render props update in their bindings (the component runs once).
// `render` (RAC DOMRenderProps): given, the attributes object (reactive entries are accessors) goes to `render(attrs, renderProps)` instead of the default element.
import { createContext, untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import { type DOMRenderProps } from "../utils/render.ts";
import type { GlobalDOMAttributes } from "../utils/dom-props.ts";
import { contextProps, type ContextValue, type RefValue, type ClassNameOrFunction, type RenderProps, type SlotProps } from "../slots/index.tsx";
import { LabelContext } from "../label/index.tsx";
import type { ProgressMotion } from "../progress-bar/motion.ts";
import { barAttributes, barState } from "../progress-bar/bar-state.tsx";
import type { AriaMeterProps } from "./behaviour.tsx";

export { progressMotion } from "../progress-bar/motion.ts";
export type { ProgressMotion, ProgressMotionOptions } from "../progress-bar/motion.ts";
export { meterProps, type AriaMeterProps, type MeterAria } from "./behaviour.tsx";

export interface MeterRenderProps {
  /** The value as a percentage between the minimum and maximum. */
  percentage: () => number;
  /**
   * A formatted version of the value.
   *
   * @selector [aria-valuetext]
   */
  valueText: () => string | undefined;
}

export interface MeterProps
  extends
    Omit<AriaMeterProps, "label">,
    RenderProps<MeterRenderProps>,
    DOMRenderProps<"div", MeterRenderProps>,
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
   * @default 'rv-Meter'
   */
  class?: ClassNameOrFunction<MeterRenderProps>;
}

/** RAC `MeterContext`. */
export const MeterContext = createContext<ContextValue<MeterProps, HTMLDivElement>>(null);

/**
 * A meter represents a quantity within a known range, or a fractional value.
 */
export function Meter(props: MeterProps) {
  // Live props (P5): the value props become accessors (the bag reads them with `read` in bindings), class / style /
  // children from a live view; the rest of the body is read once (untracked).
  return untrack(() => meter(props));
}

function meter(props: MeterProps) {
  const [ctxMerged, ref] = contextProps(props, props.ref, MeterContext);
  const bar = barState(ctxMerged as never, ref, "rv-Meter");
  const ariaLabel = bar.name;
  const content = () => (
    <Provider token={LabelContext} value={bar.labelValue}>
      {bar.rp.children()}
    </Provider>
  );
  const render = bar.merged.render;
  if (render) return render(barAttributes(bar, { role: "meter", ariaLabel }, content) as never, bar.values as never);
  return (
    <div
      {...bar.dom}
      ref={bar.ref as never}
      id={bar.id}
      role="meter"
      class={bar.rp.class()}
      style={bar.rp.style()}
      slot={bar.slot}
      aria-label={ariaLabel}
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
