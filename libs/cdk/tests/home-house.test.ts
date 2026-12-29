// A house as plain data (`@rivetjs/cdk/home-plan`): floors, stairs, what is seen from above.
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  builtFloors,
  floorOf,
  floorOfRoom,
  floorsOf,
  homeView,
  houseBounds,
  houseDevices,
  houseRooms,
  houseView,
  isHouse,
  stairPart,
  type HomeHouse,
} from "../home-plan/index.tsx";
import { wallParts } from "../home-plan/floors.ts";
import { layerColors, thingShape } from "../home-plan/layer.ts";
import { HOUSE } from "./house-fixture.ts";

const [DOWN, UP] = [HOUSE.floors[0]!, HOUSE.floors[1]!];

test("a plan is its own only floor, a house has several", () => {
  assert.equal(isHouse(HOUSE), true);
  assert.equal(isHouse(DOWN), false);
  assert.deepEqual(floorsOf(DOWN), [DOWN]);
  assert.deepEqual(
    houseRooms(HOUSE).map(({ id }) => id),
    ["a", "b", "c", "d"],
  );
  assert.equal(houseDevices(HOUSE).length, 4);
});

test("an unknown floor is the lowest one, a room brings its own", () => {
  assert.equal(floorOf(HOUSE, "up"), UP);
  assert.equal(floorOf(HOUSE, "cellar"), DOWN);
  assert.equal(floorOf(HOUSE, undefined), DOWN);
  assert.equal(floorOfRoom(HOUSE, "d"), UP);
  assert.equal(floorOfRoom(HOUSE, "x"), undefined);
});

test("every floor is seen in the same frame, the frame of all of them", () => {
  const wide: HomeHouse = { floors: [DOWN, { ...UP, rooms: [{ id: "c", name: "C", box: [50, -40, 260, 60] }], walls: [[50, -40, 260, -40]] }] };
  const [a, b, c, d] = houseBounds(wide);
  assert.ok(a <= 0 && b <= -40 && c >= 260 && d >= 100);
  const { x, y } = houseView(wide);
  assert.deepEqual([x, y], [(a + c) / 2, (b + d) / 2]);
  const room = houseView(wide, "a");
  assert.equal(room.x, homeView(DOWN, "a").x);
  assert.ok(room.width < houseView(wide).width);
});

test("stairs are nine steps that go up to the side they lead to", () => {
  const one = HOUSE.stairs![0]!;
  // Up on the page: the first step is at the lower end.
  assert.ok(stairPart(one, 0)[1] > stairPart(one, 8)[1]);
  assert.ok(stairPart({ ...one, to: "bottom" }, 0)[1] < stairPart({ ...one, to: "bottom" }, 8)[1]);
  assert.ok(stairPart({ ...one, to: "right" }, 0)[0] < stairPart({ ...one, to: "right" }, 8)[0]);
  assert.ok(stairPart({ ...one, to: "left" }, 0)[0] > stairPart({ ...one, to: "left" }, 8)[0]);
  const [down, up] = builtFloors(HOUSE);
  const steps = down!.furniture!.slice(1);
  assert.equal(steps.length, 9);
  assert.ok(steps[8]!.height > steps[0]!.height);
  assert.equal(up, UP, "nothing is added to a floor no stairs stand on");
  assert.equal(builtFloors(HOUSE), builtFloors(HOUSE), "the same house, the same floors: painters are kept");
});

test("walls are told apart by what is behind them", () => {
  const { outer, inner } = wallParts(DOWN);
  assert.deepEqual(inner, [[100, 0, 100, 100]]);
  // Top and bottom are cut where the rooms meet.
  assert.equal(outer.length, 6);
});

test("the shape of a small thing is large enough for a finger", () => {
  const shape = thingShape([
    [100, 100],
    [104, 100],
    [104, 104],
    [100, 104],
  ]);
  const xs = shape.map(([x]) => x);
  assert.equal(Math.max(...xs) - Math.min(...xs), 44);
  const large = thingShape([
    [0, 0],
    [200, 0],
    [200, 90],
    [0, 90],
  ]);
  assert.equal(large.length, 4);
});

test("plain colors are used as they are, others are asked of the page once", () => {
  let asked = 0;
  const probe = {
    style: { color: "" },
    ownerDocument: { defaultView: { getComputedStyle: () => ({ color: `rgb(${++asked}, 0, 0)` }) } },
  } as unknown as HTMLElement;
  const colors = layerColors(probe);
  assert.equal(colors.read("gray"), "gray");
  assert.equal(colors.read("rgba(1,2,3,.5)"), "rgba(1,2,3,.5)");
  assert.equal(colors.read("var(--accent)"), "rgb(1, 0, 0)");
  assert.equal(colors.read("var(--accent)"), "rgb(1, 0, 0)");
  colors.forget();
  assert.equal(colors.read("var(--accent)"), "rgb(2, 0, 0)");
});
