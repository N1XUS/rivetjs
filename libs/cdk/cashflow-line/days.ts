/** Milliseconds of one day, which has no time zone here. */
const DAY = 864e5;

/** The part of a month that is shown, as numbers of days. */
interface ShownDays {
  /** Number of the first day shown. */
  first: number;
  /** How many days are shown in all. */
  count: number;
}

/** Turns an ISO date into the number of its day: `"2026-12-15"`. */
export const dayOf = (date: string): number => Math.round(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY);

/** Turns the number of a day into an ISO date such as `"2026-12-15"`. */
export const dateOf = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);

/** Gives the number of the last day that is shown. */
export const lastDayOf = ({ first, count }: ShownDays): number => first + count - 1;

/** Tells how far along the field a day stands: 0 on the left, 1 on the right. */
export const shareOfDay = ({ first, count }: ShownDays, day: number): number =>
  (day - first) / Math.max(1, count - 1);
