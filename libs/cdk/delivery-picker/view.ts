import { cachedIntl } from "../i18n/intl-cache.ts";
import { currencyDigits, formatMoney } from "../money/index.tsx";
import {
  dayOf,
  deliveryDates,
  deliveryPrice,
  isDeliveryFree,
  isDeliveryOpen,
  isEvenDelivery,
  isTaken,
  wayOf,
} from "./plan.ts";
import type { DeliveryOption, DeliveryPlan, DeliveryValue, DeliveryWay, DeliveryWords } from "./types.ts";

/** A column that costs something is at least this high, of all there is. */
const LOWEST = 0.15;
const HIGHEST = 0.92;

/** What a page shows of one day, ready to be written. */
export interface DeliveryDayView {
  /** The day as an ISO date, which is the value of its radio button. */
  date: string;
  /** The short name of the weekday, such as `"Tue"`. */
  weekday: string;
  /** The number of the day in its month, such as `"29"`. */
  number: string;
  /** The full date and the price, for a screen reader. */
  label: string;
  /** What stands on its column: a price, "Free", or a dash. */
  price: string;
  /** The price as a number, 0 on a free or closed day. */
  value: number;
  /** What it would cost, crossed out. Empty when it costs that. */
  old: string;
  /** How high the column of its price is, 0 to 1. */
  share: number;
  /** How high the column would be if the day were not free. */
  oldShare: number;
  /** Whether somebody can choose this day at all. */
  isOpen: boolean;
  /** Whether this is the day that is chosen now. */
  isChosen: boolean;
}

/** What a page shows of one option, ready to be written. */
export interface DeliveryOptionView {
  /** The `id` of the option, which is the value of its radio button. */
  id: string;
  /** The time or the place, in the words of the app. */
  label: string;
  /** The line under it: a detail, what it costs on top, or that it is taken. */
  detail: string;
  /** Whether nobody can take it any more on the chosen day. */
  isFull: boolean;
  /** Whether this is the option that is chosen now. */
  isChosen: boolean;
}

/** All a page shows of a plan and a choice. The server draws the first one, the picker writes the later ones. */
export interface DeliveryView {
  /** The choice the view was made for. */
  value: DeliveryValue | null;
  /** The days of all ways, with the prices of the chosen way. */
  days: DeliveryDayView[];
  /** As many as the way with the most options has, so every way has its places. `null`: this way does not use the place. */
  options: (DeliveryOptionView | null)[];
  /** Whether the days cost nothing right now. */
  isFree: boolean;
  /** Whether all days cost the same, so that columns say nothing. */
  isEven: boolean;
  /** What is chosen, in one line. */
  summary: string;
  /** What the choice costs as text, or the word for free. */
  cost: string;
  /** What the choice costs, in the smallest unit of the currency. */
  price: number;
  /** What is missing until it is free. Empty without a goal. */
  goal: string;
  /** How far the goal is reached, 0 to 1. */
  goalShare: number;
}

/** What the pieces of one view are made from, worked out once for all of them. */
interface Sources {
  /** What the shop says about its deliveries. */
  plan: DeliveryPlan;
  /** The words of the app for prices and sentences. */
  words: DeliveryWords;
  /** What is chosen, `null` when nothing can be delivered. */
  value: DeliveryValue | null;
  /** The chosen way, or the first one. */
  way: DeliveryWay | undefined;
  /** Whether the days cost nothing right now. */
  isFree: boolean;
  /** Writes an amount in the currency of the plan. */
  money: (amount: number, more?: MoneyStyle) => string;
}

/** How an amount differs from the usual way to write it. */
interface MoneyStyle {
  /** Leaves the sign of the currency out, where there is little room. */
  isPlain?: boolean;
  /** Writes a plus in front, for what comes on top. */
  signDisplay?: "always";
}

/** All a page shows of a plan and a choice. */
export function deliveryView(
  plan: DeliveryPlan,
  value: DeliveryValue | null,
  words: DeliveryWords,
): DeliveryView {
  const { ways, goal, spent = 0 } = plan;
  const way = wayOf(ways, value?.way) ?? ways[0];
  const sources: Sources = { plan, words, value, way, isFree: isDeliveryFree(plan), money: moneyOf(plan) };
  const shareOf = shares(ways);
  const price = deliveryPrice(plan, value);
  const places = Math.max(0, ...ways.map((each) => each.options?.length ?? 0));
  return {
    value,
    isFree: sources.isFree,
    isEven: isEvenDelivery(ways),
    price,
    days: deliveryDates(ways).map((date) => dayView(sources, date, shareOf)),
    options: Array.from({ length: places }, (_, i) => optionView(sources, way?.options?.[i])),
    summary: summaryText(sources),
    cost: value ? priceText(sources, price) : "",
    goal: goalText(sources),
    goalShare: goal ? Math.min(1, Math.max(0, spent / goal)) : 1,
  };
}

