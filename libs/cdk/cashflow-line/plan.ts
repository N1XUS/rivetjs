/** Money that comes or goes on one day. */
export interface CashflowMove {
  /** Tells this one apart from all others. */
  id: string;
  /** Money in is positive, a bill is negative. In the smallest unit. */
  amount: number;
  /** The number of its day, counted since 1970. */
  day: number;
}

/** Everything the arithmetic of a month needs to know. */
export interface CashflowInput {
  /** Number of the first day shown, counted since 1970. */
  first: number;
  /** How many days are shown. */
  count: number;
  /** Number of the day that is today. */
  today: number;
  /** What is there before the first day. */
  balance: number;
  /** What an ordinary day costs, in the smallest unit. */
  daily?: number;
  /** All money that comes or goes, in any order. */
  moves: readonly CashflowMove[];
}

/** What is left at the end of one day. */
interface DayBalance {
  /** The number of the day, counted since 1970. */
  day: number;
  /** What is there in the evening, in the smallest unit. */
  balance: number;
}

/** How a month comes out, day by day. */
export interface CashflowPlan {
  /** What is there at the end of each day. */
  balances: readonly number[];
  /** The lowest balance from today on. */
  lowest: DayBalance;
  /** The first day from today on that ends below zero. */
  outOn: number | undefined;
}

/** Works out what is left on every day, on both sides: the server draws the first picture with it. */
export function cashflowPlan(input: CashflowInput): CashflowPlan {
  const { first, count, today, balance, daily = 0, moves } = input;
  const change = new Array<number>(count).fill(-daily);
  for (const { amount, day } of moves)
    if (day >= first && day < first + count) change[day - first]! += amount;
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
