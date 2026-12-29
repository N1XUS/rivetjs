import type { Handles } from "./handles.ts";
import type { Moves } from "./moves.ts";
import type { GraphParts, PriceParts } from "./parts.ts";
import type { RangeState } from "./range-state.ts";
import type { Space } from "./space.ts";
import type { PriceRangeOptions } from "./types.ts";
import type { Words } from "./words.ts";

/** Everything the range is made of. `attach.ts` creates it, each module takes what it works with. */
export interface PriceModules {
  /** The parts around the graph, such as the fields. */
  parts: PriceParts;
  /** The graph with the handles and pictures in it. */
  graph: GraphParts;
  /** What the range is now, and what holds it. */
  state: RangeState;
  /** The room of the graph in pixels. */
  space: Space;
  /** The handles, on their way or at rest. */
  handles: Handles;
  /** Everything that is written about the range. */
  words: Words;
  /** The ways to change the range. */
  moves: Moves;
  /** What the app has set and wants to hear. */
  options: PriceRangeOptions;
}

/** The modules that one module works with, by their names. */
export type Uses<Name extends keyof PriceModules> = Pick<PriceModules, Name>;
