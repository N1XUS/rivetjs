import { clamp } from "../gestures/index.tsx";
import { MARGIN, px } from "./pixels.ts";

/** Where the shape rests on the screen, in pixels. */
interface ShapeOnScreen {
  /** Its left edge, from the left of the screen. */
  left: number;
  /** Its width at the end of the change. */
  width: number;
  /** The width of the whole screen. */
  screen: number;
}

/** Puts the reason of a failure beside the shape if it fits there, else under it; never over the edge of the screen. */
export function placeError(
  root: HTMLElement,
  error: HTMLElement,
  side: "bottom" | "end",
  { left, width, screen }: ShapeOnScreen,
): void {
  root.dataset.errorSide = side;
  root.style.removeProperty("--morph-button-error-shift");
  const box = error.getBoundingClientRect();
  if (!box.width) return;
  if (side === "end") {
    const fitsBeside = box.left >= 0 && box.right <= screen;
    if (fitsBeside) return;
    root.dataset.errorSide = "bottom";
  }
  // Under the shape it may be as wide as another line lets it be.
  const half = error.getBoundingClientRect().width / 2;
  const middle = left + width / 2;
  const furthestLeft = Math.min(MARGIN, left) + half;
  const furthestRight = screen - Math.min(MARGIN, screen - left - width) - half;
  const shift = clamp(middle, furthestLeft, furthestRight) - middle;
  if (shift) root.style.setProperty("--morph-button-error-shift", px(shift));
}
