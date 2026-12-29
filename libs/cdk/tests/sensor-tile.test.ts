import { describe, expect, it } from "vitest";
import { sensorCurve, sensorIsOn, sensorLimit, sensorMarkHeight, sensorMarks, sensorReader, type SensorLimit } from "../sensor-tile/index.tsx";

const HOUR = 3_600_000;
const LIMITS: SensorLimit[] = [
  { value: 65, side: "above", level: "warning" },
  { value: 75, side: "above", level: "danger" },
  { value: 30, side: "below", level: "warning" },
];

describe("sensor history", () => {
  it("goes through its points and never past them", () => {
    const read = sensorReader([
      { at: 0, value: 10 },
      { at: 10, value: 20 },
      { at: 20, value: 20 },
      { at: 30, value: 5 },
    ]);
    expect([0, 10, 20, 30].map(read)).toEqual([10, 20, 20, 5]);
    for (let at = 0; at <= 30; at++) {
      expect(read(at)).toBeGreaterThan(5 - 1e-9);
      expect(read(at)).toBeLessThan(20 + 1e-9);
    }
    // The last value holds, before the first one nothing is known.
    expect(read(99)).toBe(5);
    expect(read(-1)).toBeUndefined();
  });

  it("has a gap where the sensor said nothing", () => {
    const history = [
      { at: 0, value: 10 },
      { at: 40, value: null },
      { at: 60, value: 12 },
    ];
    const read = sensorReader(history);
    expect(read(39)).toBe(10);
    expect(read(50)).toBeUndefined();
    const curve = sensorCurve({ history, from: 0, to: 100 });
    expect(curve.path.match(/M/g)).toHaveLength(2);
    expect(curve.y(0.5)).toBeUndefined();
    expect(curve.path).not.toContain("NaN");
  });

  it("draws nothing without values", () => {
    const curve = sensorCurve({ history: [], from: 0, to: 100 });
    expect(curve.path).toBe("");
    expect(curve.value(1)).toBeUndefined();
  });

  it("finds the limit that was crossed, the worst one first", () => {
    expect(sensorLimit(50, LIMITS)).toBeUndefined();
    expect(sensorLimit(70, LIMITS)?.level).toBe("warning");
    expect(sensorLimit(75, LIMITS)?.level).toBe("danger");
    expect(sensorLimit(20, LIMITS)?.side).toBe("below");
    expect(sensorLimit(undefined, LIMITS)).toBeUndefined();
  });

  it("knows the worst moment, and colours by height", () => {
    const curve = sensorCurve({
      history: [
        { at: 0, value: 50 },
        { at: 30, value: 84 },
        { at: 60, value: 70 },
        { at: 100, value: 50 },
      ],
      from: 0,
      to: 100,
      range: [20, 100],
      comfort: [40, 60],
      limits: LIMITS,
    });
    expect(curve.worst).toMatchObject({ at: 30, value: 84 });
    expect(curve.band).toEqual({ top: 0.5, height: 0.25 });
    expect(curve.stops.map(({ level }) => level)).toEqual(["warning", undefined, undefined, "warning", "warning", "danger"]);
    const offsets = curve.stops.map(({ offset }) => offset);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
  });
});

describe("sensor marks", () => {
  it("are as tall as the time something was on", () => {
    const events = [
      { from: 5 * 60_000, to: 11 * 60_000 },
      { from: HOUR - 10 * 60_000, to: HOUR + 5 * 60_000 },
      { from: 2 * HOUR, to: 2 * HOUR },
    ];
    expect(sensorMarks(events, 0, 24 * HOUR).slice(0, 5)).toEqual([6, 10, 5, 0, 1]);
    expect(sensorMarkHeight(0)).toBe(5);
    expect(sensorMarkHeight(6)).toBe(20);
  });

  it("something that is still on lasts until now", () => {
    expect(sensorMarks([{ from: 23 * HOUR }], 0, 24 * HOUR).slice(-3)).toEqual([0, 30, 30]);
    expect(sensorIsOn([{ from: 23 * HOUR }], 24 * HOUR)).toBe(true);
    expect(sensorIsOn([{ from: HOUR, to: 2 * HOUR }], 2.5 * HOUR)).toBe(false);
    // Closed this very moment is closed.
    expect(sensorIsOn([{ from: HOUR, to: 2 * HOUR }], 2 * HOUR)).toBe(false);
    expect(sensorIsOn([{ from: HOUR, to: 2 * HOUR }], HOUR)).toBe(true);
    expect(sensorIsOn([{ from: HOUR, to: 2 * HOUR }], 2.05 * HOUR, 0.1 * HOUR)).toBe(true);
  });
});
