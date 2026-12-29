// `@rivetjs/cdk/order-tracker`, times only: windows as text, the axis under them, what a page shows of an order.
import { describe, expect, it } from "vitest";
import { formatMoment, formatWindow, orderView, windowAxis, type OrderState, type OrderWindow } from "../order-tracker/index.tsx";

const berlin = { locale: "en-GB", timeZone: "Europe/Berlin" };
const at = (time: string, day = 29) => `2026-12-${day}T${time}:00+01:00`;
const promised: OrderWindow = [at("12:00"), at("17:00")];

describe("times", () => {
  it("writes them in the zone of the address", () => {
    expect(formatWindow([at("13:35"), at("14:30")], berlin)).toBe("13:35–14:30");
    expect(formatWindow([at("13:35"), at("14:30")], { ...berlin, timeZone: "Asia/Kolkata" })).toBe("18:05–19:00");
    expect(formatMoment(at("13:10"), berlin)).toBe("Tue 13:10");
  });

  it("writes one time for a moment, and days for a long window", () => {
    expect(formatWindow([at("14:05"), at("14:05")], berlin)).toBe("14:05");
    expect(formatWindow([at("00:00", 28), at("00:00", 30)], { ...berlin, locale: "en-US" })).toBe("Dec 28 – 30");
  });

  it("uses plain spaces only, so the server and the browser agree", () => {
    for (const locale of ["en-US", "uk-UA", "fr-FR", "de-DE", "ar-EG"])
      expect(formatWindow(promised, { locale, timeZone: "Europe/Berlin" })).not.toMatch(/[\u00a0\u2009\u202f]/);
  });
});

describe("the axis", () => {
  it("has room around the promised window, and stays while the window gets narrower", () => {
    const wide = windowAxis(promised, promised, berlin);
    const narrow = windowAxis([at("13:35"), at("14:30")], promised, berlin);
    expect(wide.from).toBeCloseTo(1 / 7.5, 3);
    expect(wide.to).toBeCloseTo(6 / 7.5, 3);
    expect(narrow.marks).toEqual(wide.marks);
    expect(narrow.from).toBeGreaterThan(wide.from);
    expect(narrow.to).toBeLessThan(wide.to);
  });

  it("grows when the window leaves it", () => {
    const { from, to } = windowAxis([at("19:00"), at("21:00")], promised, berlin);
    expect(from).toBeGreaterThan(0.5);
    expect(to).toBeLessThan(1);
  });

  it("marks whole hours of the zone, or days", () => {
    expect(windowAxis(promised, promised, berlin).marks.map((mark) => mark.text)).toEqual(["12", "14", "16", "18"]);
    expect(windowAxis(promised, promised, { locale: "en-IN", timeZone: "Asia/Kolkata" }).marks.map((mark) => mark.text)).toEqual([
      "4 pm",
      "6 pm",
      "8 pm",
      "10 pm",
    ]);
    expect(windowAxis(promised, promised, { locale: "ar-EG", timeZone: "Europe/Berlin" }).marks).toHaveLength(4);
    const days = windowAxis([at("08:00", 28), at("20:00", 30)], undefined, berlin);
    expect(days.marks.map((mark) => mark.text)).toEqual(["Tue 29", "Wed 30", "Thu 31"]);
    const weeks = windowAxis([at("08:00", 10), at("20:00", 30)], undefined, berlin).marks;
    expect(weeks.length).toBeLessThanOrEqual(6);
  });
});

describe("what a page shows", () => {
  const state: OrderState = {
    ...berlin,
    steps: ["Packed", "Sent", "Nearby", "Home"].map((label) => ({ id: label.toLowerCase(), label })),
    step: null,
    title: "Packing",
    window: promised,
    notes: [{ time: at("13:10"), text: "In the van" }],
  };
  it("knows the parcel by the last stop", () => {
    expect(orderView(state)).toMatchObject({ reached: -1, parcel: "open", detail: "12:00–17:00", isClose: false });
    expect(orderView({ ...state, step: "sent" })).toMatchObject({ reached: 1, parcel: "packed" });
    expect(orderView({ ...state, step: "home" })).toMatchObject({ reached: 3, parcel: "delivered" });
    expect(orderView({ ...state, step: "home", status: "failed" })).toMatchObject({ parcel: "packed", status: "failed" });
  });
  it("gives the window to a detail that asks for it, and stands without one", () => {
    expect(orderView({ ...state, window: [at("13:35"), at("14:30")], detail: (text) => `${text}, 4 stops` })).toMatchObject({
      detail: "13:35–14:30, 4 stops",
      isClose: true,
    });
    expect(orderView({ ...state, window: null })).toMatchObject({ detail: "", axis: null, isClose: false });
  });
  it("lets the app write a time, in every place or only in one", () => {
    const minutes = (time: Date) => `in ${(time.getTime() - Date.parse(at("13:15"))) / 60_000} min`;
    const now: OrderState = { ...state, window: [at("13:35"), at("14:30")], formatTime: (time, place) => (place === "window" ? minutes(time) : undefined) };
    expect(orderView(now)).toMatchObject({ detail: "in 20 min – in 75 min" });
    expect(orderView(now).notes[0]!.time).toBe("Tue 13:10");
    expect(orderView({ ...now, window: [at("13:35"), at("13:35")] }).detail).toBe("in 20 min");
    expect(orderView({ ...now, formatTime: (_, place) => (place === "axis" ? "x" : undefined) })).toMatchObject({
      detail: "13:35–14:30",
      axis: { marks: expect.arrayContaining([expect.objectContaining({ text: "x" })]) },
    });
    expect(orderView({ ...state, detail: (_, { from, to }) => `after ${from}, before ${to}` }).detail).toBe("after 12:00, before 17:00");
  });
  it("writes notes with their times", () => {
    expect(orderView(state).notes[0]).toMatchObject({ time: "Tue 13:10", dateTime: "2026-12-29T12:10:00.000Z", text: "In the van", isProblem: false });
  });
});
