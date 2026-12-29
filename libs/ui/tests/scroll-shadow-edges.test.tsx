// DOM suite: which edges fade. happy-dom has no layout, so sizes and positions are set by hand; frames are run by hand too.
import { expect, test, vi } from "vitest";
import { installDom } from "./install-dom.ts";

installDom();
const frames = new Map<number, () => void>();
let serial = 0;
vi.stubGlobal("requestAnimationFrame", (callback: () => void) => (frames.set(++serial, callback), serial));
vi.stubGlobal("cancelAnimationFrame", (id: number) => void frames.delete(id));
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ScrollShadow } = await import("../src/components/scroll-shadow/index.ts");
type Visibility = import("../src/components/scroll-shadow/index.ts").ScrollShadowVisibility;

const settle = async () => {
  for (let i = 0; i < 3; i++) await new Promise((done) => setTimeout(done, 0));
};
const paint = () => {
  const due = [...frames.values()];
  frames.clear();
  for (const callback of due) callback();
  return due.length;
};
const set = (element: Element, sizes: Record<string, number>) => {
  for (const [name, value] of Object.entries(sizes)) Object.defineProperty(element, name, { configurable: true, value });
};
const scroll = (element: Element, position: Record<string, number>) => {
  set(element, position);
  element.dispatchEvent(new window.Event("scroll") as unknown as Event);
};
const fades = (element: HTMLElement) => Object.fromEntries(Object.entries(element.dataset).filter(([name]) => name.endsWith("Scroll")));

test("sideways, also from right to left, where the position counts down from 0", async () => {
  const calls: Visibility[] = [];
  const r = render(() => (
    <ScrollShadow orientation="horizontal" offset={10} onVisibilityChange={(edges: Visibility) => calls.push(edges)}>
      x
    </ScrollShadow>
  ));
  const box = r.container.querySelector<HTMLElement>("[data-slot=scroll-shadow]")!;
  set(box, { clientWidth: 100, scrollWidth: 300, scrollLeft: 0 });
  await settle();
  paint();
  expect(fades(box)).toEqual({ leftScroll: "false", rightScroll: "true" });
  scroll(box, { scrollLeft: -10 });
  expect(paint()).toBe(0);
  scroll(box, { scrollLeft: -50 });
  paint();
  expect(fades(box)).toEqual({ leftRightScroll: "true" });
  scroll(box, { scrollLeft: -200 });
  paint();
  expect(fades(box)).toEqual({ leftScroll: "true", rightScroll: "false" });
  set(box, { scrollWidth: 100 });
  scroll(box, { scrollLeft: 0 });
  paint();
  expect(calls).toEqual(["right", "both", "left", "none"]);
  r.unmount();
});

test("two changes before a frame are written once, with the last result; nothing is written after the end", async () => {
  const calls: Visibility[] = [];
  const isEnabled = signal(true);
  const r = render(() => (
    <ScrollShadow isEnabled={isEnabled()} onVisibilityChange={(edges: Visibility) => calls.push(edges)}>
      x
    </ScrollShadow>
  ));
  const box = r.container.querySelector<HTMLElement>("[data-slot=scroll-shadow]")!;
  set(box, { clientHeight: 100, scrollHeight: 300, scrollTop: 0 });
  await settle();
  paint();
  scroll(box, { scrollTop: 50 });
  scroll(box, { scrollTop: 200 });
  expect(paint()).toBe(1);
  expect(calls).toEqual(["bottom", "top"]);
  scroll(box, { scrollTop: 50 });
  isEnabled.set(false);
  await settle();
  expect(paint()).toBe(0);
  expect(calls).toEqual(["bottom", "top"]);
  expect(fades(box)).toEqual({});
  r.unmount();
});

test("edges that the app sets: one, both, none, in both directions", async () => {
  const visibility = signal<Visibility>("bottom");
  const orientation = signal<"vertical" | "horizontal">("vertical");
  const r = render(() => (
    <ScrollShadow visibility={visibility()} orientation={orientation()}>
      x
    </ScrollShadow>
  ));
  const box = r.container.querySelector<HTMLElement>("[data-slot=scroll-shadow]")!;
  for (const [edges, axis, expected] of [
    ["bottom", "vertical", { bottomScroll: "true" }],
    ["both", "vertical", { topBottomScroll: "true" }],
    ["both", "horizontal", { leftRightScroll: "true" }],
    ["right", "horizontal", { rightScroll: "true" }],
    ["none", "horizontal", {}],
  ] as const) {
    visibility.set(edges);
    orientation.set(axis);
    await settle();
    expect(fades(box)).toEqual(expected);
  }
  r.unmount();
});
