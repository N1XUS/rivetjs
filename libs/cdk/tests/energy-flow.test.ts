import { describe, expect, it } from "vitest";
import {
  ENERGY_STREAMS,
  energyAt,
  energyDay,
  energyFlows,
  energyGrid,
  energyLayout,
  energyMix,
  energyPlaces,
  energyRibbons,
  type EnergyMoment,
} from "../energy-flow/index.tsx";

const near = (moment: Partial<EnergyMoment>) =>
  Object.fromEntries(Object.entries(energyFlows({ at: 0, home: 0, ...moment })).filter(([, value]) => value > 1e-9));

describe("energy flows", () => {
  it("the sun runs the home first, then fills the battery, the rest is sold", () => {
    expect(near({ sun: 5, home: 1, battery: 2.5 })).toEqual({ sunHome: 1, sunBattery: 2.5, sunGrid: 1.5 });
    expect(energyGrid({ at: 0, sun: 5, home: 1, battery: 2.5 })).toBe(-1.5);
  });

  it("the battery helps before the grid", () => {
    expect(near({ sun: 1, home: 4, battery: -2 })).toEqual({ sunHome: 1, batteryHome: 2, gridHome: 1 });
  });

  it("cheap power at night fills the battery, a full one can sell", () => {
    expect(near({ home: 0.5, battery: 3 })).toEqual({ gridHome: 0.5, gridBattery: 3 });
    expect(near({ home: 0.5, battery: -3 })).toEqual({ batteryHome: 0.5, batteryGrid: 2.5 });
  });

  it("the car is fed through the home", () => {
    expect(near({ sun: 4, home: 1, car: 7 })).toEqual({ sunHome: 4, gridHome: 4, homeCar: 7 });
  });

  it("nothing is lost: what goes into the home is what it uses", () => {
    for (const sun of [0, 0.3, 2, 6])
      for (const battery of [-3, 0, 2.8]) {
        const flows = energyFlows({ at: 0, sun, battery, home: 1.7, car: 0.4 });
        expect(flows.sunHome + flows.batteryHome + flows.gridHome).toBeCloseTo(2.1);
        expect(flows.sunHome + flows.sunBattery + flows.sunGrid).toBeCloseTo(sun);
        for (const name of ENERGY_STREAMS) expect(flows[name]).toBeGreaterThanOrEqual(0);
      }
  });
});

describe("energy moments", () => {
  const moments: EnergyMoment[] = [
    { at: 0, home: 1, sun: 0 },
    { at: 10, home: 3, sun: 4 },
  ];
  it("are mixed between two", () => {
    expect(energyAt(moments, 5)).toEqual({ at: 5, home: 2, sun: 2 });
    expect(energyAt(moments, -5)).toBe(moments[0]);
    expect(energyAt(moments, 50)).toBe(moments[1]);
    expect(energyAt([], 5)).toEqual({ at: 5, home: 0 });
    expect(energyMix(moments[0]!, { at: 10, home: 1, battery: 2 }, 0.5)).toMatchObject({ battery: 2, sun: 0 });
  });

  it("only places somebody speaks about are drawn", () => {
    expect(energyPlaces(moments)).toEqual(["sun", "grid", "home"]);
    expect(energyPlaces([{ at: 0, home: 1, car: 0 }], true)).toEqual(["home", "car"]);
    const flat = energyLayout([{ at: 0, home: 1 }]);
    expect(flat.places.sun).toBeUndefined();
    expect(flat.height).toBeLessThan(energyLayout(moments).height);
  });
});

describe("energy drawing", () => {
  it("a stream is as wide as its power, never thinner than two pixels, and nothing is nothing", () => {
    const layout = energyLayout([{ at: 0, home: 5, sun: 5, battery: 0 }]);
    const ribbons = energyRibbons(energyFlows({ at: 0, sun: 5, home: 0.1, battery: 2.45 }), layout);
    expect(ribbons.sunBattery.width).toBeCloseTo(ribbons.sunGrid.width, 0);
    expect(ribbons.sunHome.width).toBe(2);
    expect(ribbons.gridHome).toMatchObject({ width: 0, dots: 0 });
    expect(JSON.stringify(ribbons)).not.toContain("NaN");
  });

  it("the two parts of the day meet at now", () => {
    const day = energyDay(
      [
        { at: 0, home: 1, sun: 0 },
        { at: 10, home: 3, sun: 4 },
      ],
      0,
      10,
    );
    const past = day.part(0, 5).use;
    const future = day.part(5, 10).use;
    expect(past.slice(1).split("L").at(-1)).toBe(future.slice(1).split("L")[0]);
    expect(day.part(5, 5)).toEqual({ sun: "", use: "" });
    expect(day.y(10)).toBeLessThan(day.y(0));
  });
});
