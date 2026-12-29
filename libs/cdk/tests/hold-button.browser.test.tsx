// `@rivetjs/cdk/hold-button` in Chromium: the time, letting go early, leaving the button, keys, a promise, RTL.
import { afterEach, describe, expect, it } from "vitest";
import { attachHoldButton, type HoldButtonOptions, type HoldButtonState } from "../hold-button/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

function mount(options: HoldButtonOptions = {}, dir = "ltr") {
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<style>[data-hold-button]{border:0;position:relative;width:200px;height:44px;overflow:clip}[data-hold-fill],[data-hold-fill-content]{position:absolute;inset:0}[data-hold-fill]{overflow:hidden}</style>
<button data-hold-button><span data-hold-labels><b id="word">Delete</b></span><span data-hold-fill><span data-hold-fill-content></span></span><span data-hold-ring="first"><i></i></span><span data-hold-ring="second"><i></i></span></button>`;
  document.body.append(host);
  const button = host.querySelector("button")!;
  const states: HoldButtonState[] = [];
  const hold = attachHoldButton(button, {
    ...options,
    onStateChange: (state, error) => {
      states.push(state);
      options.onStateChange?.(state, error);
    },
  });
  detach = () => hold.destroy();
  return {
    button,
    hold,
    states,
    fill: button.querySelector<HTMLElement>("[data-hold-fill]")!,
    content: button.querySelector<HTMLElement>("[data-hold-fill-content]")!,
  };
}
const send = (target: EventTarget, type: string, x = 20, y = 20, init: PointerEventInit = {}) =>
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
const press = (button: HTMLElement) => {
  const box = button.getBoundingClientRect();
  send(button, "pointerdown", box.left + 20, box.top + 20);
};
const xOf = (element: Element) => new DOMMatrix(getComputedStyle(element).transform).e;
const key = (type: string, name: string, init: KeyboardEventInit = {}) => new KeyboardEvent(type, { key: name, cancelable: true, ...init });

describe("hold button", () => {
  it("runs once after the time, stays filled, then goes back", async () => {
    let calls = 0;
    const { button, fill, states } = mount({ duration: 200, resetAfter: 150, onHold: () => void calls++ });
    press(button);
    await sleep(100);
    expect(calls).toBe(0);
    expect(xOf(fill)).toBeGreaterThan(-190);
    expect(xOf(fill)).toBeLessThan(-10);
    await sleep(160);
    expect(calls).toBe(1);
    expect(states).toEqual(["holding", "done"]);
    expect(xOf(fill)).toBeCloseTo(0, 0);
    send(window, "pointerup");
    await sleep(900);
    expect(states).toEqual(["holding", "done", "idle"]);
    expect(xOf(fill)).toBeCloseTo(-201, 0);
    expect(button.hasAttribute("data-active")).toBe(false);
    expect(calls).toBe(1);
  });

  it("what is on the fill stands still while it comes in", async () => {
    const { button, content } = mount({ duration: 300 });
    const at = () => content.getBoundingClientRect().left - button.getBoundingClientRect().left;
    for (let i = 0; i < 4; i++) {
      if (i === 0) press(button);
      await sleep(50);
      expect(Math.abs(at())).toBeLessThan(3);
    }
    expect(content.textContent).toBe("Delete");
    expect(button.querySelectorAll("#word").length).toBe(1);
    send(window, "pointerup");
    await sleep(700);
    expect(content.textContent).toBe("");
  });

  it("words that change while it is filled change on the fill too", async () => {
    let settle!: () => void;
    const { button, content } = mount({ duration: 60, resetAfter: 30, onHold: () => new Promise<void>((resolve) => (settle = resolve)) });
    press(button);
    await sleep(120);
    const word = button.querySelector("#word")!;
    word.textContent = "Deleting 1 of 3";
    await sleep(0);
    expect(content.textContent).toBe("Deleting 1 of 3");
    word.firstChild!.nodeValue = "Deleting 2 of 3";
    await sleep(0);
    expect(content.textContent).toBe("Deleting 2 of 3");
    settle();
    await sleep(900);
    word.textContent = "Delete";
    await sleep(0);
    expect(content.childNodes.length).toBe(0);
  });

  it("goes back when let go early and says what to do after a short press only", async () => {
    let calls = 0;
    const { button, fill, states } = mount({ duration: 400, onHold: () => void calls++ });
    press(button);
    await sleep(60);
    send(window, "pointerup");
    expect(states).toEqual(["holding", "hint"]);
    await sleep(700);
    expect(xOf(fill)).toBeCloseTo(-201, 0);
    expect(button.style.transform).toBe("");
    states.length = 0;
    press(button);
    await sleep(240);
    send(window, "pointerup");
    expect(states).toEqual(["holding", "idle"]);
    expect(calls).toBe(0);
  });

  it("a second press goes on from where the fill is", async () => {
    let calls = 0;
    const { button } = mount({ duration: 500, onHold: () => void calls++ });
    press(button);
    await sleep(350);
    send(window, "pointerup");
    press(button);
    await sleep(230);
    expect(calls).toBe(1);
  });

  it("lets go when the pointer leaves the button, not when it trembles or stays near the edge", async () => {
    let calls = 0;
    const { button, states } = mount({ duration: 250, resetAfter: 0, onHold: () => void calls++ });
    const box = button.getBoundingClientRect();
    press(button);
    await sleep(40);
    send(window, "pointermove", box.right + 15, box.top + 20);
    await sleep(260);
    expect(calls).toBe(1);
    send(window, "pointerup");
    await sleep(500);
    states.length = 0;
    press(button);
    await sleep(40);
    send(window, "pointermove", box.right + 60, box.top + 20);
    expect(states).toEqual(["holding", "idle"]);
    await sleep(300);
    expect(calls).toBe(1);
    send(window, "pointerup");
  });

  it("Space and Enter hold; a repeated key does not start again; blur lets go", async () => {
    let calls = 0;
    const { button, hold, states } = mount({ duration: 150, resetAfter: 0, onHold: () => void calls++ });
    const down = key("keydown", " ");
    hold.key(down);
    expect(down.defaultPrevented).toBe(true);
    hold.key(key("keydown", " ", { repeat: true }));
    await sleep(200);
    hold.key(key("keyup", " "));
    expect(calls).toBe(1);
    await sleep(500);
    states.length = 0;
    hold.key(key("keydown", "Enter"));
    await sleep(50);
    button.dispatchEvent(new FocusEvent("blur"));
    expect(states).toEqual(["holding", "idle"]);
    await sleep(200);
    expect(calls).toBe(1);
  });

  it("waits for a promise, goes back when it is rejected", async () => {
    const errors: unknown[] = [];
    let settle: { resolve(): void; reject(error: Error): void } | undefined;
    const { button, states } = mount({
      duration: 50,
      resetAfter: Infinity,
      onHold: () => new Promise<void>((resolve, reject) => (settle = { resolve, reject })),
      onStateChange: (_, error) => error !== undefined && errors.push(error),
    });
    press(button);
    await sleep(100);
    send(window, "pointerup");
    expect(states).toEqual(["holding", "busy"]);
    settle!.reject(new Error("no"));
    await sleep(700);
    expect(states).toEqual(["holding", "busy", "idle"]);
    expect((errors[0] as Error).message).toBe("no");
    press(button);
    await sleep(100);
    settle!.resolve();
    await sleep(20);
    expect(button.dataset.state).toBe("done");
  });

  it("a click without a finger says what to do; disabled does nothing", () => {
    const { hold, states } = mount();
    hold.click(new MouseEvent("click", { detail: 0 }));
    expect(states).toEqual(["hint"]);
    detach!();
    host!.remove();
    const off = mount({ isDisabled: true });
    press(off.button);
    off.hold.key(key("keydown", " "));
    off.hold.click(new MouseEvent("click", { detail: 0 }));
    expect(off.states).toEqual([]);
  });

  it("comes in from the right on right to left pages", async () => {
    const { button, fill } = mount({ duration: 200 }, "rtl");
    press(button);
    await sleep(80);
    expect(xOf(fill)).toBeGreaterThan(10);
  });

  it("does nothing when it is disabled while it is held", async () => {
    let calls = 0;
    const options: HoldButtonOptions = { duration: 80, onHold: () => void calls++ };
    let isDisabled = false;
    Object.defineProperty(options, "isDisabled", { get: () => isDisabled, enumerable: true });
    host = document.createElement("div");
    host.innerHTML = `<button data-hold-button><span data-hold-fill><span data-hold-fill-content></span></span></button>`;
    document.body.append(host);
    const button = host.querySelector("button")!;
    const hold = attachHoldButton(button, options);
    detach = () => hold.destroy();
    press(button);
    isDisabled = true;
    await sleep(160);
    expect(calls).toBe(0);
    expect(hold.state).toBe("idle");
  });

  it("an answer that comes after the end, or after a reset, belongs to nobody", async () => {
    const answers: (() => void)[] = [];
    const { button, hold, states } = mount({ duration: 40, onHold: () => new Promise<void>((resolve) => answers.push(resolve)) });
    press(button);
    await sleep(80);
    send(window, "pointerup");
    hold.reset();
    press(button);
    await sleep(80);
    expect(hold.state).toBe("busy");
    answers[0]!();
    await sleep(10);
    expect(hold.state).toBe("busy");
    hold.destroy();
    answers[1]!();
    await sleep(10);
    expect(states.at(-1)).toBe("busy");
  });
});
