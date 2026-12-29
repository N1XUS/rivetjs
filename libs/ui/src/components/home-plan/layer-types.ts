import type { HomeLayer } from "@rivetjs/cdk/home-plan";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

/** Something of yours at a point of the home, that comes and goes with its layer. It never leaves the card. */
export interface HomePlanPin {
  /** Where it stands, in units of the plan. */
  at: readonly [x: number, y: number];
  /** How high above the floor in 3D, in units of the plan. @default 0 */
  height?: number;
  /** Id of the floor it is on. @default the lowest one */
  floor?: string;
  /** Text on a small plate. It changes letter by letter. */
  text?: string | (() => string);
  /** Markup of your own, without a plate. */
  children?: () => Content;
}

/** A drawing of your own in the home. */
export interface HomePlanLayer extends HomeLayer {
  /** Plates or markup of yours that stand over the drawing. */
  pins?: readonly HomePlanPin[];
}

/** Whether the app shows a layer now. */
export const isLayerShown = (layer: HomeLayer): boolean => layer.isShown?.() ?? true;
