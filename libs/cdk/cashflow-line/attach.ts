import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { clamp, reducesMotion, targetOf } from "../gestures/index.tsx";
import { pageKey } from "../keys/big-step.ts";
import { attachScrubChart } from "../scrub-chart/index.tsx";
import type { ScrubChartOptions, ScrubReading } from "../scrub-chart/index.tsx";
import { attachBillHand } from "./bill-hand.ts";
import { createBills, type Bill } from "./bills.ts";
import { createBubble } from "./bubble.ts";
import { lastDayOf, shareOfDay } from "./days.ts";
import { createCurve, type CashflowCurve } from "./line.ts";
import { findParts } from "./parts.ts";
import { cashflowPlan, type CashflowPlan } from "./plan.ts";
import { cashflowShape, FIELD } from "./shape.ts";
import type { CashflowLineController, CashflowLineOptions } from "./types.ts";

/** Pixels between the line and the bubble above a day that is read. */
const BUBBLE_GAP = 24;

/** Makes the month of an app movable: bills go to other days, and the line, the words and the app follow. */
export function attachCashflowLine(root: HTMLElement, options: CashflowLineOptions): CashflowLineController {
  const parts = findParts(root);
  const { field } = parts;
  const bubble = createBubble(parts, options);
  let width = field.clientWidth;
  let plan: CashflowPlan;
  let curve: CashflowCurve;
  /** Where the scrub chart finds the days. Worked out once per plan. */
  let points: ScrubChartOptions["points"] = [];

  const scrub = attachScrubChart(root, {
    get points() {
      return points;
    },
    isSilent: options.isSilent,
    valueText: ({ index }) =>
      `${options.formatDay(options.first + index)}, ${options.format(plan.balances[index]!)}`,
    onScrub: (reading) => (reading ? showDay(reading) : bubble.hide()),
  });
  const bills = createBills({
    parts,
    options,
    curve: () => curve,
    attachHand: (element, billOf) =>
      attachBillHand(element, billOf, {
        field,
        options,
        bills,
        bubble,
        stopReading: () => scrub.cancel(),
        moveTo,
        settle,
      }),
  });

  /** Says what is left on a day of the line. */
  function showDay({ index }: ScrubReading): void {
    const day = options.first + index;
    const balance = plan.balances[index]!;
    bubble.tell({ day });
    root.toggleAttribute("data-below", balance < 0);
    bubble.show({
      x: shareOfDay(options, day),
      y: curve.heightOf(balance) - BUBBLE_GAP,
      title: options.format(balance),
      text: options.formatDay(day),
    });
  }
  /** Works the month out from the bills as they stand now. */
  function makePlan(): CashflowPlan {
    const { first, count, today, balance, daily } = options;
    const next = cashflowPlan({ first, count, today, balance, daily, moves: bills.moves() });
    const { y } = cashflowShape(next.balances);
    const last = Math.max(1, count - 1);
    points = next.balances.map((left, i) => ({ x: i / last, y: y(left) / FIELD.bottom }));
    return next;
  }
  /** Writes everything that is seen of this frame. */
  function paint(): void {
    curve.paint();
    for (const bill of bills.onLine.values()) bills.place(bill);
  }
  /** Lets everything go to its place: in steps, or at once for somebody who wants less motion. */
  function settle(): void {
    if (!reducesMotion()) return wakeDrawing(field);
    curve.finish();
    bills.finish();
    paint();
  }
  /** Takes in other days or amounts: the line goes on from where it is seen. */
  function replan(): void {
    plan = makePlan();
    curve.goTo(plan.balances);
    bills.stack(width);
    bills.describe(plan);
    settle();
    scrub.refresh();
    options.onPlan?.(plan);
  }
  /** Puts a bill on another day after today. False when it is there already. */
  function moveTo(bill: Bill, day: number): boolean {
    const next = clamp(day, options.today + 1, lastDayOf(options));
    if (next === bill.day) return false;
    bill.day = next;
    replan();
    return true;
  }
  /** Moves a bill by a key. The page does not scroll, also when the bill cannot go further. */
  function moveByKey(bill: Bill, event: KeyboardEvent): void {
    const hasModifier = event.altKey || event.ctrlKey || event.metaKey;
    const days = daysOfKey(pageKey(event), options.count);
    if (bill.isFixed || options.isDisabled || hasModifier || !days) return;
    event.preventDefault();
    if (!moveTo(bill, bill.day + days)) return;
    bill.place.to = bill.day;
    settle();
    options.onMove?.(bill.id, bill.day);
  }

  bills.read();
  plan = makePlan();
  curve = createCurve(parts, options, plan.balances);
  bills.stack(width);
  bills.describe(plan);
  paint();
  scrub.refresh();
  startDrawing(field, {
    interval: 0,
    draw(seconds) {
      const [isBending, isMoving] = [curve.step(seconds), bills.step(seconds)];
      paint();
      return isBending || isMoving;
    },
    resize(next) {
      width = next;
      bills.stack(width);
    },
  });

  const controller: CashflowLineController = {
    get plan() {
      return plan;
    },
    get days() {
      return Object.fromEntries(bills.moves().map(({ id, day }) => [id, day]));
    },
    press(event) {
      const id = billIdOf(targetOf(event));
      if (id === undefined) scrub.press(event);
      else bills.onLine.get(id)?.gesture?.press(event);
    },
    hover: scrub.hover,
    key(event) {
      const id = billIdOf(event.target as Element);
      const bill = id === undefined ? undefined : bills.onLine.get(id);
      if (bill) moveByKey(bill, event);
      else scrub.key(event);
    },
    input: () => scrub.input(),
    blur: scrub.blur,
    refresh() {
      curve.refresh();
      bills.read();
      replan();
    },
    destroy() {
      stopDrawing(field);
      bills.destroy();
      scrub.destroy();
    },
  };
  return controller;
}

/** Finds the bill an event is about, by its element or anything inside it. */
const billIdOf = (target: Element | null): string | undefined =>
  target?.closest<HTMLElement>("[data-cashflow-item]")?.dataset.cashflowItem;

/** Tells how many days a key moves a bill, nothing for any other key. */
const daysOfKey = (key: string, count: number): number | undefined =>
  ({
    ArrowRight: 1,
    ArrowUp: 1,
    ArrowLeft: -1,
    ArrowDown: -1,
    PageUp: 7,
    PageDown: -7,
    Home: -count,
    End: count,
  })[key];
