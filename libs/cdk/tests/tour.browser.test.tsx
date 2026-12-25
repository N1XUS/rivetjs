// `@rivetjs/cdk/tour` in Chromium: where light and note go, scrolling to a target, following it, keys, focus, inert page.
import { afterEach, describe, expect, it } from "vitest";
import { attachTour, canLight, lightOver, noteBeside, type TourController, type TourMove } from "../tour/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let tour: TourController | undefined;
afterEach(() => {
  tour?.destroy();
  host?.remove();
  scrollTo(0, 0);
});

const CSS = `[data-tour]{position:fixed;inset:0;overflow:clip;visibility:hidden}[data-tour][data-open]{visibility:visible}
[data-tour-light]{position:absolute;top:0;left:0;background:radial-gradient(circle,transparent 8px,rgb(0 0 0/.6) 13.5px)}
[data-tour-note]{position:absolute;top:0;left:0;width:240px;height:110px;background:white}
.at{position:absolute;width:60px;height:40px}`;
function mount() {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><button id="opener">Open</button><button class="at" id="a" style="top:60px;left:20px">A</button>
<button class="at" id="b" style="top:1800px;left:200px">B</button><i id="none" style="display:none"></i><div style="height:3000px"></div>
<div data-tour><div data-tour-light></div><div data-tour-note tabindex="-1"><div data-tour-text>Text</div><button data-tour-focus>Next</button></div></div>`;
  document.body.append(host);
  const moves: TourMove[] = [];
  const layer = host.querySelector<HTMLElement>("[data-tour]")!;
  tour = attachTour(layer, { onMove: (move) => moves.push(move) });
  const find = (id: string) => host!.querySelector<HTMLElement>(`#${id}`)!;
  return { layer, moves, find, light: layer.querySelector<HTMLElement>("[data-tour-light]")!, note: layer.querySelector<HTMLElement>("[data-tour-note]")! };
}
/** The middle of the hole. */
const holeOf = (light: HTMLElement) => {
  const box = light.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
const middleOf = (element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
const isNear = (a: { x: number; y: number }, b: { x: number; y: number }, within = 1.5) => Math.hypot(a.x - b.x, a.y - b.y) < within;

describe("places", () => {
  const view = { width: 400, height: 800 };
  const note = { width: 272, height: 120 };
  const box = (left: number, top: number, width: number, height: number) => new DOMRect(left, top, width, height);
  it("the note is under the target, over it at the bottom, and always in the window", () => {
    const under = noteBeside(box(20, 60, 40, 40), note, view);
    expect(under.y).toBeGreaterThan(100);
    expect(under.x).toBeGreaterThanOrEqual(12);
    const over = noteBeside(box(340, 740, 40, 40), note, view);
    expect(over.y + note.height).toBeLessThan(740);
    expect(over.x + note.width).toBeLessThanOrEqual(388);
    const inside = noteBeside(box(0, 0, 400, 800), note, view);
    expect(inside.y).toBeGreaterThanOrEqual(0);
    expect(inside.y + note.height).toBeLessThanOrEqual(800);
  });
  it("the light has the target in it", () => {
    const light = lightOver(box(100, 100, 80, 40));
    expect([light.x, light.y]).toEqual([140, 120]);
    expect(light.rx).toBeGreaterThan(40);
    expect(light.ry).toBeGreaterThan(20);
    // Smaller than this and the dark picture would not cover the window any more.
    expect(lightOver(box(100, 100, 1, 1))).toMatchObject({ rx: 24, ry: 24 });
  });
});

describe("tour", () => {
  it("lights the target up, takes the focus, and gives the page back", async () => {
    const { find, light, note, layer } = mount();
    find("opener").focus();
    tour!.go(find("a"));
    expect(isNear(holeOf(light), middleOf(find("a")))).toBe(true);
    // The dark covers the whole window from the first frame.
    const dark = light.getBoundingClientRect();
    expect(dark.left).toBeLessThanOrEqual(0);
    expect(dark.right).toBeGreaterThanOrEqual(innerWidth);
    expect(dark.bottom).toBeGreaterThanOrEqual(innerHeight);
    expect(layer.contains(document.activeElement)).toBe(true);
    expect(find("a").closest("[inert]") !== null || find("a").inert).toBe(true);
    expect(note.getBoundingClientRect().top).toBeGreaterThan(find("a").getBoundingClientRect().bottom);
    const closed = tour!.close();
    // The page can be used at once, so whoever opened it can have the focus back.
    find("opener").focus();
    expect(document.activeElement).toBe(find("opener"));
    await closed;
    expect(layer.hasAttribute("data-open")).toBe(false);
  });

  it("scrolls to what is out of sight, and the light is there when the page is", async () => {
    const { find, light, note } = mount();
    tour!.go(find("a"));
    await sleep(100);
    tour!.go(find("b"));
    await sleep(60);
    // On its way, not there already.
    expect(isNear(holeOf(light), middleOf(find("a")), 400) || isNear(holeOf(light), middleOf(find("b")), 2000)).toBe(true);
    await sleep(1500);
    expect(scrollY).toBeGreaterThan(900);
    expect(isNear(holeOf(light), middleOf(find("b")), 2)).toBe(true);
    const box = note.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(innerHeight);
  });

  it("follows the target when the page moves", async () => {
    const { find, light } = mount();
    tour!.go(find("a"));
    await sleep(300);
    scrollTo(0, 30);
    await sleep(80);
    expect(isNear(holeOf(light), middleOf(find("a")))).toBe(true);
    find("a").style.left = "160px";
    dispatchEvent(new Event("resize"));
    await sleep(80);
    expect(isNear(holeOf(light), middleOf(find("a")))).toBe(true);
  });

  it("the note takes its new height on the way, also when it is turned round", async () => {
    const { find, note } = mount();
    const text = note.querySelector<HTMLElement>("[data-tour-text]")!;
    note.style.height = "auto";
    text.style.height = "80px";
    tour!.go(find("a"));
    await sleep(700);
    const tall = note.offsetHeight;
    // A shorter text: the words change first, then the light goes on.
    text.style.height = "40px";
    tour!.go(find("a"));
    expect(note.offsetHeight).toBeGreaterThan(tall - 4);
    await sleep(120);
    const half = note.offsetHeight;
    expect(half).toBeLessThan(tall - 4);
    expect(half).toBeGreaterThan(tall - 36);
    text.style.height = "80px";
    tour!.go(find("a"));
    expect(Math.abs(note.offsetHeight - half)).toBeLessThan(5);
    await sleep(900);
    expect(note.offsetHeight).toBe(tall);
    expect(note.getAnimations()).toHaveLength(0);
  });

  it("arrow keys, Escape and a press beside the note say where to", async () => {
    const { find, layer, note, moves } = mount();
    tour!.go(find("a"));
    const key = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    key("ArrowRight");
    key("ArrowLeft");
    layer.click();
    note.click();
    host!.dir = "rtl";
    key("ArrowLeft");
    key("Escape");
    expect(moves).toEqual(["next", "back", "next", "next", "close"]);
  });

  it("what is hidden cannot be lit", () => {
    const { find } = mount();
    expect([canLight(find("a")), canLight(find("none")), canLight(null), canLight(document.createElement("i"))]).toEqual([true, false, false, false]);
  });
});
