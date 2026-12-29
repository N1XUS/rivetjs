// `createRoverScene` of `@rivetjs/cdk/rover-map` on `attachHomeMap`, in Chromium: reports, gliding between them, the track, picks, a robot that is
// caught, and nothing at rest.
import { afterEach, expect, test, vi } from "vitest";
import { attachHomeMap, homeMapPoint, homeMapShape, type HomeMapPlace } from "../home-plan/index.tsx";
import { createRoverScene, type RoverPoint, type RoverState } from "../rover-map/index.tsx";
import { HOME } from "./home-fixture.ts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const ASPECT = homeMapShape(HOME, ["home", "garden"]);
let clean: (() => void) | undefined;
afterEach(() => {
  clean?.();
  clean = undefined;
  vi.restoreAllMocks();
});
const DOCK = [168, 218] as const;

async function mount(first: RoverState, place: HomeMapPlace = "home") {
  const host = document.createElement("div");
  host.innerHTML = `<div style="position:relative;width:360px;height:${360 / ASPECT}px;--home-plan-card:#ffffff;--home-plan-floor:#ffffff;--home-plan-accent:#0000ff;--home-plan-lost:#ff0000">
    <canvas data-home-map-canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>
    <canvas data-home-map-top style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas></div>`;
  document.body.append(host);
  const root = host.firstElementChild as HTMLElement;
  let states: RoverState[] = [first];
  const scene = createRoverScene(HOME, () => states);
  const step = vi.fn((delta: number) => scene.step(delta));
  const map = attachHomeMap(root, { plan: HOME, place, step, under: (pen, look) => scene.under(pen, look), over: (pen, look) => scene.over(pen, look) });
  clean = () => {
    map.destroy();
    host.remove();
  };
  await sleep(60);
  const [canvas, top] = [...root.querySelectorAll("canvas")] as [HTMLCanvasElement, HTMLCanvasElement];
  const read = (from: HTMLCanvasElement, x: number, y: number, z = 0): number[] => {
    const [u, v] = homeMapPoint(HOME, place, ASPECT, x, y, z);
    return [...from.getContext("2d")!.getImageData(u * from.width, v * from.height, 1, 1).data];
  };
  /** The robot in the middle of what is colored on the upper canvas, in units of the plan along x of a row. */
  const robotAt = (x: number, y: number): boolean => {
    const [r, g, b, a] = read(top, x, y, 4);
    return a! > 200 && (b! > 150 || r! > 150) && g! < 80;
  };
  return {
    step,
    top,
    ground: (x: number, y: number) => read(canvas, x, y),
    body: (x: number, y: number) => read(top, x, y, 4),
    robotAt,
    report(state: RoverState) {
      states = [state];
      map.wake();
    },
  };
}
const isBlue = ([r, , b]: number[]): boolean => b! - r! > 20;

test("the robot stands at its dock, over the buttons, and glides to where it is reported", async () => {
  const state: RoverState = { id: "v", dock: DOCK };
  const { robotAt, report } = await mount(state);
  expect(robotAt(168, 218)).toBe(true);
  await sleep(500);
  report({ ...state, at: [168, 160] });
  await sleep(280);
  // On its way: neither here nor there.
  expect(robotAt(168, 160)).toBe(false);
  expect(robotAt(168, 218)).toBe(false);
  await sleep(700);
  expect(robotAt(168, 160)).toBe(true);
});

test("the track lies behind it, wide where it worked, thin where it only drove", async () => {
  const track: RoverPoint[] = [
    [168, 200, false],
    [168, 42, false],
    [30, 42, true],
  ];
  const { ground, robotAt } = await mount({ id: "v", dock: DOCK, at: [30, 42], track });
  expect(robotAt(30, 42)).toBe(true);
  // 6 units beside the middle: inside the wide line, beside the thin one.
  expect(isBlue(ground(140, 48))).toBe(true);
  expect(isBlue(ground(174, 160))).toBe(false);
  expect(isBlue(ground(168, 160))).toBe(true);
});

