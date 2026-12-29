// `@rivetjs/cdk/hold-menu` in Chromium, interrupted: opened again on its way back, off or gone in the middle, every key, and what a
// move of the finger may cost.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachHoldFan, attachHoldMenu, type HoldController, type HoldMenuOptions } from "../hold-menu/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CSS = `[data-hold-trigger]{position:absolute;width:100px;height:100px;border:0;padding:0}
[data-hold-menu]{width:200px;visibility:hidden}[data-open] [data-hold-menu]{visibility:visible}
[data-hold-item]{display:block;width:100%;height:44px;border:0;padding:0}
.fan [data-hold-menu]{width:0}.fan [data-hold-item]{position:absolute;left:0;top:0;width:52px;height:52px;margin:-26px;transition:translate .3s}[data-hold-word]{position:absolute}`;
let end: (() => void)[] = [];
afterEach(() => {
  end.splice(0).forEach((stop) => stop());
  vi.restoreAllMocks();
});

function mount({ isFan = false } = {}) {
  const host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><button data-hold-trigger style="left:120px;top:260px">Photo</button>`;
  document.body.append(host);
  const trigger = host.querySelector("button")!;
  const log: string[] = [];
  const ran: string[] = [];
  let layer: HTMLElement | undefined;
  const options: HoldMenuOptions = {
    onOpenChange: (isOpen) => log.push(isOpen ? "open" : "closed"),
    onRender(isNeeded) {
      log.push(isNeeded ? "render" : "gone");
      layer?.remove();
      layer = undefined;
      if (isNeeded) {
        layer = document.createElement("div");
        layer.setAttribute("data-hold-layer", "");
        if (isFan) layer.className = "fan";
        layer.innerHTML = `<div data-hold-backdrop></div><span data-hold-dot></span><span data-hold-word></span><div data-hold-menu role="menu" tabindex="-1">${[
          "Copy",
          "Share",
          "Star",
          "Send",
        ]
          .map((name) => `<button data-hold-item ${name === "Share" ? "disabled" : ""}>${name}</button>`)
          .join("")}</div>`;
        document.body.append(layer);
      }
      // As in a framework that draws after the event.
      queueMicrotask(() => hold.place(layer));
    },
  };
  const hold: HoldController = (isFan ? attachHoldFan : attachHoldMenu)(trigger, options);
  end.push(() => {
    hold.destroy();
    host.remove();
    layer?.remove();
  });
  const item = (name: string) => [...layer!.querySelectorAll("button")].find((each) => each.textContent === name)!;
  return { host, trigger, hold, options, log, ran, item, layer: () => layer };
}
const send = (target: EventTarget, type: string, x: number, y: number, init: PointerEventInit = {}) =>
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
const key = (name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  document.activeElement!.dispatchEvent(event);
  return event.defaultPrevented;
};

