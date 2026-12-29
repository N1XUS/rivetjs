import { cashflowLevels, cashflowShape, dayOf, WIDTHS } from "@rivetjs/cdk/cashflow-line";
import type { CashflowPlan } from "@rivetjs/cdk/cashflow-line";
import { untrack } from "@rivetjs/reactivity";

import type { CashflowMonth } from "./month.ts";
import type { CashflowItem } from "./root-props.ts";
import type { CashflowWords } from "./words.ts";

/** How a bill stands before the cdk has placed it. */
export interface FirstPlace {
  /** The number of its day, for the value of the control. */
  day: number;
  /** What a screen reader says about its day. */
  text: string;
  /** Styles that put the bill on its day. */
  item: Record<string, string>;
  /** Styles that stretch the stem from the line to the bill. */
  stem: Record<string, string>;
}

/** The drawing before the cdk has touched it. */
export interface FirstPicture {
  /** The line as an SVG path. */
  line: string;
  /** The space between the line and zero, as an SVG path. */
  area: string;
  /** Where zero is, in pixels from the top. */
  zero: number;
  /** The transform that puts the mark of today on the line. */
  today: string;
  /** Works out where a bill stands and what is said about it. */
  placeOf: (item: CashflowItem) => FirstPlace;
}

/** What the first picture is drawn from. */
interface PictureSource {
  /** The month the app gives. */
  month: CashflowMonth;
  /** Writes the days of the bills. */
  words: CashflowWords;
  /** The month as it came out at the start. */
  start: CashflowPlan;
  /** The month as it comes out now, for bills that come later. */
  plan: () => CashflowPlan;
}

/** Draws what the server sends. The cdk draws the same with its first frame. */
export function createFirstPicture({ month, words, start, plan }: PictureSource): FirstPicture {
  const { line, area, y, zero } = cashflowShape(start.balances);
  let levels: Record<string, number>[] | undefined;
  /** Finds the row of each bill for three widths. The server knows no width: a container query picks one. */
  const levelsByWidth = (): Record<string, number>[] => {
    const after = month.moves().filter(({ day }) => day > month.today());
    return WIDTHS.map((width) => cashflowLevels(after, month.count(), width));
  };
  /** Writes the row of a bill for each width into a variable. */
  const levelStyles = (id: string): Record<string, string> => {
    levels ??= levelsByWidth();
    return Object.fromEntries(
      levels.map((level, i) => [`--cashflow-line-level-${i}`, String(level[id] ?? 0)]),
    );
  };
  const today = untrack(() => {
    const height = y(start.balances[month.today() - month.first()] ?? 0).toFixed(1);
    return `translate(${month.xOf(month.today())}, ${height}px)`;
  });
  return {
    line,
    area,
    zero: Number(zero.toFixed(1)),
    today,
    placeOf: (item) =>
      untrack(() => {
        const day = dayOf(item.date);
        const now = plan();
        const styles = levelStyles(item.id);
        const left = `calc(${month.xOf(day)} - 50%)`;
        const top = y(now.balances[day - month.first()] ?? 0) + 8;
        const stem = `scaleY(max(0, var(--cashflow-line-y) - 18 - var(--cashflow-line-top)))`;
        return {
          day,
          text: words.describeDay(day, now),
          item: {
            ...styles,
            transform: `translate(${left}, calc(var(--cashflow-line-y) * 1px - 50%))`,
          },
          stem: {
            ...styles,
            "--cashflow-line-top": top.toFixed(1),
            transform: `translate(${left}, calc(min(var(--cashflow-line-y) - 18, var(--cashflow-line-top)) * 1px)) ${stem}`,
          },
        };
      }),
  } satisfies FirstPicture;
}
