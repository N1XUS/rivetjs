import { moveOn, moving, put } from "../effects/moving.ts";
import { clamp } from "../gestures/index.tsx";
import { shareOfDay } from "./days.ts";
import type { CashflowParts } from "./parts.ts";
import { cashflowShape, DAY_WIDTH, FIELD } from "./shape.ts";
import type { CashflowLineOptions } from "./types.ts";

/** Room above the field, in pixels, for a line that swings past its place. */
const ROOM_ABOVE = 50;

/** The line of the month, on its way from one picture to the next. */
export interface CashflowCurve {
  /** Sends the line to other balances from where it is seen, also in the middle of a move. */
  goTo(balances: readonly number[]): void;
  /** Tells how high the line is seen on a day, in pixels from the top. */
  heightOn(day: number): number;
  /** Tells how high a balance is in the picture that is seen. */
  heightOf(balance: number): number;
  /** Goes on for one frame and tells whether it still moves. */
  step(seconds: number): boolean;
  /** Puts the line at the end of its way at once. */
  finish(): void;
  /** Writes the line, zero and the mark of today into the page. */
  paint(): void;
  /** Looks for the mark of today again, which an app may draw later. */
  refresh(): void;
}

/** Creates the line, which stands at its first balances until `goTo` sends it on. */
export function createCurve(
  parts: CashflowParts,
  options: CashflowLineOptions,
  first: readonly number[],
): CashflowCurve {
  let today = parts.find("today");
  let from = first;
  let to = first;
  let shown = first;
  let shape = cashflowShape(shown);
  const way = moving(1, 210, 22);

  /** Reads the balance of a day off the line that is seen, also between two days. */
  const balanceOn = (day: number): number => {
    const at = clamp(day - options.first, 0, options.count - 1);
    const i = Math.min(Math.floor(at), options.count - 2);
    return shown[i]! + (shown[i + 1]! - shown[i]!) * (at - i);
  };
  const curve: CashflowCurve = {
    goTo(balances) {
      from = shown.length === balances.length ? shown : balances;
      to = balances;
      way.at = 0;
      way.to = 1;
      way.speed = 0;
    },
    heightOn: (day) => shape.y(balanceOn(day)),
    heightOf: (balance) => shape.y(balance),
    step: (seconds) => moveOn(way, seconds, 0.002),
    finish: () => put(way, way.to),
    paint() {
      const share = way.at;
      shown = share === 1 ? to : to.map((balance, i) => from[i]! + (balance - from[i]!) * share);
      shape = cashflowShape(shown);
      for (const path of parts.lines) path.setAttribute("d", shape.line);
      parts.area?.setAttribute("d", shape.area);
      cutAtZero(parts, Number(shape.zero.toFixed(1)), (options.count - 1) * DAY_WIDTH);
      if (!today) return;
      const x = (shareOfDay(options, options.today) * 100).toFixed(3);
      today.style.transform = `translate(${x}cqi, ${curve.heightOn(options.today).toFixed(1)}px)`;
    },
    refresh() {
      today = parts.find("today");
    },
  };
  return curve;
}

/** Shows each half of the drawing up to zero, which moves with the lowest and the highest balance. */
function cutAtZero({ above, below, zero }: CashflowParts, at: number, width: number): void {
  for (const part of above) {
    const height = at + ROOM_ABOVE;
    part.setAttribute("height", String(height));
    part.setAttribute(
      "viewBox",
      `${part.getAttribute("x")} -${ROOM_ABOVE} ${part.getAttribute("width")} ${height}`,
    );
  }
  for (const part of below) {
    const height = FIELD.height - at;
    part.setAttribute("y", String(at));
    part.setAttribute("height", String(height));
    part.setAttribute(
      "viewBox",
      `${part.getAttribute("x") ?? 0} ${at} ${part.getAttribute("width") ?? width} ${height}`,
    );
  }
  if (zero) zero.style.transform = `translateY(${at}px)`;
}
