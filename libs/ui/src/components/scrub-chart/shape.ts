import { computed, untrack } from "@rivetjs/reactivity";

import { areaPath, extent, linearPath, monotonePath } from "../chart/chart-math.ts";
import type { ScrubPoint } from "./context.ts";

/** Free space above and below the line, in percent of the height. The dot needs it. */
const PADDING = 5;
/** Free space at both sides of a chart from edge to edge, in percent of the width: room for half a dot on a small phone. */
const SIDE = 2.5;

/** The props that decide where the line runs. */
export interface ShapeProps {
  /** In the order they are drawn, with the same distance between them. */
  data: readonly ScrubPoint[];
  /** The lowest value of the box. By default the smallest one of the data. */
  min?: number;
  /** The highest value of the box. By default the largest one of the data. */
  max?: number;
  /** How the line goes from point to point. @default "smooth" */
  curve?: "smooth" | "linear";
  /**
   * Line and area run to both edges of the box, for a chart as wide as the screen or the card it is in. The first and the
   * last point stay a little inside, so no dot is cut off. `--scrub-chart-ground` lets the area run on below the box.
   * @default false
   */
  isEdgeToEdge?: boolean;
}

/** A place in the box, as a part of its width and height. */
interface BoxPoint {
  /** From the left edge of the box to the right one. */
  x: number;
  /** From the top edge of the box to the bottom one. */
  y: number;
}

/** The line as places and paths, in a box of 100 by 100 that is stretched to any size. */
export interface ChartShape {
  /** Where the points of the data are in the box, in percent. */
  points: () => readonly BoxPoint[];
  /** The path of the line itself. */
  line: () => string;
  /** The path of the area below the line. */
  area: () => string;
}

/** Works out where the points are and how the line runs, again only when the data or the box change. */
export function createShape(props: ShapeProps): ChartShape {
  const points = computed(() => placePoints(props));
  const drawing = computed(() => (props.isEdgeToEdge ? withEntry(points()) : points()));
  const line = computed(() => (props.curve === "linear" ? linearPath(drawing()) : monotonePath(drawing())));

  const shape: ChartShape = {
    points,
    line,
    area() {
      const last = drawing().at(-1);
      if (!props.isEdgeToEdge || !last) return areaPath(line(), drawing(), 100);
      // Twice as deep as the box: the style cuts it where `--scrub-chart-ground` ends.
      const ends = [drawing()[0]!, { x: 100, y: last.y }];
      return areaPath(`${line()} L100 ${+last.y.toFixed(2)}`, ends, 1000);
    },
  };
  return shape;
}

/** The points as parts of the box, 0 to 1. A finger asks several times per move, so they are worked out once per drawing. */
export function createPlaces(points: ChartShape["points"]): () => readonly BoxPoint[] {
  let from: readonly BoxPoint[] | undefined;
  let places: readonly BoxPoint[] = [];
  return () => {
    const now = untrack(points);
    if (now !== from) {
      from = now;
      places = now.map(({ x, y }) => ({ x: x / 100, y: y / 100 }));
    }
    return places;
  };
}

/** Places each value of the data in the box, the lowest one at the bottom. */
function placePoints({ data, min: givenMin, max: givenMax, isEdgeToEdge }: ShapeProps): BoxPoint[] {
  const [low, high] = extent(data.map((point) => point.value));
  const min = givenMin ?? low;
  const range = (givenMax ?? high) - min;
  const side = isEdgeToEdge ? SIDE : 0;
  return data.map((point, i) => ({
    x: data.length > 1 ? side + (i / (data.length - 1)) * (100 - 2 * side) : 50,
    y: range ? 100 - PADDING - ((point.value - min) / range) * (100 - 2 * PADDING) : 50,
  }));
}

/**
 * From edge to edge the line comes in from the left, in the direction it goes on. It ends at the last point: nothing is known
 * after it.
 */
function withEntry(points: BoxPoint[]): BoxPoint[] {
  const [first, second] = points;
  if (!first || !second) return points;
  const y = first.y - ((second.y - first.y) * first.x) / (second.x - first.x);
  return [{ x: 0, y: Math.min(100 - PADDING, Math.max(PADDING, y)) }, ...points];
}
