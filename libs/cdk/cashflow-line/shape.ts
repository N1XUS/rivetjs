/**
 * Height of the whole field, of the line in it and of the row the bills stand in, in pixels. That row is the lowest; two more on top
 * of it (`level`) still end below the line, so a bill never covers what it does to the money.
 */
export const FIELD = { height: 320, top: 20, bottom: 168, lane: 274, level: 41 } as const;
/** Width of a day in the drawing, which is stretched to any size. */
export const DAY_WIDTH = 30;
/** Room below zero as a share of the highest balance, or the line would run along the edge. */
const ROOM_BELOW = 0.07;

/** The line of a month as paths, and where zero is. */
export interface CashflowShape {
  /** The line as an SVG path. */
  line: string;
  /** The space between the line and zero. */
  area: string;
  /** Where zero is, in pixels from the top. */
  zero: number;
  /** Tells how high a balance is, in pixels from the top. */
  y(balance: number): number;
}

/** Finds the highest and the lowest balance the drawing has to hold, zero included. */
function rangeOf(balances: readonly number[]): [high: number, low: number] {
  let high = 0;
  let low = 0;
  for (const balance of balances) {
    high = Math.max(high, balance);
    low = Math.min(low, balance);
  }
  high ||= 1;
  return [high, Math.min(low, -ROOM_BELOW * high)];
}

/** Gives the slope of the curve at each day. It never swings past a day: no money that was never there. */
function slopesOf(balances: readonly number[]): number[] {
  const steps = balances.slice(1).map((balance, i) => balance - balances[i]!);
  return balances.map((_, i) => {
    const before = steps[i - 1] ?? steps[0] ?? 0;
    const after = steps[i] ?? steps.at(-1) ?? 0;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
}

/** Draws the balances of a month as a smooth line. The server and every frame use it. */
export function cashflowShape(balances: readonly number[]): CashflowShape {
  const [high, low] = rangeOf(balances);
  const slopes = slopesOf(balances);
  /** Tells how high a balance is, in pixels from the top. */
  const y = (balance: number): number =>
    FIELD.top + ((high - balance) / (high - low)) * (FIELD.bottom - FIELD.top);
  /** Writes one point of the curve with a decimal for its height. */
  const point = (x: number, balance: number): string => `${x} ${y(balance).toFixed(1)}`;

  let line = `M${point(0, balances[0] ?? 0)}`;
  for (let i = 1; i < balances.length; i++) {
    const [x, third] = [i * DAY_WIDTH, DAY_WIDTH / 3];
    const leaving = point(x - DAY_WIDTH + third, balances[i - 1]! + slopes[i - 1]! / 3);
    const arriving = point(x - third, balances[i]! - slopes[i]! / 3);
    line += `C${leaving} ${arriving} ${point(x, balances[i]!)}`;
  }
  const zero = y(0);
  const end = (balances.length - 1) * DAY_WIDTH;
  return { line, area: `${line}L${point(end, 0)}L${point(0, 0)}Z`, zero, y };
}
