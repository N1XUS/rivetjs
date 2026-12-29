import { ownPart, ownParts } from "../gestures/index.tsx";

const KIND = "[data-candle-chart]";

/** The parts of one chart. Those of a chart inside it are not among them. */
export interface CandleParts {
  /** The root, which holds everything. */
  root: HTMLElement;
  /** The box that is dragged and pointed at. */
  plot: HTMLElement;
  /** Where the candles are drawn. */
  canvas: HTMLCanvasElement;
  /** The range input for keys and screen readers, if there is one. */
  input: HTMLInputElement | null;
  /** Looks for a part by the end of its attribute. It may come later or be another one now. */
  find(name: string): HTMLElement | null;
  /** All marks of the app, which stand at a price or a time. */
  marks(): HTMLElement[];
}

/** Finds the parts. The plot and the canvas have to be there. */
export function findParts(root: HTMLElement): CandleParts {
  /** Looks for a part of this chart. */
  const find = <E extends HTMLElement>(name: string): E | null =>
    ownPart<E>(root, KIND, `[data-candle-${name}]`);
  const plot = find("plot");
  const canvas = find<HTMLCanvasElement>("canvas");
  if (!plot || !canvas) {
    throw new Error("attachCandleChart: the root needs [data-candle-plot] with a [data-candle-canvas]");
  }
  const parts: CandleParts = {
    root,
    plot,
    canvas,
    input: find<HTMLInputElement>("input"),
    find,
    marks: () => ownParts(root, KIND, "[data-candle-mark]"),
  };
  return parts;
}
