import type { Gesture } from "../gestures/index.tsx";
import type { MoneyFormat } from "../money/index.tsx";

/** One day on which a way delivers, with its price. */
export interface DeliveryDay {
  /** `"2026-12-29"`: a day of the calendar, without a time and a zone. */
  date: string;
  /** What this day costs, in the smallest unit of the currency. */
  price: number;
  /** Nothing is delivered on this day, so nobody can choose it. */
  isClosed?: boolean;
  /** The `id`s of the options nobody can take any more on this day. */
  full?: readonly string[];
}

/** A time or a place somebody can choose on top of the day. */
export interface DeliveryOption {
  /** Names the option in a value, in a form and in `full`. */
  id: string;
  /** A time or a place: "12 to 17", "Corner shop". */
  label: string;
  /** Under it: "4 min walk". Without it, what the option costs on top. */
  detail?: string;
  /** What it costs on top of the day, in the smallest unit. Is paid also when the delivery is free. */
  extra?: number;
}

/** To the door, to a shop, to a locker: each way has its own prices and its own times or places. */
export interface DeliveryWay {
  /** Names the way in a value and in a form. */
  id: string;
  /** What people read on its button, such as "To the door". */
  label: string;
  /** The days it delivers on. One that is left out counts as closed. */
  days: readonly DeliveryDay[];
  /** The times or places to choose from, when there are any. */
  options?: readonly DeliveryOption[];
}

/** What somebody has chosen, or what an app chooses for them. */
export interface DeliveryValue {
  /** The `id` of the chosen way of delivery. */
  way: string;
  /** The chosen day as an ISO date, such as `"2026-12-29"`. */
  date: string;
  /** The `id` of the chosen option, `null` when the way has no options. */
  option: string | null;
}

/** The words a page shows of a delivery, in the language of the app. */
export interface DeliveryWords {
  /** Under an option that costs nothing on top. */
  included: string;
  /** Under an option that is taken on the chosen day. */
  full: string;
  /** In place of a price of nothing. */
  free: string;
  /** The same on a column, where there is room for about six letters. */
  freeDay: string;
  /** What a screen reader hears on a day. `price` is formatted, `null` on a day without a delivery. */
  day: (date: string, price: string | null) => string;
  /** Puts what is chosen into one line. */
  summary: (date: string, option: string | null) => string;
  /** Says how much is missing until the delivery is free. */
  goalLeft: (amount: string) => string;
  /** Said once the goal is reached and the days are free. */
  goalReached: string;
  /** On a day without a delivery. @default "–" */
  closed?: string;
  /** What the status says after a choice: `summary` and what it costs. @default with a comma between them */
  said?: (summary: string, cost: string) => string;
}

/** The place a date is written for. `long`: in the summary and in the name of a day. */
export type DeliveryDayPart = "weekday" | "number" | "long";

/** What a shop says about its deliveries: ways, prices, and when they are free. */
export interface DeliveryPlan extends MoneyFormat {
  /** All ways of delivery, in the order they are offered. */
  ways: readonly DeliveryWay[];
  /** Says that the days cost nothing, whatever the goal says. */
  isFree?: boolean;
  /** The days are free from this amount on. */
  goal?: number;
  /** What counts towards the goal, such as the bag. */
  spent?: number;
  /** Another way to write a day, `undefined` for ours: "Today", "Tomorrow". `date` is an ISO date. */
  formatDay?: (date: string, part: DeliveryDayPart) => string | undefined;
}

/** What decides about a price: the days, and whether they are free. */
export type DeliveryPrices = Pick<DeliveryPlan, "ways" | "isFree" | "goal" | "spent">;

/** What an app passes to `attachDeliveryPicker`. It is read at the moment it is needed, so getters stay live. */
export interface DeliveryPickerOptions extends DeliveryPlan {
  /** What is chosen at the start, `null` for the first day that is open. */
  value: DeliveryValue | null;
  /** The words for everything the picker writes and speaks. */
  words: DeliveryWords;
  /** Decimal separator of the prices, needed to roll their digits. @default "." */
  decimal?: string;
  /** Keeps people from choosing. `show` still works. */
  isDisabled?: boolean;
  /** Turns off the ticks in the hand that come with a choice. */
  isSilent?: boolean;
  /** With every day a finger passes, too. `price` is what the delivery costs then, with everything on top. */
  onChange?: (value: DeliveryValue, price: number) => void;
  /** The finger has let go, or something was pressed: the choice is made. */
  onChangeEnd?: (value: DeliveryValue, price: number) => void;
  /**
   * Somebody chose, or the choice could not be had any more. Before the words are written and while the options are measured: what an app
   * draws from it is part of their new height.
   */
  onValue?: (value: DeliveryValue) => void;
}

/** Drives an attached picker from code, and lets go of it. */
export interface DeliveryPickerController extends Gesture {
  /** What is chosen now, `null` when nothing can be delivered. */
  readonly value: DeliveryValue | null;
  /** What the chosen delivery costs now, with everything on top. */
  readonly price: number;
  /** Takes a `change` or `keydown` event of the page that came before this was attached. */
  handle(event: Event): void;
  /** Goes to another way, and keeps the day when that way has it. */
  chooseWay(way: string): void;
  /** Chooses a day. Does nothing on a day without a delivery. */
  chooseDay(date: string): void;
  /** Chooses a time or a place, unless it is taken. */
  chooseOption(option: string): void;
  /** Shows what someone else chose. Ignored while a finger slides. */
  show(value: DeliveryValue | null): void;
  /** Reads the options again after prices, days or the bag have changed. */
  refresh(): void;
  /** Stops all motion and timers and removes the listeners. */
  destroy(): void;
}
