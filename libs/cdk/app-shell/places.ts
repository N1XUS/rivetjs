/** A rectangle in pixels of the shell, also when the shell stands in a scaled box. */
export interface Rect {
  /** Pixels from the left edge of the shell. */
  left: number;
  /** Pixels from the top edge of the shell. */
  top: number;
  /** Width in pixels of the shell. */
  width: number;
  /** Height in pixels of the shell. */
  height: number;
}

/** Tells how much bigger the shell is on the screen than in its own pixels. */
export const zoomOf = (root: HTMLElement): number =>
  root.getBoundingClientRect().width / root.offsetWidth || 1;

/** Tells where an element is seen, in pixels of the shell. */
export function rectIn(root: HTMLElement, element: Element): Rect {
  const zoom = zoomOf(root);
  const from = root.getBoundingClientRect();
  const { left, top, width, height } = element.getBoundingClientRect();
  return {
    left: (left - from.left) / zoom,
    top: (top - from.top) / zoom,
    width: width / zoom,
    height: height / zoom,
  };
}

/**
 * Tells how far down a part of the shell begins. One that stays in sight while the page scrolls counts from the top of the window: its
 * `offsetTop` grows with every pixel of scrolling, and all its rows would fly in from there.
 */
function topOf(node: HTMLElement, home: HTMLElement): number {
  if (node.offsetParent !== home) return node.offsetTop;
  const { position, top, marginTop } = getComputedStyle(node);
  if (position !== "sticky") return node.offsetTop;
  return (Number.parseFloat(top) || 0) + (Number.parseFloat(marginTop) || 0);
}

/** Tells where an element is laid out inside another one, whatever moves on the screen at the moment. */
export function layoutIn(home: HTMLElement, element: HTMLElement): Pick<Rect, "left" | "top"> {
  let left = 0;
  let top = 0;
  for (
    let node: HTMLElement | null = element;
    node && node !== home;
    node = node.offsetParent as HTMLElement | null
  ) {
    left += node.offsetLeft;
    top += topOf(node, home);
  }
  return { left, top };
}

/** A number between two others: 0 is the first, 1 the second. */
export const between = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Keeps a share between 0 and 1. */
export const share = (value: number): number => Math.min(1, Math.max(0, value));
