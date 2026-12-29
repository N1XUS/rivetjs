import { moveOn, moving, put, type Moving } from "../effects/moving.ts";
import { reducesMotion, type Gesture } from "../gestures/index.tsx";
import { lastDayOf, shareOfDay } from "./days.ts";
import { cashflowLevels } from "./levels.ts";
import type { CashflowCurve } from "./line.ts";
import type { CashflowParts } from "./parts.ts";
import type { CashflowMove, CashflowPlan } from "./plan.ts";
import { FIELD } from "./shape.ts";
import type { CashflowLineItem, CashflowLineOptions } from "./types.ts";

/** Pixels from the middle of a coin to the end of its stem. */
const COIN = 18;
/** Pixels between the line and the beginning of a stem. */
const STEM_GAP = 8;
/** A new bill is let down from this many pixels below the line. */
const DROP_GAP = 26;

/** One bill that stands on the line. */
export interface Bill {
  /** Id of the item it stands for. */
  readonly id: string;
  /** What it takes or brings, in the smallest unit. */
  amount: number;
  /** The day the app gave it last. */
  given: number;
  /** The day it is on now, wherever its element is seen. */
  day: number;
  /** Whether it stays on its day whatever people do. */
  readonly isFixed: boolean;
  /** The element that is placed and dragged. */
  readonly element: HTMLElement;
  /** The thin line up to the balance of its day. */
  stem: HTMLElement | null;
  /** The day it is seen on, on its way to `day`. */
  readonly place: Moving;
  /** How many rows it stands above the lowest one, on its way to its level. */
  readonly level: Moving;
  /** The finger on it, missing when it is fixed. */
  readonly gesture: Gesture | undefined;
}

/** What the bills need from the rest of the month. */
interface BillsContext {
  /** Finds the elements of bills and stems by id. */
  parts: CashflowParts;
  /** The month and the bills of the app. */
  options: CashflowLineOptions;
  /** The line that stems hang from. */
  curve: () => CashflowCurve;
  /** Lets a finger move a bill. The bill is asked for when it is needed. */
  attachHand: (element: HTMLElement, billOf: () => Bill) => Gesture;
}

/** All money of the month, on the line or only counted. */
export interface Bills {
  /** Every bill on the line, by id. */
  readonly onLine: ReadonlyMap<string, Bill>;
  /** Everything that counts, for the arithmetic. */
  moves(): CashflowMove[];
  /** Reads the items of the app and finds their elements, new and old. */
  read(): void;
  /** Puts bills that would touch above each other, in a field of this width. */
  stack(width: number): void;
  /** Writes the day and the words of every bill for screen readers. */
  describe(plan: CashflowPlan): void;
  /** Goes on for one frame and tells whether a bill still moves. */
  step(seconds: number): boolean;
  /** Puts every bill where it goes, at once. */
  finish(): void;
  /** Writes the place of one bill and its stem. */
  place(bill: Bill): void;
  /** Lets go of every finger on a bill. */
  destroy(): void;
}

