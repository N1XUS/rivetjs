// What a shop says about its deliveries, as data, and what a page shows of it. Pure functions, the same on the server and in the browser.
import { cachedIntl } from "../i18n/intl-cache.ts";
import { currencyDigits, formatMoney, type MoneyFormat } from "../money/index.tsx";

export interface DeliveryDay {
  /** `"2026-12-29"`: a day of the calendar, without a time and a zone. */
  date: string;
  /** In the smallest unit of the currency. */
  price: number;
  /** Nothing is delivered on this day. */
  isClosed?: boolean;
  /** The `id`s of the options nobody can take any more on this day. */
  full?: readonly string[];
}

export interface DeliveryOption {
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
  id: string;
  label: string;
  days: readonly DeliveryDay[];
  options?: readonly DeliveryOption[];
}

export interface DeliveryValue {
  way: string;
  date: string;
  /** `null` when the way has no options. */
  option: string | null;
}

export interface DeliveryWords {
  /** Under an option that costs nothing on top. */
  included: string;
  /** Under an option that is taken. */
  full: string;
  /** In place of a price of nothing. */
  free: string;
  /** The same on a column, where there is room for about six letters. */
  freeDay: string;
  /** What a screen reader hears on a day. `price` is formatted, `null` on a day without a delivery. */
  day: (date: string, price: string | null) => string;
  /** What is chosen, in one line. */
  summary: (date: string, option: string | null) => string;
  /** How much is missing until the delivery is free. */
  goalLeft: (amount: string) => string;
  goalReached: string;
}

export interface DeliveryPlan extends MoneyFormat {
  ways: readonly DeliveryWay[];
  /** The days cost nothing. */
  isFree?: boolean;
  /** Free from this amount on. */
  goal?: number;
  /** What counts towards the goal. */
  spent?: number;
}

/** What decides about a price: the days, and whether they are free. */
export type DeliveryPrices = Pick<DeliveryPlan, "ways" | "isFree" | "goal" | "spent">;

/** All days of all ways, in their order. A way that says nothing about one of them does not deliver then. */
export const deliveryDates = (ways: readonly DeliveryWay[]): string[] => [...new Set(ways.flatMap((way) => way.days.map((day) => day.date)))].sort();

const wayOf = (ways: readonly DeliveryWay[], id: string | undefined): DeliveryWay | undefined => ways.find((way) => way.id === id);
const dayOf = (way: DeliveryWay | undefined, date: string): DeliveryDay | undefined => way?.days.find((day) => day.date === date);
const isFull = (day: DeliveryDay | undefined, option: string): boolean => Boolean(day?.full?.includes(option));

/** A day somebody can choose: something is delivered, and not every option is taken. */
export function isDeliveryOpen(way: DeliveryWay | undefined, date: string): boolean {
  const day = dayOf(way, date);
  return Boolean(day && !day.isClosed && (!way!.options?.length || way!.options.some((option) => !isFull(day, option.id))));
}

/** The option for a day: the wished one, or the first that is not taken. */
export function deliveryOption(way: DeliveryWay | undefined, date: string, wish?: string | null): string | null {
  const free = way?.options?.filter((option) => !isFull(dayOf(way, date), option.id)) ?? [];
  return (free.find((option) => option.id === wish) ?? free[0])?.id ?? null;
}

/**
 * What is chosen for a value that may be out of date or left out: the way and the day if there still is such a one, else the first
 * open day. `null` when no way delivers at all.
 */
export function resolveDelivery(ways: readonly DeliveryWay[], value?: Partial<DeliveryValue> | null): DeliveryValue | null {
  const asked = wayOf(ways, value?.way);
  const dates = deliveryDates(ways);
  for (const way of [asked, ...ways]) {
    if (!way) continue;
    const date = value?.date && isDeliveryOpen(way, value.date) ? value.date : dates.find((day) => isDeliveryOpen(way, day));
    if (date) return { way: way.id, date, option: deliveryOption(way, date, value?.option) };
  }
  return null;
}

export const isDeliveryFree = ({ isFree, goal, spent = 0 }: DeliveryPrices): boolean => isFree ?? (goal !== undefined && spent >= goal);

/** What the chosen delivery costs, with everything on top. */
export function deliveryPrice(plan: DeliveryPrices, value: DeliveryValue | null): number {
  const way = wayOf(plan.ways, value?.way);
  const day = value ? dayOf(way, value.date) : undefined;
  if (!day) return 0;
  return (isDeliveryFree(plan) ? 0 : day.price) + (way!.options?.find((option) => option.id === value!.option)?.extra ?? 0);
}

/** Every way costs the same on all its days, so columns would say nothing. */
export const isEvenDelivery = (ways: readonly DeliveryWay[]): boolean =>
  ways.every((way) => new Set(way.days.filter((day) => isDeliveryOpen(way, day.date)).map((day) => day.price)).size <= 1);

const dateText = (date: string, locale: string | undefined, options: Intl.DateTimeFormatOptions): string =>
  cachedIntl(Intl.DateTimeFormat, locale, { ...options, timeZone: "UTC" }).format(Date.parse(`${date}T12:00:00Z`));
