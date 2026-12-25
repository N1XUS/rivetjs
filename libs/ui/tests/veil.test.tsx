// DOM-target suite: Veil and Spotlight. Live options, the pointer over the parent, reduced motion, cleanup.
import { expect, test } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { installDom } from "./install-dom.ts";
import { installEffects } from "./effects-canvas.ts";

const win = installDom();
const clock = installEffects(win, { width: 400, height: 160 });
const { render } = await import("@rivetjs/runtime/testing");
const { Veil } = await import("../src/components/veil/index.ts");
const { Spotlight } = await import("../src/components/spotlight/index.ts");
const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};
function point(host: HTMLElement, type: string): void {
  host.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 160 }) as DOMRect;
  host.dispatchEvent(Object.assign(new win.Event(type), { clientX: 100, clientY: 80 }) as unknown as Event);
}

test("veil: look and fade are live, pause holds it, unmount removes canvas and listeners", async () => {
  const look = signal<"glow" | "pixel">("glow");
  const isPaused = signal(false);
  const r = render(() => (
    <section>
      <Veil look={look()} isPaused={isPaused()} fade={look() === "glow" ? "start" : "none"} />
    </section>
  ));
  await settle();
  const host = r.container.querySelector("section")! as HTMLElement;
  const layer = host.firstElementChild as HTMLElement;
  clock.run(5);
  expect(layer.dataset.look).toBe("glow");
  look.set("pixel");
  await settle();
  clock.run(1);
  expect(layer.dataset.look).toBe("pixel");
  expect(layer.dataset.fade).toBe("none");
  isPaused.set(true);
  await settle();
  clock.run(100);
  expect(clock.waiting).toBe(0);
  point(host, "pointermove");
  expect(clock.waiting).toBe(0);
  isPaused.set(false);
  await settle();
  expect(clock.waiting).toBe(1);
  r.unmount();
  expect(layer.querySelector("canvas:not([data-snapshot])")).toBeNull();
  point(host, "pointermove");
  expect(clock.waiting).toBe(0);
});

test("spotlight: nothing is drawn until the pointer is over the parent, and it stops after the pointer leaves", async () => {
  const r = render(() => (
    <section>
      <Spotlight />
    </section>
  ));
  await settle();
  const host = r.container.querySelector("section")! as HTMLElement;
  clock.run(5);
  const before = clock.drawn;
  expect(host.querySelector("canvas")).toBeNull();
  expect(clock.waiting).toBe(0);
  point(host, "pointermove");
  clock.run(5);
  expect(clock.drawn).toBeGreaterThan(before);
  point(host, "pointerleave");
  clock.run(200);
  expect(clock.waiting).toBe(0);
  r.unmount();
  point(host, "pointermove");
  expect(clock.waiting).toBe(0);
});

test("spotlight: reduced motion has no trail", async () => {
  clock.still = true;
  const r = render(() => (
    <section>
      <Spotlight />
    </section>
  ));
  await settle();
  const before = clock.drawn;
  const host = r.container.querySelector("section")! as HTMLElement;
  point(host, "pointermove");
  clock.run(10);
  expect(clock.drawn).toBe(before);
  r.unmount();
  clock.still = false;
});
