/** Size of the drawing, how many points it holds and how far they are apart, in pixels. */
export const LINE = { width: 96, height: 44, points: 24, step: 4, right: 6, inset: 5 } as const;

/** What one picture of the line shows. */
export interface LinePicture {
  /** Prices, oldest first. One more than there is room for: it leaves on the left while a new one comes. */
  points: readonly number[];
  /** The lowest price, at the lower edge of the drawing. */
  low: number;
  /** The highest price, at the upper edge of the drawing. */
  high: number;
  /** How far the newest point is from its place, in pixels. */
  shift: number;
}

/** The line as it is written into the page. */
export interface DrawnLine {
  /** The line as an SVG path. */
  path: string;
  /** How high the line is where the dot stands, in pixels from the top. */
  y: number;
}

/** Makes the picture of these prices, with all points in their places. */
export function linePicture(prices: readonly number[]): LinePicture {
  const seen = prices.slice(-LINE.points);
  const [low, high] = [Math.min(...seen), Math.max(...seen)];
  return { points: prices.slice(-LINE.points - 1), low, high, shift: 0 };
}

/** The picture `share` of the way from one to the other. A line that has a point more now starts with the last one twice. */
export function lineBetween(from: LinePicture, to: LinePicture, share: number): LinePicture {
  /** Finds the value between two others. */
  const mix = (a: number, b: number): number => a + (b - a) * share;
  const ahead = from.points.length - to.points.length;
  return {
    points: to.points.map((price, i) => mix(from.points[i + ahead] ?? price, price)),
    low: mix(from.low, to.low),
    high: mix(from.high, to.high),
    shift: mix(from.shift, to.shift),
  };
}

/** The path of a picture, and how high the line is where the dot stands. */
export function drawPicture({ points, low, high, shift }: LinePicture): DrawnLine {
  const range = high - low || 1;
  /** Turns a price into pixels from the top. */
  const y = (price: number): number =>
    LINE.height - LINE.inset - ((price - low) / range) * (LINE.height - 2 * LINE.inset);
  /** Finds the place of a point from the left. The newest one stands at the right edge. */
  const x = (i: number): number => LINE.width - LINE.right - (points.length - 1 - i) * LINE.step + shift;
  const path = points
    .map((price, i) => `${i ? "L" : "M"}${Number(x(i).toFixed(2))} ${y(price).toFixed(1)}`)
    .join("");
  if (!points.length) return { path, y: LINE.height / 2 };
  const last = y(points.at(-1)!);
  const before = y(points.at(-2) ?? points.at(-1)!);
  return { path, y: Number((last + (before - last) * Math.min(1, shift / LINE.step)).toFixed(1)) };
}

/** The path through the last prices, and how high the newest one is. */
export const priceLine = (prices: readonly number[]): DrawnLine =>
  drawPicture(linePicture(prices.slice(-LINE.points)));
