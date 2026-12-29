// `@rivetjs/cdk/hold-menu` in Chromium: hold, slide and let go, tap after letting go, a hold the system takes away, placement near
// the edges, keys, right click, dismissing, and the arc of the fan.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { attachHoldFan, attachHoldMenu, fanSpots, type HoldController, type HoldMenuOptions } from "../hold-menu/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CSS = `[data-hold-trigger]{position:absolute;width:100px;height:100px;border:0;padding:0;background:teal}
[data-hold-menu]{width:200px;margin:0;visibility:hidden}[data-open] [data-hold-menu]{visibility:visible}
[data-hold-item]{display:block;width:100%;height:44px;border:0;padding:0}
.fan [data-hold-menu]{width:0}.fan [data-hold-item]{position:absolute;left:0;top:0;width:52px;height:52px;margin:-26px}
[data-hold-word]{position:absolute}`;
let host: HTMLElement;
let detach: (() => void)[] = [];
beforeEach(() => {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style>`;
  document.body.append(host);
});
afterEach(() => {
  detach.splice(0).forEach((stop) => stop());
  host.remove();
  document.querySelectorAll("[data-hold-layer]").forEach((layer) => layer.remove());
});

const NAMES = ["Copy", "Share", "Star", "Delete"];
function mount({ left = 40, top = 40, id = "a", isFan = false, names = NAMES, dismissing = "", options = {} as HoldMenuOptions } = {}) {
  const trigger = document.createElement("button");
  trigger.id = id;
  trigger.setAttribute("data-hold-trigger", "");
  Object.assign(trigger.style, { left: `${left}px`, top: `${top}px` });
  trigger.innerHTML = `<b id="${id}-label">Photo</b>`;
  host.append(trigger);
  const ran: string[] = [];
  const log: string[] = [];
  let hold: HoldController;
  let layer: HTMLElement | undefined;
  const state = { remove: false };
  hold = (isFan ? attachHoldFan : attachHoldMenu)(trigger, {
    onOpenChange: (isOpen) => log.push(isOpen ? "open" : "closed"),
    onRender(isNeeded) {
      log.push(isNeeded ? "render" : "gone");
      if (!isNeeded) {
        layer?.remove();
        return hold.place(undefined);
      }
      layer = document.createElement("div");
      layer.setAttribute("data-hold-layer", "");
      if (isFan) layer.className = "fan";
      layer.innerHTML = `<div data-hold-backdrop></div><span data-hold-dot></span><span data-hold-word></span><div data-hold-menu role="menu" tabindex="-1">${names
        .map((name) => `<button data-hold-item role="menuitem">${name}</button>`)
        .join("")}</div>`;
      document.body.append(layer);
      layer.addEventListener("click", (event) => {
        const item = (event.target as Element).closest<HTMLElement>("[data-hold-item]");
        if (item)
          hold.act(
            item,
            () => {
              ran.push(item.textContent!);
              if (state.remove) trigger.remove();
            },
            { isDismissing: item.textContent === dismissing },
          );
      });
      hold.place(layer);
    },
    ...options,
  });
  trigger.addEventListener("click", hold.click);
  trigger.addEventListener("contextmenu", hold.menu);
  trigger.addEventListener("keydown", hold.key);
  detach.push(() => hold.destroy());
  return {
    trigger,
    hold,
    ran,
    log,
    state,
    layer: () => layer!,
    item: (name: string) => [...layer!.querySelectorAll("button")].find((b) => b.textContent === name)!,
  };
}
const send = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
  );
const middleOf = (element: Element): [number, number] => {
  const box = element.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};
const holdAt = async (trigger: HTMLElement, wait = 420) => {
  send(trigger, "pointerdown", ...middleOf(trigger));
  await sleep(wait);
};
const key = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

