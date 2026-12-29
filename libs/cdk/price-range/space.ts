import type { GraphSize } from "./graph.ts";
import type { GraphParts } from "./parts.ts";

/** The numbers run as if there were a graph of this width when there is none. */
const WIDTH_WITHOUT_GRAPH = 300;

/** How much room the graph has, in pixels. */
export interface Space {
  /** Width of the scale, from one end to the other. */
  width: number;
  /** The box the pictures are stretched over. */
  size: GraphSize;
  /** How far the graph goes on beside the scale. */
  inset: number;
  /** Reads the room from the page. Once for a whole motion, not on every frame. */
  measure(): void;
}

/** Creates the room, not measured yet. */
export function createSpace({ base, plot }: GraphParts): Space {
  const space: Space = {
    width: 1,
    size: { width: 1, height: 1 },
    inset: 0,
    measure() {
      if (!plot || !base) {
        space.width = WIDTH_WITHOUT_GRAPH;
        return;
      }
      space.size = {
        width: plot.clientWidth || 1,
        height: base.getBoundingClientRect().height || 1,
      };
      space.width = space.size.width;
      space.inset = plot.offsetLeft;
    },
  };
  return space;
}
