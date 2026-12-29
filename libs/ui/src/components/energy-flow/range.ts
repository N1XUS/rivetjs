import { hourMarks, hourText, timeText } from "@rivetjs/cdk/day-axis";

import type { OwnProps } from "./root-props.ts";

/** The day shown, in milliseconds since 1970. */
export interface DayRange {
  /** The moment the day starts at. */
  from: number;
  /** The moment that is now. */
  now: number;
  /** The moment the day ends at. */
  to: number;
}

/** One hour under the day. */
export interface HourMark {
  /** The hour in words: "6 AM", "18". */
  text: string;
  /** Where it stands, 0 at the start and 1 at the end. */
  share: number;
}

/** The time of a picture: which day, where, and how it is written. All of it is tracked. */
export interface EnergyRange {
  /** Start of the day shown. It does not change when only now moves on. */
  from: () => number;
  /** End of the day shown. It does not change when only now moves on. */
  to: () => number;
  /** The day shown: start, now, end. */
  range: () => DayRange;
  /** The time zone of the home. */
  zone: () => string;
  /** The hours under the day. */
  hours: () => readonly HourMark[];
  /** Width of the longest time, in digits. */
  longest: () => string;
}

/** Digits are `1ch` wide, letters of "PM" about that, signs of Chinese and Japanese two. */
const widthOfSign = (sign: string): number => {
  if (/\p{Nd}/u.test(sign)) return 1;
  if (/[\u1100-\uffdc]/.test(sign)) return 1.6;
  if (/[MW]/.test(sign)) return 1.4;
  return /\p{L}/u.test(sign) ? 1.1 : 0.47;
};

/** How wide a text is, in digits. */
const widthOf = (text: string): number => [...text].reduce((sum, sign) => sum + widthOfSign(sign), 0);

/** Reads the day from the props, and writes its hours. */
export function createRange(props: OwnProps, locale: () => string): EnergyRange {
  /** The time zone of the home. */
  const zone = (): string => props.timeZone ?? "UTC";
  /** Start of the day shown. */
  const from = (): number => props.from ?? props.moments[0]?.at ?? props.now;
  /** End of the day shown. */
  const to = (): number => props.to ?? props.moments.at(-1)?.at ?? props.now + 1;
  /** The day shown: start, now, end. */
  const range = (): DayRange => ({ from: from(), now: props.now, to: to() });
  return {
    from,
    to,
    range,
    zone,
    hours() {
      return hourMarks(from(), to(), { timeZone: zone() }).map(({ at, share }) => {
        const text = hourText(at, locale(), zone());
        // The end of a day is 24 where hours are counted that far.
        return { text: share > 0.5 && /^0+$/.test(text) ? "24" : text, share };
      });
    },
    longest() {
      const marks = hourMarks(from(), to(), { timeZone: zone(), every: 1 });
      const widths = marks.map(({ at }) => widthOf(timeText(at, locale(), zone())));
      return Math.max(...widths, 4.5).toFixed(2);
    },
  } satisfies EnergyRange;
}
