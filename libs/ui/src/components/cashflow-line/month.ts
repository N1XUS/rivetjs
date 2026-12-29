import { cashflowPlan, DAY_WIDTH, dayOf } from "@rivetjs/cdk/cashflow-line";
import type { CashflowLineItem, CashflowPlan } from "@rivetjs/cdk/cashflow-line";

import type { CashflowItem, OwnProps } from "./root-props.ts";

/** Where the days stand along the drawing. */
export interface CashflowAxis {
  /** The first day a bill can be moved to. */
  min: number;
  /** The last day a bill can be moved to. */
  max: number;
  /** Where today is, in the units of the drawing. */
  past: number;
  /** How wide the month is, in the units of the drawing. */
  width: number;
  /** Whether today is one of the days shown. */
  hasToday: boolean;
}

/** The month of the app as numbers of days. Every function reads the live props. */
export interface CashflowMonth {
  /** Number of the first day that is shown. */
  first: () => number;
  /** How many days are shown in all. */
  count: () => number;
  /** Number of the day that is today. */
  today: () => number;
  /** All bills and pay in the form of the cdk. */
  moves: () => CashflowLineItem[];
  /** Works the month out from what the app says. */
  plan: () => CashflowPlan;
  /** The items after today, which stand on the line. */
  items: () => readonly CashflowItem[];
  /** Where the days stand along the drawing. */
  axis: () => CashflowAxis;
  /** Places a day in the field, as a CSS length. */
  xOf: (day: number) => string;
}

/** Reads the month out of the props. */
export function createMonth(props: OwnProps): CashflowMonth {
  const month: CashflowMonth = {
    first: () => dayOf(props.start),
    count: () => props.days ?? 31,
    today: () => dayOf(props.today),
    moves: () =>
      props.items.map(({ id, amount, date, isFixed }) => ({ id, amount, day: dayOf(date), isFixed })),
    plan: () =>
      cashflowPlan({
        first: month.first(),
        count: month.count(),
        today: month.today(),
        balance: props.balance,
        daily: props.daily,
        moves: month.moves(),
      }),
    items() {
      const [end, today] = [month.first() + month.count(), month.today()];
      return props.items.filter(({ date }) => dayOf(date) > today && dayOf(date) < end);
    },
    axis() {
      const [first, today, count] = [month.first(), month.today(), month.count()];
      const span = Math.max(1, count - 1);
      return {
        min: today + 1,
        max: first + span,
        past: Math.min(span, Math.max(0, today - first)) * DAY_WIDTH,
        width: span * DAY_WIDTH,
        hasToday: today >= first && today < first + count,
      };
    },
    xOf: (day) => `${(((day - month.first()) / Math.max(1, month.count() - 1)) * 100).toFixed(3)}cqi`,
  };
  return month;
}
