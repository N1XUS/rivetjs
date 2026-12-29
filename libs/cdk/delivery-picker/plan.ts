import type { DeliveryDay, DeliveryPrices, DeliveryValue, DeliveryWay } from "./types.ts";

/** All days of all ways, in their order. A way that says nothing about one of them does not deliver then. */
export const deliveryDates = (ways: readonly DeliveryWay[]): string[] =>
  [...new Set(ways.flatMap((way) => way.days.map((day) => day.date)))].sort();

/** Finds a way by its `id`, which may be of a way that is gone. */
export const wayOf = (ways: readonly DeliveryWay[], id: string | undefined): DeliveryWay | undefined =>
  ways.find((way) => way.id === id);

/** Finds what a way says about a date, if it says anything. */
export const dayOf = (way: DeliveryWay | undefined, date: string): DeliveryDay | undefined =>
  way?.days.find((day) => day.date === date);

/** Tells whether nobody can take this option any more on a day. */
export const isTaken = (day: DeliveryDay | undefined, option: string): boolean =>
  Boolean(day?.full?.includes(option));

/** A day somebody can choose: something is delivered, and not every option is taken. */
export function isDeliveryOpen(way: DeliveryWay | undefined, date: string): boolean {
  const day = dayOf(way, date);
  if (!day || day.isClosed) return false;
  const { options } = way!;
  return !options?.length || options.some((option) => !isTaken(day, option.id));
}

/** The option for a day: the wished one, or the first that is not taken. */
export function deliveryOption(
  way: DeliveryWay | undefined,
  date: string,
  wish?: string | null,
): string | null {
  const day = dayOf(way, date);
  const left = way?.options?.filter((option) => !isTaken(day, option.id)) ?? [];
  return (left.find((option) => option.id === wish) ?? left[0])?.id ?? null;
}

/**
 * What is chosen for a value that may be out of date or left out: the way and the day if there still is such a one, else the first
 * open day. `null` when no way delivers at all.
 */
export function resolveDelivery(
  ways: readonly DeliveryWay[],
  value?: Partial<DeliveryValue> | null,
): DeliveryValue | null {
  const asked = wayOf(ways, value?.way);
  const dates = deliveryDates(ways);
  for (const way of [asked, ...ways]) {
    if (!way) continue;
    const isStillOpen = value?.date && isDeliveryOpen(way, value.date);
    const date = isStillOpen ? value.date : dates.find((day) => isDeliveryOpen(way, day));
    if (date) return { way: way.id, date, option: deliveryOption(way, date, value?.option) };
  }
  return null;
}

/** Tells whether the days cost nothing, because the app says so or the goal is reached. */
export const isDeliveryFree = ({ isFree, goal, spent = 0 }: DeliveryPrices): boolean =>
  isFree ?? (goal !== undefined && spent >= goal);

/** What the chosen delivery costs, with everything on top. */
export function deliveryPrice(plan: DeliveryPrices, value: DeliveryValue | null): number {
  const way = wayOf(plan.ways, value?.way);
  const day = value ? dayOf(way, value.date) : undefined;
  if (!day) return 0;
  const extra = way!.options?.find((option) => option.id === value!.option)?.extra ?? 0;
  return (isDeliveryFree(plan) ? 0 : day.price) + extra;
}

/** Every way costs the same on all its days, so columns would say nothing. */
export const isEvenDelivery = (ways: readonly DeliveryWay[]): boolean =>
  ways.every((way) => {
    const open = way.days.filter((day) => isDeliveryOpen(way, day.date));
    return new Set(open.map((day) => day.price)).size <= 1;
  });

/** How many options stand side by side, for example two when there are four. */
export const optionColumns = (count: number): number => (count === 4 ? 2 : Math.min(3, Math.max(1, count)));

/** The column and the row an option stands in, by its number and that of all options. */
export const optionPlace = (index: number, count: number): [column: number, row: number] => {
  const columns = optionColumns(count);
  return [index % columns, Math.floor(index / columns)];
};

/** Tells whether two values choose the same delivery. */
export const isSameDelivery = (one: DeliveryValue | null, other: DeliveryValue | null): boolean =>
  one === other ||
  Boolean(one && other && one.way === other.way && one.date === other.date && one.option === other.option);
