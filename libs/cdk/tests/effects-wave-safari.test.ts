// `@rivetjs/cdk/effects` wave in Safari: the light path from the first wave on. A file of its own, because the path is chosen
// once per page.
import { Window } from "happy-dom";
import { expect, test, vi } from "vitest";

test("Safari never builds a filter", async () => {
  const win = new Window();
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", win.document);
  vi.stubGlobal("getComputedStyle", win.getComputedStyle.bind(win));
  vi.stubGlobal("navigator", { vendor: "Apple Computer, Inc." });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const { startWave, stopWave } = await import("../effects/wave.ts");
  const host = win.document.createElement("div") as unknown as HTMLElement;
  host.innerHTML = "<div data-wave-content><div data-wave-view></div><div data-wave-view inert></div></div>";
  win.document.body.append(host as never);
  expect(startWave(host, { x: 0, y: 0 })).toBe(true);
  expect(host.hasAttribute("data-waving")).toBe(true);
  expect(host.querySelector("svg")).toBe(null);
  expect((host.firstElementChild as HTMLElement).style.filter).toBe("");
  stopWave(host);
  expect(host.hasAttribute("data-waving")).toBe(false);
  vi.unstubAllGlobals();
});
