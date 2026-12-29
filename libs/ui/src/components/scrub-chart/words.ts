import type { ScrubReading } from "@rivetjs/cdk/scrub-chart";
import { computed } from "@rivetjs/reactivity";

import type { ScrubChartState, ScrubPoint } from "./context.ts";
import type { ShapeProps } from "./shape.ts";

/** The props that say how values, labels and changes are written. */
export interface WordsProps {
  /** Writes a value. By default the number in the language of the page. */
  formatValue?: (value: number) => string;
  /** Writes a label. By default the label itself. */
  formatLabel?: (label: string) => string;
  /** The change from one value to another. By default in percent, with a sign. */
  formatChange?: (value: number, from: number) => string;
}

/** What the readout shows at one moment. */
interface Shown {
  /** The value of the last point, as it is written. */
  value: string;
  /** From the first point to the last one, as it is written. */
  change: string;
  /** The label of the point, or of both ends. */
  label: string;
  /** Up is 1, down is -1, neither is 0. */
  direction: -1 | 0 | 1;
  /** The first point of the part on show. */
  from: ScrubPoint | undefined;
  /** The last point of the part on show. */
  to: ScrubPoint | undefined;
}

/** What is shown and said while there is no data. */
const NOTHING: Shown = { value: "", change: "", label: "", direction: 0, from: undefined, to: undefined };

/** The words of one chart, for the eye and for a screen reader. */
interface ChartWords {
  /** What the readout shows, for the parts and the app. */
  chart: ScrubChartState;
  /** Says a reading to a screen reader. */
  spoken: (reading: ScrubReading) => string;
}

/** Writes what is read, or the whole line while nobody reads. */
export function createWords(
  props: WordsProps & Pick<ShapeProps, "data">,
  reading: () => ScrubReading | null,
  locale: string,
): ChartWords {
  /** Writes one value of the data. */
  const valueText = (value: number): string => props.formatValue?.(value) ?? value.toLocaleString(locale);
  /** Writes the label of one point. */
  const labelText = ({ label }: ScrubPoint): string => props.formatLabel?.(label) ?? label;
  /** Writes how much the value changed from one point to another. */
  const changeText = ({ value }: ScrubPoint, { value: from }: ScrubPoint): string =>
    props.formatChange?.(value, from) ?? percentText(value, from, locale);

  const shown = computed((): Shown => {
    const { data } = props;
    if (!data.length) return NOTHING;
    const now = reading();
    const last = data.length - 1;
    // New data may be shorter than what is still being read.
    const [from, to] = [Math.min(now?.from ?? 0, last), Math.min(now?.index ?? last, last)];
    const [first, end] = [data[from]!, data[to]!];
    const isPart = (!now || now.from !== undefined) && from !== to;
    return {
      value: valueText(end.value),
      change: changeText(end, first),
      label: isPart ? `${labelText(first)} – ${labelText(end)}` : labelText(end),
      direction: Math.sign(end.value - first.value) as Shown["direction"],
      from: first,
      to: end,
    };
  });

  const chart: ScrubChartState = {
    reading,
    value: () => shown().value,
    change: () => shown().change,
    label: () => shown().label,
    direction: () => shown().direction,
    from: () => shown().from,
    to: () => shown().to,
  };
  const words: ChartWords = {
    chart,
    spoken({ index, from }) {
      const point = props.data[index];
      if (!point) return "";
      const words = `${labelText(point)}, ${valueText(point.value)}`;
      if (from === undefined) return words;
      const first = props.data[from]!;
      return `${labelText(first)}, ${valueText(first.value)} – ${words}, ${changeText(point, first)}`;
    },
  };
  return words;
}

/** Writes a change in percent, with its sign. Nothing can be said about a change from zero. */
function percentText(value: number, from: number, locale: string): string {
  if (!from) return "";
  const share = (value - from) / Math.abs(from);
  return share.toLocaleString(locale, {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  });
}
