// The line of a month and the bills on it.
//
//   [data-cashflow-line]
//     [data-cashflow-field]             position: relative; container-type: inline-size; left to right in every language
//       [data-cashflow-line-path]       one or more paths with the same line
//       [data-cashflow-area]            the path between the line and zero
//       [data-cashflow-above|below]     nested `<svg>` that show what is above and below zero
//       [data-cashflow-zero]            moved down to zero
//       [data-cashflow-today]           moved to the line on the day that is today
//       [data-cashflow-stem="id"]       1 px high, stretched from the line down to the bill
//       [data-cashflow-item="id"]       a bill. role="slider" when it can be moved
//       [data-cashflow-tip]             > [data-cashflow-tip-title], [data-cashflow-tip-text]
//       [data-scrub-plot] …             the parts of `../scrub-chart`: the line is read with it
//
// A bill follows the finger and snaps to a day; the line, and what the app says about it, follow the day.
import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { moveOn, moving, put, type Moving } from "../effects/moving.ts";
import { attachDrag, clamp, type Gesture, reducesMotion, targetOf, tick } from "../gestures/index.tsx";
import { attachScrubChart } from "../scrub-chart/index.tsx";
import { cashflowLevels, cashflowPlan, cashflowShape, DAY_WIDTH, FIELD, type CashflowInput, type CashflowMove, type CashflowPlan } from "./plan.ts";

export interface CashflowLineItem extends CashflowMove {
  /** It stays on its day: a salary. */
  isFixed?: boolean;
}

export interface CashflowLineOptions extends Omit<CashflowInput, "moves"> {
  /** What is on its day already (up to today) only counts; everything after today stands on the line. */
  items: readonly CashflowLineItem[];
  format: (amount: number) => string;
  formatDay: (day: number) => string;
  /** The words of a bill on its day for somebody who does not see it. */
  describe: (id: string, day: number, plan: CashflowPlan) => string;
  /** With every day a bill passes, also while a finger moves it. */
  onPlan?: (plan: CashflowPlan) => void;
  /** The finger let go, or a key was pressed. */
  onMove?: (id: string, day: number) => void;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
}

export interface CashflowLineController {
  readonly plan: CashflowPlan;
  /** The day of every item, by id. */
  readonly days: Readonly<Record<string, number>>;
  /** Hand over a `pointerdown` that came before the controller. */
  press(event: PointerEvent): void;
  /** A mouse over the line. */
  hover(event: PointerEvent): void;
  /** `keydown` on a bill or on the range input. */
  key(event: KeyboardEvent): void;
  /** `input` and `blur` of the range input. */
  input(): void;
  blur(): void;
  /** Other items, another balance, another language. */
  refresh(): void;
  destroy(): void;
}

interface Bill {
  id: string;
  amount: number;
  given: number;
  day: number;
  isFixed: boolean;
  readonly element: HTMLElement;
  readonly stem: HTMLElement | null;
  readonly place: Moving;
  readonly level: Moving;
  readonly gesture: Gesture | undefined;
}