/** Creates the bills of a month. Nothing is on the line until `read` is called. */
export function createBills({ parts, options, curve, attachHand }: BillsContext): Bills {
  const onLine = new Map<string, Bill>();
  /** What only counts: paid already, or drawn by nobody. */
  let past: CashflowMove[] = [];
  /** The bills there are at the beginning simply stand in their place. */
  let isFirst = true;

  /** Keeps a bill whose element stayed, with what the app says about it now. */
  const keep = (bill: Bill, { amount, day }: CashflowLineItem, stem: HTMLElement | null): Bill => {
    bill.amount = amount;
    bill.stem = stem;
    if (bill.given !== day) bill.given = bill.day = bill.place.to = day;
    return bill;
  };
  /** Makes a bill for an element. One that was made anew goes on from where the old one was. */
  const create = (item: CashflowLineItem, element: HTMLElement, stem: HTMLElement | null): Bill => {
    const { id, amount, day, isFixed = false } = item;
    const known = onLine.get(id);
    const bill: Bill = {
      id,
      amount,
      given: day,
      day: known?.given === day ? known.day : day,
      isFixed,
      element,
      stem,
      place: known?.place ?? moving(day, 320, 24),
      level: known?.level ?? moving(Number.NaN, 300, 22),
      gesture: isFixed ? undefined : attachHand(element, () => bill),
    };
    bill.place.to = bill.day;
    return bill;
  };
  /** Finds the bill of an item: the one there was, or another one for another element. */
  const billFor = (item: CashflowLineItem, element: HTMLElement): Bill => {
    const known = onLine.get(item.id);
    const stem = parts.findOf("stem", item.id);
    const isSame = known?.element === element && known.isFixed === (item.isFixed ?? false);
    return isSame ? keep(known, item, stem) : create(item, element, stem);
  };
  /** Lets a bill that came later down out of the line it changes. */
  const letDown = ({ element, level, place, stem }: Bill): void => {
    level.at = (FIELD.lane - curve().heightOn(place.at) - DROP_GAP) / FIELD.level;
    element.animate({ opacity: [0, 1] }, 160);
    stem?.animate({ opacity: [0, 1] }, 160);
  };

  const bills: Bills = {
    onLine,
    moves: () => [...past, ...onLine.values()],
    read() {
      const next = new Map<string, Bill>();
      past = [];
      for (const item of options.items) {
        const { id, amount, day } = item;
        const element = day > options.today ? parts.findOf("item", id) : null;
        if (element) next.set(id, billFor(item, element));
        else past.push({ id, amount, day });
      }
      const gone = [...onLine.values()].filter((bill) => next.get(bill.id) !== bill);
      onLine.clear();
      for (const [id, bill] of next) onLine.set(id, bill);
      // Last: the end of a drag asks whether its bill is still there.
      for (const bill of gone) bill.gesture?.destroy();
    },
    stack(width) {
      const levels = cashflowLevels([...onLine.values()], options.count, width);
      for (const bill of onLine.values()) {
        const { level } = bill;
        level.to = levels[bill.id]!;
        if (!Number.isNaN(level.at)) continue;
        level.at = level.to;
        if (!isFirst && !reducesMotion()) letDown(bill);
      }
      isFirst = false;
    },
    describe(plan) {
      for (const { id, day, element, isFixed } of onLine.values()) {
        const words = options.describe(id, day, plan);
        if (isFixed) {
          element.setAttribute("aria-label", words);
          continue;
        }
        element.setAttribute("aria-valuemin", String(options.today + 1));
        element.setAttribute("aria-valuemax", String(lastDayOf(options)));
        element.setAttribute("aria-valuenow", String(day));
        element.setAttribute("aria-valuetext", words);
      }
    },
    step(seconds) {
      let isMoving = false;
      for (const { place, level } of onLine.values()) {
        const [isGoing, isRising] = [moveOn(place, seconds, 0.01), moveOn(level, seconds, 0.01)];
        isMoving ||= isGoing || isRising;
      }
      return isMoving;
    },
    finish() {
      for (const { place, level } of onLine.values()) {
        put(place, place.to);
        put(level, level.to);
      }
    },
    place({ element, level, place, stem }) {
      const x = `${(shareOfDay(options, place.at) * 100).toFixed(3)}cqi`;
      const y = FIELD.lane - level.at * FIELD.level;
      element.style.transform = `translate(calc(${x} - 50%), calc(${y.toFixed(1)}px - 50%))`;
      if (!stem) return;
      const end = y - COIN;
      const top = Math.min(end, curve().heightOn(place.at) + STEM_GAP);
      const height = Math.max(0, end - top).toFixed(1);
      stem.style.transform = `translate(calc(${x} - 50%), ${top.toFixed(1)}px) scaleY(${height})`;
    },
    destroy() {
      for (const bill of onLine.values()) bill.gesture?.destroy();
    },
  };
  return bills;
}
