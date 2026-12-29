/** How much of what is seen one press goes on, so that a part of the old tabs stays in sight. */
const STEP = 0.8;

/** Where a strip stands along its own direction, and how far it can go. */
interface Reach {
  /** Where it stands now, negative from right to left. */
  at: number;
  /** How much of it is seen at once. */
  size: number;
  /** The place at its end, negative from right to left. */
  end: number;
}

/** Measures a strip. From right to left the browser counts from 0 at the right down to a negative number. */
const reachOf = (strip: HTMLElement, isVertical: boolean): Reach => {
  if (isVertical) {
    const { clientHeight: size, scrollHeight, scrollTop: at } = strip;
    return { at, size, end: Math.max(0, scrollHeight - size) };
  }
  const { clientWidth: size, scrollWidth, scrollLeft: at } = strip;
  const isRTL = getComputedStyle(strip).direction === "rtl";
  return { at, size, end: Math.max(0, scrollWidth - size) * (isRTL ? -1 : 1) };
};

/**
 * Scrolls the strip beside a scroll button, on (1) or back (-1). The place it goes to is never past an end: Safari on iOS would stop a
 * smooth scroll too early.
 */
export const scrollStrip = (button: HTMLElement, direction: 1 | -1, isVertical: boolean): void => {
  const strip = button.parentElement?.firstElementChild as HTMLElement | null | undefined;
  if (!strip) return;
  const { at, size, end } = reachOf(strip, isVertical);
  const wanted = at + direction * size * STEP * (end < 0 ? -1 : 1);
  const next = Math.min(Math.max(0, end), Math.max(Math.min(0, end), wanted));
  if (next !== at) strip.scrollTo({ behavior: "smooth", [isVertical ? "top" : "left"]: next });
};
