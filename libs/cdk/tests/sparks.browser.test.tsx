// `@rivetjs/cdk/effects/sparks` and `effort-slider` in Chromium: stars fall inside their room, and nothing is left behind.
import { afterEach, describe, expect, it } from "vitest";
import { attachEffortLight } from "../effort-slider/index.tsx";
import { sparkBurst, sparkPath } from "../effects/sparks/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
afterEach(() => host?.remove());

describe("sparks", () => {
  it("fall to the floor and stay between the walls", () => {
    const room = { left: 0, right: 288, floor: 200 };
    for (const spark of sparkBurst(270, 120, { colors: ["red", "blue"], count: 40, push: 900 })) {
      const path = sparkPath(spark, room);
      expect(path.length).toBeGreaterThan(10);
      for (const { transform } of path as { transform: string }[]) {
        const [x, y] = transform.match(/-?[\d.]+/g)!.map(Number);
        expect(x).toBeGreaterThan(-20);
        expect(x).toBeLessThan(room.right + 20);
        expect(y).toBeLessThan(room.floor + 20);
      }
    }
  });

  it("the last level lights up once per arrival; a page that starts there has no burst", async () => {
    host = document.createElement("div");
    host.innerHTML = `<div data-effort-ground style="position:relative;isolation:isolate;width:300px;height:200px"><div id="slider" style="position:relative;height:20px"><span data-effort-thumb style="position:absolute;left:280px;width:18px;height:18px"><svg data-effort-star viewBox="0 0 24 24"><path d="M12 2v20"/></svg></span><span data-effort-shine></span></div></div>`;
    document.body.append(host);
    const slider = host.querySelector<HTMLElement>("#slider")!;
    const stars = () => host!.querySelectorAll('[data-effort-layer="sparks"] > *').length;
    const light = attachEffortLight(slider, { colors: ["#1f7bff", "#a92bff"] });
    light.set(true, true);
    expect(stars()).toBe(0);
    light.set(false);
    await sleep(500);
    light.set(true);
    await sleep(60);
    expect(stars()).toBeGreaterThan(5);
    light.destroy();
    expect(host.querySelector("[data-effort-layer]")).toBeNull();
  });
});
