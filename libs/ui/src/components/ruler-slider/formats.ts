import type { RulerRange } from "@rivetjs/cdk/ruler-slider";

import type { RulerSliderRootProps } from "./ruler-slider.tsx";

/** The values of a ruler, and how each of them is written. */
export interface RulerFormats {
  /** First and last value, and the step between two marks. */
  range: () => RulerRange;
  /** The number above the ruler. */
  text: (at: number) => string;
  /** The label beside a long mark. */
  label: (at: number) => string;
  /** What a screen reader hears. */
  spoken: (at: number) => string;
}

/** The props of the root that say how values are written. */
type FormatProps = Pick<
  RulerSliderRootProps,
  "formatLabel" | "formatValue" | "max" | "min" | "step" | "unit" | "valueText"
>;

/** Uses the formats of the app, and the ones of the language where it gives none. */
export function createFormats(props: FormatProps, locale: string): RulerFormats {
  /** First and last value, and the step between two marks. */
  const range = (): RulerRange => ({ min: props.min ?? 0, max: props.max ?? 100, step: props.step ?? 1 });
  /** Without needless zeros, unless the app says otherwise. */
  const label = (at: number): string =>
    props.formatLabel?.(at) ?? at.toLocaleString(locale, { maximumFractionDigits: 10 });
  /** With as many decimals as the step has, unless the app says otherwise. */
  const text = (at: number): string => {
    if (props.formatValue) return props.formatValue(at);
    const decimals = String(range().step).split(".")[1]?.length ?? 0;
    return at.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };
  /** The number and its unit, unless the app says otherwise. */
  const spoken = (at: number): string =>
    props.valueText?.(at) ?? (props.unit ? `${text(at)} ${props.unit}` : text(at));
  return { range, text, label, spoken };
}
