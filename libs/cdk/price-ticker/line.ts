// The small line beside a price. Pure: the server draws it with the same function.

/** Size of the drawing, how many points it holds and how far they are apart, in pixels. */
export const LINE = { width: 96, height: 44, points: 24, step: 4, right: 6, inset: 5 } as const;

/** The path through the last prices, and how high the newest one is. */
export function priceLine(prices: readonly number[]): { path: string; y: number } {
  const last = prices.slice(-LINE.points);
  const low = Math.min(...last);
  const range = Math.max(...last) - low || 1;
  const y = (price: number): number => LINE.height - LINE.inset - ((price - low) / range) * (LINE.height - 2 * LINE.inset);
  const path = last.map((price, i) => `${i ? "L" : "M"}${LINE.width - LINE.right - (last.length - 1 - i) * LINE.step} ${y(price).toFixed(1)}`).join("");
  return { path, y: last.length ? Number(y(last.at(-1)!).toFixed(1)) : LINE.height / 2 };
}