describe("hold menu", () => {
  it("lifts a copy out, runs the action the finger is let go on, and flies back", async () => {
    const { trigger, hold, ran, log, layer, item } = mount();
    await holdAt(trigger, 200);
    expect(hold.isOpen).toBe(false);
    expect(log).toEqual(["render"]);
    await sleep(800);
    expect(hold.isOpen).toBe(true);
    expect(trigger.style.opacity).toBe("0");
    const body = layer().querySelector("[data-hold-body]")!;
    expect(Math.round(body.getBoundingClientRect().width)).toBe(154);
    expect(body.querySelector("[id]")).toBe(null);
    const menu = layer().querySelector("[data-hold-menu]")!;
    expect(Math.round(menu.getBoundingClientRect().top - body.getBoundingClientRect().bottom)).toBe(12);
    expect(trigger.closest("[aria-hidden=true]")).not.toBe(null);

    send(window, "pointermove", ...middleOf(item("Copy")));
    expect(item("Copy").hasAttribute("data-marked")).toBe(true);
    send(window, "pointermove", ...middleOf(item("Share")));
    expect(item("Copy").hasAttribute("data-marked")).toBe(false);
    send(window, "pointerup", ...middleOf(item("Share")));
    expect(ran).toEqual(["Share"]);
    expect(hold.isOpen).toBe(false);
    expect(document.activeElement).toBe(trigger);
    await sleep(700);
    expect(log).toEqual(["render", "open", "closed", "gone"]);
    expect(trigger.style.opacity).toBe("");
    expect(trigger.style.scale).toBe("");
    expect(trigger.closest("[aria-hidden=true]")).toBe(null);
  });

  it("leaves a scroll and a short press alone", async () => {
    const { trigger, hold, log } = mount();
    const [x, y] = middleOf(trigger);
    send(trigger, "pointerdown", x, y);
    send(window, "pointermove", x, y + 12);
    await sleep(420);
    expect(log).toEqual([]);
    send(trigger, "pointerdown", x, y);
    await sleep(150);
    send(window, "pointerup", x, y);
    expect(hold.isOpen).toBe(false);
    expect(log).toEqual(["render", "gone"]);
  });

  it("stays open when the finger lets go in place, or is taken away by the system", async () => {
    for (const end of ["pointerup", "pointercancel"]) {
      const { trigger, hold, ran, item } = mount({ id: end });
      await holdAt(trigger);
      send(window, end, ...middleOf(trigger));
      expect(hold.isOpen).toBe(true);
      send(item("Star"), "pointerdown", ...middleOf(item("Star")));
      item("Star").click();
      expect(ran).toEqual(["Star"]);
      expect(hold.isOpen).toBe(false);
      trigger.remove();
    }
  });

  it("closes on a press outside, and only one is open", async () => {
    const first = mount();
    const second = mount({ id: "b", left: 200 });
    first.hold.open();
    second.hold.open();
    expect([first.hold.isOpen, second.hold.isOpen]).toEqual([false, true]);
    send(second.layer().querySelector("[data-hold-menu]")!, "pointerdown", 0, 0);
    expect(second.hold.isOpen).toBe(true);
    send(second.layer().querySelector("[data-hold-backdrop]")!, "pointerdown", 0, 0);
    expect(second.hold.isOpen).toBe(false);
    expect(second.ran).toEqual([]);
  });

  it("drops up at the bottom of the screen and keeps off the edges", async () => {
    const { trigger, layer } = mount({ left: innerWidth - 104, top: innerHeight - 110 });
    await holdAt(trigger, 1000);
    const body = layer().querySelector("[data-hold-body]")!.getBoundingClientRect();
    const menu = layer().querySelector<HTMLElement>("[data-hold-menu]")!;
    expect(menu.dataset.side).toBe("top");
    expect(Math.round(body.right)).toBe(innerWidth - 16);
    expect(Math.round(body.bottom)).toBe(innerHeight - 16);
    expect(Math.round(menu.getBoundingClientRect().right)).toBe(innerWidth - 16);
    expect(Math.round(body.top - menu.getBoundingClientRect().bottom)).toBe(12);
  });

  it("does not pick the action the menu opened under", async () => {
    // Too tall to fit with its menu: the block moves up, under the finger.
    const { trigger, hold, ran, layer } = mount({ top: 120, names: Array.from({ length: Math.ceil((innerHeight - 220) / 44) }, (_, i) => `Action ${i}`) });
    trigger.style.top = `${innerHeight / 2}px`;
    await holdAt(trigger, 1000);
    const [x, y] = middleOf(trigger);
    send(window, "pointermove", x, y + 9);
    expect(layer().querySelector("[data-marked]")).toBe(null);
    send(window, "pointerup", x, y + 9);
    expect(ran).toEqual([]);
    expect(hold.isOpen).toBe(true);
  });

  it("works with keys", async () => {
    const { trigger, hold, item, ran } = mount();
    trigger.focus();
    trigger.click();
    expect(document.activeElement).toBe(item("Copy"));
    expect(item("Copy").hasAttribute("data-marked")).toBe(true);
    key("ArrowDown");
    expect(document.activeElement).toBe(item("Share"));
    key("End");
    expect(document.activeElement).toBe(item("Delete"));
    key("ArrowDown");
    expect(document.activeElement).toBe(item("Copy"));
    key("s");
    expect(document.activeElement).toBe(item("Share"));
    key("t");
    expect(document.activeElement).toBe(item("Star"));
    item("Star").click();
    expect(ran).toEqual(["Star"]);
    expect(document.activeElement).toBe(trigger);
    key("ContextMenu");
    expect(hold.isOpen).toBe(true);
    key("Escape");
    expect(hold.isOpen).toBe(false);
    expect(document.activeElement).toBe(trigger);
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true }));
    expect(hold.isOpen).toBe(true);
    key("Tab");
    expect(hold.isOpen).toBe(false);
  });

  it("opens on a right click, but not twice on the long press of the system", async () => {
    const { trigger, hold, log } = mount();
    const menu = () => new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 60, clientY: 60 });
    const first = menu();
    send(trigger, "pointerdown", 60, 60);
    trigger.dispatchEvent(first);
    expect(first.defaultPrevented).toBe(true);
    expect(hold.isOpen).toBe(false);
    send(window, "pointerup", 60, 60);
    trigger.dispatchEvent(menu());
    expect(hold.isOpen).toBe(true);
    expect(log.filter((entry) => entry === "open")).toHaveLength(1);
  });

  it("dismisses: the copy goes first, then the element; the next one gets the focus", async () => {
    const { trigger, state, ran, item, hold } = mount({ dismissing: "Delete" });
    const next = mount({ id: "b", left: 200 });
    state.remove = true;
    hold.open();
    await sleep(500);
    item("Delete").focus();
    item("Delete").click();
    expect(ran).toEqual([]);
    expect(trigger.style.opacity).toBe("0");
    await sleep(500);
    expect(ran).toEqual(["Delete"]);
    expect(document.activeElement).toBe(next.trigger);
  });

  it("comes back when the app keeps the element", async () => {
    const { trigger, ran, item, hold, log } = mount({ dismissing: "Delete" });
    hold.open();
    await sleep(400);
    item("Delete").click();
    await sleep(1300);
    expect(ran).toEqual(["Delete"]);
    expect(trigger.style.opacity).toBe("");
    expect(log.at(-1)).toBe("gone");
    hold.open();
    expect(hold.isOpen).toBe(true);
  });

  it("does nothing when disabled, and leaves nothing behind", async () => {
    const { trigger, hold } = mount({ options: { isDisabled: true } });
    await holdAt(trigger);
    trigger.click();
    expect(hold.isOpen).toBe(false);
    hold.destroy();
    expect(trigger.getAttribute("style")).not.toMatch(/opacity|scale/);
  });
});

