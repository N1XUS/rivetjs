// `@rivetjs/cdk/select-grid` in Chromium: hold and sweep in any direction, sweep sideways, scrolling at the edge, pinch, the move of
// the items to their new places, keys.
import { afterEach, describe, expect, it } from "vitest";
import { attachSelectGrid, type SelectGridOptions } from "../select-grid/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CSS = `.scroll{position:relative;width:324px;height:400px;overflow:auto}
[data-select-grid]{display:grid;grid-template-columns:repeat(var(--select-grid-columns),1fr);gap:4px;overflow-anchor:none}
[data-select-item]{aspect-ratio:1;border:0;padding:0;min-width:0}`;
let host: HTMLElement | undefined;
let detach: (() => void)[] = [];
afterEach(() => {
  detach.splice(0).forEach((stop) => stop());
  host?.remove();
});

function mount({ count = 60, columns = 4, selected = [] as string[], dir = "ltr", isFixed = false, options = {} as Partial<SelectGridOptions> } = {}) {
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<style>${CSS}</style><div class="scroll"><div data-select-grid style="--select-grid-columns:${columns}">${Array.from(
    { length: count },
    (_, i) => `<button data-select-item data-key="${i}">${i}</button>`,
  ).join("")}</div></div>`;
  document.body.append(host);
  const grid = host.querySelector<HTMLElement>("[data-select-grid]")!;
  const state = { keys: new Set(selected) as ReadonlySet<string>, columns, changes: 0 };
  const control = attachSelectGrid(grid, {
    get selectedKeys() {
      return state.keys;
    },
    get columns() {
      return state.columns;
    },
    onSelectionChange(keys) {
      state.changes++;
      state.keys = keys;
    },
    onColumnsChange(next) {
      if (isFixed) return;
      state.columns = next;
      grid.style.setProperty("--select-grid-columns", String(next));
    },
    ...options,
  });
  grid.addEventListener("click", (event) => {
    const item = (event.target as Element).closest<HTMLElement>("[data-select-item]");
    if (item) control.toggle(item);
  });
  grid.addEventListener("keydown", control.key);
  grid.addEventListener("focusin", control.focus);
  detach.push(() => control.destroy());
  const items = [...grid.querySelectorAll<HTMLElement>("[data-select-item]")];
  const at = (i: number): [number, number] => {
    const box = items[i]!.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  };
  return {
    grid,
    control,
    state,
    items,
    at,
    scroller: host.querySelector<HTMLElement>(".scroll")!,
    keys: () => [...state.keys].map(Number).sort((a, b) => a - b),
  };
}
const send = (target: EventTarget, type: string, [x, y]: [number, number], { id = 1, pointerType = "touch" } = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: id, isPrimary: id === 1, buttons: 1, pointerType }),
  );
const key = (name: string, more: KeyboardEventInit = {}) =>
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...more }));

