import { reducesMotion } from "../gestures/utils.ts";

/** Tells whether changes happen at once here: the person asked the system for that, or the app asked the shell (`data-reduce-motion`). */
export const isStill = (element: Element): boolean =>
  reducesMotion() || element.closest("[data-reduce-motion]") !== null;