export function attachCashflowLine(root: HTMLElement, options: CashflowLineOptions): CashflowLineController {
  const field = root.querySelector<HTMLElement>("[data-cashflow-field]")!;
  const all = <E extends Element>(name: string): E[] => [...root.querySelectorAll<E>(`[data-cashflow-${name}]`)];
  const paths = all<SVGPathElement>("line-path");
  const [area] = all<SVGPathElement>("area");
  const above = all<SVGSVGElement>("above");
  const below = all<SVGSVGElement>("below");
  const [zero] = all<HTMLElement>("zero");
  const [today] = all<HTMLElement>("today");
  const [tip] = all<HTMLElement>("tip");
  const [tipTitle] = all<HTMLElement>("tip-title");
  const [tipText] = all<HTMLElement>("tip-text");

  const bills = new Map<string, Bill>();
  /** What only counts: paid already. */
  let past: CashflowMove[] = [];
  let width = field.clientWidth;
  const input = (): CashflowInput => ({
    first: options.first,
    count: options.count,
    today: options.today,
    balance: options.balance,
    daily: options.daily,
    moves: [...past, ...bills.values()],
  });
  let plan: CashflowPlan;
  /** The line on screen, and the way from the last one to the present one. */
  let from: readonly number[] = [];
  let shown: readonly number[] = [];
  const way = moving(1, 210, 22);
  let shape = cashflowShape([0, 0]);

  const xOf = (day: number): number => (day - options.first) / Math.max(1, options.count - 1);
  const balanceAt = (day: number): number => {
    const at = clamp(day - options.first, 0, options.count - 1);
    const i = Math.min(Math.floor(at), options.count - 2);
    return shown[i]! + (shown[i + 1]! - shown[i]!) * (at - i);
  };
  const placeBill = (bill: Bill): void => {
    const x = `${(xOf(bill.place.at) * 100).toFixed(3)}cqi`;
    const y = FIELD.lane - bill.level.at * FIELD.level;
    bill.element.style.transform = `translate(calc(${x} - 50%), calc(${y.toFixed(1)}px - 50%))`;
    if (!bill.stem) return;
    const top = Math.min(y - 18, shape.y(balanceAt(bill.place.at)) + 8);
    bill.stem.style.transform = `translate(calc(${x} - 50%), ${top.toFixed(1)}px) scaleY(${Math.max(0, y - 18 - top).toFixed(1)})`;
  };
  const paint = (): void => {
    const share = way.at;
    shown = share === 1 ? plan.balances : plan.balances.map((balance, i) => from[i]! + (balance - from[i]!) * share);
    shape = cashflowShape(shown);
    for (const path of paths) path.setAttribute("d", shape.line);
    area?.setAttribute("d", shape.area);
    const right = (options.count - 1) * DAY_WIDTH;
    const at = Number(shape.zero.toFixed(1));
    for (const part of above) {
      part.setAttribute("height", String(at + 50));
      part.setAttribute("viewBox", `${part.getAttribute("x")} -50 ${part.getAttribute("width")} ${at + 50}`);
    }
    for (const part of below) {
      part.setAttribute("y", String(at));
      part.setAttribute("height", String(FIELD.height - at));
      part.setAttribute("viewBox", `${part.getAttribute("x") ?? 0} ${at} ${part.getAttribute("width") ?? right} ${FIELD.height - at}`);
    }
    if (zero) zero.style.transform = `translateY(${at}px)`;
    if (today) today.style.transform = `translate(${(xOf(options.today) * 100).toFixed(3)}cqi, ${shape.y(balanceAt(options.today)).toFixed(1)}px)`;
    for (const bill of bills.values()) placeBill(bill);
  };

  /** Bills that would touch stand on top of each other. */
  const stack = (): void => {
    const levels = cashflowLevels([...bills.values()], options.count, width);
    for (const bill of bills.values()) bill.level.to = levels[bill.id]!;
  };
  const words = (): void => {
    for (const bill of bills.values()) {
      if (bill.isFixed) {
        bill.element.setAttribute("aria-label", options.describe(bill.id, bill.day, plan));
        continue;
      }
      bill.element.setAttribute("aria-valuemin", String(options.today + 1));
      bill.element.setAttribute("aria-valuemax", String(options.first + options.count - 1));
      bill.element.setAttribute("aria-valuenow", String(bill.day));
      bill.element.setAttribute("aria-valuetext", options.describe(bill.id, bill.day, plan));
    }
  };
  const settle = (): void => {
    if (!reducesMotion()) return wakeDrawing(field);
    for (const value of [way, ...[...bills.values()].flatMap((bill) => [bill.place, bill.level])]) put(value, value.to);
    paint();
  };
  /** The days or the amounts are different: the line goes there from where it is, also in the middle of a move. */
  const work = (): void => {
    from = shown;
    plan = cashflowPlan(input());
    if (from.length !== plan.balances.length) from = plan.balances;
    way.at = 0;
    way.to = 1;
    way.speed = 0;
    stack();
    words();
    settle();
    scrub.refresh();
    options.onPlan?.(plan);
  };

  /* The bubble. Its width is fixed by the style sheet, so it can be kept inside without being measured. */
  const point = (x: number, y: number, title: string, text: string): void => {
    if (!tip) return;
    tipTitle!.textContent = title;
    tipText!.textContent = text;
    tip.style.transform = `translate(clamp(-1 * var(--cashflow-line-edge, 0px), ${(x * 100).toFixed(3)}cqi - 50%, 100cqi - 100% + var(--cashflow-line-edge, 0px)), ${Math.max(0, y).toFixed(1)}px)`;
    tip.setAttribute("data-shown", "");
  };
  const unpoint = (): void => tip?.removeAttribute("data-shown");
  const scrub = attachScrubChart(root, {
    get points() {
      return plan
        ? plan.balances.map((balance, i) => ({ x: i / Math.max(1, options.count - 1), y: cashflowShape(plan.balances).y(balance) / FIELD.bottom }))
        : [];
    },
    isSilent: options.isSilent,
    valueText: ({ index }) => `${options.formatDay(options.first + index)}, ${options.format(plan.balances[index]!)}`,
    onScrub(reading) {
      if (!reading) return unpoint();
      const { index } = reading;
      const balance = plan.balances[index]!;
      root.toggleAttribute("data-below", balance < 0);
      point(index / Math.max(1, options.count - 1), shape.y(balance) - 72, options.format(balance), options.formatDay(options.first + index));
    },
  });

  const shift = (bill: Bill, day: number): boolean => {
    const next = clamp(day, options.today + 1, options.first + options.count - 1);
    if (next === bill.day) return false;
    bill.day = next;
    work();
    return true;
  };
  const drag = (element: HTMLElement, billOf: () => Bill): Gesture => {
    let start = 0;
    let dayWidth = 1;
    return attachDrag(element, {
      // It goes sideways only; up and down is the page's.
      axis: "x",
      threshold: 4,
      canStart: () => !options.isDisabled,
      onStart() {
        const bill = billOf();
        scrub.cancel();
        start = bill.place.at;
        dayWidth = Math.max(1, field.clientWidth / Math.max(1, options.count - 1));
        element.setAttribute("data-dragging", "");
      },
      onMove({ x }) {
        const bill = billOf();
        const last = options.first + options.count - 1;
        bill.place.at = bill.place.to = clamp(start + x / dayWidth, options.today + 0.6, last);
        bill.place.speed = 0;
        if (shift(bill, Math.round(bill.place.at)) && !options.isSilent) tick(6);
        placeBill(bill);
        // Above every bill it could cover.
        const near = [...bills.values()].filter((other) => Math.abs(other.day - bill.day) * dayWidth < 96);
        point(
          xOf(bill.place.at),
          FIELD.lane - FIELD.level * Math.max(...near.map((other) => other.level.to)) - 90,
          options.formatDay(bill.day),
          options.format(bill.amount),
        );
      },
      onEnd({ vx }) {
        const bill = billOf();
        element.removeAttribute("data-dragging");
        unpoint();
        bill.place.to = bill.day;
        bill.place.speed = vx / dayWidth;
        settle();
        if (bill.day !== bill.given) options.onMove?.(bill.id, bill.day);
      },
    });
  };

  const read = (): void => {
    const next = new Map<string, Bill>();
    past = [];
    for (const { id, amount, day, isFixed = false } of options.items) {
      if (day <= options.today) {
        past.push({ id, amount, day });
        continue;
      }
      const known = bills.get(id);
      if (known) {
        known.amount = amount;
        if (known.given !== day) known.given = known.day = known.place.to = day;
        next.set(id, known);
        continue;
      }
      const element = root.querySelector<HTMLElement>(`[data-cashflow-item="${CSS.escape(id)}"]`);
      if (!element) continue;
      const bill: Bill = {
        id,
        amount,
        given: day,
        day,
        isFixed,
        element,
        stem: root.querySelector<HTMLElement>(`[data-cashflow-stem="${CSS.escape(id)}"]`),
        place: moving(day, 320, 24),
        level: moving(0, 300, 22),
        gesture: isFixed ? undefined : drag(element, () => bill),
      };
      next.set(id, bill);
    }
    for (const [id, bill] of bills) if (!next.has(id)) bill.gesture?.destroy();
    bills.clear();
    for (const [id, bill] of next) bills.set(id, bill);
  };
  read();
  plan = cashflowPlan(input());
  from = shown = plan.balances;
  shape = cashflowShape(shown);
  stack();
  for (const bill of bills.values()) bill.level.at = bill.level.to;
  words();
  paint();
  scrub.refresh();
  startDrawing(field, {
    interval: 0,
    draw(seconds) {
      let goesOn = moveOn(way, seconds, 0.002);
      for (const bill of bills.values()) {
        const [place, level] = [moveOn(bill.place, seconds, 0.01), moveOn(bill.level, seconds, 0.01)];
        goesOn = place || level || goesOn;
      }
      paint();
      return goesOn;
    },
    resize(next) {
      width = next;
      stack();
    },
  });

  return {
    get plan() {
      return plan;
    },
    get days() {
      return Object.fromEntries([...past, ...bills.values()].map(({ id, day }) => [id, day]));
    },
    press(event) {
      const element = targetOf(event)?.closest<HTMLElement>("[data-cashflow-item]");
      if (element) bills.get(element.dataset.cashflowItem!)?.gesture?.press(event);
      else scrub.press(event);
    },
    hover: scrub.hover,
    key(event) {
      const element = (event.target as Element).closest<HTMLElement>("[data-cashflow-item]");
      const bill = element && bills.get(element.dataset.cashflowItem!);
      if (!bill) return scrub.key(event);
      if (bill.isFixed || options.isDisabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const by = {
        ArrowRight: 1,
        ArrowUp: 1,
        ArrowLeft: -1,
        ArrowDown: -1,
        PageUp: 7,
        PageDown: -7,
        Home: -options.count,
        End: options.count,
      }[event.key];
      if (!by) return;
      event.preventDefault();
      if (!shift(bill, bill.day + by)) return;
      bill.place.to = bill.day;
      settle();
      options.onMove?.(bill.id, bill.day);
    },
    input: () => scrub.input(),
    blur: scrub.blur,
    refresh() {
      read();
      work();
    },
    destroy() {
      stopDrawing(field);
      for (const bill of bills.values()) bill.gesture?.destroy();
      scrub.destroy();
    },
  };
}
