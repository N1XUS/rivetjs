// `@rivetjs/cdk/tour` in Chromium, interrupted: sent on while it is on its way, closed halfway, a target that goes away, and what a
// scroll may cost.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachTour, type TourController, type TourMove } from "../tour/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
let host: HTMLElement | undefined;
let tour: TourController | undefined;
afterEach(() => {
  tour?.destroy();
  host?.remove();
  vi.restoreAllMocks();
  scrollTo({ top: 0, behavior: "instant" });
});

function mount() {
  host = document.createElement("div");
  host.innerHTML = `<style>[data-tour]{position:fixed;inset:0;overflow:clip;visibility:hidden}[data-tour][data-open]{visibility:visible}
[data-tour-light],[data-tour-note]{position:absolute;top:0;left:0}[data-tour-note]{width:240px;height:110px}
.at{position:absolute;width:60px;height:40px}</style><button id="opener">Open</button>
<button class="at" id="a" style="top:60px;left:20px">A</button><button class="at" id="b" style="top:1800px;left:200px">B</button>
<button class="at" id="c" style="top:60px;left:300px">C</button><div style="height:3000px"></div>
<div data-tour><div data-tour-light></div><div data-tour-note tabindex="-1"><div data-tour-text>Text</div><button data-tour-focus>Next</button></div></div>`;
  document.body.append(host);
  const moves: TourMove[] = [];
  const layer = host.querySelector<HTMLElement>("[data-tour]")!;
  tour = attachTour(layer, { onMove: (move) => moves.push(move) });
  const find = (id: string) => host!.querySelector<HTMLElement>(`#${id}`)!;
  return { layer, moves, find, light: layer.querySelector<HTMLElement>("[data-tour-light]")!, note: layer.querySelector<HTMLElement>("[data-tour-note]")! };
}
const middleOf = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};
const wayBetween = (one: Element, other: Element) => {
  const [a, b] = [middleOf(one), middleOf(other)];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
const press = (key: string) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  document.activeElement!.dispatchEvent(event);
  return event;
};

describe("tour, interrupted", () => {
  it("sent back while the page still scrolls: the light rests on the last target", async () => {
    const { find, light, note } = mount();
    tour!.go(find("a"));
    await sleep(900);
    tour!.go(find("b"));
    await sleep(120);
    expect(scrollY).toBeGreaterThan(0);
    tour!.go(find("a"));
    await sleep(2200);
    expect(wayBetween(light, find("a"))).toBeLessThan(2);
    const { top, bottom } = find("a").getBoundingClientRect();
    expect([top >= 0, bottom <= innerHeight]).toEqual([true, true]);
    // And it holds on to it again when a person scrolls.
    scrollBy({ top: 12, behavior: "instant" });
    await sleep(80);
    expect(wayBetween(light, find("a"))).toBeLessThan(2);
    expect(note.contains(document.activeElement)).toBe(true);
  });

  it("sent on while it is on its way: light and note go on from where they are seen", async () => {
    const { find, light, note } = mount();
    tour!.go(find("a"));
    await sleep(900);
    tour!.go(find("c"));
    await sleep(130);
    const [lightAt, noteAt] = [middleOf(light).x, middleOf(note).x];
    expect(lightAt).toBeGreaterThan(60);
    expect(lightAt).toBeLessThan(320);
    tour!.go(find("a"));
    await frame();
    // Turned round: at most the way of a frame or two, no jump to either end.
    expect(Math.abs(middleOf(light).x - lightAt)).toBeLessThan(60);
    expect(Math.abs(middleOf(note).x - noteAt)).toBeLessThan(60);
    await sleep(1000);
    expect(wayBetween(light, find("a"))).toBeLessThan(2);
  });

  it("closed while it is on its way: keys, presses and scrolling do nothing any more, and it opens anew", async () => {
    const { find, layer, light, moves } = mount();
    tour!.go(find("a"));
    await sleep(60);
    tour!.go(find("b"));
    await sleep(60);
    await tour!.close();
    expect(find("a").closest("[inert]")).toBe(null);
    find("opener").focus();
    expect(["ArrowRight", "Escape"].map((key) => press(key).defaultPrevented)).toEqual([false, false]);
    layer.click();
    expect(moves).toEqual([]);
    await sleep(1600);
    const style = light.style.transform;
    scrollTo({ top: 500, behavior: "instant" });
    await sleep(80);
    expect(light.style.transform).toBe(style);
    scrollTo({ top: 0, behavior: "instant" });
    tour!.go(find("a"));
    // From around its target again, not from the last one.
    expect(light.getBoundingClientRect().width).toBeGreaterThan(400);
    expect(wayBetween(light, find("a"))).toBeLessThan(2);
    expect(layer.contains(document.activeElement)).toBe(true);
  });

  it("the target goes away while it is lit: the keys still work and the next step is lit", async () => {
    const { find, light, moves } = mount();
    tour!.go(find("a"));
    await sleep(300);
    find("a").remove();
    scrollTo({ top: 20, behavior: "instant" });
    await sleep(60);
    press("ArrowRight");
    press("Escape");
    expect(moves).toEqual(["next", "close"]);
    tour!.go(find("c"));
    await sleep(1200);
    expect(wayBetween(light, find("c"))).toBeLessThan(2);
  });

  it("only its own keys are taken, and only a press beside the note keeps the focus where it is", () => {
    const { find, layer, note, moves } = mount();
    tour!.go(find("a"));
    const others = ["Tab", "Enter", " ", "ArrowUp", "ArrowDown", "Home", "End", "PageDown"];
    expect(others.filter((key) => press(key).defaultPrevented)).toEqual([]);
    expect(moves).toEqual([]);
    const down = (on: HTMLElement) => !on.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    expect([down(layer), down(note)]).toEqual([true, false]);
  });

  it("a scroll of the person measures the target once, and one that moved nothing writes nothing", async () => {
    const { find, light } = mount();
    tour!.go(find("a"));
    await sleep(900);
    const target = find("a");
    const measure = vi.spyOn(target, "getBoundingClientRect");
    const before = light.style.transform;
    dispatchEvent(new Event("scroll"));
    expect([measure.mock.calls.length, light.style.transform === before]).toEqual([1, true]);
    scrollTo({ top: 10, behavior: "instant" });
    await frame();
    await frame();
    expect(measure).toHaveBeenCalledTimes(2);
    expect(light.style.transform).not.toBe(before);
  });
});
