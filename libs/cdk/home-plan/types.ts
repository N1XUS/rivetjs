import type { HomePlanShape } from "./plan.ts";
import type { HomePlanStates } from "./states.ts";
import type { HomeTurnOptions } from "./turn.ts";

/** What a home on a canvas reads. It asks for these again with every `update`. */
export interface HomePlanOptions extends HomeTurnOptions {
  /** The home at the beginning. `setPlan` brings another one. */
  readonly plan: HomePlanShape;
  /** What is true, asked and unanswered, by the id of the device. */
  readonly states: HomePlanStates;
  /** Id of the open room, nothing for the whole home. */
  readonly room?: string | null | undefined;
  /** Whether the home stands up instead of lying flat. */
  readonly is3d?: boolean | undefined;
  /** How much sun comes through the windows, 0 to 1. @default 1 */
  readonly daylight?: number | undefined;
  /** Space at the top that the flat plan leaves free, in pixels. @default 0 */
  readonly top?: number | undefined;
}

/** What an app does with a home on a canvas. */
export interface HomePlanController {
  /** Reads all options again and moves to them. */
  update(): void;
  /**
   * Shows another plan: a home that is edited, another floor. Turn, view and the open room stay, and everything that keeps its id keeps
   * its light and its way. A room that is gone is left.
   */
  setPlan(plan: HomePlanShape): void;
  /** Turns the home by some degrees. */
  turnBy(degrees: number): void;
  /** Stops everything and lets go of the root. */
  destroy(): void;
}
