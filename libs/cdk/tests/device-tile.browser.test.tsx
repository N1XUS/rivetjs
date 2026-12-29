// `@rivetjs/cdk/device-tile` in Chromium: the tile itself opens and closes, from where it is, and the focus goes with it.
import { afterEach, describe, expect, it } from "vitest";
import { attachDeviceTile, type DeviceTileOptions } from "../device-tile/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void)[] = [];
afterEach(() => {
  for (const run of detach) run();
  detach = [];
  host?.remove();
});

const TILE = `<div data-device-tile><div data-device-face><span data-device-level></span><button data-device-expand></button><span data-device-icon><i data-device-icon-face>i</i></span><span data-device-name>Coffee</span><span data-device-status>82 W</span><button data-device-power></button><button data-device-close></button><div data-device-panel><button class="chip"></button></div></div></div>`;

function mount(count = 4) {
  host = document.createElement("div");
  host.innerHTML = `<style>
    [data-device-group]{position:relative;display:grid;grid-template-columns:150px 150px;gap:8px}
    [data-device-tile]{position:relative;height:200px}
    [data-device-face]{position:absolute;inset:0;overflow:hidden}
    [data-device-level],[data-device-expand]{position:absolute;inset:0}
    [data-device-status]{position:absolute;left:16px;bottom:14px;font:14px/20px sans-serif}
    [data-device-panel],[data-device-close]{display:none}
    [data-device-panel]{position:absolute;inset:100px 16px 16px}
    [data-device-tile][data-open]{position:static}
    [data-open]>[data-device-face]{top:var(--device-tile-top,0);bottom:auto;height:min(100%,408px)}
    [data-open] :is([data-device-panel],[data-device-close]),[data-closing] [data-device-panel]{display:block}
    [data-open] [data-device-expand]{visibility:hidden}
    [data-open] [data-device-status]{font:28px/40px sans-serif;top:60px;bottom:auto}
  </style><div data-device-group>${TILE.repeat(count)}</div>`;
  document.body.append(host);
  const roots = [...host.querySelectorAll<HTMLElement>("[data-device-tile]")];
  const states = roots.map((_, i): { -readonly [K in keyof DeviceTileOptions]: DeviceTileOptions[K] } => ({ onClose: () => toggle(i, false) }));
  const tiles = roots.map((root, i) => attachDeviceTile(root, states[i]!));
  detach = tiles.map((tile) => tile.destroy);
  const toggle = (i: number, isOpen: boolean) => {
    states[i]!.isOpen = isOpen;
    tiles[i]!.refresh();
  };
  const part = (i: number, name: string) => roots[i]!.querySelector<HTMLElement>(`[data-device-${name}]`)!;
  return { roots, tiles, states, toggle, part, group: roots[0]!.parentElement! };
}