describe("hold fan", () => {
  it("keeps every action on the screen and apart, wherever the finger is", () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [1280, 800],
    ] as const)
      for (const count of [3, 4, 5])
        for (let x = 20; x < width; x += 40)
          for (let y = 20; y < height; y += 60) {
            const spots = fanSpots({ x, y }, count, width, height);
            for (const [i, spot] of spots.entries()) {
              expect(spot.x, `${width} ${count} ${x},${y}`).toBeGreaterThanOrEqual(33);
              expect(spot.x, `${width} ${count} ${x},${y}`).toBeLessThanOrEqual(width - 33);
              expect(spot.y, `${width} ${count} ${x},${y}`).toBeGreaterThanOrEqual(33);
              expect(spot.y, `${width} ${count} ${x},${y}`).toBeLessThanOrEqual(height - 33);
              if (i) expect(Math.hypot(spot.x - spots[i - 1]!.x, spot.y - spots[i - 1]!.y)).toBeGreaterThan(60);
            }
          }
  });

  it("marks the action near the finger, leans it over, and runs it", async () => {
    const { trigger, layer, item, ran } = mount({ isFan: true, left: 100, top: 300 });
    await holdAt(trigger, 700);
    const [x, y] = middleOf(item("Share"));
    send(window, "pointermove", x + 20, y);
    expect(item("Share").hasAttribute("data-marked")).toBe(true);
    expect(layer().hasAttribute("data-marking")).toBe(true);
    expect(layer().querySelector("[data-hold-word]")!.textContent).toBe("Share");
    expect(Math.round(middleOf(item("Share"))[0] - x)).toBe(5);
    send(window, "pointerup", x + 20, y);
    expect(ran).toEqual(["Share"]);
    expect(item("Share").hasAttribute("data-picked")).toBe(true);
  });

  it("closes when the finger lets go between the actions, stays when it did not move", async () => {
    const { trigger, hold } = mount({ isFan: true, left: 100, top: 300 });
    await holdAt(trigger);
    send(window, "pointerup", ...middleOf(trigger));
    expect(hold.isOpen).toBe(true);
    hold.close();
    await sleep(100);
    await holdAt(trigger);
    const [x, y] = middleOf(trigger);
    send(window, "pointermove", x, y + 30);
    send(window, "pointerup", x, y + 30);
    expect(hold.isOpen).toBe(false);
  });

  it("opens around the middle with keys, in reading order", async () => {
    const { trigger, layer, item } = mount({ isFan: true, left: 100, top: 300 });
    trigger.focus();
    trigger.click();
    expect(document.activeElement).toBe(item("Copy"));
    expect(layer().querySelector("[data-hold-word]")!.textContent).toBe("Copy");
    key("ArrowRight");
    expect(document.activeElement).toBe(item("Share"));
    const lefts = NAMES.map((name) => item(name).style.translate.split("px")[0]).map(Number);
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
  });

  it("comes back when a dismissing action fails", async () => {
    const { trigger, hold, layer } = mount({ dismissing: "Delete" });
    const failed: unknown[] = [];
    const note = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      failed.push(event.reason);
    };
    window.addEventListener("unhandledrejection", note, { capture: true });
    trigger.click();
    await sleep(500);
    const item = [...layer().querySelectorAll("button")].find((each) => each.textContent === "Delete")!;
    hold.act(
      item,
      () => {
        throw new Error("no");
      },
      { isDismissing: true },
    );
    await sleep(1500);
    window.removeEventListener("unhandledrejection", note, { capture: true });
    expect(failed).toHaveLength(1);
    expect(trigger.style.opacity).not.toBe("0");
    expect(document.querySelector("[data-hold-layer]")).toBeNull();
  });
});

