// The chosen value of a field that changes with motion: the on-demand side of `@rivetjs/cdk/value-motion`. It is asked for when the field is
// touched for the first time, so it is there when something is chosen; a choice made before that changes the value at once.
import type { ValueMotion } from "@rivetjs/cdk/value-motion";

let attach: ValueMotion | undefined;

/** `motion` of the cdk `SelectValue`. */
export const moveValue: ValueMotion = (element) => {
  if (attach) return attach(element);
  let motion: ReturnType<ValueMotion> | undefined;
  let isGone = false;
  void import("@rivetjs/cdk/value-motion").then((module) => {
    attach = module.attachValueMotion;
    if (!isGone) motion = attach(element);
  });
  return {
    destroy() {
      isGone = true;
      motion?.destroy();
    },
  };
};
