import { attachDrag, clamp, tick, type Gesture } from "../gestures/index.tsx";
import type { Bill, Bills } from "./bills.ts";
import type { Bubble } from "./bubble.ts";
import { lastDayOf, shareOfDay } from "./days.ts";
import { FIELD } from "./shape.ts";
import type { CashflowLineOptions } from "./types.ts";

/** A bill in the hand goes this far towards today, in days, before it stops under the finger. */
const NEAREST = 0.6;
/** Bills closer than this many pixels could be covered by the bubble. */
const COVERED = 96;
/** Pixels between the highest of these bills and the bubble. */
const BUBBLE_GAP = 42;

/** What a drag needs from the rest of the month. */
interface HandContext {
  /** The box whose width is the width of the month. */
  field: HTMLElement;
  /** The month and the bills of the app. */
  options: CashflowLineOptions;
  /** All bills, to place this one and to see its neighbours. */
  bills: Bills;
  /** Shows the day and the amount above the bill. */
  bubble: Bubble;
  /** Ends the reading of the line, which a drag takes the place of. */
  stopReading: () => void;
  /** Puts a bill on another day and works the month out. False when it is there already. */
  moveTo: (bill: Bill, day: number) => boolean;
  /** Lets everything go to its place. */
  settle: () => void;
}

/** Lets a finger move a bill along the days. Up and down belongs to the page. */
export function attachBillHand(element: HTMLElement, billOf: () => Bill, context: HandContext): Gesture {
  const { field, options, bills, bubble, stopReading, moveTo, settle } = context;
  let start = 0;
  let dayWidth = 1;

  /** Shows day and amount above every bill the bubble could cover. */
  const showBubble = (bill: Bill): void => {
    const near = [...bills.onLine.values()].filter(
      ({ day }) => Math.abs(day - bill.day) * dayWidth < COVERED,
    );
    const highest = Math.max(...near.map(({ level }) => level.to));
    bubble.show({
      x: shareOfDay(options, bill.place.at),
      y: FIELD.lane - FIELD.level * highest - BUBBLE_GAP,
      title: options.formatDay(bill.day),
      text: options.format(bill.amount),
    });
  };
  return attachDrag(element, {
    axis: "x",
    threshold: 4,
    canStart: () => !options.isDisabled,
    onStart() {
      stopReading();
      start = billOf().place.at;
      dayWidth = Math.max(1, field.clientWidth / Math.max(1, options.count - 1));
      element.setAttribute("data-dragging", "");
    },
    onMove({ x }) {
      const bill = billOf();
      const { place } = bill;
      place.at = place.to = clamp(start + x / dayWidth, options.today + NEAREST, lastDayOf(options));
      place.speed = 0;
      const hasMoved = moveTo(bill, Math.round(place.at));
      if (hasMoved && !options.isSilent) tick(6);
      bills.place(bill);
      bubble.tell({ day: bill.day, id: bill.id });
      showBubble(bill);
    },
    onEnd({ vx }) {
      const bill = billOf();
      element.removeAttribute("data-dragging");
      bubble.hide();
      bill.place.to = bill.day;
      bill.place.speed = vx / dayWidth;
      settle();
      const isStillThere = bills.onLine.get(bill.id) === bill;
      if (bill.day !== bill.given && isStillThere) options.onMove?.(bill.id, bill.day);
    },
  });
}
