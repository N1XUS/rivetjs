// The state that `ProgressBar` and `Meter` share: a value in a range, its text and the label inside.
// Ported from react-aria-components `ProgressBar` / `Meter`, Apache-2.0, © Adobe.
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { bindRef } from "@rivetjs/runtime/dom";
import { hasLive, liveOptions, liveView } from "../utils/live.tsx";
import { globalDOMProps } from "../utils/dom-props.ts";
import { createSlot, renderPropsOf, type RefValue } from "../slots/index.tsx";
import { read } from "../interactions/utils.ts";
import type { ProgressBarProps } from "./index.tsx";
import { percentageOfProps, progressBarProps, type AriaProgressBarProps } from "./behaviour.tsx";

const OWNED = ["style", "render"] as const;
/** Props made accessors when they are live, so that the bag reads them in its bindings. */
const LIVE_KEYS = ["value", "minValue", "maxValue", "valueLabel", "isIndeterminate", "formatOptions"] as const;

/** Works out what a bar shows. `ctxMerged` are its props with those of the context around it. */
export function barState(ctxMerged: ProgressBarProps, ref: RefValue<HTMLDivElement> | undefined, className: string) {
  const merged = hasLive(ctxMerged) ? liveOptions(ctxMerged, LIVE_KEYS as never) : ctxMerged;
  const indeterminate = merged.isIndeterminate;
  const isIndeterminate = () => !!read(indeterminate);

  const initialLabel = !merged["aria-label"] && !merged["aria-labelledby"];
  const [labelRef, hasLabel] = createSlot(initialLabel);
  // `children` left out: the bag's accessors (`aria-valuetext`, a render prop) must not capture them (resumed pages).
  const { progressBarProps: barProps, labelProps, textAt } = progressBarProps({ ...merged, children: undefined, label: initialLabel } as AriaProgressBarProps);
  const labelledBy = barProps["aria-labelledby"];

  // Calculate the width of the progress bar as a percentage
  // A narrow view of the range keys (not `merged`: the render props' `percentage` would capture the children too).
  const range = liveView(merged, ["value", "minValue", "maxValue"]);
  const percentage = () => (isIndeterminate() ? undefined : percentageOfProps(range));
  const valueText = barProps["aria-valuetext"];

  const values = { percentage, valueText, isIndeterminate };
  const rp = renderPropsOf(merged, { defaultClassName: className, values });

  const dom = globalDOMProps(merged, OWNED);
  const slot = merged.slot || undefined;
  const { id } = barProps;
  const describedBy = barProps["aria-describedby"];
  const details = barProps["aria-details"];
  const name = barProps["aria-label"];
  const mover = merged.motion?.();
  // Told here: right before the value is written, whoever wrote it and also on the first run of a page that wakes up.
  const valueNow = mover ? () => (mover.to(percentage(), textAt), barProps["aria-valuenow"]()) : barProps["aria-valuenow"];
  const valueMin = barProps["aria-valuemin"];
  const valueMax = barProps["aria-valuemax"];
  const labelValue = { id: labelProps.id, ref: labelRef, elementType: "span" };
  const own = mover ? (element: HTMLDivElement) => (mover.on(element), bindRef(element, ref as never)) : ref;
  const nameOfLabel = () => (initialLabel ? (hasLabel() ? labelledBy : undefined) : labelledBy);
  return { merged, values, rp, dom, slot, id, ref: own, labelValue, name, nameOfLabel, describedBy, details, valueNow, valueMin, valueMax, valueText };
}

/** What tells a progress bar from a meter in the attributes. */
interface BarNaming {
  /** What a screen reader calls the element. */
  role: "progressbar" | "meter";
  /** The name of the bar, when it is not given by a label inside. */
  ariaLabel: string | undefined | (() => string | undefined);
}

/** The attributes for a `render` function of the app, the changing ones as accessors. `content` draws the inside. */
export const barAttributes = (bar: ReturnType<typeof barState>, { role, ariaLabel }: BarNaming, content: () => JSX.Element) => ({
  ...bar.dom,
  ref: bar.ref as never,
  id: bar.id,
  role,
  class: () => bar.rp.class(),
  style: () => bar.rp.style(),
  slot: bar.slot,
  "aria-label": ariaLabel,
  "aria-labelledby": bar.nameOfLabel,
  "aria-describedby": bar.describedBy,
  "aria-details": bar.details,
  "aria-valuenow": bar.valueNow,
  "aria-valuemin": bar.valueMin,
  "aria-valuemax": bar.valueMax,
  "aria-valuetext": bar.valueText,
  children: content,
});
