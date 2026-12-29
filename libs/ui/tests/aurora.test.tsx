// DOM-target suite of the effect layers (Aurora, DotMatrix, GlowLine): drawing starts, follows live props and a voice, sleeps
// while hidden or paused, and leaves nothing behind.
import { expect, test } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { installDom } from "./install-dom.ts";
import { installEffects } from "./effects-canvas.ts";

const win = installDom();
const clock = installEffects(win, { width: 200, height: 80 });
const { render } = await import("@rivetjs/runtime/testing");
const { Aurora } = await import("../src/components/aurora/index.ts");
const { DotMatrix } = await import("../src/components/dot-matrix/index.ts");
const { GlowLine } = await import("../src/components/glow-line/index.ts");
const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};

for (const [name, Effect] of [
  ["aurora", Aurora],
  ["dot-matrix", DotMatrix],
  ["glow-line", GlowLine],
] as const) {
  test(`${name}: live props reach the drawing, hidden and paused layers sleep, unmount cleans up`, async () => {
    const isActive = signal(true);
    const isPaused = signal(false);
    const look = signal<"dither" | "glow">("dither");
    let reads = 0;
    const voice = () => (reads++, { level: 0.5, bands: [0.5, 0.5, 0.5, 0.5, 0.5] });
    const r = render(() => <Effect isActive={isActive()} isPaused={isPaused()} look={look()} motion="voice" voice={voice} />);
    await settle();
    const layer = r.container.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
    clock.run(20);
    expect(layer.querySelectorAll("canvas").length).toBeGreaterThan(0);
    expect(layer.dataset.look).toBe("dither");
    expect(reads).toBeGreaterThan(10);
    expect(clock.waiting).toBe(1);

    look.set("glow");
    await settle();
    clock.run(1);
    expect(layer.dataset.look).toBe("glow");

    isPaused.set(true);
    await settle();
    expect(layer.dataset.paused).toBe("true");
    clock.run(100);
    expect(clock.waiting).toBe(0);
    const paused = reads;
    isPaused.set(false);
    await settle();
    clock.run(5);
    expect(reads).toBeGreaterThan(paused);

    isActive.set(false);
    await settle();
    expect(layer.dataset.active).toBe("false");
    clock.run(100);
    expect(clock.waiting).toBe(0);

    isActive.set(true);
    await settle();
    expect(clock.waiting).toBe(1);
    r.unmount();
    expect(clock.waiting).toBe(0);
    expect(layer.querySelector("canvas:not([data-snapshot])")).toBeNull();
  });
}