/** Makes what a page shows of one day of the chosen way. */
function dayView(sources: Sources, date: string, shareOf: (price: number) => number): DeliveryDayView {
  const { plan, words, value, way, isFree, money } = sources;
  const isOpen = isDeliveryOpen(way, date);
  const usual = isOpen ? dayOf(way, date)!.price : 0;
  const now = isFree ? 0 : usual;
  const old = isFree && usual > 0 ? usual : 0;
  const paid = now ? money(now, { isPlain: true }) : words.freeDay;
  return {
    date,
    weekday: plan.formatDay?.(date, "weekday") ?? dateText(date, plan.locale, { weekday: "short" }),
    number: plan.formatDay?.(date, "number") ?? dayNumber(date, plan.locale),
    label: words.day(longDate(plan, date, "long"), isOpen ? priceText(sources, now) : null),
    price: isOpen ? paid : (words.closed ?? "–"),
    value: now,
    old: old ? money(old, { isPlain: true }) : "",
    share: shareOf(now),
    oldShare: shareOf(old),
    isOpen,
    isChosen: date === value?.date,
  };
}

/** Makes what a page shows of one option, `null` for a place the chosen way does not use. */
function optionView(
  { words, value, way, money }: Sources,
  option: DeliveryOption | undefined,
): DeliveryOptionView | null {
  if (!option) return null;
  const { id, label, extra } = option;
  const isFull = isTaken(value ? dayOf(way, value.date) : undefined, id);
  const onTop = extra ? money(extra, { signDisplay: "always" }) : words.included;
  const detail = isFull ? words.full : (option.detail ?? onTop);
  return { id, label, detail, isFull, isChosen: id === value?.option };
}

/** Writes the choice in one line, empty without one. */
function summaryText({ plan, words, value, way }: Sources): string {
  if (!value) return "";
  const option = way?.options?.find((each) => each.id === value.option);
  return words.summary(longDate(plan, value.date, "short"), option?.label ?? null);
}

/** Writes how far it is to a free delivery, empty without a goal. */
function goalText({ plan, words, money }: Sources): string {
  const { goal, spent = 0 } = plan;
  if (goal === undefined) return "";
  return spent >= goal ? words.goalReached : words.goalLeft(money(goal - spent));
}

/** Writes a price, or the word for a price of nothing. */
const priceText = ({ money, words }: Sources, price: number): string => (price ? money(price) : words.free);

/** Makes the function that writes amounts: decimals for all prices or for none. */
function moneyOf({ ways, currency, locale }: DeliveryPlan): Sources["money"] {
  const sums = ways.flatMap((way) => [
    ...way.days.map((day) => day.price),
    ...(way.options ?? []).map((option) => option.extra ?? 0),
  ]);
  const trimZeros = sums.every((sum) => sum % 10 ** currencyDigits(currency) === 0);
  return (amount, more) => formatMoney(amount, { currency, locale, trimZeros, ...more });
}

/** Makes the function that says how high the column of a price is, next to the dearest day of all. */
function shares(ways: readonly DeliveryWay[]): (price: number) => number {
  const prices = ways.flatMap((way) => way.days.map((day) => (day.isClosed ? 0 : day.price)));
  const most = Math.max(1, ...prices);
  return (price) => (price > 0 ? +(LOWEST + (price / most) * (HIGHEST - LOWEST)).toFixed(4) : 0);
}

/** Writes weekday, month and day, the way of the app first. */
const longDate = (plan: DeliveryPlan, date: string, month: "long" | "short"): string =>
  plan.formatDay?.(date, "long") ?? dateText(date, plan.locale, { weekday: "long", month, day: "numeric" });

/** Noon in UTC, so that no time zone moves the date to its neighbour. */
const noonOf = (date: string): number => Date.parse(`${date}T12:00:00Z`);

/** Writes an ISO date the way a language does. */
const dateText = (date: string, locale: string | undefined, options: Intl.DateTimeFormatOptions): string =>
  cachedIntl(Intl.DateTimeFormat, locale, { ...options, timeZone: "UTC" }).format(noonOf(date));

/** Writes `29`, also where the language writes a word behind it. */
const dayNumber = (date: string, locale: string | undefined): string =>
  cachedIntl(Intl.DateTimeFormat, locale, { day: "numeric", timeZone: "UTC" })
    .formatToParts(noonOf(date))
    .find((part) => part.type === "day")!.value;