describe("device tile", () => {
  it("opens over the group from its own cell, and goes back into it", async () => {
    const { toggle, part, group } = mount();
    const cell = part(3, "face").getBoundingClientRect();
    const words = part(3, "status").getBoundingClientRect();
    part(3, "expand").focus();
    toggle(3, true);
    // The first picture is the closed tile.
    const seen = part(3, "status").getBoundingClientRect();
    expect(seen.left).toBeCloseTo(words.left, 0);
    expect(seen.top).toBeCloseTo(words.top, 0);
    expect(seen.width).toBeCloseTo(words.width, 0);
    expect(document.activeElement).toBe(part(3, "close"));
    await sleep(900);
    expect(part(3, "face").offsetWidth).toBe(group.offsetWidth);
    expect(part(3, "face").style.clipPath).toBe("");
    toggle(3, false);
    // The details stay where they stood, and fade.
    expect(part(3, "panel").getBoundingClientRect().left).toBeCloseTo(group.getBoundingClientRect().left + 16, 0);
    expect(part(3, "panel").offsetWidth).toBe(group.offsetWidth - 32);
    expect(document.activeElement).toBe(part(3, "expand"));
    await sleep(900);
    expect(part(3, "face").getBoundingClientRect().top).toBeCloseTo(cell.top, 0);
    expect(part(3, "panel").offsetWidth).toBe(0);
    expect(part(3, "panel").getAttribute("style") ?? "").toBe("");
  });

  it("turned round on the way, nothing jumps and it ends closed", async () => {
    const { roots, toggle, part } = mount();
    toggle(1, true);
    await sleep(100);
    // Between two frames the tile is further than it was painted.
    await new Promise((resolve) => requestAnimationFrame(() => queueMicrotask(() => resolve(0))));
    const before = part(1, "status").getBoundingClientRect();
    toggle(1, false);
    const after = part(1, "status").getBoundingClientRect();
    // Not further than it moves in a frame. Without the flight it would be at one of its ends, 60 px away or more.
    expect(Math.abs(after.top - before.top)).toBeLessThan(20);
    expect(Math.abs(after.width - before.width)).toBeLessThan(4);
    expect(part(1, "panel").style.getPropertyValue("--device-tile-seen")).toBe("1");
    await sleep(900);
    expect(roots[1]!.hasAttribute("data-open")).toBe(false);
    expect(roots[1]!.hasAttribute("data-closing")).toBe(false);
    expect(part(1, "panel").getAttribute("style") ?? "").toBe("");
  });

  it("a tile that gives its turn away leaves nothing of the way on its panel", async () => {
    const { part, toggle } = mount();
    toggle(0, true);
    await sleep(900);
    toggle(0, false);
    await sleep(60);
    toggle(3, true);
    expect(part(0, "panel").style.getPropertyValue("--device-tile-seen")).toBe("");
    await sleep(900);
  });

  it("Escape closes; the switch keeps the focus it has", async () => {
    const { roots, tiles, states, toggle, part } = mount();
    part(0, "power").focus();
    toggle(0, true);
    expect(document.activeElement).toBe(part(0, "power"));
    const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    tiles[0]!.key(event);
    expect(event.defaultPrevented).toBe(true);
    expect(states[0]!.isOpen).toBe(false);
    expect(roots[0]!.hasAttribute("data-open")).toBe(false);
    expect(document.activeElement).toBe(part(0, "power"));
  });

  it("in a tall group it opens near its own row, inside the group", async () => {
    const { toggle, part, group } = mount(8);
    toggle(4, true);
    await sleep(900);
    expect(part(4, "face").offsetTop).toBe(group.offsetHeight - 408);
    toggle(4, false);
    toggle(2, true);
    await sleep(900);
    expect(part(2, "face").offsetTop).toBe(208);
    expect(part(4, "panel").offsetWidth).toBe(0);
  });

  it("the icon hops once when the work is done", () => {
    const { states, tiles, part } = mount();
    const hops = () => part(0, "icon").firstElementChild!.getAnimations().length;
    tiles[0]!.refresh();
    expect(hops()).toBe(0);
    states[0]!.isFinished = true;
    tiles[0]!.refresh();
    expect(hops()).toBe(1);
    part(0, "icon").firstElementChild!.getAnimations()[0]!.finish();
    tiles[0]!.refresh();
    expect(hops()).toBe(0);
  });

  it("takes pieces of an app along, and does without the ones that are not there", async () => {
    const { roots, toggle, part } = mount(2);
    for (const name of ["icon", "name", "power", "status", "level"]) part(1, name).remove();
    const extra = document.createElement("b");
    extra.setAttribute("data-device-extra", "");
    extra.style.cssText = "position:absolute;right:10px;top:10px;width:20px;height:20px";
    part(1, "face").append(extra);
    // A tile in the details of another one keeps its own parts.
    part(1, "panel").innerHTML = `<div data-device-tile><div data-device-face><i data-device-extra id="inner"></i></div></div>`;
    const before = extra.getBoundingClientRect();
    toggle(1, true);
    const seen = extra.getBoundingClientRect();
    expect(seen.left).toBeCloseTo(before.left, 0);
    expect(seen.top).toBeCloseTo(before.top, 0);
    expect(roots[1]!.querySelector<HTMLElement>("#inner")!.style.transform).toBe("");
    await sleep(900);
    expect(extra.style.transform).toBe("");
    expect(extra.getBoundingClientRect().left).toBeGreaterThan(before.left - 1);
    // Nothing to focus but what is there.
    expect(document.activeElement).toBe(part(1, "close"));
    part(1, "expand").remove();
    toggle(1, false);
    await sleep(900);
    expect(part(1, "panel").offsetWidth).toBe(0);
  });
});
