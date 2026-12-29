import { clamp, reducesMotion, tick } from "../gestures/index.tsx";
import { createFieldEvents } from "./field-events.ts";
import { chosenDay } from "./marks.ts";
import { createPage } from "./page.ts";
import type { Pace } from "./page.ts";
import { createParts } from "./parts.ts";
import {
  deliveryOption,
  isDeliveryFree,
  isDeliveryOpen,
  isSameDelivery,
  resolveDelivery,
  wayOf,
} from "./plan.ts";
import { createSlide } from "./slide.ts";
import type { DeliveryPickerController, DeliveryPickerOptions, DeliveryValue } from "./types.ts";

/** The status speaks when the choice has been at rest this long. */
const QUIET = 700;

/** Another day or option: everything changes at once. */
const AT_ONCE: Pace = { columnWait: () => 0, wordWait: 0 };
/** Another way: the days change one after the other, and so do the words. */
const DAY_BY_DAY: Pace = { columnWait: (index) => index * 30, wordWait: 30 };
/** The bag earned a free delivery: the bar arrives before the columns sink, one day after the other. */
const GOAL_FIRST: Pace = { columnWait: (index) => 360 + index * 40, wordWait: 0 };

const controllers = new WeakMap<HTMLElement, DeliveryPickerController>();

/** A day, and a time or a place for a delivery. Its parts are listed in CLAUDE.md; any of them may be missing. */
export function attachDeliveryPicker(
  root: HTMLElement,
  options: DeliveryPickerOptions,
): DeliveryPickerController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const parts = createParts(root);
  const days = parts.get("days");
  const first = resolveDelivery(options.ways, options.value);
  const page = createPage(root, parts, options, first);
  /** What somebody asked for, for each way. It stays while a day does not have it. */
  const wishes = new Map<string, string>();
  let value = first;
  /** The last choice the app has heard of as made. */
  let settled = value;
  /** The choice to go back to when the browser takes the finger away. */
  let beforeSlide = value;

  /** Tells whether somebody may choose right now. */
  const canChoose = (): boolean => !options.isDisabled;

  /* Choosing -------------------------------------------------------------------------------------- */

  /** Takes a new choice: shows it, then tells the app. */
  function select(next: DeliveryValue | null, pace: Pace): void {
    if (isSameDelivery(next, value)) return;
    value = next;
    page.write(value, { ...pace, isHeld: slide?.isHeld, tell: tellValue });
    if (!options.isSilent) tick(5);
    if (value) options.onChange?.(value, page.shown.price);
    if (!slide?.isHeld) settle();
  }

  /** Lets the app draw a new choice while the options are measured. */
  function tellValue(): void {
    if (value) options.onValue?.(value);
  }

  /** Speaks the choice and tells the app that it is made. */
  function settle(): void {
    if (!value || value === settled) return;
    settled = value;
    page.speak(() => {
      const { summary, cost } = page.shown;
      return options.words.said?.(summary, cost) ?? `${summary}, ${cost}`;
    }, QUIET);
    options.onChangeEnd?.(value, page.shown.price);
  }

  /** Goes to another way, on the same day when it can be had. */
  function chooseWay(id: string): void {
    const way = wayOf(options.ways, id);
    if (!way || id === value?.way || !canChoose()) return;
    const next = resolveDelivery([way], { way: id, date: value?.date, option: wishes.get(id) });
    if (next) select(next, DAY_BY_DAY);
  }

  /** Chooses a day, and on it the option somebody asked for before. */
  function chooseDay(date: string): void {
    const way = wayOf(options.ways, value?.way);
    if (!canChoose() || !value || !way || !isDeliveryOpen(way, date) || date === value.date) return;
    const wish = wishes.get(way.id) ?? value.option;
    select({ way: way.id, date, option: deliveryOption(way, date, wish) }, AT_ONCE);
    if (!slide?.isHeld) reveal();
  }

  /** Chooses an option and remembers it for the other days of this way. */
  function chooseOption(option: string): void {
    const way = wayOf(options.ways, value?.way);
    if (!canChoose() || !value || !way || deliveryOption(way, value.date, option) !== option) return;
    wishes.set(way.id, option);
    select({ ...value, option }, AT_ONCE);
  }

  /** Scrolls the chosen day into sight, and one more, so it can be seen that there is one. */
  function reveal(): void {
    const label = parts.all("day")[chosenDay(page.shown)];
    if (!label || !days?.hasAttribute("data-scrolls")) return;
    const way = wayIntoSight(days.getBoundingClientRect(), label.getBoundingClientRect());
    if (way) days.scrollBy({ left: way, behavior: reducesMotion() ? "auto" : "smooth" });
  }

  /* Following the app ------------------------------------------------------------------------------ */

  /** Remembers an option the app has chosen as the wish for its way. */
  function rememberWish(given: DeliveryValue | null): void {
    if (given?.option) wishes.set(given.way, given.option);
  }

  /** Shows a choice of the app without telling it back. */
  function show(given: DeliveryValue | null): void {
    if (slide?.isHeld) return;
    const next = resolveDelivery(options.ways, given);
    if (isSameDelivery(next, value)) return;
    rememberWish(given);
    const pace = next?.way === value?.way ? AT_ONCE : DAY_BY_DAY;
    value = settled = next;
    page.write(value, pace);
    reveal();
  }

  /** Shows changed days and prices. The app hears of it only when the choice could not be had any more. */
  function refresh(): void {
    const wish = value && { ...value, option: wishes.get(value.way) ?? value.option };
    const next = resolveDelivery(options.ways, wish ?? options.value);
    if (isSameDelivery(next, value)) return writeChanges();
    value = next;
    writeChanges(tellValue);
    if (value) options.onChange?.(value, page.shown.price);
    settle();
  }

  /** Writes what the options say now, and lets the bar go first when the goal decides about the price. */
  function writeChanges(tell?: () => void): void {
    const isEarned = options.goal !== undefined && page.shown.isFree !== isDeliveryFree(options);
    page.write(value, { ...(isEarned ? GOAL_FIRST : AT_ONCE), isHeld: slide?.isHeld, tell });
  }

  /* Controller ------------------------------------------------------------------------------------- */

  const slide =
    days &&
    createSlide(root, days, parts, {
      canChoose,
      onStart: () => (beforeSlide = value),
      onPass(share) {
        const { days: views } = page.shown;
        const index = clamp(Math.floor(share * views.length), 0, views.length - 1);
        chooseDay(views[index]!.date);
      },
      onCancel: () => select(beforeSlide, AT_ONCE),
      onEnd: settle,
    });
  const events = createFieldEvents(root, parts, {
    canChoose,
    chooseDay,
    chooseOption,
    onReset: () => show(first),
  });

  const controller: DeliveryPickerController = {
    get value() {
      return value;
    },
    get price() {
      return page.shown.price;
    },
    press: (event) => slide?.press(event),
    cancel: () => slide?.cancel(),
    handle: events.handle,
    chooseWay,
    chooseDay,
    chooseOption,
    show,
    refresh,
    destroy() {
      slide?.destroy();
      events.destroy();
      page.destroy();
      controllers.delete(root);
    },
  };

  rememberWish(options.value);
  controllers.set(root, controller);
  writeChanges();
  return controller;
}

/** Works out how far a list scrolls until a day and a neighbour of it can be seen, 0 when they can. */
function wayIntoSight(list: DOMRect, day: DOMRect): number {
  const edge = day.width / 2;
  if (day.left < list.left + edge) return day.left - list.left - day.width;
  if (day.right > list.right - edge) return day.right - list.right + day.width;
  return 0;
}
