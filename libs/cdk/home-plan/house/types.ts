import type { HomeLayer } from "../layer/types.ts";
import type { HomeHouse, HomePlanShape } from "../plan.ts";
import type { HomePlanController, HomePlanOptions } from "../types.ts";

/** What a house on a canvas reads. It asks for these again with every `update`. */
export interface HomeHouseOptions extends Omit<HomePlanOptions, "plan"> {
  /** The home at the beginning. `setPlan` brings another one. */
  readonly plan: HomePlanShape | HomeHouse;
  /** Id of the floor that is looked at. The floor of the open room goes first. @default the lowest one */
  readonly floor?: string | null | undefined;
  /** Whether all floors are seen at once, slid apart. */
  readonly isWhole?: boolean | undefined;
  /** Drawings of the app in the house. The same array means the same drawings. */
  readonly layers?: readonly HomeLayer[] | undefined;
  /** Whether people may bring the house closer. */
  readonly isZoomable?: boolean | undefined;
  /** Called when somebody chose a floor. While the rail is pulled, for every floor on the way. */
  onFloor?(id: string): void;
  /** Called when somebody left the view of all floors. */
  onWhole?(isWhole: boolean): void;
  /** Called when the open room was left with two fingers, or by going to another floor. */
  onRoom?(id: string | null): void;
  /** Called with how close it goes, 1 for the whole picture. */
  onZoom?(scale: number): void;
  /** Runs a picture with layers, `frame` too: a place to notice what they read. */
  track?(run: () => void): void;
}

/** What an app does with a house on a canvas. */
export interface HomeHouseController extends Omit<HomePlanController, "setPlan"> {
  /** Shows another home. Everything that keeps its id keeps its light and its way. */
  setPlan(plan: HomePlanShape | HomeHouse): void;
  /** Draws again, because a layer has changed. */
  wake(): void;
  /** Goes closer (above 1) or farther (below). */
  zoomBy(factor: number): void;
  /** Goes back to the whole picture. */
  resetZoom(): void;
}
