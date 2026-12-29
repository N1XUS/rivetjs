// `planWatering`: a forecast must not promise what a pump, a well or the ground cannot do.
import { expect, test } from "vitest";
import { planWatering, pressureAt, runWatering, type WateringProgress, type WateringSettings, type WateringZone } from "../watering/plan.ts";

const zone = (id: string, minutes: number, more: Partial<WateringZone> = {}): WateringZone => ({ id, name: id, minutes, ...more });
const TIMED: WateringSettings = { gap: 1, season: 1 };
const PUMP = { stopAt: 2.2, goAt: 3, rest: 5 };
const round = (progress: Pick<WateringProgress, "steps">) => progress.steps.map(({ zone: id, from, to }) => [id ?? "-", +from.toFixed(2), +to.toFixed(2)]);

test("zones follow each other with the pause between them", () => {
  const plan = planWatering({ zones: [zone("a", 12), zone("b", 6)], settings: TIMED });
  expect(round(plan)).toEqual([
    ["a", 0, 12],
    ["b", 13, 19],
  ]);
  expect(plan).toMatchObject({ state: "done", end: 19, rests: 0 });
  expect(plan.pressures).toBeUndefined();
});

test("no pause and no time at all", () => {
  expect(round(planWatering({ zones: [zone("a", 3), zone("b", 0), zone("c", 2)], settings: { gap: 0, season: 1 } }))).toEqual([
    ["a", 0, 3],
    ["c", 3, 5],
  ]);
  expect(planWatering({ zones: [zone("a", 0)], settings: TIMED })).toMatchObject({ state: "done", end: 0, steps: [] });
  expect(planWatering({ zones: [], settings: TIMED })).toMatchObject({ state: "done", end: 0 });
  // A dry season leaves a short zone nothing.
  expect(planWatering({ zones: [zone("a", 2)], settings: { gap: 1, season: 0.2 } }).needs).toEqual({ a: 0 });
});

test("season changes the minutes and the litres", () => {
  const plan = planWatering({ zones: [zone("a", 10, { flow: 5 }), zone("b", 6)], settings: { gap: 1, season: 1.5 } });
  expect(plan.needs).toEqual({ a: 15, b: 9 });
  expect(plan.litres).toBe(75);
});

test("while one zone soaks, another runs", () => {
  const plan = planWatering({ zones: [zone("a", 10, { portion: 5, soak: 10 }), zone("b", 8)], settings: TIMED });
  expect(round(plan)).toEqual([
    ["a", 0, 5],
    ["b", 6, 14],
    ["a", 15, 20],
  ]);
});

test("soaking longer than everything else takes: it waits, and it ends", () => {
  const plan = planWatering({ zones: [zone("a", 9, { portion: 3, soak: 60 })], settings: TIMED });
  expect(round(plan)).toEqual([
    ["a", 0, 3],
    ["a", 63, 66],
    ["a", 126, 129],
  ]);
  // A portion that is not smaller than the whole is no portion.
  expect(round(planWatering({ zones: [zone("a", 9, { portion: 9 })], settings: TIMED }))).toEqual([["a", 0, 9]]);
});

test("the pump stops at the lower line and goes on above the upper one, never before its rest", () => {
  const zones = [zone("a", 60, { pressure: 1 })];
  const plan = planWatering({ zones, settings: { ...TIMED, pump: PUMP } });
  const rests = plan.steps.filter((step) => step.zone === undefined);
  expect(rests.length).toBeGreaterThan(2);
  expect(plan.rests).toBe(rests.length);
  for (const rest of rests) {
    expect(rest.to - rest.from).toBeGreaterThanOrEqual(5 - 1e-6);
    expect(pressureAt(plan, rest.from, PUMP)).toBeCloseTo(2.2, 2);
    expect(pressureAt(plan, rest.to, PUMP)).toBeGreaterThanOrEqual(3 - 1e-6);
  }
  const water = plan.steps.filter((step) => step.zone).reduce((sum, step) => sum + step.to - step.from, 0);
  expect(water).toBeCloseTo(60);
  // Upper line further away than the shortest rest reaches: it waits for the pressure.
  const high = planWatering({ zones, settings: { ...TIMED, pump: { ...PUMP, goAt: 3.8, rest: 1 } } });
  const first = high.steps.find((step) => step.zone === undefined)!;
  expect(first.to - first.from).toBeCloseTo(4 * Math.log(1.8 / 0.2));
});

test("a pump that is strong enough never rests", () => {
  expect(planWatering({ zones: [zone("a", 60, { pressure: 2.6 })], settings: { ...TIMED, pump: PUMP } }).rests).toBe(0);
});

test("lines without space between them do not switch for ever", () => {
  const plan = planWatering({ zones: [zone("a", 30, { pressure: 1 })], settings: { ...TIMED, pump: { stopAt: 3, goAt: 2, rest: 0 } } });
  expect(plan.state).toBe("done");
  expect(plan.steps.length).toBeLessThan(400);
});

test("a dry well: it gives up and says when", () => {
  const settings = { ...TIMED, pump: { ...PUMP, full: 1.5 } };
  const plan = planWatering({ zones: [zone("a", 30, { pressure: 0.8 })], settings });
  expect(plan.state).toBe("failed");
  expect(plan.steps.at(-1)!.zone).toBeUndefined();
  expect(plan.steps.at(-1)!.to - plan.steps.at(-1)!.from).toBeCloseTo(15);
  expect(plan.end).toBeCloseTo(plan.at);
  // There the pressure went away.
  expect(plan.since).toBeCloseTo(plan.steps.at(-1)!.from);
  // What has failed stays so until somebody starts it again.
  expect(runWatering({ zones: [zone("a", 30)], settings, progress: plan }, 5)).toBe(plan);
});

test("the forecast is what then happens, in any steps", () => {
  const zones = [
    zone("a", 12, { pressure: 1.9 }),
    zone("b", 6, { pressure: 2.7 }),
    zone("c", 14, { pressure: 1.2, portion: 5 }),
    zone("d", 10, { pressure: 1.9 }),
  ];
  const settings = { ...TIMED, pump: PUMP };
  const plan = planWatering({ zones, settings });
  let progress: WateringProgress | undefined;
  for (let i = 0; i < 2000 && progress?.state !== "done"; i++) {
    progress = runWatering({ zones, settings, progress }, 0.37);
    // From anywhere on the way the end is the same.
    if (i % 25 === 0) expect(planWatering({ zones, settings, progress }).end).toBeCloseTo(plan.end, 3);
  }
  expect(round(progress!)).toEqual(round(plan));
});

test("stopped in the middle, the zone goes on where it was", () => {
  const zones = [zone("a", 10, { portion: 5 }), zone("b", 4)];
  const some = runWatering({ zones, settings: TIMED }, 3);
  expect(some).toMatchObject({ state: "water", zone: "a", portion: 2, left: { a: 7, b: 4 } });
  const plan = planWatering({ zones, settings: TIMED, progress: { ...some, state: "stopped" } });
  expect(round(plan).slice(0, 2)).toEqual([
    ["a", 0, 5],
    ["b", 6, 10],
  ]);
});