/** `29`, also where the language writes a word behind it. */
const dayNumber = (date: string, locale: string | undefined): string =>
  cachedIntl(Intl.DateTimeFormat, locale, { day: "numeric", timeZone: "UTC" })
    .formatToParts(Date.parse(`${date}T12:00:00Z`))
    .find((part) => part.type === "day")!.value;

export interface DeliveryDayView {
  date: string;
  /** `"Tue"` */
  weekday: string;
  /** `"29"` */
  number: string;
  label: string;
  /** On its column: a price, "Free", or a dash. */
  price: string;
  value: number;
  /** What it would cost, crossed out. Empty when it costs that. */
  old: string;
  /** How high its column is, 0 to 1. */
  share: number;
  /** How high it would be. */
  oldShare: number;
  isOpen: boolean;
  isChosen: boolean;
}

export interface DeliveryOptionView {
  id: string;
  label: string;
  detail: string;
  isFull: boolean;
  isChosen: boolean;
}

export interface DeliveryView {
  value: DeliveryValue | null;
  days: DeliveryDayView[];
  /** As many as the way with the most options has, so every way has its places. `null`: this way does not use the place. */
  options: (DeliveryOptionView | null)[];
  isFree: boolean;
  isEven: boolean;
  summary: string;
  cost: string;
  price: number;
  /** Empty without a goal. */
  goal: string;
  /** 0 to 1. */
  goalShare: number;
}

/** A column that costs something is at least this high, of all there is. */
const LOW = 0.15;
const HIGH = 0.92;

/** All a page shows of a plan and a choice. */
export function deliveryView(plan: DeliveryPlan, value: DeliveryValue | null, words: DeliveryWords): DeliveryView {
  const { ways, locale, goal, spent = 0 } = plan;
  const way = wayOf(ways, value?.way) ?? ways[0];
  const dates = deliveryDates(ways);
  const isFree = isDeliveryFree(plan);
  const isEven = isEvenDelivery(ways);
  const sums = ways.flatMap((each) => [...each.days.map((day) => day.price), ...(each.options ?? []).map((option) => option.extra ?? 0)]);
  // Decimals for all prices or for none.
  const trimZeros = sums.every((sum) => sum % 10 ** currencyDigits(plan.currency) === 0);
  const money = (amount: number, more?: { isPlain?: boolean; signDisplay?: "always" }): string =>
    formatMoney(amount, { currency: plan.currency, locale, trimZeros, ...more });
  const most = Math.max(1, ...ways.flatMap((each) => each.days.map((day) => (day.isClosed ? 0 : day.price))));
  const shareOf = (price: number): number => (price > 0 ? +(LOW + (price / most) * (HIGH - LOW)).toFixed(4) : 0);
  const chosen = value ? dayOf(way, value.date) : undefined;
  const price = deliveryPrice(plan, value);
  const places = Math.max(0, ...ways.map((each) => each.options?.length ?? 0));
  const option = way?.options?.find((each) => each.id === value?.option);
  return {
    value,
    isFree,
    isEven,
    price,
    days: dates.map((date) => {
      const day = dayOf(way, date);
      const isOpen = isDeliveryOpen(way, date);
      const now = isOpen && !isFree ? day!.price : 0;
      const hasOld = isOpen && isFree && day!.price > 0;
      const full = dateText(date, locale, { weekday: "long", month: "long", day: "numeric" });
      return {
        date,
        weekday: dateText(date, locale, { weekday: "short" }),
        number: dayNumber(date, locale),
        label: words.day(full, isOpen ? (now ? money(now) : words.free) : null),
        price: !isOpen ? "–" : now ? money(now, { isPlain: true }) : words.freeDay,
        value: now,
        old: hasOld ? money(day!.price, { isPlain: true }) : "",
        share: shareOf(now),
        oldShare: hasOld ? shareOf(day!.price) : 0,
        isOpen,
        isChosen: date === value?.date,
      };
    }),
    options: Array.from({ length: places }, (_, i) => {
      const each = way?.options?.[i];
      if (!each) return null;
      const isTaken = isFull(chosen, each.id);
      return {
        id: each.id,
        label: each.label,
        detail: isTaken ? words.full : (each.detail ?? (each.extra ? money(each.extra, { signDisplay: "always" }) : words.included)),
        isFull: isTaken,
        isChosen: each.id === value?.option,
      };
    }),
    summary: value ? words.summary(dateText(value.date, locale, { weekday: "long", month: "short", day: "numeric" }), option?.label ?? null) : "",
    cost: value ? (price ? money(price) : words.free) : "",
    goal: goal === undefined ? "" : spent >= goal ? words.goalReached : words.goalLeft(money(goal - spent)),
    goalShare: goal ? Math.min(1, Math.max(0, spent / goal)) : 1,
  };
}

/** How many options stand side by side. */
export const optionColumns = (count: number): number => (count === 4 ? 2 : Math.min(3, Math.max(1, count)));