test("a longer track goes on from where it is, around the corner and not across", async () => {
  const track: RoverPoint[] = [
    [40, 40, false],
    [100, 40, true],
  ];
  const { ground, report, robotAt } = await mount({ id: "v", dock: DOCK, at: [100, 40], track });
  await sleep(700);
  report({ id: "v", dock: DOCK, at: [100, 110], track: [...track, [180, 40, true], [180, 110, true], [100, 110, true]] });
  await sleep(200);
  expect(robotAt(100, 110)).toBe(false);
  expect(isBlue(ground(180, 90))).toBe(false);
  // Between start and end it was never.
  for (let i = 0; i < 6; i++) {
    expect(robotAt(100, 75)).toBe(false);
    await sleep(60);
  }
  await sleep(900);
  expect(robotAt(100, 110)).toBe(true);
  expect(isBlue(ground(180, 75))).toBe(true);
  expect(isBlue(ground(130, 75))).toBe(false);
});

test("what was asked is tinted, and pales when it is taken back", async () => {
  const { ground, report } = await mount({ id: "v", dock: DOCK });
  const before = ground(230, 40);
  report({ id: "v", dock: DOCK, order: ["kitchen"] });
  await sleep(600);
  expect(isBlue(ground(230, 40))).toBe(true);
  expect(isBlue(ground(100, 50))).toBe(false);
  report({ id: "v", dock: DOCK, order: [] });
  await sleep(600);
  expect(ground(230, 40)).toEqual(before);
});

test("caught: red, one short shake, then still", async () => {
  const { body, report, step } = await mount({ id: "v", dock: DOCK, at: [100, 60] });
  expect(isBlue(body(100, 60))).toBe(true);
  report({ id: "v", dock: DOCK, at: [100, 60], isCaught: true });
  await sleep(120);
  expect(step.mock.calls.length).toBeGreaterThan(5);
  await sleep(500);
  const [r, , b] = body(100, 60);
  expect(r! - b!).toBeGreaterThan(150);
  const count = step.mock.calls.length;
  await sleep(200);
  expect(step.mock.calls.length).toBe(count);
});

test("a robot of the garden is not seen in the home", async () => {
  const mower: RoverState = { id: "m", place: "garden", dock: [-34, 320], at: [100, 300], order: ["front"] };
  const { top } = await mount(mower);
  expect(
    top
      .getContext("2d")!
      .getImageData(0, 0, top.width, top.height)
      .data.some((value) => value > 0),
  ).toBe(false);
  clean?.();
  const garden = await mount(mower, "garden");
  expect(garden.robotAt(100, 300)).toBe(true);
});

test("another track than before: straight to it from where it is, and then along it", async () => {
  const track: RoverPoint[] = [
    [40, 40, false],
    [100, 40, true],
  ];
  const { ground, report, robotAt } = await mount({ id: "v", dock: DOCK, at: [100, 40], track });
  await sleep(500);
  report({
    id: "v",
    dock: DOCK,
    at: [180, 40],
    track: [
      [180, 110, false],
      [180, 40, true],
    ],
  });
  await sleep(1000);
  expect(robotAt(180, 40)).toBe(true);
  expect(isBlue(ground(174, 75))).toBe(true);
  // Nothing is left of the old one.
  expect(isBlue(ground(70, 46))).toBe(false);
});

test("a robot that is gone is not drawn, a new one stands where it is at once", async () => {
  const { report, robotAt, step } = await mount({ id: "v", dock: DOCK });
  report({ id: "w", dock: [40, 40] });
  await sleep(60);
  expect(robotAt(168, 218)).toBe(false);
  expect(robotAt(40, 40)).toBe(true);
  await sleep(300);
  const count = step.mock.calls.length;
  await sleep(200);
  expect(step.mock.calls.length).toBe(count);
});

test("caught on its way: it still gets to where it was reported", async () => {
  const { body, report, robotAt } = await mount({ id: "v", dock: DOCK });
  await sleep(400);
  report({ id: "v", dock: DOCK, at: [168, 160] });
  await sleep(100);
  report({ id: "v", dock: DOCK, at: [168, 150], isCaught: true });
  await sleep(900);
  expect(robotAt(168, 150)).toBe(true);
  const [r, , b] = body(168, 150);
  expect(r! - b!).toBeGreaterThan(150);
});
