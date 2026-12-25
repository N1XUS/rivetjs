// `@rivetjs/cdk/collapsible-header` in Chromium: progress, resting open or folded, a finger that is still down, the clock for
// browsers without a scroll timeline, the stretch, and the focus in a folded part.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachCollapsibleHeader, type CollapsibleHeaderOptions } from "../collapsible-header/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  detach = undefined;
  host?.remove();
  vi.restoreAllMocks();
  scrollTo(0, 0);
});

function mount(options: CollapsibleHeaderOptions = {}, isPage = false) {
  host = document.createElement("div");
  if (!isPage) host.style.cssText = "height:300px;overflow-y:auto";
  host.innerHTML = `<header data-collapsible-header style="position:sticky;top:0;height:0;margin-bottom:176px;--collapsible-header-length:120px">
    <div data-header-cover style="position:absolute;inset:0 0 auto;height:176px"></div><h1 data-header-title>Title</h1><p data-header-fold><input></p></header>
    <div style="height:2000px"></div>`;
  document.body.append(host);
  const header = host.querySelector<HTMLElement>("header")!;
  const seen: number[] = [];
  const self = attachCollapsibleHeader(header, { onProgress: (progress) => seen.push(progress), ...options });
  detach = () => self.destroy();
  return { header, self, seen, scroller: isPage ? (document.scrollingElement as HTMLElement) : host };
}

describe("progress", () => {
  it("runs from 0 to 1 over the length and marks the folded header", async () => {
    const { header, scroller, seen, self } = mount({ isSettling: false });
    expect(seen).toEqual([0]);
    scroller.scrollTop = 60;
    await sleep(50);
    expect(self.progress).toBe(0.5);
    expect(header.hasAttribute("data-folded")).toBe(false);
    scroller.scrollTop = 900;
    await sleep(50);
    expect(seen).toEqual([0, 0.5, 1]);
    expect(header.hasAttribute("data-folded")).toBe(true);
    await sleep(300);
    expect(scroller.scrollTop).toBe(900);
    expect(header.style.getPropertyValue("--collapsible-header-progress")).toBe("");
  });

  it("is the clock where there is no scroll timeline", async () => {
    vi.spyOn(CSS, "supports").mockReturnValue(false);
    const { header, scroller } = mount({ isSettling: false });
    scroller.scrollTop = 30;
    await sleep(50);
    expect(header.style.getPropertyValue("--collapsible-header-progress")).toBe("0.25");
  });

  it("follows the page", async () => {
    const { self, scroller } = mount({ isSettling: false }, true);
    scroller.scrollTop = 60;
    await sleep(50);
    expect(self.progress).toBe(0.5);
  });
});

describe("rest", () => {
  const touch = (scroller: HTMLElement, type: string) => scroller.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: [] }));

  it("goes to the nearer end after a finger", async () => {
    const { scroller } = mount();
    for (const [from, to] of [
      [40, 0],
      [80, 120],
    ] as const) {
      touch(scroller, "touchstart");
      scroller.scrollTop = from;
      touch(scroller, "touchend");
      await sleep(900);
      expect(scroller.scrollTop).toBe(to);
    }
  });

  it("goes on the way a wheel or a key went, also when that was a short way", async () => {
    const { scroller } = mount();
    scroller.dispatchEvent(new WheelEvent("wheel"));
    scroller.scrollTop = 40;
    await sleep(900);
    expect(scroller.scrollTop).toBe(120);
    scroller.scrollTop = 80;
    await sleep(900);
    expect(scroller.scrollTop).toBe(0);
  });

  it("waits for the finger", async () => {
    const { scroller } = mount();
    touch(scroller, "touchstart");
    scroller.scrollTop = 40;
    await sleep(400);
    expect(scroller.scrollTop).toBe(40);
    touch(scroller, "touchend");
    await sleep(900);
    expect(scroller.scrollTop).toBe(0);
  });
});

it("stretches while the list is pulled past its top", async () => {
  const { header, scroller } = mount({ isSettling: false });
  const cover = header.querySelector<HTMLElement>("[data-header-cover]")!;
  let top = -88;
  Object.defineProperty(scroller, "scrollTop", { configurable: true, get: () => top });
  scroller.dispatchEvent(new Event("scroll"));
  expect(cover.style.scale).toBe("1.5");
  top = 0;
  scroller.dispatchEvent(new Event("scroll"));
  expect(cover.style.scale).toBe("");
});

it("opens for the focus in a part that is folded away", async () => {
  const { header, scroller, self } = mount({ isSettling: false });
  scroller.scrollTop = 500;
  await sleep(50);
  header.querySelector("input")!.focus({ preventScroll: true });
  expect(scroller.scrollTop).toBe(0);
  await sleep(50);
  expect(self.progress).toBe(0);
  scroller.scrollTop = 500;
  await sleep(50);
  header.querySelector("input")!.dispatchEvent(new Event("input", { bubbles: true }));
  expect(scroller.scrollTop).toBe(0);
});
