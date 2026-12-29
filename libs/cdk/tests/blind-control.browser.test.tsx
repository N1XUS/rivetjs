// A blind under a real finger and a mouse: the rail lifts it, sideways tilts the slats, a scroll that starts on the window is the page's.
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { cdp } from "vitest/browser";
import { attachBlindControl, type BlindControlController } from "../blind-control/index.tsx";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);

interface Session {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const place = (x: number, y: number) => {
  const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
  const scale = box.width / innerWidth;
  return { x: box.left + x * scale, y: box.top + y * scale };
};
const send = (method: string, params: Record<string, unknown>) => (cdp() as unknown as Session).send(method, params);
async function pull(kind: "touch" | "mouse", x: number, y: number, dx: number, dy: number) {
  const at = (type: "Start" | "Move" | "End", px: number, py: number) =>
    kind === "touch"
      ? send("Input.dispatchTouchEvent", { type: `touch${type}`, touchPoints: type === "End" ? [] : [place(px, py)] })
      : send("Input.dispatchMouseEvent", {
          type: { Start: "mousePressed", Move: "mouseMoved", End: "mouseReleased" }[type],
          ...place(px, py),
          button: "left",
          buttons: type === "End" ? 0 : 1,
        });
  await at("Start", x, y);
  for (let i = 1; i <= 10; i++) {
    await at("Move", x + (dx * i) / 10, y + (dy * i) / 10);
    await wait(16);
  }
  await wait(120);
  await at("End", x + dx, y + dy);
  await wait(60);
}

let blind: BlindControlController;
let level = 0.5;
const calls = { onLevel: vi.fn(), onLevelEnd: vi.fn(), onTilt: vi.fn(), onTiltEnd: vi.fn() };
const draw = vi.fn();
const start = (dir = "ltr") => {
  document.body.style.margin = "0";
  document.body.innerHTML = `<div style="height:3000px" dir="${dir}"><div id="pane" style="position:absolute;left:50px;top:200px;width:300px;height:200px;touch-action:pan-y">
    <div data-blind-rail style="position:absolute;left:0;right:0;top:80px;height:44px;touch-action:none"></div></div></div>`;
  scrollTo(0, 0);
  level = 0.5;
  const pane = document.getElementById("pane")!;
  blind = attachBlindControl(pane, {
    level: () => level,
    tilt: 0.25,
    travel: () => 200,
    drawTilt: draw,
    ...calls,
    onLevel: (next) => calls.onLevel((level = next)),
  });
  pane.addEventListener("pointerdown", (event) => blind.press(event));
};
beforeEach(() => start());
afterEach(() => {
  blind.destroy();
  document.body.innerHTML = "";
  vi.clearAllMocks();
});

it("a finger pulls the rail 1:1 and says once where it let go", async () => {
  await pull("touch", 200, 300, 0, 60);
  expect(level).toBeCloseTo(0.2, 1);
  expect(calls.onLevelEnd).toHaveBeenCalledTimes(1);
  expect(calls.onLevelEnd).toHaveBeenCalledWith(level);
  expect(scrollY).toBe(0);
});

it("a scroll that starts on the window moves the page and not the blind", async () => {
  await pull("touch", 200, 380, 0, -120);
  expect(scrollY).toBeGreaterThan(50);
  expect(calls.onLevel).not.toHaveBeenCalled();
  expect(calls.onLevelEnd).not.toHaveBeenCalled();
  expect(calls.onTilt).not.toHaveBeenCalled();
});

it("a mouse pulls anywhere on the window, and stops at the ends", async () => {
  await pull("mouse", 200, 220, 0, -150);
  expect(level).toBe(1);
  expect(calls.onLevelEnd).toHaveBeenCalledWith(1);
});

it("sideways turns the slats and lets them come to rest on a quarter", async () => {
  await pull("touch", 150, 240, 60, 0);
  expect(calls.onTiltEnd).toHaveBeenCalledTimes(1);
  const stop = calls.onTiltEnd.mock.calls[0]![0] as number;
  expect(stop * 4).toBe(Math.round(stop * 4));
  expect(stop).toBeGreaterThan(0.25);
  expect(calls.onLevel).not.toHaveBeenCalled();
  await wait(1200);
  expect(draw.mock.lastCall![0]).toBeCloseTo(stop, 2);
});

it("right to left: the slats turn the other way", async () => {
  blind.destroy();
  start("rtl");
  await pull("touch", 250, 240, -60, 0);
  expect(calls.onTiltEnd.mock.calls[0]![0]).toBeGreaterThan(0.25);
});

it("what the finger said comes back from the app without another turn", async () => {
  await pull("touch", 150, 240, 60, 0);
  const said = calls.onTilt.mock.lastCall![0] as number;
  await wait(1200);
  draw.mockClear();
  blind.tiltTo(said);
  await wait(50);
  expect(draw).not.toHaveBeenCalled();
  blind.tiltTo(0);
  await wait(1200);
  expect(draw.mock.lastCall![0]).toBeCloseTo(0, 2);
});
