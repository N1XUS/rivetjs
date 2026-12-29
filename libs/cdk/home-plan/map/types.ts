import type { Rgb } from "../../light-tone/tone.ts";
import type { Paint } from "../colors.ts";
import type { GardenPaint } from "../garden/colors.ts";
import type { HomePlanShape } from "../plan.ts";
import type { HomeMapPlace } from "./view.ts";

/** What the drawings of a part get. */
export interface HomeMapLook {
  /** Whether the map lies on a dark card. */
  isDark: boolean;
  /** The colors of the home, in numbers. */
  home: Paint;
  /** The colors of the garden, in numbers. */
  garden: GardenPaint;
  /** The accent color of the app. */
  accent: Rgb;
  /** The color of something that did not answer. */
  lost: Rgb;
  /** One pixel in units of the plan. */
  one: number;
  /** How much of the garden is there: 0 only the home, 1 the garden with it. */
  share: number;
  /** Pixels for one unit of the plan. */
  scale: number;
  /** Width of the canvas in CSS pixels. */
  width: number;
  /** Height of the canvas in CSS pixels. */
  height: number;
  /** Finds the pixel of a point of the plan, `z` above the ground. */
  at(x: number, y: number, z?: number): [number, number];
  /** Draws on the ground, or `z` above it, in units of the plan. */
  onFloor(context: CanvasRenderingContext2D, paint: () => void, z?: number): void;
}

/** What a map reads, and what draws into it. */
export interface HomeMapOptions {
  /** The home with its garden. Read once. */
  readonly plan: HomePlanShape;
  /** What is shown, the home or the whole ground. @default "garden" when the plan has one */
  readonly place?: HomeMapPlace | undefined;
  /** Runs before every picture. `true` while something moves. */
  step?(delta: number): boolean;
  /** Draws on the ground, under all that stands, in units of the plan. */
  under?(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  /**
   * Draws over everything, in pixels. On `[data-home-map-top]` when there is one: a second canvas that lies over the buttons as well.
   */
  over?(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  /** Called when the ground of a room or a zone was pressed. */
  onPress?(id: string, event: MouseEvent): void;
}

/** What a component does with its map. */
export interface HomeMapController {
  /** Reads the options again and moves to them. */
  update(): void;
  /** Draws again, because something of yours has changed. */
  wake(): void;
  /** Stops everything and lets go of the root. */
  destroy(): void;
}
