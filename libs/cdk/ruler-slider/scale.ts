/** The values a ruler goes through. */
export interface RulerRange {
  /** The value of the first mark. */
  min: number;
  /** The ruler ends here, or at the last mark before it. */
  max: number;
  /** From one mark to the next. */
  step: number;
}

/** The part of a ruler that is in the page. Never all of it: what can be seen or passed before the next stop. */
export interface RulerSpan {
  /** The first mark, as steps from `min`. */
  from: number;
  /** The last mark, as steps from `min`. */
  to: number;
  /** The first long mark in it. `-1`: there is none. */
  majorFrom: number;
  /** The last long mark in it. `-1`: there is none. */
  majorTo: number;
  /** The marks that have a label. */
  labels: number[];
}

/** How many decimals a number is written with. */
const decimalsOf = (value: number): number => {
  const [digits, exponent] = String(value).split("e-");
  return (digits!.split(".")[1]?.length ?? 0) + Number(exponent ?? 0);
};

/** How many marks come after the first one. */
export const rulerSteps = ({ min, max, step }: RulerRange): number =>
  Math.max(0, Math.floor((max - min) / step + 1e-9));

/** The value of a mark, without the crumbs of binary fractions. */
export const rulerValue = (index: number, { min, step }: RulerRange): number =>
  Number((min + index * step).toFixed(Math.min(20, Math.max(decimalsOf(min), decimalsOf(step)))));

/** The mark that is nearest to a value. */
export const rulerIndex = (value: number, range: RulerRange): number => {
  const index = Math.round((value - range.min) / range.step);
  return Number.isFinite(index) ? Math.min(rulerSteps(range), Math.max(0, index)) : 0;
};

/** The marks from `first` to `last`. Every `every`-th one is long and has a label; they fall on round values: 5, 10, 15. */
export function rulerSpan(first: number, last: number, every: number, range: RulerRange): RulerSpan {
  const steps = rulerSteps(range);
  const from = Math.min(steps, Math.max(0, Math.floor(first)));
  const to = Math.max(from, Math.min(steps, Math.ceil(last)));
  const start = range.min / range.step;
  // A ruler from 3 to 40 has its first long mark at 5.
  const isRound = Math.abs(start - Math.round(start)) < 1e-6;
  const offset = isRound ? ((-Math.round(start) % every) + every) % every : 0;
  const labels: number[] = [];
  for (let i = offset + Math.ceil((from - offset) / every) * every; i <= to; i += every) labels.push(i);
  return { from, to, majorFrom: labels[0] ?? -1, majorTo: labels[labels.length - 1] ?? -1, labels };
}
