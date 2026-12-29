import { dateOf } from "@rivetjs/cdk/cashflow-line";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { useCashflow } from "./context.ts";
import type { CashflowContextValue } from "./context.ts";

const SLOTS = cashflowLineVariants();

/** One day that is written below the line. */
export interface CashflowLineTick {
  /** The day as an ISO date, such as `"2026-12-15"`. */
  date: string;
  /** What we write for it: the date, or "Today". */
  text: string;
  /** Whether it is the day that is today. */
  isToday: boolean;
  /** Where it is, as a CSS length. */
  x: string;
}

/** Props of the days below the line. */
export interface CashflowLineTicksProps {
  /** The words of one day. @default the day and the month, or `labels.today` */
  children?: (tick: CashflowLineTick) => Content;
}

/** Finds today and every seventh day from it, before and after. */
const ticksOf = ({ month, words }: CashflowContextValue): readonly CashflowLineTick[] => {
  const [first, today] = [month.first(), month.today()];
  return Array.from({ length: month.count() }, (_, i) => first + i)
    .filter((day) => (day - today) % 7 === 0)
    .map((day) => ({
      date: dateOf(day),
      text: day === today ? words.label("today") : words.dateText(dateOf(day), "short"),
      isToday: day === today,
      x: month.xOf(day),
    }));
};

/** Today, and every seventh day from it. */
export const CashflowLineTicks = (props: CashflowLineTicksProps): JSX.Element => {
  const context = useCashflow("CashflowLine.Ticks");
  return (
    <>
      {ticksOf(context).map((tick) => (
        <span
          class={SLOTS.tick()}
          data-today={tick.isToday ? "" : undefined}
          style={{ "--cashflow-line-x": tick.x }}
        >
          {props.children ? props.children(tick) : tick.text}
        </span>
      ))}
    </>
  );
};
