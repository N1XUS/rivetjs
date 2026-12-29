// `@rivetjs/cdk/amount-input` in Chromium: keys count on lift, never under a scroll; two thumbs; limits; fit; send, fail, close.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachAmountInput, type AmountInputOptions } from "../amount-input/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
  vi.restoreAllMocks();
});

const CSS = `[data-amount-input]{position:relative;width:320px;height:420px;display:flex;flex-direction:column}[data-amount-value]{flex:1;display:grid;place-items:center;min-width:0}
[data-amount-fit]{display:block;font:600 64px/1 monospace;font-variant-numeric:tabular-nums}[data-amount-text]{display:inline-block;white-space:nowrap}[data-amount-field]{position:absolute;opacity:0}
[data-amount-key]{width:100px;height:40px}[data-amount-result]{position:absolute;inset:0 0 auto}[data-amount-send],[data-amount-done]{position:absolute;inset:auto 0 0;height:52px;width:100%}[data-amount-face]{position:absolute;inset:0}[data-amount-cut],[data-amount-body],[data-amount-fill]{position:absolute;inset:0;overflow:hidden;border-radius:26px}`;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];

function mount(options: Partial<AmountInputOptions> = {}, value = "") {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><div data-amount-input><div data-amount-value><span data-amount-fit><span data-amount-text>€0</span></span><input data-amount-field value="${value}"></div>
<div data-amount-note><button>Balance</button></div><div data-amount-pad>${KEYS.map((key) => `<button data-amount-key="${key}">${key}</button>`).join("")}</div>
<div data-amount-result><p>Sent</p><p>Balance <span data-amount-left></span></p></div><i data-amount-halo></i>
<div style="position:relative;height:52px"><button data-amount-done hidden><span data-amount-fill></span>Done</button><button data-amount-send><span data-amount-face><span data-amount-cut><span data-amount-cut><span data-amount-body>Send</span></span></span></span></button></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-amount-input]")!;
  const amounts: number[] = [];
  const states: string[] = [];
  const settings: AmountInputOptions = {
    currency: "EUR",
    ...options,
    onChange: (amount) => amounts.push(amount),
    onStateChange: (state, error) => states.push(error ? `${state}: ${(error as Error).message}` : state),
  };
  const input = attachAmountInput(root, settings);
  detach = () => input.destroy();
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-amount-${name}]`)!;
  return { root, input, amounts, states, settings, find, key: (name: string) => root.querySelector<HTMLElement>(`[data-amount-key="${name}"]`)! };
}
const send = (target: EventTarget, type: string, { x = 50, y = 50, id = 1, pointerType = "touch" } = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: id, isPrimary: id === 1, pointerType, button: 0 }),
  );
/** What a browser sends for a tap. */
const tap = (key: HTMLElement, id = 1) => {
  send(key, "pointerdown", { id });
  send(key, "pointerup", { id });
  key.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
};

describe("amount input", () => {
  it("counts a key when the finger lifts, once", () => {
    const { input, key, find, amounts } = mount();
    send(key("2"), "pointerdown");
    expect(input.text).toBe("");
    send(key("2"), "pointerup");
    key("2").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    tap(key("5"));
    tap(key("5"));
    expect(input.text).toBe("255");
    expect(input.amount).toBe(25500);
    expect(amounts).toEqual([200, 2500, 25500]);
    expect(find("text").firstChild!.textContent).toBe("€255");
    expect(find<HTMLInputElement>("field").value).toBe("255");
  });

  it("types nothing when a scroll begins on a key or the finger leaves it", () => {
    const { input, key } = mount();
    send(key("2"), "pointerdown");
    send(window, "pointermove", { y: 58 });
    send(window, "pointercancel", { y: 58 });
    expect(input.text).toBe("");
    send(key("3"), "pointerdown");
    send(window, "pointermove", { y: 70 });
    send(window, "pointerup", { y: 52 });
    key("3").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    expect(input.text).toBe("");
  });

  it("follows two thumbs", () => {
    const { input, key } = mount();
    send(key("1"), "pointerdown", { id: 1 });
    send(key("2"), "pointerdown", { id: 2 });
    send(key("1"), "pointerup", { id: 1 });
    send(key("3"), "pointerdown", { id: 3 });
    send(key("2"), "pointerup", { id: 2 });
    send(key("3"), "pointerup", { id: 3 });
    expect(input.text).toBe("123");
  });

  it("takes a click without a press: a keyboard, a screen reader, a tap from before the code was here", () => {
    const { input, key } = mount();
    key("4").click();
    key("5").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    const down = new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, isPrimary: true, clientX: 50, clientY: 50 });
    key("6").dispatchEvent(down);
    input.press(down);
    key("6").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    expect(input.text).toBe("456");
  });

  it("repeats a held delete and stops when it lifts", async () => {
    const { input, key } = mount({}, "123456");
    expect(input.text).toBe("123456");
    send(key("back"), "pointerdown");
    await sleep(530);
    send(key("back"), "pointerup");
    const left = input.text.length;
    expect(left).toBeGreaterThan(2);
    expect(left).toBeLessThan(6);
    await sleep(150);
    expect(input.text.length).toBe(left);
  });

  it("knows the decimals of the currency and the balance", () => {
    const { input, root, find, key, settings } = mount({ balance: 5000 });
    for (const name of ["4", ".", "5", "0", "9", "."]) tap(key(name));
    expect(input.text).toBe("4.50");
    expect(find<HTMLButtonElement>("send").disabled).toBe(false);
    input.take(5001);
    expect(root.hasAttribute("data-over")).toBe(true);
    expect(find("field").getAttribute("aria-invalid")).toBe("true");
    expect(find<HTMLButtonElement>("send").disabled).toBe(true);
    settings.balance = 9000;
    input.refresh();
    expect(root.hasAttribute("data-over")).toBe(false);
    settings.currency = "JPY";
    input.refresh();
    tap(key("."));
    expect(input.text).toBe("50");
  });

  it("reads what is typed or pasted into the field", () => {
    const { input, find } = mount({ locale: "de" });
    const field = find<HTMLInputElement>("field");
    field.value = "1.234,5";
    input.input();
    expect(input.amount).toBe(123450);
    expect(field.value).toBe("1234,5");
    field.value = "1234,5x";
    input.input();
    expect(field.value).toBe("1234,5");
  });

  it("makes a long number fit", async () => {
    const { find, input } = mount({ maxLength: 9 });
    for (const digit of "1234567") input.type(digit);
    await expect.poll(() => find("text").childElementCount, { timeout: 5000 }).toBe(0);
    const box = find("text").getBoundingClientRect();
    expect(box.width).toBeLessThanOrEqual(321);
    expect(box.width).toBeGreaterThan(300);
  });

  it("sends once, shows the new balance, closes by itself and starts again", async () => {
    let finish: () => void = () => {};
    const onSend = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { input, root, find, states } = mount({ balance: 124050, onSend, closeAfter: 300 });
    input.take(2500);
    input.send();
    input.send();
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith(2500);
    expect(root.dataset.state).toBe("sending");
    expect(find("pad").inert).toBe(true);
    finish();
    await sleep(700);
    expect(root.dataset.state).toBe("sent");
    expect(find("done").hidden).toBe(false);
    expect(find("left").firstChild!.textContent).toBe("€1,215.50");
    // The amount stands under the mark, not in it.
    await sleep(500);
    const mark = find("send").getBoundingClientRect();
    const amount = find("text").getBoundingClientRect();
    expect(amount.top).toBeGreaterThan(mark.bottom);
    expect(find("left").getBoundingClientRect().top).toBeGreaterThan(amount.bottom - 8);
    expect(find("done").getBoundingClientRect().top).toBeGreaterThan(find("left").getBoundingClientRect().bottom);
    expect(find("text").firstChild!.textContent).toBe("€25");
    await sleep(700);
    expect(root.dataset.state).toBeUndefined();
    expect(input.amount).toBe(0);
    await sleep(900);
    for (const name of ["send", "value", "cut", "body"]) expect(find(name).getAttribute("style") || "").toBe("");
    expect(states).toEqual(["sending", "sent", "idle"]);
  });

  it("moves by transforms without a delay, so a busy page does not hold Safari back", async () => {
    const { input, root, find } = mount({ balance: 124050, onSend: () => Promise.resolve() });
    const playing = () => root.getAnimations({ subtree: true });
    const check = () => {
      for (const { effect } of playing()) {
        expect(effect!.getTiming().delay).toBe(0);
        for (const frame of (effect as KeyframeEffect).getKeyframes()) expect(frame).not.toHaveProperty("clipPath");
      }
    };
    input.take(2500);
    input.send();
    expect(playing().length).toBeGreaterThan(2);
    check();
    await sleep(550);
    // Both frames together leave a circle in the middle of the button.
    const [outer, inner] = [...root.querySelectorAll("[data-amount-cut]")].map((cut) => cut.getBoundingClientRect()) as [DOMRect, DOMRect];
    expect(inner.right - outer.left).toBeCloseTo(outer.height, 0);
    expect((inner.right + outer.left) / 2).toBeCloseTo(find("send").getBoundingClientRect().left + 160, 0);
    expect(find("body").getBoundingClientRect().left).toBeCloseTo(find("face").getBoundingClientRect().left, 0);
    await sleep(60);
    expect(root.dataset.state).toBe("sent");
    expect(playing().length).toBeGreaterThan(5);
    check();
  });

  it("lets Done fade instead of dropping it", async () => {
    const { input, root, find } = mount({ onSend: () => Promise.resolve() });
    input.take(100);
    input.send();
    await sleep(900);
    find("done").click();
    expect(root.dataset.state).toBeUndefined();
    expect(root.hasAttribute("data-closing")).toBe(true);
    expect(find("done").hidden).toBe(false);
    await sleep(220);
    expect(find("done").hidden).toBe(true);
    await sleep(900);
    expect(root.hasAttribute("data-closing")).toBe(false);
  });

  it("does not close under a mouse that moves on it, but under one that only rests there", async () => {
    const { input, root, find } = mount({ onSend: () => Promise.resolve(), closeAfter: 200 });
    input.take(100);
    input.send();
    await sleep(700);
    send(find("done"), "pointermove", { x: 50, pointerType: "mouse" });
    send(find("done"), "pointermove", { x: 70, pointerType: "mouse" });
    await sleep(1200);
    expect(root.dataset.state).toBe("sent");
    send(find("done"), "pointerleave", { pointerType: "mouse" });
    send(find("done"), "pointermove", { x: 50, pointerType: "mouse" });
    await sleep(1100);
    expect(root.dataset.state).toBeUndefined();
  });

  it("gives the button and the amount back when it failed", async () => {
    const { input, root, find, states } = mount({ onSend: () => Promise.reject(new Error("offline")) });
    input.take(990);
    input.send();
    await sleep(700);
    expect(root.dataset.state).toBeUndefined();
    expect(root.hasAttribute("data-failed")).toBe(true);
    expect(input.amount).toBe(990);
    expect(find<HTMLButtonElement>("send").disabled).toBe(false);
    expect(states).toEqual(["sending", "idle: offline"]);
    input.type("back");
    expect(root.hasAttribute("data-failed")).toBe(false);
  });

  it("with reduced motion the result stays until it is closed", async () => {
    const real = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ ...real(query), matches: query.includes("reduced-motion") }) as MediaQueryList);
    const { input, root, find } = mount({ onSend: () => undefined, closeAfter: 100 });
    input.take(100);
    input.send();
    await sleep(1600);
    expect(root.dataset.state).toBe("sent");
    find("done").click();
    expect(root.dataset.state).toBeUndefined();
    expect(input.amount).toBe(0);
  });

  it("types two zeros with one key, or none of them", () => {
    const { input: controller } = mount({}, "4");
    controller.type("00");
    expect(controller.amount).toBe(40000);
    controller.type(".");
    controller.type("5");
    controller.type("00");
    expect(controller.text).toBe("400.5");
  });

  it("does without the number, the field or the space for them", async () => {
    for (const missing of ["text", "fit", "value", "field"]) {
      const { root } = mount({}, "");
      detach!();
      root.querySelector(`[data-amount-${missing}]`)!.remove();
      const sent = vi.fn();
      const controller = attachAmountInput(root, { currency: "EUR", onSend: sent });
      detach = () => controller.destroy();
      controller.type("5");
      expect(controller.amount).toBe(500);
      controller.send();
      await sleep(700);
      expect(controller.state).toBe("sent");
      controller.close();
      await sleep(250);
      expect(sent).toHaveBeenCalledWith(500);
    }
  });

  it("finds a part that comes later, and a sender", async () => {
    const { root } = mount();
    detach!();
    const pad = root.querySelector<HTMLElement>("[data-amount-pad]")!;
    const button = root.querySelector<HTMLElement>("[data-amount-send]")!;
    const [padAt, buttonAt] = [pad.parentElement!, button.parentElement!];
    pad.remove();
    button.remove();
    const options: AmountInputOptions = { currency: "EUR" };
    const controller = attachAmountInput(root, options);
    detach = () => controller.destroy();
    padAt.append(pad);
    buttonAt.append(button);
    pad.querySelector<HTMLElement>("[data-amount-key='7']")!.click();
    expect(controller.amount).toBe(700);
    options.onSend = vi.fn();
    controller.send();
    expect(pad.inert).toBe(true);
    await sleep(700);
    expect(root.dataset.state).toBe("sent");
    expect(button.style.transform).toMatch(/translate3d/);
  });

  it("puts what the app has beside its parts out of reach while the amount is on its way", async () => {
    const { root, input: controller } = mount({ onSend: () => {} }, "5");
    const aside = document.createElement("div");
    aside.dataset.amountAside = "";
    root.append(aside);
    controller.send();
    expect(aside.inert).toBe(true);
    await sleep(700);
    controller.close();
    expect(aside.inert).toBe(false);
  });
});
