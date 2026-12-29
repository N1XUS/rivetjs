import type { ScrubChartController, ScrubReading } from "@rivetjs/cdk/scrub-chart";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { ChartShape } from "./shape.ts";

/** One value of the line and what it stands for. */
export interface ScrubPoint {
  /** What the point stands for: a date, an hour. */
  label: string;
  /** How high the line is here. */
  value: number;
}

/** What `useScrubChart()` gives a component of yours inside. Without a reading it is the whole line. */
export interface ScrubChartState {
  /** The point or the two points being read, `null` when nobody reads. */
  reading: () => ScrubReading | null;
  /** The value as it is written, `"$118"`. */
  value: () => string;
  /** From the first point of the part on show to the last one, `"+5.4%"`. */
  change: () => string;
  /** The label of the point, or of both ends of the part on show. */
  label: () => string;
  /** Tells whether the part on show goes up, 1, down, -1, or neither. */
  direction: () => -1 | 0 | 1;
  /** The first point of the part on show, for numbers and dates of your own. */
  from: () => ScrubPoint | undefined;
  /** The last point of the part on show, for numbers and dates of your own. */
  to: () => ScrubPoint | undefined;
}

/** What the root shares with its parts, more than an app gets. */
export interface ScrubChartContextValue extends ChartShape {
  /** The part of it that an app may read too. */
  chart: ScrubChartState;
  /** The name of the chart for a screen reader. */
  name: () => string | undefined;
  /** Id of the element that names the chart. */
  namedBy: () => string | undefined;
  /** What the range input says while nobody reads. */
  lastWords: () => string;
  /** The behaviour, attached when somebody asks for it first. */
  attach: () => ScrubChartController | undefined;
  /** Takes over a plot that has come into the page. */
  hold: (plot: HTMLElement) => void;
  /** Lets go of a plot that is gone. Another one may be there already. */
  drop: (plot: HTMLElement | undefined) => void;
}

export const ScrubChartContext = createContext<ScrubChartContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useChart = (part: string): ScrubChartContextValue => {
  const context = useContext(ScrubChartContext);
  if (!context) throw new Error(`${part} outside ScrubChart`);
  return context;
};

/** What is being read, for a component of yours inside. */
export const useScrubChart = (): ScrubChartState => useChart("useScrubChart").chart;
