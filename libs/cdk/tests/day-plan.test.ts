import { describe, expect, it } from "vitest";
import { clockText, hourOf, nextStep, plannedAt, stepAt } from "../day-plan/index.tsx";

const DAY = [
  { at: 17, value: 22, name: "evening" },
  { at: 6.5, value: 21, name: "morning" },
  { at: 23, value: 18, name: "night" },
  { at: 9, value: 19, name: "away" },
];

describe("day plan", () => {
  it("knows what holds and what comes, also around midnight and in any order", () => {
    expect(stepAt(DAY, 6.5)?.name).toBe("morning");
    expect(stepAt(DAY, 16.9)?.name).toBe("away");
    expect(stepAt(DAY, 2)?.name).toBe("night");
    expect(nextStep(DAY, 6.5)?.name).toBe("away");
    expect(nextStep(DAY, 23.5)?.name).toBe("morning");
    expect(stepAt([], 3)).toBeUndefined();
    expect(nextStep([], 3)).toBeUndefined();
  });

  it("keeps what was set by hand until the next change, over midnight too", () => {
    expect(plannedAt(DAY, 18, 17.5, 24)).toBe(24);
    expect(plannedAt(DAY, 17.2, 17.5, 24)).toBe(22);
    expect(plannedAt(DAY, 23, 17.5, 24)).toBe(18);
    expect(plannedAt(DAY, 1, 23.5, 16)).toBe(16);
    expect(plannedAt(DAY, 23.7, 23.5, 16)).toBe(16);
    expect(plannedAt(DAY, 7, 23.5, 16)).toBe(21);
    expect(plannedAt([], 7, 5, 20)).toBe(20);
  });

  it("writes and reads hours", () => {
    expect(clockText(17.5)).toBe("17:30");
    expect(clockText(6)).toBe("6:00");
    expect(clockText(23.999)).toBe("0:00");
    expect(hourOf(new Date(2026, 0, 1, 19, 45))).toBe(19.75);
  });
});
