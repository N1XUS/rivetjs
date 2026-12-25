// The money of a month, worked out. Pure functions: the server draws the first picture with them, the browser every other one.
// Days are whole numbers (days since 1970), amounts whole numbers of the smallest unit.

export interface CashflowMove {
  id: string;
  /** Money in is positive, a bill is negative. In the smallest unit. */
  amount: number;
  day: number;
}

export interface CashflowInput {
  first: number;
  /** How many days are shown. */
  count: number;
  today: number;
  /** What is there before the first day. */
  balance: number;
  /** What an ordinary day costs, in the smallest unit. */
  daily?: number;
  moves: readonly CashflowMove[];
}

export interface CashflowPlan {
  /** What is there at the end of each day. */
  balances: readonly number[];
  /** The lowest balance from today on. */
  lowest: { day: number; balance: number };
  /** The first day from today on that ends below zero. */
  outOn: number | undefined;
}

const DAY = 864e5;

/** `"2026-12-15"` → the number of the day. */
export const dayOf = (date: string): number => Math.round(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY);
/** The number of a day → `"2026-12-15"`. */
export const dateOf = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);

export function cashflowPlan({ first, count, today, balance, daily = 0, moves }: CashflowInput): CashflowPlan {
  const change = new Array<number>(count).fill(-daily);
  for (const { amount, day } of moves) if (day >= first && day < first + count) change[day - first]! += amount;
  let now = balance;
  const balances = change.map((amount) => (now += amount));
  const start = Math.min(count - 1, Math.max(0, today - first));
  let lowest = start;
  let outOn: number | undefined;
  for (let i = start; i < count; i++) {
    if (balances[i]! < balances[lowest]!) lowest = i;
    if (outOn === undefined && balances[i]! < 0) outOn = first + i;
  }
  return { balances, lowest: { day: first + lowest, balance: balances[lowest]! }, outOn };
}

/* The picture. Its width is counted in days and stretched to any size; its height is in pixels. */

/**
 * Height of the whole field, of the line in it and of the row the bills stand in. That row is the lowest; two more on top of it (`level`)
 * still end below the line, so a bill never covers what it does to the money.
 */
export const FIELD = { height: 320, top: 20, bottom: 168, lane: 274, level: 41 } as const;
/** Width of a day in the drawing. */
export const DAY_WIDTH = 30;

export interface CashflowShape {
  /** The line as an SVG path. */
  line: string;
  /** The space between the line and zero. */
  area: string;
  /** Where zero is, in pixels from the top. */
  zero: number;
  y(balance: number): number;
}

export function cashflowShape(balances: readonly number[]): CashflowShape {
  let high = 0;
  let low = 0;
  for (const balance of balances) {
    high = Math.max(high, balance);
    low = Math.min(low, balance);
  }
  high ||= 1;
  // A little room below zero, or the line would run along the edge.
  low = Math.min(low, -0.07 * high);
  const y = (balance: number): number => FIELD.top + ((high - balance) / (high - low)) * (FIELD.bottom - FIELD.top);
  const count = balances.length;
  const steps = balances.slice(1).map((balance, i) => balance - balances[i]!);
  // Smooth through the days without swinging past them: no money that was never there.
  const slope = balances.map((_, i) => {
    const before = steps[i - 1] ?? steps[0] ?? 0;
    const after = steps[i] ?? steps[count - 2] ?? 0;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  let line = `M0 ${y(balances[0] ?? 0).toFixed(1)}`;
  for (let i = 1; i < count; i++)
    line += `C${(i - 1) * DAY_WIDTH + DAY_WIDTH / 3} ${y(balances[i - 1]! + slope[i - 1]! / 3).toFixed(1)} ${i * DAY_WIDTH - DAY_WIDTH / 3} ${y(balances[i]! - slope[i]! / 3).toFixed(1)} ${i * DAY_WIDTH} ${y(balances[i]!).toFixed(1)}`;
  const zero = y(0);
  return { line, area: `${line}L${(count - 1) * DAY_WIDTH} ${zero.toFixed(1)}L0 ${zero.toFixed(1)}Z`, zero, y };
}

/** The field is as wide as this at least; the first one also counts for everything narrower. */
export const WIDTHS = [250, 480, 720] as const;

/** Which bills stand above another one because they would touch, for a field of this width. */
export function cashflowLevels(moves: readonly { id: string; day: number }[], count: number, width: number): Record<string, number> {
  const wide = WIDTHS.findLast((step) => step <= width) ?? WIDTHS[0];
  const near = 42 / (wide / Math.max(1, count - 1));
  const placed: { day: number; level: number }[] = [];
  const levels: Record<string, number> = {};
  for (const { id, day } of [...moves].sort((a, b) => a.day - b.day)) {
    let level = 0;
    while (placed.some((other) => other.level === level && Math.abs(other.day - day) < near)) level++;
    placed.push({ day, level });
    levels[id] = level;
  }
  return levels;
}