describe.each([false, true])("hold, interrupted (fan: %s)", (isFan) => {
  it("opened again on its way back: it stays open, with one copy, and the old closing ends nothing", async () => {
    const { hold, log, layer, trigger } = mount({ isFan });
    hold.open();
    await sleep(400);
    hold.close();
    await sleep(60);
    hold.open();
    await sleep(900);
    expect(hold.isOpen).toBe(true);
    expect(log).toEqual(["render", "open", "closed", "open"]);
    expect(layer()!.querySelectorAll("[data-hold-lift]").length).toBe(isFan ? 0 : 1);
    expect(trigger.style.opacity).toBe(isFan ? "" : "0");
    hold.close();
    await sleep(900);
    expect(log.slice(4)).toEqual(["closed", "gone"]);
    expect(trigger.style.opacity).toBe("");
  });

  it("off while the finger rests: nothing opens, and the layer goes away again", async () => {
    const { hold, options, log, trigger } = mount({ isFan });
    send(trigger, "pointerdown", 170, 310);
    await sleep(150);
    options.isDisabled = true;
    await sleep(350);
    expect(hold.isOpen).toBe(false);
    send(window, "pointerup", 170, 310);
    expect(log.filter((entry) => entry === "open")).toEqual([]);
    trigger.click();
    hold.open();
    expect(hold.isOpen).toBe(false);
  });

  it("destroyed while it is open: page, keys and trigger are as before", async () => {
    const { host, hold, log, trigger } = mount({ isFan });
    trigger.focus();
    hold.open();
    await sleep(200);
    expect(host.closest("[aria-hidden=true]") ?? host.querySelector("[aria-hidden=true]")).not.toBe(null);
    hold.destroy();
    expect(host.closest("[aria-hidden=true]")).toBe(null);
    expect(log.at(-1)).toBe("closed");
    expect(document.activeElement).toBe(trigger);
    expect([trigger.style.opacity, trigger.style.scale]).toEqual(["", ""]);
    expect([key("Escape"), key("ArrowDown"), key("s")]).toEqual([false, false, false]);
    expect(document.querySelector("[data-hold-lift]")).toBe(null);
  });

  it("another layer while it is open: the page can be read again after closing", async () => {
    const { host, hold, layer } = mount({ isFan });
    hold.open();
    await sleep(60);
    expect(host.getAttribute("aria-hidden")).toBe("true");
    const first = layer()!;
    const second = first.cloneNode(true) as HTMLElement;
    first.replaceWith(second);
    hold.place(second);
    await sleep(60);
    expect([host.getAttribute("aria-hidden"), second.getAttribute("aria-hidden"), hold.isOpen]).toEqual(["true", null, true]);
    hold.close();
    await sleep(60);
    expect(host.getAttribute("aria-hidden")).toBe(null);
    second.remove();
  });

  it("the trigger is taken away under the finger: closing asks nothing of it", async () => {
    const { hold, log, trigger } = mount({ isFan });
    send(trigger, "pointerdown", 170, 310);
    await sleep(450);
    expect(hold.isOpen).toBe(true);
    trigger.remove();
    send(window, "pointermove", 170, 330);
    send(window, "pointerup", 170, 330);
    hold.close();
    await sleep(900);
    expect(log.slice(-2)).toEqual(["closed", "gone"]);
  });

  it("a second finger closes nothing and moves nothing", async () => {
    const { hold, trigger, layer } = mount({ isFan });
    send(trigger, "pointerdown", 170, 310);
    await sleep(450);
    const second = { pointerId: 2, isPrimary: false };
    send(layer()!.querySelector("[data-hold-backdrop]")!, "pointerdown", 20, 20, second);
    send(window, "pointermove", 60, 60, second);
    send(window, "pointerup", 60, 60, second);
    expect(hold.isOpen).toBe(true);
    expect(layer()!.querySelector("[data-marked]")).toBe(null);
    send(window, "pointercancel", 170, 310);
    expect(hold.isOpen).toBe(true);
  });

  it("every key: around the actions that are on, first and last, letters, and none of the browser's", async () => {
    const { hold, item } = mount({ isFan });
    hold.open();
    await sleep(0);
    const at = () => document.activeElement!.textContent;
    const seen = ["ArrowRight", "ArrowDown", "ArrowDown", "ArrowUp", "ArrowLeft", "Home", "End", "PageUp", "PageDown"].map((name) => [key(name), at()]);
    expect(seen).toEqual(["Star", "Send", "Copy", "Send", "Star", "Copy", "Send", "Copy", "Send"].map((name) => [true, name]));
    // Two letters in a row are one word.
    key("Home");
    key("s");
    expect(at()).toBe("Star");
    key("e");
    expect(at()).toBe("Send");
    expect([key("c", { ctrlKey: true }), key("c", { metaKey: true }), key("Shift"), key(" "), key("Enter")]).toEqual([false, false, false, false, false]);
    expect(at()).toBe("Send");
    // From the menu itself, where a finger has put the focus.
    document.querySelector<HTMLElement>("[data-hold-menu]")!.focus();
    key("ArrowUp");
    expect(at()).toBe("Send");
    item("Copy").focus();
    expect(key("Tab")).toBe(true);
    expect(hold.isOpen).toBe(false);
  });

  it("a move of the finger measures nothing", async () => {
    const { trigger, layer, item } = mount({ isFan });
    send(trigger, "pointerdown", 170, 310);
    await sleep(800);
    const box = item("Star").getBoundingClientRect();
    const reads = [
      vi.spyOn(Element.prototype, "getBoundingClientRect"),
      vi.spyOn(Element.prototype, "querySelector"),
      vi.spyOn(Element.prototype, "querySelectorAll"),
      vi.spyOn(window, "getComputedStyle"),
      vi.spyOn(HTMLElement.prototype, "offsetWidth", "get"),
      vi.spyOn(HTMLElement.prototype, "offsetTop", "get"),
    ];
    for (let i = 0; i < 20; i++) send(window, "pointermove", box.left + 10 + i, box.top + 10);
    expect(reads.map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(layer()!.querySelector("[data-marked]")!.textContent).toBe("Star");
  });
});
