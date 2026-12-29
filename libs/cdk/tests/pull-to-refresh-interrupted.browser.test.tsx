// `@rivetjs/cdk/pull-to-refresh` in Chromium, interrupted: gone while it loads or while a finger pulls, a second finger, off in the
// middle, rows that come while it loads, and what a move of the finger may cost.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachPullToRefresh, type PullToRefreshOptions } from "../pull-to-refresh/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
  vi.restoreAllMocks();
});

function mount(options: PullToRefreshOptions = {}) {
  host = document.createElement("div");
  host.innerHTML = `<div data-pull-to-refresh style="position:relative;height:300px;overflow-y:auto"><div data-pull-indicator style="position:absolute;height:28px"></div>
<div data-pull-content><ul style="margin:0;padding:0;list-style:none">${Array.from({ length: 20 }, (_, i) => `<li style="height:50px">${i}</li>`).join("")}</ul></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-pull-to-refresh]")!;
  const log: string[] = [];
  const settings: PullToRefreshOptions = {
    onArmedChange: (isArmed) => log.push(isArmed ? "armed" : "not armed"),
    onRefreshingChange: (isRefreshing) => log.push(isRefreshing ? "loads" : "loaded"),
    ...options,
  };
  const pull = attachPullToRefresh(root, settings);
  detach = () => pull.destroy();
  const content = root.querySelector<HTMLElement>("[data-pull-content]")!;
  return { root, pull, settings, log, content, row: content.querySelector("li")!, indicator: root.querySelector<HTMLElement>("[data-pull-indicator]")! };
}
const send = (target: EventTarget, type: string, y: number, init: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: 100,
      clientY: y,
      pointerId: 1,
      isPrimary: true,
      buttons: 1,
      pointerType: "touch",
      ...init,
    }),
  );
const pullTo = (row: Element, distance: number) => {
  send(row, "pointerdown", 100);
  for (let i = 1; i <= 8; i++) send(window, "pointermove", 100 + (distance * i) / 8);
};
const yOf = (element: Element) => Math.round(new DOMMatrix(getComputedStyle(element).transform).f);

describe("pull to refresh, interrupted", () => {
  it("gone while it loads: the late answer does nothing", async () => {
    let answer = () => {};
    const { root, pull, log, content, indicator, row } = mount({ onRefresh: () => new Promise<void>((resolve) => (answer = resolve)) });
    pullTo(row, 160);
    send(window, "pointerup", 260);
    expect(log).toEqual(["armed", "loads", "not armed"]);
    pull.destroy();
    answer();
    await sleep(60);
    expect(log.length).toBe(3);
    expect([content.style.transform, indicator.style.transform, indicator.style.opacity]).toEqual(["", "", ""]);
    expect(root.hasAttribute("data-pulling")).toBe(false);
    pull.refresh();
    expect(log.length).toBe(3);
  });

  it("gone under the finger: the rest of the pull does nothing", async () => {
    let calls = 0;
    const { root, pull, log, content, row } = mount({ onRefresh: () => void calls++ });
    pullTo(row, 160);
    pull.destroy();
    send(window, "pointermove", 280);
    send(window, "pointerup", 280);
    await sleep(60);
    expect([calls, content.style.transform, root.hasAttribute("data-armed"), root.hasAttribute("data-pulling")]).toEqual([0, "", false, false]);
    expect(log).toEqual(["armed", "not armed"]);
  });

  it("off while it is pulled past the mark: letting go takes the list back and loads nothing", async () => {
    let calls = 0;
    const { root, settings, log, content, row } = mount({ onRefresh: () => void calls++ });
    pullTo(row, 160);
    settings.isDisabled = true;
    send(window, "pointerup", 260);
    await sleep(900);
    expect([calls, yOf(content), root.hasAttribute("data-pulling"), root.hasAttribute("data-armed")]).toEqual([0, 0, false, false]);
    expect(log).toEqual(["armed", "not armed"]);
  });

  it("a second finger beside the one that pulls moves nothing", () => {
    const { content, row } = mount();
    pullTo(row, 100);
    const before = yOf(content);
    expect(before).toBeGreaterThan(20);
    const second = { pointerId: 2, isPrimary: false };
    send(row, "pointerdown", 100, second);
    send(window, "pointermove", 300, second);
    send(window, "pointerup", 300, second);
    expect(yOf(content)).toBe(before);
    send(window, "pointercancel", 200);
  });

  it("rows that come while it loads stay under the eye, also when they come twice", async () => {
    let answer = () => {};
    const { pull, content, row } = mount({ onRefresh: () => new Promise<void>((resolve) => (answer = resolve)) });
    pull.refresh();
    await sleep(700);
    const place = () => row.getBoundingClientRect().top;
    for (let i = 0; i < 2; i++) {
      const before = place();
      row.parentElement!.insertAdjacentHTML("afterbegin", `<li style="height:50px">new ${i}</li>`);
      await Promise.resolve();
      expect(Math.abs(place() - before)).toBeLessThan(4);
      await sleep(700);
      expect(yOf(content)).toBe(60);
    }
    answer();
    await sleep(900);
    expect(content.style.transform).toBe("");
  });

  it("a move of the finger measures nothing", () => {
    const { log, row } = mount();
    pullTo(row, 40);
    const reads = [
      vi.spyOn(Element.prototype, "getBoundingClientRect"),
      vi.spyOn(Element.prototype, "querySelector"),
      vi.spyOn(Element.prototype, "querySelectorAll"),
      vi.spyOn(window, "getComputedStyle"),
    ];
    for (let i = 0; i < 30; i++) send(window, "pointermove", 140 + i * 5);
    expect(reads.map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0, 0]);
    expect(log).toEqual(["armed"]);
    send(window, "pointercancel", 290);
  });
});
