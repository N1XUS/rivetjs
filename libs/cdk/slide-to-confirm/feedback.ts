import { reducesMotion, tick } from "../gestures/index.tsx";
import type { SlideToConfirmOptions } from "./types.ts";

/** A tick in the hand, unless the app wants none. */
export function buzz(options: SlideToConfirmOptions, ms: number): void {
  if (!options.isSilent) tick(ms);
}

/** Shakes the bar for a failure. */
export function shake(root: HTMLElement): void {
  if (reducesMotion()) return;
  root.animate?.(
    [0, -8, 6, -3, 0].map((shift) => ({ transform: `translateX(${shift}px)` })),
    { duration: 400, easing: "cubic-bezier(0.2, 0, 0, 1)" },
  );
}
