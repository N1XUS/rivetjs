// `@rivetjs/cdk/home-plan` without a browser: what follows from the data of a home, and the colors that follow from five.
import { describe, expect, it } from "vitest";
import { homeBounds, homeDevices, homePaint, homeView, levelOf, lightShape, openPart, roomAt, sunShape, type HomePlanShape } from "../home-plan/index.tsx";
import { gardenPaint, homeMapPart, homeMapPoint, homeMapShape, homeMapView, zoneHeads } from "../home-plan/index.tsx";
import { mixPaint } from "../home-plan/colors.ts";
import { outsideOf, roomOf } from "../home-plan/plan.ts";
import { HOME as GARDEN } from "./home-fixture.ts";

/** Two rooms side by side and a third under the left one: an L. A gap leads from A to B. */
const HOME: HomePlanShape = {
  rooms: [
    { id: "a", name: "A", box: [0, 0, 100, 100] },
    { id: "b", name: "B", box: [100, 0, 200, 100] },
    { id: "c", name: "C", box: [0, 100, 100, 160] },
  ],
  walls: [
    [0, 0, 200, 0],
    [200, 0, 200, 100],
    [100, 100, 200, 100],
    [0, 0, 0, 160],
    [0, 160, 100, 160],
    [100, 100, 100, 160],
    [0, 100, 100, 100],
    [100, 0, 100, 30],
    [100, 70, 100, 100],
  ],
  doors: [{ id: "door", name: "Door", line: [100, 120, 100, 140] }],
  blinds: [{ id: "blind", name: "Blind", windows: [[20, 0, 60, 0]] }],
  windows: [[200, 20, 200, 60]],
  lamps: [
    { id: "one", name: "One", at: [50, 50], reach: 100 },
    { id: "two", name: "Two", at: [20, 130], reach: 40, kind: "desk" },
  ],
};
const inside = (points: readonly (readonly [number, number])[], x: number, y: number): boolean => {
  let is = false;
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is;
  });
  return is;
};

describe("rooms", () => {
  it("fits the whole home or one room into the view", () => {
    expect(homeBounds(HOME)).toEqual([-2, -2, 202, 162]);
    expect(homeView(HOME)).toEqual({ x: 100, y: 80, width: 242, height: 202 });
    expect(homeView(HOME, "b")).toEqual({ x: 150, y: 50, width: 126, height: 126 });
    expect(homeView(HOME, "gone")).toEqual(homeView(HOME));
  });

  it("knows what is outside, also in the corner of an L", () => {
    expect(outsideOf(HOME, 50, 0, true)).toBe(-1);
    expect(outsideOf(HOME, 150, 100, true)).toBe(1);
    expect(outsideOf(HOME, 50, 100, true)).toBe(0);
    expect(outsideOf(HOME, 100, 130, false)).toBe(1);
    expect(outsideOf(HOME, 100, 50, false)).toBe(0);
  });

  it("puts every device into its room", () => {
    expect(homeDevices(HOME).map(({ id, kind, room }) => [id, kind, room])).toEqual([
      ["one", "lamp", "a"],
      ["two", "lamp", "c"],
      ["blind", "blind", "a"],
      ["door", "door", "c"],
    ]);
    expect(roomAt(HOME, 150, 130)).toBeUndefined();
    expect(roomOf(HOME, HOME.windows![0]!)?.id).toBe("b");
  });
});

describe("light", () => {
  it("fills its room, goes through a gap and stops at walls", () => {
    const light = lightShape(HOME.walls, 50, 50);
    expect(inside(light, 5, 5)).toBe(true);
    expect(inside(light, 95, 95)).toBe(true);
    // Straight through the gap, but not around its edge, and not into the room behind the wall.
    expect(inside(light, 180, 50)).toBe(true);
    expect(inside(light, 110, 5)).toBe(false);
    expect(inside(light, 50, 130)).toBe(false);
  });

  it("lets the sun in as far as the blind is open, from the top and the left only", () => {
    const open = sunShape(HOME, [20, 0, 60, 0], 1)!;
    const half = sunShape(HOME, [20, 0, 60, 0], 0.5)!;
    expect(open.room.id).toBe("a");
    expect(open.points[3]![1]).toBeCloseTo(half.points[3]![1] * 2);
    expect(sunShape(HOME, [20, 0, 60, 0], 0)).toBeUndefined();
    expect(sunShape(HOME, [200, 20, 200, 60], 1)).toBeUndefined();
    expect(openPart([20, 0, 60, 0], 0.25)).toEqual([50, 0, 60, 0]);
  });

  it("reads how bright a lamp is from every form of a value", () => {
    expect([undefined, true, false, 0.4, { tone: { kind: "white", kelvin: 2700 } as const }].map(levelOf)).toEqual([0, 1, 0, 0.4, 1]);
    expect(levelOf({ tone: { kind: "white", kelvin: 2700 }, brightness: 0.3 })).toBe(0.3);
  });
});

