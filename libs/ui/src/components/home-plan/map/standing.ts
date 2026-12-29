import { HOME_MAP_MATRIX } from "@rivetjs/cdk/home-plan";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

const [, B, , D] = HOME_MAP_MATRIX;

/** Something that stands on the ground and hides what is behind it. */
export interface Standing {
  /** How far in front it is. The largest one is drawn last. */
  depth: number;
  /** Draws it, once its turn has come. */
  draw: () => JSX.Element;
}

/** Lets something stand at a point of the ground. */
export const standAt = (x: number, y: number, draw: () => JSX.Element): Standing => ({
  depth: x * B + y * D,
  draw,
});
