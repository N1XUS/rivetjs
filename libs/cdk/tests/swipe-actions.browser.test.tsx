// `@rivetjs/cdk/swipe-actions` in Chromium: open / close by distance and speed, shared widths, long swipe with slack, one open
// row, small phones, RTL, dismissing (gap, removal, refusal, focus), taps and keys.
import { afterEach, describe, expect, it } from "vitest";
import { attachSwipeActions, type SwipeActionsOptions } from "../swipe-actions/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CSS = `ul{margin:0;padding:0;list-style:none}
[data-swipe-actions]{position:relative;height:60px;overflow:clip;touch-action:pan-y}
[data-swipe-action],[data-swipe-content]{position:absolute;inset:0;border:0;padding:0}
[data-swipe-side=start] [data-swipe-action]{transform:translateX(-100%)}[data-swipe-side=end] [data-swipe-action]{transform:translateX(100%)}
[dir=rtl] [data-swipe-side=start] [data-swipe-action]{transform:translateX(100%)}[dir=rtl] [data-swipe-side=end] [data-swipe-action]{transform:translateX(-100%)}
[data-swipe-action-label]{position:absolute;inset:0 auto 0 0;width:68px}`;
const button = (name: string) => `<button data-swipe-action="${name}"><span data-swipe-action-label>${name}</span></button>`;
let host: HTMLElement | undefined;
let detach: (() => void)[] = [];
afterEach(() => {
  detach.forEach((stop) => stop());
  detach = [];
  host?.remove();
});

function mount({ width = 390, rows = 3, dir = "ltr", options = {} }: { width?: number; rows?: number; dir?: string; options?: SwipeActionsOptions } = {}) {
  host = document.createElement("div");
  host.dir = dir;
  host.style.width = `${width}px`;
  host.innerHTML = `<style>${CSS}</style><ul>${Array.from(
    { length: rows },
    (_, i) =>
      `<li id="r${i}"><div data-swipe-actions><div data-swipe-side="start">${button("read")}${button("pin")}</div><div data-swipe-side="end">${button("later")}${button("flag")}${button("archive")}</div><div data-swipe-content><a href="#x">Row ${i}</a></div></div></li>`,
  ).join("")}</ul>`;
  document.body.append(host);
  const ran: string[] = [];
  const all = [...host.querySelectorAll<HTMLElement>("[data-swipe-actions]")].map((row) => {
    const swipe = attachSwipeActions(row, options);
    detach.push(() => swipe.destroy());
    row.addEventListener("click", (event) => {
      const action = (event.target as Element).closest<HTMLElement>("[data-swipe-action]");
      if (action) swipe.act(action, () => ran.push(action.dataset.swipeAction!));
    });
    return { row, swipe, content: row.querySelector<HTMLElement>("[data-swipe-content]")! };
  });
  return { all, ran };
}
let time = 0;
const send = (target: EventTarget, type: string, x: number, y = 30) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += 40) });
  target.dispatchEvent(event);
};
/** Slow: 40 ms per step, and it rests before letting go unless `flick`. */
const swipe = (target: EventTarget, dx: number, { flick = false, release = true } = {}) => {
  const from = 200;
  const start = from + Math.sign(dx) * 7;
  send(target, "pointerdown", from);
  send(window, "pointermove", start);
  for (let i = 1; i <= 5; i++) send(window, "pointermove", start + (dx * i) / 5);
  if (!flick) for (let i = 0; i < 4; i++) send(window, "pointermove", start + dx);
  if (release) send(window, "pointerup", start + dx);
};
const xOf = (element: Element) => Math.round(new DOMMatrix(getComputedStyle(element).transform).e);

describe("swipe actions", () => {
  it("opens past the middle of the buttons, shares the width, and closes again", async () => {
    const { all } = mount();
    const { row, swipe: self, content } = all[0]!;
    swipe(content, -60);
    expect(self.side).toBe(null);
    swipe(content, -120);
    expect(self.side).toBe("end");
    expect(row.dataset.open).toBe("end");
    await sleep(700);
    expect(xOf(content)).toBe(-204);
    const lefts = [...row.querySelectorAll("[data-swipe-side=end] [data-swipe-action]")].map((element) =>
      Math.round(element.getBoundingClientRect().left - row.getBoundingClientRect().left),
    );
    expect(lefts).toEqual([186, 254, 322]);
    swipe(content, 150);
    expect(self.side).toBe(null);
    await sleep(700);
    expect(xOf(content)).toBe(0);
    expect(row.hasAttribute("data-swiping")).toBe(false);
  });

  it("opens with a short flick, and one row at a time", () => {
    const { all } = mount();
    swipe(all[0]!.content, 60, { flick: true });
    expect(all[0]!.swipe.side).toBe("start");
    swipe(all[1]!.content, -120);
    expect(all[0]!.swipe.side).toBe(null);
    expect(all[1]!.swipe.side).toBe("end");
    send(document.body, "pointerdown", 5);
    expect(all[1]!.swipe.side).toBe(null);
  });

  it("runs the edge action on a long swipe, not when the finger returns", () => {
    const { all, ran } = mount();
    const { row, content } = all[0]!;
    swipe(content, -270, { release: false });
    expect(row.hasAttribute("data-armed")).toBe(true);
    send(window, "pointermove", 193 - 235);
    expect(row.hasAttribute("data-armed")).toBe(true);
    send(window, "pointermove", 193 - 200);
    expect(row.hasAttribute("data-armed")).toBe(false);
    send(window, "pointerup", 193 - 200);
    expect(ran).toEqual([]);
    swipe(all[1]!.content, -270);
    expect(ran).toEqual(["archive"]);
    swipe(all[2]!.content, 230);
    expect(ran).toEqual(["archive", "read"]);
  });

  it("keeps the long swipe within reach on a 320 px phone, and can do without it", () => {
    const { all, ran } = mount({ width: 288 });
    swipe(all[0]!.content, -225);
    expect(ran).toEqual(["archive"]);
    detach.forEach((stop) => stop());
    host!.remove();
    const other = mount({ options: { allowsFullSwipe: false } });
    swipe(other.all[0]!.content, -300);
    expect(other.ran).toEqual([]);
    expect(other.all[0]!.swipe.side).toBe("end");
  });

  it("mirrors in right-to-left", async () => {
    const { all } = mount({ dir: "rtl" });
    swipe(all[0]!.content, 120);
    expect(all[0]!.swipe.side).toBe("end");
    await sleep(700);
    expect(xOf(all[0]!.content)).toBe(204);
  });

  it("reports progress", async () => {
    const seen: number[] = [];
    const { all } = mount({ options: { onProgress: (value) => seen.push(value) } });
    swipe(all[0]!.content, -120);
    await sleep(700);
    expect(seen.at(-1)).toBeCloseTo(-1, 2);
    expect(seen.length).toBeGreaterThan(12);
    expect(all[0]!.row.style.getPropertyValue("--swipe-progress")).toBe("-1.000");
  });

  it("closes on a tap without following the link, and on Escape", () => {
    const { all } = mount();
    const { swipe: self, content } = all[0]!;
    self.open("end");
    const link = content.querySelector("a")!;
    send(link, "pointerdown", 20);
    send(window, "pointerup", 20);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(self.side).toBe(null);
    self.open("start");
    self.key(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(self.side).toBe(null);
  });

  it("dismisses: the rows below move up, then the row is removed", async () => {
    const { all } = mount();
    const { row, swipe: self } = all[0]!;
    const next = document.getElementById("r1")!;
    const top = next.getBoundingClientRect().top;
    self.open("end");
    row.querySelector<HTMLElement>("[data-swipe-action=archive]")!.focus();
    let topAtRemoval = 0;
    self.act(
      row.querySelector<HTMLElement>("[data-swipe-action=archive]")!,
      () => {
        topAtRemoval = next.getBoundingClientRect().top;
        document.getElementById("r0")!.remove();
      },
      { isDismissing: true },
    );
    await sleep(700);
    expect(Math.round(top - topAtRemoval)).toBe(60);
    expect(Math.round(top - next.getBoundingClientRect().top)).toBe(60);
    expect(next.getAnimations()).toHaveLength(0);
    expect(document.activeElement).toBe(next.querySelector("a"));
  });

  it("opens actions as wide as `--swipe-actions-size` says, labels in the middle", async () => {
    const { all } = mount({ width: 320 });
    const { row, swipe: self, content } = all[0]!;
    host!.style.setProperty("--swipe-actions-size", "88px");
    for (const label of row.querySelectorAll<HTMLElement>("[data-swipe-action-label]")) label.style.width = "88px";
    self.open("start");
    await sleep(700);
    expect(xOf(content)).toBe(166);
    host!.style.width = "390px";
    self.close();
    await sleep(700);
    self.open("start");
    await sleep(700);
    expect(xOf(content)).toBe(176);
    const [first] = row.querySelectorAll<HTMLElement>("[data-swipe-side=start] [data-swipe-action]");
    expect(xOf(first!.querySelector("[data-swipe-action-label]")!)).toBe(0);
  });

  it("dismisses in a list whose rows stand by a transform of their own, as in a virtual list", async () => {
    const { all } = mount();
    const items = all.map(({ row }) => row.closest("li")!);
    items.forEach((item, i) => (item.style.cssText = `position:absolute;width:100%;transform:translateY(${i * 60}px)`));
    const top = (item: Element) => Math.round(item.getBoundingClientRect().top - items[0]!.getBoundingClientRect().top);
    all[0]!.swipe.act(all[0]!.row.querySelector<HTMLElement>("[data-swipe-action=archive]")!, () => {}, { isDismissing: true });
    await sleep(170);
    expect(top(items[2]!) - top(items[1]!)).toBe(60);
    expect(top(items[1]!)).toBeGreaterThan(5);
    await sleep(300);
    expect([top(items[1]!), top(items[2]!)]).toEqual([0, 60]);
  });

  it("brings a dismissed row back the way it left: the gap opens, the row slides in, the list grows with it", async () => {
    const { all } = mount();
    const list = host!.querySelector("ul")!;
    const item = document.getElementById("r0")!;
    const next = document.getElementById("r1")!;
    const full = list.offsetHeight;
    all[0]!.swipe.act(item.querySelector<HTMLElement>("[data-swipe-action=archive]")!, () => item.remove(), { isDismissing: true });
    await sleep(250);
    // On the way out the list gets shorter with the gap, not at its end.
    expect(list.offsetHeight).toBeLessThan(full - 5);
    expect(list.offsetHeight).toBeGreaterThan(full - 60);
    await sleep(700);
    expect(list.offsetHeight).toBe(full - 60);
    all[0]!.swipe.destroy();
    const top = next.getBoundingClientRect().top;
    // An undo: a new element with the same message.
    const again = item.cloneNode(true) as HTMLElement;
    again.querySelectorAll<HTMLElement>("[style]").forEach((each) => each.removeAttribute("style"));
    list.prepend(again);
    const row = again.querySelector<HTMLElement>("[data-swipe-actions]")!;
    const content = row.querySelector<HTMLElement>("[data-swipe-content]")!;
    detach.push(() => attachSwipeActions(row).destroy());
    attachSwipeActions(row);
    expect(Math.round(next.getBoundingClientRect().top)).toBe(Math.round(top));
    expect(list.offsetHeight).toBe(full - 60);
    expect(xOf(content)).toBeLessThan(-380);
    await sleep(1200);
    expect(xOf(content)).toBe(0);
    expect(Math.round(next.getBoundingClientRect().top - top)).toBe(60);
    expect(list.offsetHeight).toBe(full);
    expect([list, next, again].flatMap((element) => element.getAnimations())).toHaveLength(0);
    expect(row.hasAttribute("data-swiping")).toBe(false);
  });

  it("another new row in the list is simply there", async () => {
    const { all } = mount();
    const item = document.getElementById("r0")!;
    all[0]!.swipe.act(item.querySelector<HTMLElement>("[data-swipe-action=archive]")!, () => item.remove(), { isDismissing: true });
    await sleep(700);
    const other = item.cloneNode(true) as HTMLElement;
    other.querySelector("a")!.textContent = "Another message";
    other.querySelectorAll<HTMLElement>("[style]").forEach((each) => each.removeAttribute("style"));
    host!.querySelector("ul")!.prepend(other);
    const row = other.querySelector<HTMLElement>("[data-swipe-actions]")!;
    detach.push(() => attachSwipeActions(row).destroy());
    attachSwipeActions(row);
    expect(xOf(row.querySelector("[data-swipe-content]")!)).toBe(0);
    expect(document.getElementById("r1")!.getAnimations()).toHaveLength(0);
  });

  it("comes back when the app keeps the row", async () => {
    const { all } = mount();
    const { row, swipe: self, content } = all[0]!;
    self.act(row.querySelector<HTMLElement>("[data-swipe-action=archive]")!, () => {}, { isDismissing: true });
    await sleep(1800);
    expect(xOf(content)).toBe(0);
    expect(document.getElementById("r1")!.getAnimations()).toHaveLength(0);
    swipe(content, -120);
    expect(self.side).toBe("end");
  });

  it("a disabled edge action is not armed, the row opens instead", async () => {
    const { all, ran } = mount();
    const { row, content } = all[0]!;
    row.querySelector<HTMLButtonElement>("[data-swipe-action=archive]")!.disabled = true;
    swipe(content, -300);
    expect(row.hasAttribute("data-armed")).toBe(false);
    await sleep(700);
    expect(ran).toEqual([]);
    expect(row.dataset.open).toBe("end");
    expect(xOf(content)).toBe(-204);
  });

  it("goes back when it is disabled while the finger is down, and lets go of the edge action on a cancel", async () => {
    const options: SwipeActionsOptions = {};
    const { all, ran } = mount({ options });
    const { row, swipe: self, content } = all[0]!;
    self.open("end");
    await sleep(700);
    swipe(content, -150, { release: false });
    expect(row.hasAttribute("data-armed")).toBe(true);
    send(window, "pointercancel", 0);
    expect(row.hasAttribute("data-armed")).toBe(false);
    expect(row.dataset.open).toBe("end");
    await sleep(700);
    swipe(content, -20, { release: false });
    options.isDisabled = true;
    send(window, "pointerup", 173);
    await sleep(700);
    expect(row.hasAttribute("data-open")).toBe(false);
    expect(xOf(content)).toBe(0);
    expect(ran).toEqual([]);
  });

  it("shows an action the keyboard has reached, also when swiping is disabled", async () => {
    const { all } = mount({ options: { isDisabled: true } });
    const { row, swipe: self, content } = all[0]!;
    row.addEventListener("focusin", self.focus);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    row.querySelector<HTMLElement>("[data-swipe-action=later]")!.focus({ focusVisible: true } as FocusOptions);
    await sleep(700);
    expect(row.dataset.open).toBe("end");
    expect(xOf(content)).toBe(-204);
  });
});
