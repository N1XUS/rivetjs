// `reshaper` of `@rivetjs/cdk/gestures` in Chromium: from where it was to where the layout wants it, turned round on the way.
import { afterEach, describe, expect, it } from "vitest";
import { reshaper } from "../gestures/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
afterEach(() => host?.remove());

function mount(dir = "ltr") {
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<style>
    .g{position:relative;width:300px;height:200px}
    .s{position:absolute;inset-inline-start:10px;top:20px;width:100px;height:50px;border-radius:10px;overflow:hidden}
    .s>b{position:absolute;inset-inline-start:5px;top:5px;font:16px/20px sans-serif;width:20px;height:20px}
    .g.open .s{inset:0;width:auto;height:auto;border-radius:20px}
    .g.open .s>b{inset-inline-start:50px;top:50px;height:40px;width:40px}
  </style><div class="g"><div class="s"><b></b></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>(".g")!;
  const surface = host.querySelector<HTMLElement>(".s")!;
  const word = host.querySelector<HTMLElement>("b")!;
  const shape = reshaper(root, () => ({ surfaces: [surface], scales: [word] }));
  const place = (element: Element) => {
    const box = element.getBoundingClientRect();
    const origin = root.getBoundingClientRect();
    return [box.left - origin.left, box.top - origin.top, box.width].map(Math.round);
  };
  /** What is cut away on each side, from the browser. */
  const cut = () => (getComputedStyle(surface).clipPath.match(/-?[\d.]+px/g) ?? []).slice(0, 4).map(parseFloat);
  return { root, surface, word, shape, place, cut };
}

describe("reshaper", () => {
  it("starts where it was, ends at home and leaves nothing behind", async () => {
    const { root, surface, word, shape, place, cut } = mount();
    let rests = 0;
    shape.run(() => root.classList.add("open"), { onRest: () => rests++ });
    expect(shape.isMoving).toBe(true);
    const [top, right, bottom, left] = cut();
    expect(top).toBeCloseTo(20, 0);
    expect(right).toBeCloseTo(190, 0);
    expect(bottom).toBeCloseTo(130, 0);
    expect(left).toBeCloseTo(10, 0);
    expect(place(word)).toEqual([15, 25, 20]);
    await sleep(900);
    expect(rests).toBe(1);
    expect(shape.isMoving).toBe(false);
    expect(surface.getAttribute("style") ?? "").toBe("");
    expect(word.getAttribute("style") ?? "").toBe("");
    expect(place(word)).toEqual([50, 50, 40]);
  });

  it("a smaller box says how far it has to reach over itself", () => {
    const { root, surface, shape, cut } = mount();
    root.classList.add("open");
    shape.run(() => root.classList.remove("open"));
    expect(cut()[0]).toBeCloseTo(-20, 0);
    expect(surface.style.getPropertyValue("--reshape-right")).toBe("190px");
    expect(surface.style.getPropertyValue("--reshape-top")).toBe("20px");
    shape.stop();
    expect(surface.getAttribute("style") ?? "").toBe("");
  });

  it("turned round on the way, it goes on from what is seen", async () => {
    const { root, word, shape, place } = mount();
    shape.run(() => root.classList.add("open"));
    await sleep(120);
    const before = place(word);
    expect(before[0]).toBeGreaterThan(16);
    expect(before[0]).toBeLessThan(50);
    shape.run(() => root.classList.remove("open"));
    const after = place(word);
    // At most two pictures further.
    for (let i = 0; i < 3; i++) expect(Math.abs(after[i]! - before[i]!)).toBeLessThanOrEqual(6);
    await sleep(900);
    expect(place(word)).toEqual([15, 25, 20]);
  });

  it("the cut and the parts are played together, also in Safari", () => {
    const { root, shape } = mount();
    shape.run(() => root.classList.add("open"));
    const played = root.getAnimations({ subtree: true });
    expect(played.length).toBeGreaterThan(1);
    // A `linear()` with points keeps WebKit from playing transforms ahead of the clip-path.
    for (const { effect } of played) expect(effect!.getTiming().easing).toMatch(/^linear\(.+,/);
    shape.stop();
  });

  it("what stands on the floor goes with the lower edge", () => {
    const { root, surface, word } = mount();
    const shape = reshaper(root, () => ({ surfaces: [surface], feet: [word] }));
    const gap = () => root.getBoundingClientRect().bottom - word.getBoundingClientRect().bottom;
    word.style.cssText = "top:auto;bottom:0;height:20px";
    expect(gap()).toBeCloseTo(130, 0);
    shape.run(() => root.classList.add("open"));
    expect(gap()).toBeCloseTo(130, 0);
    shape.stop();
    expect(gap()).toBeCloseTo(0, 0);
  });

  it("right to left is the same, mirrored", () => {
    const { root, word, shape, place, cut } = mount("rtl");
    shape.run(() => root.classList.add("open"));
    expect(place(word)).toEqual([300 - 15 - 20, 25, 20]);
    expect(cut()[1]).toBeCloseTo(10, 0);
  });

  it("a part that comes with the change is simply there", () => {
    const { root, surface, word, shape } = mount();
    word.style.display = "none";
    shape.run(() => {
      root.classList.add("open");
      word.style.display = "";
    });
    expect(word.style.transform).toBe("");
    expect(surface.style.clipPath).not.toBe("");
    shape.stop();
  });
});
