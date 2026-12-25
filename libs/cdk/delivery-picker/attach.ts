// A day, and a time or a place for a delivery. Reads its parts by attribute, so any markup works:
//   [data-delivery-picker]                 gets --delivery-day, --delivery-option-column, --delivery-option-row (the places of what is
//                                          chosen), data-free, data-even, data-none, data-no-option, data-held
//     [data-delivery-goal]                 optional: how much is missing until it is free
//       [data-delivery-goal-text], [data-delivery-goal-bar]   the bar gets --share
//     [data-delivery-days]                 role="radiogroup", what the finger slides along; needs `touch-action: pan-y`, and
//                                          data-scrolls when there are more days than it is wide
//       label[data-delivery-day]           one for each day, all as wide as each other, no gap; data-closed, data-free
//         input[type=radio]                its value is the date
//         [data-delivery-column], [data-delivery-old-column]   as high as the whole well, pushed down by --share, --old-share
//           [data-delivery-price], [data-delivery-old]         their prices
//       [data-delivery-circle]             as wide as all days, with the round window in its middle; goes to the chosen day
//         [data-delivery-lit]              in the window: the dates once more, as they look inside it, as wide as all days; goes the other way
//     [data-delivery-options]              role="radiogroup"
//       label[data-delivery-option]        input[type=radio], [data-delivery-name], [data-delivery-detail]; data-full, data-none (this way
//                                          has fewer: `display: none`, the rows close up and what is below follows)
//       [data-delivery-mark]               the ring around the chosen one, as large as one of them
//     [data-delivery-summary], [data-delivery-cost]   optional, text only
//     [data-delivery-status]               role="status"
//     input[data-delivery-value]           optional: hidden, the way, for a form
// The radios are the browser's own: names, arrow keys, forms and the first press of a cold page come with them.
import {
  animateAfter,
  attachDrag,
  clamp,
  directionOf,
  moveFocus,
  pairValue,
  reducesMotion,
  springValue,
  tick,
  type Gesture,
  type SpringValue,
} from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll, stopTextSwap, swapText, TEXT_ANIMATIONS } from "../text-transition/index.tsx";
import { deliveryOption, deliveryView, isDeliveryFree, isDeliveryOpen, optionColumns, resolveDelivery } from "./plan.ts";
import type { DeliveryPlan, DeliveryValue, DeliveryView, DeliveryWords } from "./plan.ts";

export interface DeliveryPickerOptions extends DeliveryPlan {
  value: DeliveryValue | null;
  words: DeliveryWords;
  /** Decimal separator of the prices. @default "." */
  decimal?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** With every day a finger passes, too. `price` is what the delivery costs then, with everything on top. */
  onChange?: (value: DeliveryValue, price: number) => void;
  /** The finger has let go, or something was pressed. */
  onChangeEnd?: (value: DeliveryValue, price: number) => void;
}

export interface DeliveryPickerController extends Gesture {
  readonly value: DeliveryValue | null;
  /** What the chosen delivery costs now. */
  readonly price: number;
  /** An event of the page that came before this was attached: `change`, `keydown`. */
  handle(event: Event): void;
  chooseWay(way: string): void;
  /** Does nothing on a day without a delivery. */
  chooseDay(date: string): void;
  chooseOption(option: string): void;
  /** Someone else chose. Ignored while a finger slides. */
  show(value: DeliveryValue | null): void;
  /** Anything else in the options changed: prices, days, the bag. */
  refresh(): void;
  destroy(): void;
}

/** The circle and the ring. */
const TRAVEL = { stiffness: 380, damping: 34 };
const COLUMN = { stiffness: 240, damping: 26 };
/** From one column to the next, and from one option to the next. */
const NEXT = 30;
/** The bar arrives before the columns sink, one day after the other. */
const GOAL = 360;
const NEXT_FREE = 40;
/** The letters of the old price are gone by then, and those of the new one come. */
const FREE = 90;
/** The old price comes when the new one has left its place. */
const OLD_PRICE = 240;
/** Options without a counterpart: faded out before the room closes, and faded in when most of the room is there. */
const LEAVE = 110;
const ARRIVE = 220;
/** The words of an option whose name takes a line more or less. */
const SHIFT = 200;
/** The price follows the words. */
const COST = 65;
/** The status speaks when the choice has been at rest this long. */
const QUIET = 700;

