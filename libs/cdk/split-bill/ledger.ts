import { clamp } from "../gestures/index.tsx";
import { splitMinor } from "../money/index.tsx";
import type { SplitBillOptions, SplitBillValue } from "./types.ts";

/**
 * Keeps who takes part and what everybody pays. What was decided is kept as exact shares, and the amounts are whole numbers made from
 * them that always add up: a tip that comes and goes leaves no cent behind.
 */
export function createLedger(options: Pick<SplitBillOptions, "people" | "total">, first?: SplitBillValue) {
  let ids: readonly string[] = [...options.people];
  let isIn: boolean[] = [];
  /** What was decided, as parts of 1. */
  let shares: readonly number[] = [];
  let amounts: number[] = [];

  /** Counts how many people take part now. */
  const count = (): number => isIn.filter(Boolean).length;

  /** Gives everybody who takes part the same weight. */
  const evenWeights = (): number[] => isIn.map((on) => (on ? 1 : 0));

  /** Stores what was decided, and makes whole amounts of it. */
  const decide = (next: readonly number[]): void => {
    shares = next;
    amounts = splitMinor(options.total, next);
  };

  const ledger = {
    /** Everybody who can take part, in the order of the bar. */
    get ids(): readonly string[] {
      return ids;
    },

    /** The decided shares, as parts of 1. */
    get shares(): readonly number[] {
      return shares;
    },

    /** What everybody pays, 0 for those who do not take part. */
    get amounts(): readonly number[] {
      return amounts;
    },

    /** What everybody pays who takes part, by id. */
    get value(): SplitBillValue {
      return Object.fromEntries(ids.flatMap((id, i) => (isIn[i] ? [[id, amounts[i]!]] : [])));
    },

    count,

    /** Tells whether a person takes part. */
    isIn: (i: number): boolean => Boolean(isIn[i]),

    /** Finds the next person to the left who takes part, -1 when there is none. */
    before(i: number): number {
      for (let j = i - 1; j >= 0; j--) if (isIn[j]) return j;
      return -1;
    },

    /** Takes over amounts of the app. Without them everybody pays the same. */
    read(value: SplitBillValue | undefined): void {
      isIn = ids.map((id) => !value || value[id] !== undefined);
      const given = ids.map((id) => value?.[id] ?? 0);
      const sum = sumOf(given);
      const even = 1 / (count() || 1);
      decide(sum > 0 ? given.map((amount) => amount / sum) : isIn.map((on) => (on ? even : 0)));
    },

    /** Makes the amounts again, for another total. */
    recount: (): void => decide(shares),

    /** Moves the border between two neighbors: the first one pays `amount`, the other one what both paid without it. */
    setPair(first: number, second: number, amount: number): void {
      const both = amounts[first]! + amounts[second]!;
      amounts[first] = amount;
      amounts[second] = both - amount;
      shares = amounts.map((own) => own / (options.total || 1));
    },

    /** Lets somebody join, who then pays an even part, or leave. The others keep their proportions. */
    toggle(i: number): void {
      const isJoining = !isIn[i];
      const part = isJoining ? 1 / (count() + 1) : shares[i]!;
      isIn[i] = isJoining;
      const scale = isJoining ? 1 - part : 1 / (1 - part);
      const next = shares.map((share, j) => (j === i ? 0 : share * scale));
      if (isJoining) next[i] = part;
      const isSound = next.some((share) => share > 0) && next.every(Number.isFinite);
      decide(isSound ? next : evenWeights());
    },

    /** Lets one pay an exact amount, and the others share the rest as before. Returns `false` when there are no others. */
    setAmount(i: number, amount: number): boolean {
      const others = shares.map((share, j) => (j === i || !isIn[j] ? 0 : share));
      const sum = sumOf(others);
      const rest = isIn.filter((on, j) => on && j !== i).length;
      if (rest === 0) return false;
      isIn[i] = true;
      const own = clamp(Math.round(amount) / options.total, 0, 1);
      const weights = sum > 0 ? others.map((share) => share / sum) : isIn.map((on) => (on ? 1 / rest : 0));
      decide(weights.map((weight, j) => (j === i ? own : (1 - own) * weight)));
      return true;
    },

    /** Lets everybody who takes part pay the same. */
    even(): void {
      const part = 1 / count();
      decide(isIn.map((on) => (on ? part : 0)));
    },

    /**
     * Takes over other people: who stays keeps what was decided, and somebody new does not take part yet. Returns the old place of each
     * person, -1 for a new one, or `undefined` when the people are the same.
     */
    changePeople(): readonly number[] | undefined {
      const next = options.people;
      if (next.length === ids.length && next.every((id, i) => id === ids[i])) return undefined;
      const places = next.map((id) => ids.indexOf(id));
      ids = [...next];
      isIn = pick(isIn, places, false);
      if (!isIn.includes(true)) isIn = isIn.map(() => true);
      shares = pickShares(shares, places);
      if (!shares.some((share) => share > 0)) shares = evenWeights().map((weight) => weight / (count() || 1));
      return places;
    },
  };
  ledger.read(first);
  return ledger;
}

/** The people and their amounts, as `createLedger` keeps them. */
export type Ledger = ReturnType<typeof createLedger>;

/** Adds up all numbers of a list. */
const sumOf = (list: readonly number[]): number => list.reduce((all, one) => all + one, 0);

/** Puts a list into another order. `none` stands where a place is -1. */
export const pick = <T>(list: readonly T[], places: readonly number[], none: T): T[] =>
  places.map((place) => (place < 0 ? none : list[place]!));

/** Puts shares into another order. Without those who are gone they are parts of 1 again. */
export function pickShares(shares: readonly number[], places: readonly number[]): number[] {
  const picked = pick(shares, places, 0);
  const sum = sumOf(picked);
  return sum > 0 ? picked.map((share) => share / sum) : picked;
}
