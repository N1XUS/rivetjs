// The motion of a code in boxes: the on-demand side of `@rivetjs/cdk/code-motion`. It is asked for when the field is touched for the first time;
// what happens before it is there happens at once.
import type { attachCodeMotion } from "@rivetjs/cdk/code-motion";

const PARTS = {
  slot: "[data-slot=input-otp-slot]",
  value: "[data-slot=input-otp-slot-value]",
  result: "[data-slot=input-otp-result]",
  char: ".input-otp__result-char",
  plate: ".input-otp__result-plate",
  mark: ".input-otp__result-icon",
};

let attach: typeof attachCodeMotion | undefined;
let asked: Promise<void> | undefined;

/** Watches the boxes in `container` from now on. Returns what ends it. */
export function moveCode(container: HTMLElement, isAnimated: boolean): () => void {
  asked ??= import("@rivetjs/cdk/code-motion").then((module) => void (attach = module.attachCodeMotion));
  let motion: { destroy(): void } | undefined;
  let isGone = false;
  const start = (): void => {
    if (!isGone) motion = attach!(container, PARTS, { isAnimated });
  };
  if (attach) start();
  else void asked.then(start);
  return () => {
    isGone = true;
    motion?.destroy();
  };
}
