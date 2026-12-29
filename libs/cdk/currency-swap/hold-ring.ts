import { clamp, reducesMotion } from "../gestures/index.tsx";

/** A ring whose line gets shorter while a rate is held. Nothing is drawn without a ring. */
export function createHoldRing(ring: SVGGeometryElement | null | undefined) {
  let shrinking: Animation | undefined;

  /** Starts the way of the line from the whole ring to nothing. */
  const createShrinking = (circle: SVGGeometryElement, duration: number): Animation => {
    const length = circle.getTotalLength();
    // Only while the ring moves: round caps would leave a dot at rest.
    const strokeDasharray = `${length} ${length}`;
    const frames = [
      { strokeDasharray, strokeDashoffset: 0 },
      { strokeDasharray, strokeDashoffset: length },
    ];
    return circle.animate(frames, { duration, fill: "forwards" });
  };

  return {
    /** Shows how much of the time is left, and lets the line run on or stand. */
    show(left: number, duration: number, isRunning: boolean): void {
      if (typeof ring?.animate !== "function") return;
      shrinking ??= createShrinking(ring, duration);
      shrinking.currentTime = clamp(duration - left, 0, duration);
      if (isRunning && !reducesMotion()) shrinking.play();
      else shrinking.pause();
    },

    /** Gives the ring its whole line back. */
    destroy: () => shrinking?.cancel(),
  };
}