describe("select grid", () => {
  it("takes every item the finger touches after a hold, also between two events", async () => {
    const { grid, state, items, at, keys } = mount();
    send(items[1]!, "pointerdown", at(1));
    await sleep(200);
    expect(state.changes).toBe(0);
    await sleep(160);
    expect(keys()).toEqual([1]);
    expect(grid.hasAttribute("data-selecting")).toBe(true);
    send(window, "pointermove", at(9));
    expect(keys()).toEqual([1, 5, 9]);
    send(window, "pointermove", at(11));
    expect(keys()).toEqual([1, 5, 9, 10, 11]);
    send(window, "pointerup", at(11));
    expect(grid.hasAttribute("data-selecting")).toBe(false);
    // The click that follows the finger is not a click.
    items[11]!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    expect(keys()).toEqual([1, 5, 9, 10, 11]);
  });

  it("starts at once sideways, not up or down, and takes items out when the first one was selected", () => {
    const { items, at, keys } = mount({ selected: ["4", "5", "6"] });
    const [x, y] = at(4);
    send(items[4]!, "pointerdown", [x, y]);
    send(window, "pointermove", [x, y + 30]);
    send(window, "pointermove", at(6));
    send(window, "pointerup", at(6));
    expect(keys()).toEqual([4, 5, 6]);
    send(items[4]!, "pointerdown", [x, y]);
    send(window, "pointermove", [x + 10, y]);
    send(window, "pointermove", at(5));
    send(window, "pointerup", at(5));
    expect(keys()).toEqual([6]);
  });

  it("starts in any direction with a mouse", () => {
    const { items, at, keys } = mount();
    const mouse = { pointerType: "mouse" };
    send(items[0]!, "pointerdown", at(0), mouse);
    const [x, y] = at(0);
    send(window, "pointermove", [x, y + 10], mouse);
    send(window, "pointermove", at(8), mouse);
    send(window, "pointerup", at(8), mouse);
    expect(keys()).toEqual([0, 4, 8]);
  });

  it("scrolls on near the edge and takes what comes under the finger", async () => {
    const { items, at, keys, scroller } = mount();
    const box = scroller.getBoundingClientRect();
    send(items[8]!, "pointerdown", at(8));
    await sleep(340);
    send(window, "pointermove", [at(8)[0], box.bottom - 8]);
    await sleep(500);
    send(window, "pointermove", [at(8)[0], box.top + 200]);
    const { scrollTop } = scroller;
    expect(scrollTop).toBeGreaterThan(150);
    await sleep(80);
    expect(scroller.scrollTop).toBe(scrollTop);
    send(window, "pointerup", [at(8)[0], box.top + 200]);
    // One column, without a gap.
    const got = keys();
    expect(got.every((i) => i % 4 === 0)).toBe(true);
    expect(got.length).toBeGreaterThan(5);
    expect(got.at(-1)! - got[0]!).toBe((got.length - 1) * 4);
  });

  it("changes the columns with two fingers and gives back what the first one selected", async () => {
    const { items, at, state, keys } = mount({ selected: ["20"] });
    send(items[5]!, "pointerdown", at(5));
    await sleep(340);
    expect(keys()).toEqual([5, 20]);
    const [x, y] = at(5);
    send(items[6]!, "pointerdown", [x + 60, y], { id: 2 });
    expect(keys()).toEqual([20]);
    send(window, "pointermove", [x + 70, y], { id: 2 });
    expect(state.columns).toBe(4);
    send(window, "pointermove", [x + 80, y], { id: 2 });
    expect(state.columns).toBe(3);
    send(window, "pointermove", [x + 200, y], { id: 2 });
    expect(state.columns).toBe(3);
    send(window, "pointermove", [x + 60, y], { id: 2 });
    expect(state.columns).toBe(4);
    send(window, "pointerup", [x + 60, y], { id: 2 });
    send(window, "pointermove", at(11));
    send(window, "pointerup", at(11));
    expect(keys()).toEqual([20]);
  });

  it("moves the items to their new places and keeps the pinched one where it is", async () => {
    const { grid, items, scroller, state } = mount();
    scroller.scrollTop = 500;
    const box = scroller.getBoundingClientRect();
    const point: [number, number] = [box.left + 100, box.top + 200];
    const anchor = items.find((item) => {
      const place = item.getBoundingClientRect();
      return point[0] >= place.left && point[0] <= place.right && point[1] >= place.top && point[1] <= place.bottom;
    })!;
    const before = anchor.getBoundingClientRect();
    grid.dispatchEvent(new WheelEvent("wheel", { deltaY: 30, ctrlKey: true, clientX: point[0], clientY: point[1], bubbles: true, cancelable: true }));
    expect(state.columns).toBe(5);
    await Promise.resolve();
    const flight = anchor.getAnimations()[0]!;
    flight.pause();
    flight.currentTime = 0;
    const first = anchor.getBoundingClientRect();
    expect(first.left).toBeCloseTo(before.left, 0);
    expect(first.top).toBeCloseTo(before.top, 0);
    expect(first.width).toBeCloseTo(before.width, 0);
    flight.finish();
    const after = anchor.getBoundingClientRect();
    expect(after.width).toBeLessThan(before.width);
    expect(after.top + after.height / 2).toBeCloseTo(before.top + before.height / 2, 0);
  });

  it("keeps its columns when the app does", () => {
    const { grid, items, state } = mount({ isFixed: true });
    items[0]!.focus();
    key("+");
    expect(state.columns).toBe(4);
    expect(grid.style.getPropertyValue("--select-grid-columns")).toBe("4");
  });

  it("works with keys: one stop, arrows, a range with Shift, everything, nothing, size", () => {
    const { items, keys, state } = mount({ count: 10, selected: ["9"] });
    items[1]!.focus();
    expect(items.filter((item) => item.tabIndex === 0)).toEqual([items[1]]);
    key("ArrowDown");
    expect(document.activeElement).toBe(items[5]);
    expect(keys()).toEqual([9]);
    key("ArrowRight", { shiftKey: true });
    expect(keys()).toEqual([5, 6, 9]);
    key("ArrowUp", { shiftKey: true });
    expect(keys()).toEqual([2, 3, 4, 5, 9]);
    key("ArrowDown", { shiftKey: true });
    expect(keys()).toEqual([5, 6, 9]);
    key("End");
    expect(document.activeElement).toBe(items[9]);
    items[7]!.focus();
    // Nothing below in the last row: its last item.
    key("ArrowDown");
    expect(document.activeElement).toBe(items[9]);
    key("a", { ctrlKey: true });
    expect(keys()).toHaveLength(10);
    key("Escape");
    expect(keys()).toEqual([]);
    key("+");
    expect(state.columns).toBe(3);
    key("+");
    expect(state.columns).toBe(3);
    key("-");
    expect(state.columns).toBe(4);
  });

  it("stays reachable with the Tab key when the focused item is deleted", async () => {
    const { grid, items } = mount({ count: 6 });
    items[2]!.focus();
    items[2]!.remove();
    grid.append(items[5]!.cloneNode(true));
    await Promise.resolve();
    expect([...grid.querySelectorAll<HTMLElement>("[data-select-item]")].filter((item) => item.tabIndex === 0)).toEqual([items[0]]);
  });

  it("mirrors the arrows in right-to-left, and does nothing when disabled", async () => {
    const { items } = mount({ dir: "rtl" });
    items[1]!.focus();
    key("ArrowLeft");
    expect(document.activeElement).toBe(items[2]);
    detach.splice(0).forEach((stop) => stop());
    host!.remove();
    const off = mount({ options: { isDisabled: true } });
    send(off.items[1]!, "pointerdown", off.at(1));
    await sleep(340);
    off.items[1]!.click();
    expect(off.state.changes).toBe(0);
  });
});
