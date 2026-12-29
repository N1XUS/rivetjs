// `@rivetjs/cdk/artifact-card` in Chromium: one element all the way, out of its scroller into the frame and home again.
import { afterEach, describe, expect, it } from "vitest";
import { attachArtifactCard, type ArtifactCardOptions } from "../artifact-card/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let undo: (() => void)[] = [];
afterEach(() => {
  for (const run of undo.reverse()) run();
  undo = [];
});

const CARD = `<div data-artifact style="margin-top:60px;font-size:13px;--ground:gold"><div data-artifact-surface style="background:#eee;border-radius:12px"><div data-artifact-head style="padding:10px;width:max-content">Plan</div><button data-artifact-open style="position:absolute;inset:0"><b style="position:absolute;top:20px;right:8px">Open</b></button><div data-artifact-actions style="position:absolute;top:4px;right:4px"><button data-artifact-close>Close</button></div></div></div>`;

function mount(hasFrame = true, options: ArtifactCardOptions = {}) {
  const host = document.createElement("div");
  host.innerHTML = `<style>
    [data-artifact-surface]{position:relative;height:60px}
    [data-artifact-surface]:not([data-state=closed]){position:absolute;height:auto}
    [data-artifact-surface][data-state=open]{inset:0}
    [data-state=open]>[data-artifact-open]{height:60px;bottom:auto!important}
    [data-state=open]>[data-artifact-open],[data-artifact-surface]:not([data-state=open])>[data-artifact-actions]{visibility:hidden}
  </style><div ${hasFrame ? "data-artifact-frame" : ""} id="frame" style="position:relative;width:300px;height:400px;border:2px solid"><div id="scroller" style="height:300px;overflow:auto">${CARD}</div><button id="other">Other</button></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-artifact]")!;
  const surface = host.querySelector<HTMLElement>("[data-artifact-surface]")!;
  surface.dataset.state = "closed";
  const card = attachArtifactCard(root, options);
  undo.push(
    () => host.remove(),
    () => card.destroy(),
  );
  const find = (selector: string) => host.querySelector<HTMLElement>(selector)!;
  return { root, surface, card, find, head: surface.querySelector<HTMLElement>("[data-artifact-head]")! };
}
const at = (element: HTMLElement) => {
  const { left, top } = element.getBoundingClientRect();
  return [left, top] as const;
};

describe("artifact card", () => {
  it("fills the frame, keeps its place in the text, and comes back into it", async () => {
    let closed = 0;
    const { root, surface, card, find, head } = mount(true, { carries: ["--ground"], onClosed: () => closed++ });
    const home = surface.getBoundingClientRect();
    const title = at(head);
    const actions = at(find("[data-artifact-actions]"));
    const icon = at(find("[data-artifact-open] b"));
    find("[data-artifact-open]").focus();
    card.set(true);
    // So does the icon of the button that opens it.
    expect(Math.abs(at(find("[data-artifact-open] b"))[1] - icon[1])).toBeLessThan(4);
    // What stands at the end of the title goes with its corner, or the edge of the card cuts it on the way.
    const start = at(find("[data-artifact-actions]"));
    expect(Math.abs(start[0] - actions[0]) + Math.abs(start[1] - actions[1])).toBeLessThan(4);
    // The title has not moved in the first picture.
    expect(Math.abs(at(head)[1] - title[1])).toBeLessThan(2);
    expect(root.getBoundingClientRect().height).toBeCloseTo(home.height, 0);
    expect(find("#other").closest("[inert]")).toBeTruthy();
    expect(document.activeElement).toBe(find("[data-artifact-close]"));
    await sleep(900);
    expect(surface.parentElement).toBe(find("#frame"));
    expect(surface.offsetWidth).toBe(find("#frame").clientWidth);
    expect(surface.offsetHeight).toBe(find("#frame").clientHeight);
    expect(surface.style.clipPath).toBe("");
    // Its own font and colours are those of the place it came from.
    expect(getComputedStyle(surface).fontSize).toBe("13px");
    expect(getComputedStyle(surface).getPropertyValue("--ground")).toBe("gold");

    card.set(false);
    expect(closed).toBe(0);
    expect(find("#other").closest("[inert]")).toBeNull();
    await sleep(900);
    expect(closed).toBe(1);
    expect(surface.parentElement).toBe(root);
    expect(surface.getAttribute("style")).not.toMatch(/left|top|width|clip-path|font|--ground/);
    const back = surface.getBoundingClientRect();
    expect([back.left, back.top, back.width, back.height]).toEqual([home.left, home.top, home.width, home.height]);
    expect(at(head)).toEqual(title);
    expect(document.activeElement).toBe(find("[data-artifact-open]"));
  });

  it("turns round halfway without a jump", async () => {
    const { head, card, surface, root } = mount();
    card.set(true);
    await sleep(120);
    const before = at(head);
    card.set(false);
    const after = at(head);
    expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(12);
    await sleep(100);
    card.set(true);
    await sleep(900);
    expect(surface.dataset.state).toBe("open");
    expect(root.contains(surface)).toBe(false);
  });

  it("Escape asks to close, and without a frame the window is the frame", async () => {
    let asked = 0;
    const { surface, card } = mount(false, { onClose: () => asked++ });
    card.set(true, true);
    const layer = document.querySelector<HTMLElement>("[data-artifact-layer]")!;
    expect(surface.parentElement).toBe(layer);
    expect(layer.offsetWidth).toBe(document.documentElement.clientWidth);
    surface.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(asked).toBe(1);
    card.set(false, true);
    expect(document.querySelector("[data-artifact-layer]")).toBeNull();
    expect(surface.dataset.state).toBe("closed");
  });
});