describe("colors", () => {
  it("goes light or dark with the card, not with the page", () => {
    expect(homePaint([255, 255, 255], {}).dark).toBe(0);
    expect(homePaint([28, 22, 19], {}).dark).toBe(1);
  });

  it("works out the rest from the five", () => {
    const own = homePaint([251, 246, 241], { floor: [234, 220, 207], walls: [201, 143, 116], furniture: [220, 195, 176], light: [255, 194, 122] });
    expect(own.floor).toEqual([234, 220, 207]);
    // Tops of walls are darker than their sides, a lit wall is brighter.
    expect(own.cap[0]).toBeLessThan(own.side[0]);
    expect(own.lit[0]).toBeGreaterThan(own.side[0]);
    expect(own.warm[2]).not.toBe(homePaint([251, 246, 241], {}).warm[2]);
  });

  it("turns one look into another", () => {
    const [a, b] = [homePaint([255, 255, 255], {}), homePaint([0, 0, 0], {})];
    expect(mixPaint(a, b, 0.5).card).toEqual([127.5, 127.5, 127.5]);
    expect(mixPaint(a, b, 0.5).dark).toBe(0.5);
    expect(mixPaint(a, b, 1).floor).toEqual(b.floor);
  });
});

describe("home map", () => {
  it("shows everything that belongs to a place, whatever the shape of the picture", () => {
    for (const place of ["home", "garden"] as const)
      for (const aspect of [0.7, homeMapShape(GARDEN, [place]), 3]) {
        const [a, b, c, d] = place === "home" ? homeBounds(GARDEN) : GARDEN.garden!.lot;
        const corners = [
          [a, b],
          [c, b],
          [a, d],
          [c, d],
        ].map(([x, y]) => homeMapPoint(GARDEN, place, aspect, x!, y!));
        for (const share of corners.flat()) expect(share > 0 && share < 1).toBe(true);
        // It fills one direction.
        const [u, v] = [0, 1].map((i) => Math.max(...corners.map((corner) => corner[i]!)) - Math.min(...corners.map((corner) => corner[i]!)));
        expect(Math.max(u!, v!)).toBeGreaterThan(0.75);
      }
  });

  it("a map between two places is as tall as the taller one needs", () => {
    const [home, garden] = [homeMapShape(GARDEN, ["home"]), homeMapShape(GARDEN, ["garden"])];
    expect(homeMapShape(GARDEN, ["home", "garden"])).toBe(Math.min(home, garden));
    expect(homeMapView(GARDEN, "garden").width).toBeGreaterThan(homeMapView(GARDEN, "home").width);
    // Without a garden both are the home.
    expect(homeMapView(HOME, "garden")).toEqual(homeMapView(HOME, "home"));
  });

  it("knows rooms at home and zones in the garden", () => {
    expect(homeMapPart(GARDEN, "home", 280, 70)).toBe("kitchen");
    expect(homeMapPart(GARDEN, "garden", 280, 70)).toBeUndefined();
    expect(homeMapPart(GARDEN, "garden", 60, -60)).toBe("back");
    expect(homeMapPart(HOME, "garden", 60, -60)).toBeUndefined();
  });

  it("sprinklers reach every corner of a lawn, drops stand at the trees, given heads stay", () => {
    const garden = GARDEN.garden!;
    const [back, beds, orchard] = garden.zones;
    const heads = zoneHeads(garden, back!);
    const [a, b, c, d] = back!.box;
    for (const [x, y] of [
      [a, b],
      [c, b],
      [a, d],
      [c, d],
      [(a + c) / 2, b],
    ])
      expect(heads.some(([u, v, reach]) => Math.hypot(u - x!, v - y!) <= reach)).toBe(true);
    // The tree on the other side of the home is not in this zone.
    expect(zoneHeads(garden, orchard!).length).toBe(garden.trees!.length - 1);
    expect(zoneHeads(garden, beds!).length).toBeGreaterThan(5);
    expect(zoneHeads(garden, { ...back!, heads: [[1, 2, 3]] })).toEqual([[1, 2, 3]]);
  });

  it("works the garden out from the colors that are given", () => {
    const paint = gardenPaint(false, { grass: [100, 150, 80] });
    expect(paint.grass).toEqual([100, 150, 80]);
    expect(paint.stripe[0]).toBeGreaterThan(100);
    expect(paint.soil).toEqual(gardenPaint(false).soil);
    expect(gardenPaint(true).grass).not.toEqual(gardenPaint(false).grass);
  });
});
