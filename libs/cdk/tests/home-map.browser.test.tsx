// `attachHomeMap` of `@rivetjs/cdk/home-plan` in Chromium: a home and its garden from one side, what is drawn between and over them, the camera,
// the ground under a finger, water, and nothing at rest.
import { afterEach, expect, test, vi } from "vitest";
import { attachHomeMap, homeMapPoint, homeMapShape, type HomeMapOptions, type HomeMapPlace } from "../home-plan/index.tsx";
import { createWaterScene, type WaterState } from "../watering/index.tsx";
import { HOME } from "./home-fixture.ts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const ASPECT = homeMapShape(HOME, ["garden", "home"]);
let clean: (() => void) | undefined;
afterEach(() => {
  clean?.();
  clean = undefined;
  vi.restoreAllMocks();
});

type Given = { -readonly [name in keyof HomeMapOptions]?: HomeMapOptions[name] };
async function mount(given: Given = {}, style = "") {
  const host = document.createElement("div");
  const place = given.place ?? "garden";
  const [left, top] = homeMapPoint(HOME, place, ASPECT, 466, 118);
  host.innerHTML = `<div style="position:relative;width:360px;height:${360 / ASPECT}px;--home-plan-card:#ffffff;--home-plan-grass:#a0d090;--home-plan-water:#1a7bf2;${style}">
    <canvas data-home-map-canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>
    <button data-home-map-part="orchard" style="position:absolute;left:${left * 100}%;top:${top * 100}%;width:0;height:0;padding:0;border:0"></button></div>`;
  document.body.append(host);
  const root = host.firstElementChild as HTMLElement;
  const options: Given & { plan: typeof HOME } = { plan: HOME, place, ...given };
  const map = attachHomeMap(root, options);
  clean = () => {
    map.destroy();
    host.remove();
  };
  await frame();
  await frame();
  const canvas = root.querySelector("canvas")!;
  const spot = (x: number, y: number, at: HomeMapPlace = options.place ?? "garden"): [number, number] => {
    const [u, v] = homeMapPoint(HOME, at, ASPECT, x, y);
    return [u * canvas.clientWidth, v * canvas.clientHeight];
  };
  const pixel = (x: number, y: number, at?: HomeMapPlace): number[] => {
    const fine = canvas.width / canvas.clientWidth;
    const [u, v] = spot(x, y, at);
    return [...canvas.getContext("2d")!.getImageData(u * fine, v * fine, 1, 1).data];
  };
  return { root, options, map, canvas, pixel, spot };
}
const isGreen = ([r, g, b, a]: number[]): boolean => a! > 200 && g! > r! + 5 && g! > b! + 5;

test("the garden lies around the home, and the page can say where everything is", async () => {
  const { root, pixel, canvas } = await mount();
  expect(root.hasAttribute("data-live")).toBe(true);
  expect(isGreen(pixel(100, -60))).toBe(true);
  expect(isGreen(pixel(150, 300))).toBe(true);
  // A room is not green, and outside the lot is nothing.
  expect(isGreen(pixel(190, 120))).toBe(false);
  expect(pixel(190, 120)[3]).toBeGreaterThan(200);
  expect(pixel(-90, 420)[3]).toBeLessThan(40);
  const box = root.querySelector("button")!.getBoundingClientRect();
  expect(isGreen([...canvas.getContext("2d")!.getImageData(...at(canvas, box), 1, 1).data])).toBe(true);
});
const at = (canvas: HTMLCanvasElement, box: DOMRect): [number, number] => {
  const own = canvas.getBoundingClientRect();
  const fine = canvas.width / own.width;
  return [(box.left - own.left) * fine, (box.top - own.top) * fine];
};

test("one camera goes from the garden to the home, parts go with it and end where the page put them", async () => {
  const { root, options, map, pixel } = await mount();
  const part = root.querySelector<HTMLElement>("button")!;
  options.place = "home";
  map.update();
  await sleep(120);
  expect(part.style.translate).not.toBe("");
  await sleep(1600);
  expect(part.style.translate).toBe("");
  // The garden is gone, the room is larger.
  expect(pixel(100, -90, "home")[3]).toBeLessThan(40);
  expect(pixel(190, 120, "home")[3]).toBeGreaterThan(200);
});

test("the ground answers to a press: zones in the garden, rooms at home, also when the page is scaled", async () => {
  const onPress = vi.fn();
  const { canvas, spot, options, map } = await mount({ onPress });
  const press = (x: number, y: number, scale = 1) => {
    const box = canvas.getBoundingClientRect();
    const [u, v] = spot(x, y);
    canvas.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: box.left + u * scale, clientY: box.top + v * scale }));
  };
  press(60, -60);
  press(150, 300);
  press(190, 120);
  expect(onPress.mock.calls.map(([id]) => id)).toEqual(["back", "front"]);
  canvas.parentElement!.style.cssText += ";transform:scale(.5);transform-origin:0 0";
  press(460, 300, 0.5);
  expect(onPress.mock.lastCall![0]).toBe("orchard");
  canvas.parentElement!.style.transform = "";
  options.place = "home";
  map.update();
  await sleep(1700);
  press(280, 70);
  expect(onPress.mock.lastCall![0]).toBe("kitchen");
});

test("parts draw on the ground and over everything, and only while they move", async () => {
  let left = 3;
  const step = vi.fn(() => --left > 0);
  const { map, pixel } = await mount({
    step,
    under(context) {
      context.fillStyle = "#ff0000";
      context.fillRect(60, -80, 60, 40);
    },
  });
  await sleep(200);
  expect(pixel(90, -60).slice(0, 3)).toEqual([255, 0, 0]);
  const count = step.mock.calls.length;
  expect(count).toBeLessThan(8);
  await sleep(200);
  expect(step.mock.calls.length).toBe(count);
  map.wake();
  await sleep(100);
  expect(step.mock.calls.length).toBeGreaterThan(count);
});

test("water: frames while it runs, a wet lawn after it, none when it is closed; rain ends by itself", async () => {
  const states: Record<string, WaterState> = { back: { flow: 1, wet: 0.5, isPlanned: true } };
  const scene = createWaterScene(HOME, (zone) => states[zone]);
  const step = vi.fn((delta: number) => scene.step(delta));
  const { map, pixel } = await mount({ step, under: (context, look) => scene.under(context, look), over: (context, look) => scene.over(context, look) });
  await sleep(300);
  const running = step.mock.calls.length;
  await sleep(300);
  expect(step.mock.calls.length).toBeGreaterThan(running + 6);
  states.back = { flow: 0, wet: 1, isPlanned: true };
  map.wake();
  await sleep(2500);
  const rest = step.mock.calls.length;
  await sleep(200);
  expect(step.mock.calls.length).toBe(rest);
  // Wet ground is nearer to the water than dry ground.
  const [wet, dry] = [pixel(60, -60), pixel(100, 300)];
  expect(wet[2]! - wet[0]!).toBeGreaterThan(dry[2]! - dry[0]!);
  scene.rain(true);
  map.wake();
  await sleep(500);
  expect(step.mock.calls.length).toBeGreaterThan(rest + 10);
  await sleep(4500);
  const over = step.mock.calls.length;
  await sleep(200);
  expect(step.mock.calls.length).toBe(over);
});
