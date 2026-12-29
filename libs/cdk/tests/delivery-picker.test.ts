// `@rivetjs/cdk/delivery-picker`, sums only: which days are open, what is chosen when a wish cannot be had, prices, what a page shows.
import { describe, expect, it } from "vitest";
import {
  deliveryDates,
  deliveryOption,
  deliveryPrice,
  deliveryView,
  isDeliveryOpen,
  isEvenDelivery,
  optionColumns,
  resolveDelivery,
  type DeliveryWay,
  type DeliveryWords,
} from "../delivery-picker/index.tsx";

const words: DeliveryWords = {
  included: "Included",
  full: "Full",
  free: "Free",
  freeDay: "0",
  day: (date, price) => `${date}: ${price ?? "none"}`,
  summary: (date, option) => [date, option].filter(Boolean).join(", "),
  goalLeft: (amount) => `${amount} left`,
  goalReached: "Reached",
};
const door: DeliveryWay = {
  id: "door",
  label: "Door",
  days: [
    { date: "2026-12-24", price: 990, full: ["am", "pm"] },
    { date: "2026-12-25", price: 500, isClosed: true },
    { date: "2026-12-28", price: 490, full: ["am"] },
    { date: "2026-12-29", price: 290 },
  ],
  options: [
    { id: "am", label: "8 to 12" },
    { id: "pm", label: "12 to 17", extra: 200 },
  ],
};
const shop: DeliveryWay = { id: "shop", label: "Shop", days: [{ date: "2026-12-26", price: 190 }] };
const ways = [door, shop];
const plan = { ways, currency: "EUR", locale: "en-US" };

describe("choices", () => {
  it("lists the days of all ways once, in order", () => {
    expect(deliveryDates(ways)).toEqual(["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-28", "2026-12-29"]);
  });

  it("knows a day as closed when it says so, when everything is taken, and when the way has no such day", () => {
    expect(deliveryDates(ways).map((date) => isDeliveryOpen(door, date))).toEqual([false, false, false, true, true]);
    expect(isDeliveryOpen(shop, "2026-12-26")).toBe(true);
    expect(isDeliveryOpen(undefined, "2026-12-26")).toBe(false);
  });

  it("takes the wished option, or the first that is not taken", () => {
    expect(deliveryOption(door, "2026-12-29", "pm")).toBe("pm");
    expect(deliveryOption(door, "2026-12-28", "am")).toBe("pm");
    expect(deliveryOption(shop, "2026-12-26", "am")).toBeNull();
  });

  it("keeps what can still be had and replaces the rest", () => {
    expect(resolveDelivery(ways)).toEqual({ way: "door", date: "2026-12-28", option: "pm" });
    expect(resolveDelivery(ways, { date: "2026-12-29" })).toEqual({ way: "door", date: "2026-12-29", option: "am" });
    expect(resolveDelivery(ways, { way: "door", date: "2026-12-24" })).toEqual({ way: "door", date: "2026-12-28", option: "pm" });
    expect(resolveDelivery(ways, { way: "shop", date: "2026-12-29" })).toEqual({ way: "shop", date: "2026-12-26", option: null });
    expect(resolveDelivery(ways, { way: "gone" })?.way).toBe("door");
    expect(resolveDelivery([{ ...shop, days: [] }])).toBeNull();
  });
});

describe("prices", () => {
  const value = { way: "door", date: "2026-12-29", option: "pm" };
  it("adds what the option costs, also when the day is free", () => {
    expect(deliveryPrice(plan, value)).toBe(490);
    expect(deliveryPrice({ ...plan, goal: 100, spent: 100 }, value)).toBe(200);
    expect(deliveryPrice({ ...plan, goal: 100, spent: 99 }, value)).toBe(490);
    expect(deliveryPrice({ ...plan, isFree: false, goal: 100, spent: 100 }, value)).toBe(490);
    expect(deliveryPrice(plan, null)).toBe(0);
  });

  it("sees when columns would say nothing", () => {
    expect(isEvenDelivery(ways)).toBe(false);
    expect(isEvenDelivery([shop, { ...door, days: door.days.map((day) => ({ ...day, price: day.isClosed ? 7 : 300 })) }])).toBe(true);
  });
});

describe("what a page shows", () => {
  const value = { way: "door", date: "2026-12-29", option: "pm" };
  it("writes days, columns and options", () => {
    const view = deliveryView(plan, value, words);
    expect(view.days.map((day) => `${day.weekday} ${day.number} ${day.price}`)).toEqual(["Thu 24 –", "Fri 25 –", "Sat 26 –", "Mon 28 4.90", "Tue 29 2.90"]);
    expect(view.days.map((day) => day.label)[4]).toBe("Tuesday, December 29: €2.90");
    expect(view.days[0]!.share).toBe(0);
    expect(view.days[3]!.share).toBeGreaterThan(view.days[4]!.share);
    expect(view.options.map((option) => option?.detail)).toEqual(["Included", "+€2.00"]);
    expect([view.summary, view.cost, view.price]).toEqual(["Tuesday, Dec 29, 12 to 17", "€4.90", 490]);
    expect(deliveryView(plan, { ...value, date: "2026-12-28" }, words).options[0]).toMatchObject({ isFull: true, detail: "Full" });
  });

  it("keeps the old prices behind free days", () => {
    const view = deliveryView({ ...plan, goal: 1000, spent: 1200 }, value, words);
    expect(view.days.map((day) => [day.price, day.old])).toEqual([
      ["–", ""],
      ["–", ""],
      ["–", ""],
      ["0", "4.90"],
      ["0", "2.90"],
    ]);
    expect(view.days[4]).toMatchObject({ share: 0, value: 0 });
    expect(view.days[4]!.oldShare).toBeGreaterThan(0);
    expect([view.goal, view.goalShare, view.cost]).toEqual(["Reached", 1, "€2.00"]);
    expect(deliveryView({ ...plan, goal: 1000, spent: 250 }, value, words)).toMatchObject({ goal: "€7.50 left", goalShare: 0.25 });
  });

  it("keeps places for the options of the way that has the most", () => {
    expect(deliveryView(plan, resolveDelivery(ways, { way: "shop" }), words).options).toEqual([null, null]);
  });

  it("drops decimals only when no price has any", () => {
    const whole = { ways: [{ ...shop, days: [{ date: "2026-12-26", price: 9900 }] }], currency: "UAH", locale: "uk-UA" };
    expect(deliveryView(whole, resolveDelivery(whole.ways), words).days[0]).toMatchObject({ price: "99", number: "26" });
  });

  it("stands when nothing can be chosen", () => {
    const none = [{ ...shop, days: [{ date: "2026-12-26", price: 190, isClosed: true }] }];
    expect(deliveryView({ ...plan, ways: none }, resolveDelivery(none), words)).toMatchObject({ value: null, summary: "", cost: "", price: 0 });
  });

  it("sets four options in two rows", () => {
    expect([1, 2, 3, 4, 5, 6].map(optionColumns)).toEqual([1, 2, 3, 2, 3, 3]);
  });
});
