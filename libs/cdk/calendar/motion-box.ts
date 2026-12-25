// Sizes and places as the browser has them: fractions of a px, and in the px of the element itself when something around it is zoomed or
// scaled (`getBoundingClientRect` gives those of the screen).

/** How much larger an element is seen than it is laid out. */
export function scaleOf(element: HTMLElement): number {
  const scale = element.offsetWidth ? element.getBoundingClientRect().width / element.offsetWidth : 1;
  // `offsetWidth` is rounded.
  return Math.abs(scale - 1) * element.offsetWidth < 0.6 ? 1 : scale || 1;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where an element lies in the padding box of another one, which is where `left: 0; top: 0` is. Its own transform is left out. */
export function boxIn(host: HTMLElement, element: HTMLElement, scale = scaleOf(host)): Box {
  const outer = host.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  const { borderLeftWidth, borderTopWidth } = getComputedStyle(host);
  const { transform, scale: own } = getComputedStyle(element);
  const matrix = !transform || transform === "none" ? undefined : new DOMMatrixReadOnly(transform);
  // A pressed day is a little smaller, around its middle.
  const shrunk = (matrix?.a || 1) * (parseFloat(own) || 1);
  const width = inner.width / scale / shrunk;
  const height = inner.height / scale / shrunk;
  return {
    x: (inner.left + inner.width / 2 - outer.left) / scale - (matrix?.e ?? 0) - width / 2 - parseFloat(borderLeftWidth),
    y: (inner.top + inner.height / 2 - outer.top) / scale - (matrix?.f ?? 0) - height / 2 - parseFloat(borderTopWidth),
    width,
    height,
  };
}