const controllers = new WeakMap<HTMLElement, DeliveryPickerController>();

/** Two browsers, or one and the server, may put other spaces into the same time or amount: that is no news. */
const isSame = (one: string | null | undefined, other: string | null | undefined): boolean =>
  (one ?? "").replace(/\s/g, "") === (other ?? "").replace(/\s/g, "");

export function attachDeliveryPicker(root: HTMLElement, options: DeliveryPickerOptions): DeliveryPickerController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const document = root.ownerDocument;
  const part = <T extends HTMLElement = HTMLElement>(name: string, from: HTMLElement = root): T | null => from.querySelector<T>(`[data-delivery-${name}]`);
  const all = (name: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(`[data-delivery-${name}]`)];
  const radioOf = (label: HTMLElement): HTMLInputElement => label.querySelector<HTMLInputElement>("input")!;
  const days = part("days")!;

  let value = resolveDelivery(options.ways, options.value);
  /** What somebody asked for, for each way. It stays while a day does not have it. */
  const wishes = new Map<string, string>();
  if (options.value?.option) wishes.set(options.value.way, options.value.option);
  /** Starts from what the page shows: the app may have changed something before this was attached. */
  const read = (): DeliveryView => {
    const numberOf = (element: HTMLElement | null, name: string): number => Number(element?.style.getPropertyValue(name) ?? 0);
    const day = root.hasAttribute("data-none") ? -1 : numberOf(root, "--delivery-day");
    const labels = all("option");
    const place = numberOf(root, "--delivery-option-column") + numberOf(root, "--delivery-option-row") * optionColumns(labels.length);
    const option = root.hasAttribute("data-no-option") ? -1 : place;
    const now = deliveryView(options, value, options.words);
    return {
      ...now,
      isFree: root.hasAttribute("data-free"),
      goal: part("goal-text")?.textContent ?? "",
      days: all("day").map((label, i) => {
        const old = part("old", label);
        return {
          ...now.days[i]!,
          date: radioOf(label).value,
          share: numberOf(part("column", label), "--share"),
          oldShare: numberOf(part("old-column", label), "--old-share"),
          old: old?.hasAttribute("data-shown") ? (old.textContent ?? "") : "",
          isChosen: i === day,
        };
      }),
      options: labels.map((label, i) =>
        label.hasAttribute("data-none") ? null : { id: "", label: "", detail: "", isFull: label.hasAttribute("data-full"), isChosen: i === option },
      ),
    };
  };
  let shown = read();
  let isHeld = false;
  let said = value;
  let speaking: ReturnType<typeof setTimeout> | undefined;

  /* Changes that wait for their turn -------------------------------------------------------------- */

  const turns = new Map<Element, ReturnType<typeof setTimeout>>();
  /** The last change of an element counts. */
  const later = (element: Element, wait: number, change: () => void): void => {
    clearTimeout(turns.get(element));
    turns.delete(element);
    if (wait <= 0 || reducesMotion()) return change();
    turns.set(
      element,
      setTimeout(() => {
        turns.delete(element);
        change();
      }, wait),
    );
  };
  const written = new WeakMap<Element, string>();
  const isShown = (element: HTMLElement | null, text: string): boolean => !element || isSame(written.get(element) ?? element.textContent, text);
  const words = (element: HTMLElement | null, text: string, wait: number, amount?: number): void => {
    if (!element || isShown(element, text)) return;
    written.set(element, text);
    later(element, wait, () => {
      if (amount !== undefined && /\d/.test(text) && /\d/.test(element.textContent ?? "")) {
        stopTextSwap(element);
        rollNumber(element, text, { value: amount, motion: "step", decimal: options.decimal });
      } else {
        stopNumberRoll(element);
        swapText(element, text, { animation: "status" });
      }
    });
  };

  /* The options: as many rows as the chosen way needs ----------------------------------------------- */

  /**
   * How high one option is, and the room that is still missing (or too much) under all of them. Layout, like the list of `glide`: what
   * comes after them, the edge of a card and the page go along.
   */
  const size = pairValue([0, 0], {
    precision: () => 0.3,
    pose(height, room) {
      const box = part("options");
      return box
        ? [
            [box, { marginBottom: `${room.toFixed(2)}px` }],
            ...places().map((label) => [label, { height: `${height.toFixed(2)}px`, minHeight: "0px" }] as const),
          ]
        : [];
    },
  });
  /** The options on the page. */
  const places = (): HTMLElement[] => all("option").filter((label) => !label.hasAttribute("data-none"));
  const release = (): void => {
    part("options")?.style.removeProperty("margin-bottom");
    for (const label of all("option")) for (const name of ["height", "min-height"]) label.style.removeProperty(name);
  };
  /** Runs `change`, which may change words and the number of rows, and goes from the old height to the new one. */
  const refit = (change: () => void): void => {
    const box = part("options");
    if (!box || reducesMotion()) return change();
    const heightOf = (element: HTMLElement | undefined): number => (element ? parseFloat(getComputedStyle(element).height) || 0 : 0);
    const [high, room] = size.isMoving ? size.get() : [heightOf(places()[0]), 0];
    const [highSpeed, roomSpeed] = size.isMoving ? size.velocity() : [0, 0];
    const columns = optionColumns(all("option").length);
    const rowsBefore = Math.ceil(places().length / columns);
    // The page shows the last frame, the springs are a little further.
    const before = heightOf(box) + rowsBefore * (high - heightOf(places()[0]));
    size.stop();
    release();
    change();
    const next = heightOf(places()[0]);
    const after = heightOf(box);
    const rows = Math.ceil(places().length / columns);
    // Where the box begins if its rows are still as high as the old ones.
    const from = high || next;
    const start = before + room - (after + rows * (from - next));
    if (Math.abs(from - next) < 0.5 && Math.abs(start) < 0.5) return;
    size.set(from, start);
    size.to([next, 0], { velocity: [highSpeed, roomSpeed + (rowsBefore - rows) * highSpeed], stiffness: 320, damping: 32, onRest: release });
  };
  const leaving = new Map<HTMLElement, Animation>();
  const shifts = new WeakMap<HTMLElement, Animation>();
  let closing: ReturnType<typeof setTimeout> | undefined;
  /** Shows the options of a view. The words of all of them change in one layout, the new ones come one after the other. */
  const fit = (now: DeliveryView, wordWait: number): void => {
    const labels = all("option");
    const isThere = (label: HTMLElement): boolean => !label.hasAttribute("data-none") && !leaving.has(label);
    const come = labels.filter((label, i) => now.options[i] && !isThere(label));
    const go = labels.filter((label, i) => !now.options[i] && isThere(label));
    const isNews = labels.some((label, i) => {
      const option = now.options[i];
      return option && (!isShown(part("name", label), option.label) || !isShown(part("detail", label), option.detail));
    });
    if (!come.length && !go.length && !isNews) return;
    // Where the words stand in their tile: one line more or less moves both of them.
    const lines = reducesMotion()
      ? []
      : places()
          .flatMap((label) => [part("name", label), part("detail", label)])
          .filter((each) => each !== null);
    const topOf = (element: HTMLElement): number =>
      element.getBoundingClientRect().top - element.closest("[data-delivery-option]")!.getBoundingClientRect().top;
    const tops = lines.map(topOf);
    for (const element of lines) shifts.get(element)?.cancel();
    refit(() =>
      labels.forEach((label, i) => {
        const option = now.options[i];
        if (!option) return;
        const wasHidden = label.hasAttribute("data-none");
        const wait = wordWait + i * NEXT;
        for (const [name, text] of [
          ["name", option.label],
          ["detail", option.detail],
        ] as const) {
          const element = part(name, label);
          if (!element || isShown(element, text)) continue;
          written.set(element, text);
          if (wasHidden) {
            stopTextSwap(element);
            element.textContent = text;
          } else swapText(element, text, { animation: { ...TEXT_ANIMATIONS.status, delay: 100 + wait } });
        }
        label.removeAttribute("data-none");
      }),
    );
    lines.forEach((element, i) => {
      const way = tops[i]! - topOf(element);
      if (Math.abs(way) < 0.5) return;
      // The last words are away by then.
      const shift = element.animate([{ translate: `0 ${way.toFixed(2)}px` }, { translate: "0 0" }], {
        duration: SHIFT,
        delay: LEAVE / 2,
        easing: "cubic-bezier(0.2, 0, 0, 1)",
        fill: "backwards",
      });
      shifts.set(element, shift);
    });
    if (reducesMotion()) {
      for (const label of go) label.setAttribute("data-none", "");
      return;
    }
    come.forEach((label, i) => {
      const last = leaving.get(label);
      // Called back on its way out: from what is seen.
      const seen = last ? getComputedStyle(label).opacity : "0";
      last?.cancel();
      leaving.delete(label);
      const from = last ? { opacity: seen } : { opacity: 0, transform: "translate3d(0, -8px, 0)" };
      animateAfter(label, last ? 0 : LEAVE + i * NEXT, [from, { opacity: 1, transform: "none" }], { duration: ARRIVE, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    });
    for (const label of go) leaving.set(label, label.animate([{}, { opacity: 0 }], { duration: LEAVE, easing: "ease-in", fill: "forwards" }));
    clearTimeout(closing);
    if (leaving.size)
      closing = setTimeout(() => {
        refit(() => {
          for (const label of leaving.keys()) label.setAttribute("data-none", "");
        });
        for (const animation of leaving.values()) animation.cancel();
        leaving.clear();
      }, LEAVE);
  };

  /** The sentence at the end may take one line more or less: what is around it goes along. */
  const line = pairValue([0, 0], {
    precision: () => 0.3,
    pose(room) {
      const element = part("summary");
      return element ? [[element, { marginBottom: `${room.toFixed(2)}px` }]] : [];
    },
  });
  const summarize = (text: string): void => {
    const element = part("summary");
    if (!element || isShown(element, text)) return;
    const before = element.offsetHeight + line.get()[0];
    const velocity = line.velocity();
    words(element, text, 0);
    const room = before - element.offsetHeight;
    if (reducesMotion() || (Math.abs(room) < 0.5 && !line.isMoving)) return;
    line.set(room, 0);
    line.to([0, 0], { velocity, stiffness: 320, damping: 32, onRest: () => element.style.removeProperty("margin-bottom") });
  };

  /* The circle under the date and the ring around the option ---------------------------------------- */

  const dayIndex = (): number => shown.days.findIndex((day) => day.isChosen);
  const optionIndex = (): number => shown.options.findIndex((option) => option?.isChosen);
  const circle = springValue(dayIndex(), {
    precision: 0.005,
    // A round window over dates that stand still: it goes one way, what is in it the other (Safari cuts an animated `clip-path` with the
    // page's script). `--delivery-side` is -1 where the days run from right to left.
    pose(at) {
      const middle = ((at + 0.5) / Math.max(1, shown.days.length) - 0.5) * 100;
      const aside = (share: number) => ({ transform: `translateX(calc(${share.toFixed(3)}% * var(--delivery-side, 1)))` });
      const [window, lit] = [part("circle"), part("lit")];
      return window && lit
        ? [
            [window, aside(middle)],
            [lit, aside(-middle)],
          ]
        : [];
    },
  });
  const placeOf = (index: number): [number, number] => {
    const columns = optionColumns(shown.options.length);
    return [index % columns, Math.floor(index / columns)];
  };
  const ring = pairValue(placeOf(Math.max(0, optionIndex())), {
    precision: () => 0.005,
    pose(column, row) {
      const mark = part("mark");
      const step = (count: number): string => `calc(${count.toFixed(4)} * (100% + var(--delivery-gap, 8px))`;
      return mark ? [[mark, { transform: `translate3d(${step(column)} * var(--delivery-side, 1)), ${step(row)}), 0)` }]] : [];
    },
  });
  /** At rest the places come from the variables, so nothing has to be measured when the page gets wider. */
  const settle = (...names: string[]): void => {
    for (const name of names) part(name)?.style.removeProperty("transform");
  };
  const writeIndex = (): void => {
    const [day, option] = [dayIndex(), optionIndex()];
    const [column, row] = placeOf(Math.max(0, option));
    root.style.setProperty("--delivery-day", String(Math.max(0, day)));
    root.style.setProperty("--delivery-option-column", String(column));
    root.style.setProperty("--delivery-option-row", String(row));
    root.toggleAttribute("data-none", day < 0);
    root.toggleAttribute("data-no-option", option < 0);
  };
  const travel = (before: DeliveryView): void => {
    const wasDay = before.days.findIndex((day) => day.isChosen);
    const wasOption = before.options.findIndex((option) => option?.isChosen);
    const [day, option] = [dayIndex(), optionIndex()];
    writeIndex();
    // Other days: their places have nothing to do with the ones before.
    if (before.days.length !== shown.days.length || before.days[0]?.date !== shown.days[0]?.date) {
      circle.set(day);
      return settle("circle", "lit");
    }
    if (day >= 0 && day !== wasDay) {
      if (!circle.isMoving) circle.set(wasDay < 0 ? day : wasDay);
      circle.to(day, { ...TRAVEL, onRest: () => settle("circle", "lit") });
    }
    if (option >= 0 && option !== wasOption) {
      if (!ring.isMoving) ring.set(...placeOf(wasOption < 0 ? option : wasOption));
      ring.to(placeOf(option), { ...TRAVEL, onRest: () => settle("mark") });
    }
  };

  /* The columns ------------------------------------------------------------------------------------ */

  const columns = new WeakMap<HTMLElement, SpringValue>();
  const raise = (element: HTMLElement | null, name: "--share" | "--old-share", from: number, to: number, wait: number): void => {
    if (!element || from === to) return;
    let height = columns.get(element);
    if (!height) {
      // Made with the first change: what stands there is what was before it.
      height = springValue(from, { precision: 0.004, pose: (at) => [[element, { transform: `translate3d(0, ${((1 - at) * 100).toFixed(2)}%, 0)` }]] });
      columns.set(element, height);
    }
    const spring = height;
    later(element, wait, () => {
      element.style.setProperty(name, String(to));
      spring.to(to, { ...COLUMN, onRest: () => (element.style.transform = "") });
    });
  };

  /** The pale column of the old price stands behind the other one and is there at once when that one sinks: rising, it would shine through. */
  const uncover = (element: HTMLElement | null, to: number, wait: number): void => {
    if (!element) return;
    later(element, wait, () => {
      element.style.setProperty("--old-share", String(to));
      columns.get(element)?.set(to);
      element.style.transform = "";
      if (!reducesMotion()) element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    });
  };

  /* Everything a view says ------------------------------------------------------------------------- */

  const speak = (text: () => string, wait: number): void => {
    clearTimeout(speaking);
    speaking = setTimeout(() => {
      const status = part("status");
      if (status && status.textContent !== text()) status.textContent = text();
    }, wait);
  };
  /** `columnWait`: how long the column of a day waits. */
  const write = (columnWait: (index: number) => number, wordWait: number): void => {
    const before = shown;
    const now = (shown = deliveryView(options, value, options.words));
    all("day").forEach((label, i) => {
      const day = now.days[i];
      const was = before.days[i];
      if (!day) return;
      const radio = radioOf(label);
      radio.value = day.date;
      radio.checked = day.isChosen;
      radio.disabled = !day.isOpen || Boolean(options.isDisabled);
      radio.setAttribute("aria-label", day.label);
      label.toggleAttribute("data-closed", !day.isOpen);
      if (was?.date !== day.date)
        for (const [name, text] of [
          ["weekday", day.weekday],
          ["number", day.number],
        ] as const) {
          const element = part(name, label);
          if (element) element.textContent = text;
        }
      const wait = columnWait(i);
      raise(part("column", label), "--share", was?.share ?? 0, day.share, wait);
      if (day.oldShare && !was?.oldShare) uncover(part("old-column", label), day.oldShare, wait);
      else raise(part("old-column", label), "--old-share", was?.oldShare ?? 0, day.oldShare, wait);
      words(part("price", label), day.price, wait, day.value);
      const isFree = now.isFree && day.isOpen;
      if (label.hasAttribute("data-free") !== isFree || turns.has(label)) later(label, wait + FREE, () => label.toggleAttribute("data-free", isFree));
      const old = part("old", label);
      if (old && was?.old !== day.old) {
        if (day.old) old.textContent = day.old;
        // Not while the price that is on its way down still stands there.
        later(old, day.old ? wait + OLD_PRICE : 0, () => old.toggleAttribute("data-shown", Boolean(day.old)));
      }
    });
    const lit = [...(part("lit")?.children ?? [])];
    now.days.forEach((day, i) => {
      if (lit[i] && lit[i]!.textContent !== day.number) lit[i]!.textContent = day.number;
    });
    all("option").forEach((label, i) => {
      const option = now.options[i];
      const radio = radioOf(label);
      radio.disabled = !option || option.isFull || Boolean(options.isDisabled);
      radio.checked = Boolean(option?.isChosen);
      if (!option) return;
      radio.value = option.id;
      if (label.hasAttribute("data-full") !== option.isFull || turns.has(label))
        later(label, wordWait + i * NEXT, () => label.toggleAttribute("data-full", option.isFull));
    });
    fit(now, wordWait);
    const goal = part("goal");
    if (goal && !isSame(before.goal, now.goal)) {
      words(part("goal-text", goal), now.goal, 0);
      part("goal-bar", goal)?.style.setProperty("--share", String(now.goalShare));
      speak(() => shown.goal, 100);
    }
    if (before.isFree !== now.isFree) later(root, columnWait(0), () => root.toggleAttribute("data-free", now.isFree));
    root.toggleAttribute("data-even", now.isEven);
    summarize(now.summary);
    words(part("cost"), now.cost, isHeld ? 0 : before.isFree === now.isFree ? COST : columnWait(0), now.price);
    const field = part<HTMLInputElement>("value");
    if (field) field.value = value?.way ?? "";
    travel(before);
  };

  /* Choices --------------------------------------------------------------------------------------- */

  const finish = (): void => {
    if (!value || value === said) return;
    said = value;
    speak(() => `${shown.summary}, ${shown.cost}`, QUIET);
    options.onChangeEnd?.(value, shown.price);
  };
  const same = (a: DeliveryValue | null, b: DeliveryValue | null): boolean =>
    a === b || Boolean(a && b && a.way === b.way && a.date === b.date && a.option === b.option);
  const select = (next: DeliveryValue | null, isWay = false): void => {
    if (same(next, value)) return;
    value = next;
    write((i) => (isWay ? i * NEXT : 0), isWay ? NEXT : 0);
    if (!options.isSilent) tick(5);
    if (value) options.onChange?.(value, shown.price);
    if (!isHeld) finish();
  };
  const wayNow = () => options.ways.find((way) => way.id === value?.way);
  /** A day further on stays in sight in a list that scrolls. */
  const reveal = (index: number): void => {
    if (!days.hasAttribute("data-scrolls")) return;
    const label = all("day")[index];
    if (!label) return;
    const [box, own] = [days.getBoundingClientRect(), label.getBoundingClientRect()];
    // One more day on that side, so it can be seen that there is one.
    const by =
      own.left < box.left + own.width / 2 ? own.left - box.left - own.width : own.right > box.right - own.width / 2 ? own.right - box.right + own.width : 0;
    if (by) days.scrollBy({ left: by, behavior: reducesMotion() ? "auto" : "smooth" });
  };
  const chooseDay = (date: string): void => {
    const way = wayNow();
    if (!way || !isDeliveryOpen(way, date) || date === value!.date) return;
    select({ way: way.id, date, option: deliveryOption(way, date, wishes.get(way.id) ?? value!.option) });
    if (!isHeld) reveal(dayIndex());
  };
  const chooseOption = (option: string): void => {
    const way = wayNow();
    if (!way || deliveryOption(way, value!.date, option) !== option) return;
    wishes.set(way.id, option);
    select({ ...value!, option });
  };

  /* A finger that slides along the days ------------------------------------------------------------- */

  let start = value;
  let scroll: number | undefined;
  const gesture = attachDrag(days, {
    axis: "x",
    // A list that scrolls keeps its finger. A mouse has none, so it may pull the list.
    canStart: (event) => !options.isDisabled && (!days.hasAttribute("data-scrolls") || event.pointerType === "mouse"),
    onStart(event) {
      if (days.hasAttribute("data-scrolls")) {
        scroll = days.scrollLeft;
        return;
      }
      isHeld = true;
      start = value;
      root.setAttribute("data-held", "");
      if (event.pointerType === "mouse") moveFocus(days.querySelector<HTMLElement>("input:checked"));
    },
    onMove({ x }, event) {
      if (scroll !== undefined) {
        days.scrollLeft = scroll - x;
        return;
      }
      const box = days.getBoundingClientRect();
      const share = (event.clientX - box.left) / box.width;
      const count = shown.days.length;
      const index = clamp(Math.floor((directionOf(days) < 0 ? 1 - share : share) * count), 0, count - 1);
      chooseDay(shown.days[index]!.date);
    },
    onEnd({ isCancelled }) {
      if (scroll !== undefined) {
        scroll = undefined;
        return;
      }
      if (isCancelled) select(start);
      isHeld = false;
      root.removeAttribute("data-held");
      finish();
    },
  });

  /* Events ----------------------------------------------------------------------------------------- */

  let seen: Event | undefined;
  const handle = (event: Event): void => {
    if (event === seen) return;
    seen = event;
    const input = event.target as HTMLInputElement;
    if (options.isDisabled || input.type !== "radio") return;
    const isDay = days.contains(input);
    if (!isDay && !part("options")?.contains(input)) return;
    if (event.type === "change") {
      if (isDay) chooseDay(input.value);
      else chooseOption(input.value);
      return;
    }
    const { key, altKey, ctrlKey, metaKey } = event as KeyboardEvent;
    // Browsers go to the next radio with the right arrow, also where the next one is on the left.
    if ((key !== "ArrowLeft" && key !== "ArrowRight") || altKey || ctrlKey || metaKey || directionOf(root) > 0) return;
    event.preventDefault();
    const radios = all(isDay ? "day" : "option")
      .map(radioOf)
      .filter((radio) => !radio.disabled);
    const next = radios[(radios.indexOf(input) + (key === "ArrowLeft" ? 1 : -1) + radios.length) % radios.length];
    if (!next || next === input) return;
    if (isDay) chooseDay(next.value);
    else chooseOption(next.value);
    next.focus();
  };
  const TYPES = ["change", "keydown"];
  for (const type of TYPES) root.addEventListener(type, handle);
  const first = value;
  const onReset = (event: Event): void => {
    if (event.target === radioOf(days).form) setTimeout(() => self.show(first));
  };
  document.addEventListener("reset", onReset);

  const sync = (): void => {
    // The bag earned a free delivery: the bar gets there first.
    const isEarned = options.goal !== undefined && shown.isFree !== isDeliveryFree(options);
    write((i) => (isEarned ? GOAL + i * NEXT_FREE : 0), 0);
  };

  const self: DeliveryPickerController = {
    get value() {
      return value;
    },
    get price() {
      return shown.price;
    },
    press: gesture.press,
    cancel: gesture.cancel,
    handle,
    chooseWay(id) {
      const way = options.ways.find((each) => each.id === id);
      if (!way || id === value?.way || options.isDisabled) return;
      const next = resolveDelivery([way], { way: id, date: value?.date, option: wishes.get(id) });
      if (next) select(next, true);
    },
    chooseDay,
    chooseOption,
    show(next) {
      if (isHeld) return;
      const resolved = resolveDelivery(options.ways, next);
      if (same(resolved, value)) return;
      if (next?.option) wishes.set(next.way, next.option);
      const isWay = resolved?.way !== value?.way;
      value = said = resolved;
      write((i) => (isWay ? i * NEXT : 0), isWay ? NEXT : 0);
      reveal(dayIndex());
    },
    refresh() {
      const before = value;
      const wish = value ? wishes.get(value.way) : undefined;
      value = resolveDelivery(options.ways, value ? { ...value, option: wish ?? value.option } : options.value);
      sync();
      if (same(before, value)) {
        value = before;
        return;
      }
      // The day is gone or the time is taken: somebody has to know.
      if (value) options.onChange?.(value, shown.price);
      finish();
    },
    destroy() {
      gesture.destroy();
      circle.stop();
      ring.stop();
      settle("circle", "lit", "mark");
      for (const timer of turns.values()) clearTimeout(timer);
      clearTimeout(speaking);
      clearTimeout(closing);
      size.stop();
      line.stop();
      part("summary")?.style.removeProperty("margin-bottom");
      release();
      for (const animation of leaving.values()) animation.cancel();
      for (const type of TYPES) root.removeEventListener(type, handle);
      document.removeEventListener("reset", onReset);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  sync();
  return self;
}