describe("content of the app", () => {
  it("dismisses the last one: the one before gets the focus", async () => {
    mount({ id: "a" });
    const before = mount({ id: "b", left: 160 });
    const last = mount({ id: "c", left: 280, dismissing: "Delete" });
    last.state.remove = true;
    last.trigger.focus();
    last.hold.open();
    await sleep(400);
    last.item("Delete").click();
    await sleep(600);
    expect(last.trigger.isConnected).toBe(false);
    expect(document.activeElement).toBe(before.trigger);
  });

  it("lifts a copy that looks the same: a drawing, a chosen radio, styles from around the item", async () => {
    const { trigger, hold, layer } = mount();
    const around = document.createElement("div");
    around.className = "around";
    around.innerHTML = "<style>.around{--tone:rgb(1, 2, 3)}.around .bubble{background:var(--tone, red);border-radius:12px;padding:4px}</style>";
    host.append(around);
    around.append(trigger);
    trigger.innerHTML = `<canvas width="4" height="4"></canvas><input type="radio" name="size" checked><span class="bubble">Text</span><p>Plain</p>`;
    const canvas = trigger.querySelector("canvas")!;
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "rgb(200, 100, 50)";
    pen.fillRect(0, 0, 4, 4);
    hold.open();
    const copy = layer().querySelector("[data-hold-body]")!;
    expect([...copy.querySelector("canvas")!.getContext("2d")!.getImageData(1, 1, 1, 1).data]).toEqual([200, 100, 50, 255]);
    expect(trigger.querySelector("input")!.checked).toBe(true);
    expect(copy.querySelector("input")!.checked).toBe(true);
    const look = getComputedStyle(copy.querySelector(".bubble")!);
    expect([look.backgroundColor, look.borderRadius, look.paddingLeft]).toEqual(["rgb(1, 2, 3)", "12px", "4px"]);
    // What looks the same already is left alone.
    expect(copy.querySelector("p")!.hasAttribute("style")).toBe(false);
  });

  it("the words of an item that is as wide as its text break where they did", () => {
    const { trigger, hold, layer } = mount();
    Object.assign(trigger.style, { width: "max-content", height: "auto", padding: "0", font: "15px sans-serif" });
    const missed: string[] = [];
    for (const text of ["Meet at the old pier", "Meet at the old pier at nine", "Bring the last chapter", "A chair and a lamp"]) {
      trigger.innerHTML = `<p style="margin:0">${text}</p>`;
      const { height } = trigger.querySelector("p")!.getBoundingClientRect();
      hold.open();
      if (layer().querySelector<HTMLElement>("[data-hold-body] p")!.offsetHeight > height + 1) missed.push(text);
      hold.close();
      layer().querySelector("[data-hold-lift]")?.remove();
    }
    expect(missed).toEqual([]);
  });

  it("a link in the item: a tap is its own, a hold opens the menu", async () => {
    const { trigger, hold } = mount();
    const area = document.createElement("div");
    area.innerHTML = `<a href="#there">Link</a>`;
    trigger.removeEventListener("click", hold.click);
    trigger.append(area);
    const link = area.querySelector("a")!;
    let followed = 0;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      followed++;
    });
    const tap = async (ms: number) => {
      send(link, "pointerdown", ...middleOf(link));
      await sleep(ms);
      send(window, "pointerup", ...middleOf(link));
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    };
    await tap(60);
    expect([followed, hold.isOpen]).toEqual([1, false]);
    await tap(420);
    expect([followed, hold.isOpen]).toEqual([1, true]);
  });

  it("a button of the menu starts no hold and gets the focus back", async () => {
    const { trigger, hold, log, item } = mount();
    const button = document.createElement("span");
    button.tabIndex = 0;
    button.setAttribute("data-hold-button", "");
    trigger.append(button);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      hold.click(event, button);
    });
    send(button, "pointerdown", ...middleOf(trigger));
    await sleep(420);
    expect(log).toEqual([]);
    send(window, "pointerup", ...middleOf(trigger));
    button.click();
    expect(document.activeElement).toBe(item("Copy"));
    key("Escape");
    expect(document.activeElement).toBe(button);
  });

  it("the focus goes back to where it was inside of the item", () => {
    const { trigger, hold } = mount();
    const inside = document.createElement("span");
    inside.tabIndex = 0;
    trigger.append(inside);
    inside.focus();
    key("ContextMenu");
    expect(hold.isOpen).toBe(true);
    key("Escape");
    expect(document.activeElement).toBe(inside);
  });

  it("an action that is a link: Space follows it too", () => {
    const { hold, layer, ran } = mount();
    hold.open();
    const link = document.createElement("a");
    link.href = "#there";
    link.tabIndex = -1;
    link.setAttribute("data-hold-item", "");
    link.textContent = "Star";
    layer().querySelector("[data-hold-menu]")!.append(link);
    hold.close();
    hold.open();
    let followed = 0;
    link.addEventListener("click", (event) => {
      if (!event.defaultPrevented) followed++;
      event.preventDefault();
    });
    key("End");
    expect(document.activeElement).toBe(link);
    key(" ");
    expect(followed).toBe(1);
    expect(ran).toEqual(["Star"]);
    expect(hold.isOpen).toBe(false);
  });

  it("shows and finds an action by its own name", () => {
    const { hold, layer, item } = mount({ isFan: true, left: 100, top: 300 });
    hold.open();
    item("Star").setAttribute("data-hold-name", "Keep");
    key("k");
    expect(document.activeElement).toBe(item("Star"));
    expect(layer().querySelector("[data-hold-word]")!.textContent).toBe("Keep");
  });
});
