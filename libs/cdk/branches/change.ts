import type { Leaving } from "./leaving.ts";
import type { Scene, Sight } from "./scene.ts";
import type { BranchesView } from "./types.ts";

/** The way from the last picture to the next one, as every step of it needs to know it. */
export interface Change {
  /** What is on the page; its `view` is the next picture already. */
  scene: Scene;
  /** The picture the page showed before. */
  last: BranchesView;
  /** What was remembered of the last picture. */
  leaving: Leaving;
  /** Tells whether a height is on the screen or close to it. */
  isNear: Sight;
  /** The rows the page has drawn, by the id of their commit. */
  rows: ReadonlyMap<string, HTMLElement>;
}
