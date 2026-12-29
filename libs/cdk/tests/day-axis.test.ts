import { describe, expect, it } from "vitest";
import { clockText, HOUR, hourMarks, hourText, timeText } from "../day-axis/index.tsx";

describe("day axis", () => {
  it("marks full hours on the clocks of the home", () => {
    // 15:10 in Kyiv.
    const to = Date.UTC(2026, 11, 24, 13, 10);
    const marks = hourMarks(to - 24 * HOUR, to, { timeZone: "Europe/Kyiv" });
    expect(marks.map(({ hour }) => hour)).toEqual([18, 0, 6, 12]);
    expect(marks[0]!.at).toBe(Date.UTC(2026, 11, 23, 16));
    expect(marks[0]!.share).toBeCloseTo((2 + 50 / 60) / 24, 5);
    expect(hourMarks(to - 24 * HOUR, to, { every: 12 }).map(({ hour }) => hour)).toEqual([0, 12]);
  });

  it("counts both ends and a time zone with half an hour", () => {
    const from = Date.UTC(2026, 11, 23, 22);
    expect(hourMarks(from, from + 24 * HOUR, { timeZone: "Europe/Kyiv" }).map(({ hour, share }) => [hour, share])).toEqual([
      [0, 0],
      [6, 0.25],
      [12, 0.5],
      [18, 0.75],
      [0, 1],
    ]);
    const india = hourMarks(Date.UTC(2026, 0, 1), Date.UTC(2026, 0, 2), { timeZone: "Asia/Kolkata" });
    expect(india[0]).toMatchObject({ hour: 6, at: Date.UTC(2026, 0, 1, 0, 30) });
    expect(hourMarks(5, 5)).toEqual([]);
  });

  it("shows the hour that is left out when clocks are changed", () => {
    // Kyiv, 29 March 2026: 03:00 becomes 04:00.
    const from = Date.UTC(2026, 2, 28, 22);
    const marks = hourMarks(from, from + 23 * HOUR, { timeZone: "Europe/Kyiv" });
    expect(marks.map(({ hour }) => hour)).toEqual([0, 6, 12, 18, 0]);
    expect((marks[1]!.at - from) / HOUR).toBe(5);
  });

  it("writes times as the language does", () => {
    const at = Date.UTC(2026, 11, 24, 13, 10);
    expect(timeText(at, "uk-UA", "Europe/Kyiv")).toBe("15:10");
    expect(timeText(at, "en-US", "Europe/Kyiv")).toBe("3:10\u00a0PM");
    expect(hourText(at, "de-DE", "Europe/Kyiv")).toBe("15");
    expect(hourText(at, "en-US", "Europe/Kyiv")).toBe("3\u00a0PM");
  });

  it("says which day it was when it was not today", () => {
    // 15:10 in Kyiv, a Thursday.
    const now = Date.UTC(2026, 11, 24, 13, 10);
    const say = (hours: number, locale = "en-GB"): string => clockText(now - hours * HOUR, now, locale, "Europe/Kyiv");
    expect(say(2)).toBe("13:10");
    expect(say(15)).toBe("0:10");
    expect(say(16)).toBe("Yesterday 23:10");
    expect(say(16, "uk")).toBe("Учора 23:10");
    expect(say(50)).toBe("Tue 13:10");
  });
});
