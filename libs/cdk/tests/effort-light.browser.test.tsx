// `@rivetjs/cdk/effort-slider` in Chromium: pulled to and fro over the last level, left in the middle of a motion, ended in the middle.
import { afterEach, describe, expect, it } from "vitest";
import { attachEffortLight } from "../effort-slider/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement;
afterEach(() => host.remove());

const draw = (isInPanel = true) => {
  host = document.createElement("div");
  const star = '<span data-effort-star style="position:absolute;width:9px;height:9px"><svg viewBox="0 0 24 24"><path d="M12 2v20"/></svg></span>';
  host.innerHTML = `<div ${isInPanel ? "data-effort-ground" : ""} style="position:relative;isolation:isolate;width:300px;height:200px"><div id="slider" style="position:relative;height:20px">${star.repeat(5)}<span data-effort-thumb style="position:absolute;left:280px;width:18px;height:18px"><svg viewBox="0 0 24 24"><path d="M2 12h20"/></svg></span><span data-effort-shine></span></div></div>`;
  document.body.append(host);
  const slider = host.querySelector<HTMLElement>("#slider")!;
  const layer = (name: string) => host.querySelector<HTMLElement>(`[data-effort-layer="${name}"]`);
  return { slider, layer, light: attachEffortLight(slider, { colors: ["#1f7bff", "#a92bff"] }) };
};
const count = (layer: HTMLElement | null) => layer?.childElementCount ?? 0;

describe("effort light", () => {
  it("makes one burst when the last level is reached, left and reached again at once", async () => {
    const { slider, layer, light } = draw();
    light.set(true);
    const burst = count(layer("sparks"));
    expect(burst).toBe(18);
    light.set(true);
    light.set(false);
    light.set(true);
    expect(count(layer("sparks"))).toBe(burst);
    expect(slider.hasAttribute("data-effort-back")).toBe(true);
    await sleep(500);
    expect(slider.hasAttribute("data-effort-back")).toBe(false);
    // The dust that was asked to stop is wanted again.
    expect(count(layer("dust"))).toBe(46);
    expect(layer("dust")!.style.opacity).toBe("1");
    light.set(false);
    expect(count(layer("sparks"))).toBeGreaterThanOrEqual(5);
    await sleep(500);
    expect(count(layer("dust"))).toBe(0);
    light.set(true);
    expect(count(layer("dust"))).toBe(46);
    light.destroy();
  });

  /** Moves a finger over the slider. `ago`: milliseconds before now. */
  const move = (slider: HTMLElement, x: number, ago: number, isPrimary = true) => {
    const event = new PointerEvent("pointermove", { clientX: x, isPrimary });
    Object.defineProperty(event, "timeStamp", { value: performance.now() - ago });
    slider.dispatchEvent(event);
  };
  /** Middle of the places all sparks are at after a third of a second. */
  const middleOfSparks = () => {
    const places = [...host.querySelectorAll('[data-effort-layer="sparks"] > *')].map((spark) => {
      const frames = (spark.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes();
      return Number(/translate\((-?[\d.]+)px/.exec(String(frames[20]!.transform))![1]);
    });
    return places.reduce((sum, place) => sum + place, 0) / places.length;
  };

  it("throws the sparks with the speed of the finger, but not of a second one", () => {
    const first = draw(false);
    [200, 100, 0].forEach((x, i) => move(first.slider, x, 40 - i * 20, false));
    first.light.set(true);
    const still = middleOfSparks();
    first.light.destroy();
    host.remove();

    const next = draw(false);
    [200, 100, 0].forEach((x, i) => move(next.slider, x, 40 - i * 20));
    next.light.set(true);
    expect(middleOfSparks()).toBeLessThan(still - 10);
    next.light.destroy();
  });

  it("ended in the middle of a way back leaves no layer and no timer that writes later", async () => {
    const { slider, light } = draw();
    light.set(true);
    light.set(false);
    light.destroy();
    expect(host.querySelector("[data-effort-layer]")).toBeNull();
    const seen: string[] = [];
    const observer = new MutationObserver((records) => seen.push(...records.map(({ type }) => type)));
    observer.observe(slider, { attributes: true, childList: true, subtree: true });
    slider.dispatchEvent(new PointerEvent("pointermove", { isPrimary: true, clientX: 10 }));
    await sleep(500);
    observer.disconnect();
    expect(seen).toEqual([]);
  });
});
