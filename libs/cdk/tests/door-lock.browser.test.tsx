// A lock under a real finger, a mouse and the keyboard. Nothing but a full hold, or two presses without a pointer, may open the door.
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { cdp } from "vitest/browser";
import { attachDoorLock, type DoorLockController } from "../door-lock/index.tsx";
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
const touch = (type: string, ...at: [number, number][]) =>
  (cdp() as unknown as Session).send("Input.dispatchTouchEvent", { type, touchPoints: at.map(([x, y]) => place(x, y)) });
const mouse = (type: string, x: number, y: number) =>
  (cdp() as unknown as Session).send("Input.dispatchMouseEvent", {
    type,
    ...place(x, y),
    button: "left",
    buttons: type === "mouseReleased" ? 0 : 1,
    clickCount: 1,
  });

const HOLD = 300;
let button: HTMLButtonElement;
let lock: DoorLockController;
const calls = { onUnlock: vi.fn(), onLock: vi.fn(), onConfirm: vi.fn() };

beforeEach(() => {
  document.body.style.margin = "0";
  document.body.innerHTML = `<div style="height:3000px"><button data-door-lock style="position:absolute;left:100px;top:200px;width:100px;height:100px;touch-action:pan-y">
    <svg viewBox="0 0 100 100"><circle data-lock-ring cx="50" cy="50" r="40" fill="none" stroke="red" stroke-dasharray="251.33 502.65" stroke-dashoffset="301.6"/></svg>
    <svg viewBox="0 0 24 24" data-lock-glyph><path d="M0 0" data-lock-bow /></svg></button></div>`;
  scrollTo(0, 0);
  button = document.querySelector("button")!;
  lock = attachDoorLock(button, { face: "locked", duration: HOLD, isSilent: true, ...calls });
  button.addEventListener("pointerdown", (event) => lock.press(event));
  button.addEventListener("click", (event) => lock.click(event));
  for (const type of ["keydown", "keyup"] as const) button.addEventListener(type, (event) => lock.key(event));
});
afterEach(async () => {
  await touch("touchEnd").catch(() => {});
  lock.destroy();
  document.body.innerHTML = "";
  vi.clearAllMocks();
});
const offset = () => parseFloat(getComputedStyle(button.querySelector("[data-lock-ring]")!).strokeDashoffset);
const key = (type: string, name: string, repeat = false) =>
  button.dispatchEvent(new KeyboardEvent(type, { key: name, repeat, bubbles: true, cancelable: true }));

it("a short tap, a click and a scroll do not unlock", async () => {
  await touch("touchStart", [150, 250]);
  await wait(80);
  await touch("touchEnd");
  await wait(HOLD + 100);
  await mouse("mousePressed", 150, 250);
  await mouse("mouseReleased", 150, 250);
  await wait(HOLD + 100);
  await touch("touchStart", [150, 250]);
  for (let i = 1; i <= 8; i++) await touch("touchMove", [150, 250 - i * 12]);
  await wait(HOLD + 200);
  await touch("touchEnd");
  expect(scrollY).toBeGreaterThan(20);
  expect(calls.onUnlock).not.toHaveBeenCalled();
  expect(calls.onConfirm).not.toHaveBeenCalled();
  expect(offset()).toBeCloseTo(301.6, 0);
});

it("a hold unlocks once, and the finger that lets go afterwards does not lock again", async () => {
  await touch("touchStart", [150, 250]);
  await wait(HOLD / 2);
  expect(button.hasAttribute("data-held")).toBe(true);
  expect(offset()).toBeLessThan(290);
  await wait(HOLD);
  expect(calls.onUnlock).toHaveBeenCalledTimes(1);
  // The lock was quick.
  lock.show("unlocked", 5000);
  await touch("touchEnd");
  await wait(100);
  expect(calls.onLock).not.toHaveBeenCalled();
  await touch("touchStart", [150, 250]);
  await touch("touchEnd");
  await wait(100);
  expect(calls.onLock).toHaveBeenCalledTimes(1);
});

it("keys: held long enough, or pressed twice; one press only asks", async () => {
  button.focus();
  key("keydown", "Enter");
  key("keydown", "Enter", true);
  await wait(HOLD + 60);
  key("keyup", "Enter");
  expect(calls.onUnlock).toHaveBeenCalledTimes(1);
  expect(calls.onConfirm).not.toHaveBeenCalled();
  key("keydown", " ");
  key("keyup", " ");
  expect(calls.onConfirm).toHaveBeenLastCalledWith(true);
  expect(calls.onUnlock).toHaveBeenCalledTimes(1);
  key("keydown", " ");
  key("keyup", " ");
  expect(calls.onUnlock).toHaveBeenCalledTimes(2);
  expect(calls.onConfirm).toHaveBeenLastCalledWith(false);
});

it("a screen reader clicks twice; a key on an open door locks it", () => {
  button.click();
  expect(calls.onUnlock).not.toHaveBeenCalled();
  button.click();
  expect(calls.onUnlock).toHaveBeenCalledTimes(1);
  lock.show("unlocked");
  key("keydown", "Enter");
  key("keyup", "Enter");
  expect(calls.onLock).toHaveBeenCalledTimes(1);
});

it("a countdown that is cut short runs on from where it is, and the shackle waits for the lock", async () => {
  const bow = () => new DOMMatrix(getComputedStyle(button.querySelector("[data-lock-bow]")!).transform).f;
  lock.show("unlocking");
  await wait(50);
  expect(bow()).toBeCloseTo(0, 1);
  lock.show("unlocked", 400);
  await wait(200);
  const seen = offset();
  expect(seen).toBeGreaterThan(80);
  expect(seen).toBeLessThan(240);
  lock.show("locking");
  expect(Math.abs(offset() - seen)).toBeLessThan(40);
  await wait(700);
  expect(bow()).toBeCloseTo(-4.2, 0);
  lock.show("locked");
  await wait(700);
  expect(bow()).toBeCloseTo(0, 0);
});

it("a sign of the app nods in place of the padlock, and without a ring the hold still counts", async () => {
  lock.destroy();
  button.innerHTML = "<b data-lock-glyph>door</b>";
  lock = attachDoorLock(button, { face: "locked", duration: HOLD, isSilent: true, ...calls });
  await touch("touchStart", [150, 250]);
  await wait(HOLD + 60);
  await touch("touchEnd");
  expect(calls.onUnlock).toHaveBeenCalledTimes(1);
  lock.show("unlocked", 200);
  expect(button.querySelector("b")!.getAnimations().length).toBe(1);
});
