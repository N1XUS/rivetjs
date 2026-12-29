// DOM suite: the names of shapes for styles, and code for shapes that arrives late.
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
  for (let i = 0; i < 5; i++) await new Promise((done) => setTimeout(done, 0));
};

test("an orb that leaves while the code for its shape loads draws nothing afterwards", async () => {
  const r = render(() => <VoiceOrb shape="star" />);
  await Promise.resolve();
  r.unmount();
  await import("@rivetjs/cdk/effects/orb-shapes");
  await settle();
  expect(clock.waiting).toBe(0);
});

test("data-shape: names as they are, drawings of the app as custom, nothing without a shape", async () => {
  const shape = signal<OrbShape | undefined>("circle");
  const r = render(() => <VoiceOrb shape={shape()} />);
  const orb = r.container.querySelector<HTMLElement>("[data-slot=voice-orb]")!;
  for (const [next, name] of [
    ["circle", "circle"],
    ["heart", "heart"],
    [{ strokes: [] }, "custom"],
    [undefined, undefined],
  ] as [OrbShape | undefined, string | undefined][]) {
    shape.set(next);
    await settle();
    expect(orb.dataset.shape).toBe(name);
  }
  r.unmount();
});

test("size and own style live together, the name follows label, then the state", async () => {
  const size = signal<number | undefined>(96);
  const label = signal<string | undefined>("Mia");
  const r = render(() => <VoiceOrb size={size()} label={label()} state="ended" style={{ margin: "4px" }} />);
  const orb = r.container.querySelector<HTMLElement>("[data-slot=voice-orb]")!;
  expect([orb.style.getPropertyValue("--voice-orb-size"), orb.style.margin, orb.getAttribute("aria-label")]).toEqual(["96px", "4px", "Mia"]);
  size.set(undefined);
  label.set(undefined);
  await settle();
  expect([orb.style.getPropertyValue("--voice-orb-size"), orb.style.margin, orb.getAttribute("aria-label")]).toEqual(["", "4px", "Call ended"]);
  r.unmount();
});
