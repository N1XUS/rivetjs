// DOM-target suite: VoiceOrb. The name follows the state, a change keeps drawing, reduced motion, cleanup.
import { expect, test } from "vitest";
import { signal } from "@rivetjs/reactivity";
import type { OrbShape } from "@rivetjs/cdk/effects/orb-shapes";
import { installDom } from "./install-dom.ts";
import { installEffects } from "./effects-canvas.ts";

const win = installDom();
const clock = installEffects(win, { width: 120, height: 120 });
const { render } = await import("@rivetjs/runtime/testing");
const { VoiceOrb } = await import("../src/components/voice-orb/index.ts");
const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};
type State = "idle" | "listening" | "thinking" | "speaking" | "ended";

test("voice orb: name and state attribute follow the state; an own label stays", async () => {
  const state = signal<State>("listening");
  const r = render(() => (
    <>
      <VoiceOrb id="a" state={state()} />
      <VoiceOrb id="b" state={state()} label="Support agent" />
    </>
  ));
  await settle();
  const a = r.container.querySelector<HTMLElement>("#a")!;
  const b = r.container.querySelector<HTMLElement>("#b")!;
  expect(a.getAttribute("aria-label")).toBe("Assistant is listening");
  state.set("speaking");
  await settle();
  expect(a.getAttribute("aria-label")).toBe("Assistant is speaking");
  expect(a.dataset.state).toBe("speaking");
  expect(b.getAttribute("aria-label")).toBe("Support agent");
  r.unmount();
});

test("voice orb: keeps its canvases through a state change and stops with the component", async () => {
  const state = signal<State>("listening");
  const r = render(() => <VoiceOrb state={state()} />);
  await settle();
  clock.run(10);
  const canvas = r.container.querySelector("canvas");
  expect(canvas).not.toBeNull();
  state.set("thinking");
  await settle();
  clock.run(10);
  expect(r.container.querySelector("canvas")).toBe(canvas);
  expect(clock.waiting).toBe(1);
  r.unmount();
  expect(clock.waiting).toBe(0);
});

test("voice orb: reduced motion draws one picture per state", async () => {
  clock.still = true;
  const state = signal<State>("listening");
  const before = clock.drawn;
  const r = render(() => <VoiceOrb state={state()} />);
  await settle();
  clock.run(5);
  expect(clock.drawn - before).toBe(1);
  state.set("ended");
  await settle();
  clock.run(5);
  expect(clock.drawn - before).toBe(2);
  r.unmount();
  clock.still = false;
});

test("voice orb: a shape is loaded when it is asked for, and the canvases stay", async () => {
  const shape = signal<OrbShape | undefined>(undefined);
  const r = render(() => <VoiceOrb id="orb" shape={shape()} />);
  await settle();
  clock.run(5);
  const orb = r.container.querySelector<HTMLElement>("#orb")!;
  const canvas = orb.querySelector("canvas");
  expect(orb.hasAttribute("data-shape")).toBe(false);
  shape.set("heart");
  await settle();
  expect(orb.dataset.shape).toBe("heart");
  await import("@rivetjs/cdk/effects/orb-shapes");
  await settle();
  const before = clock.drawn;
  clock.run(5);
  expect(clock.drawn).toBeGreaterThan(before);
  shape.set({ strokes: [] });
  await settle();
  clock.run(5);
  expect(orb.dataset.shape).toBe("custom");
  expect(orb.querySelector("canvas")).toBe(canvas);
  r.unmount();
  expect(clock.waiting).toBe(0);
});
