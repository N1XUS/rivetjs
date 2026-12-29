// `@rivetjs/cdk/hold-button` in Chromium, interrupted: late answers, a finger that is taken away, two keys, gone in the middle, and
// what a move of the finger may cost.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachHoldButton, type HoldButtonOptions } from "../hold-button/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
  vi.restoreAllMocks();
});

function mount(options: HoldButtonOptions = {}) {
  host = document.createElement("div");
  host.innerHTML = `<style>[data-hold-button]{border:0;position:relative;width:200px;height:44px;overflow:clip}[data-hold-fill],[data-hold-fill-content]{position:absolute;inset:0}</style>
<button data-hold-button><span data-hold-labels><b>Delete</b></span><span data-hold-fill><span data-hold-fill-content></span></span></button>`;
  document.body.append(host);
  const button = host.querySelector("button")!;
  const log: string[] = [];
  const settings: HoldButtonOptions = { ...options, onStateChange: (state) => log.push(state) };
  const hold = attachHoldButton(button, settings);
  detach = () => hold.destroy();
  const box = button.getBoundingClientRect();
  const at = { x: box.left + 20, y: box.top + 20 };
  return { button, hold, log, settings, at, content: button.querySelector<HTMLElement>("[data-hold-fill-content]")! };
}
const send = (target: EventTarget, type: string, { x, y }: { x: number; y: number }, init: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      isPrimary: true,
      buttons: 1,
      pointerType: "touch",
      ...init,
    }),
  );
const key = (type: string, name: string) => new KeyboardEvent(type, { key: name, cancelable: true });

describe("hold button, interrupted", () => {
  it("the answer to an earlier hold does not end a later one", async () => {
    const answers: (() => void)[] = [];
    const { button, hold, log, at } = mount({ duration: 40, onHold: () => new Promise<void>((resolve) => answers.push(resolve)) });
    send(button, "pointerdown", at);
    await sleep(90);
    send(window, "pointerup", at);
    hold.reset();
    send(button, "pointerdown", at);
    await sleep(90);
    send(window, "pointerup", at);
    expect(log).toEqual(["holding", "busy", "idle", "holding", "busy"]);
    answers[0]!();
    await sleep(10);
    expect(hold.state).toBe("busy");
    answers[1]!();
    await sleep(10);
    expect(hold.state).toBe("done");
  });

  it("a finger the browser takes away gets no hint, and a second finger changes nothing", async () => {
    const { button, log, at } = mount({ duration: 400 });
    send(button, "pointerdown", at);
    const second = { pointerId: 2, isPrimary: false };
    send(button, "pointerdown", at, second);
    send(window, "pointermove", { x: 900, y: 900 }, second);
    send(window, "pointerup", { x: 900, y: 900 }, second);
    await sleep(40);
    expect(log).toEqual(["holding"]);
    send(window, "pointercancel", at);
    expect(log).toEqual(["holding", "idle"]);
    await sleep(500);
    expect(log).toEqual(["holding", "idle"]);
  });

  it("a press during the hint holds, and the end of the hint does not touch it", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const { button, log, at } = mount({ duration: 60_000 });
      send(button, "pointerdown", at);
      send(window, "pointerup", at);
      expect(log).toEqual(["holding", "hint"]);
      vi.advanceTimersByTime(1900);
      send(button, "pointerdown", at);
      vi.advanceTimersByTime(3000);
      expect(log).toEqual(["holding", "hint", "holding"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("one key holds at a time, and only that one lets go; other keys stay with the page", () => {
    const { hold, log } = mount({ duration: 60_000 });
    const others = ["Tab", "Escape", "ArrowDown", "a"].map((name) => key("keydown", name));
    others.forEach((event) => hold.key(event));
    expect(others.some((event) => event.defaultPrevented)).toBe(false);
    expect(log).toEqual([]);
    hold.key(key("keydown", "Enter"));
    hold.key(key("keydown", " "));
    hold.key(key("keyup", "Escape"));
    expect(log).toEqual(["holding"]);
    hold.key(key("keyup", "Enter"));
    expect(log).toEqual(["holding", "hint"]);
  });

  it("gone in the middle: never acts, and leaves neither copy nor motion", async () => {
    let calls = 0;
    const { button, hold, content, at } = mount({ duration: 120, onHold: () => void calls++ });
    send(button, "pointerdown", at);
    await sleep(40);
    expect(content.textContent).toBe("Delete");
    hold.destroy();
    expect(content.textContent).toBe("");
    expect(button.getAnimations({ subtree: true })).toEqual([]);
    await sleep(200);
    expect(calls).toBe(0);
  });

  it("a move of the finger measures nothing", () => {
    const { button, at } = mount({ duration: 60_000 });
    send(button, "pointerdown", at);
    const reads = [
      vi.spyOn(Element.prototype, "getBoundingClientRect"),
      vi.spyOn(Element.prototype, "querySelector"),
      vi.spyOn(window, "getComputedStyle"),
      vi.spyOn(Element.prototype, "animate"),
    ];
    for (let i = 0; i < 20; i++) send(window, "pointermove", { x: at.x + i, y: at.y });
    expect(reads.map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0, 0]);
  });
});
