// DOM suite: the variables of the rings that styles draw, live, and which kinds of light stay after a change of look.
import { expect, test } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { installDom } from "./install-dom.ts";
import { installEffects } from "./effects-canvas.ts";

const win = installDom();
const clock = installEffects(win, { width: 300, height: 100 });
const { render } = await import("@rivetjs/runtime/testing");
const { BorderBeam } = await import("../src/components/border-beam/index.ts");
const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((done) => setTimeout(done, 0));
};

test("size, speed and colours change on the same element; the style of the app wins", async () => {
  const size = signal<number | undefined>(0.5);
  const speed = signal<number | undefined>(2);
  const palette = signal<"ocean" | string[]>(["teal", "coral"]);
  const r = render(() => <BorderBeam look="glow" size={size()} speed={speed()} palette={palette()} style={{ "--border-beam-rim": "red" }} />);
  const beam = r.container.querySelector<HTMLElement>("[data-slot=border-beam]")!;
  const value = (name: string) => beam.style.getPropertyValue(`--border-beam-${name}`);
  expect([value("size"), value("duration"), value("rim")]).toEqual(["0.5", "3s", "red"]);
  expect(value("colors")).toBe("transparent 0 6%, teal 18%, coral 34%, transparent 48% 56%, teal 68%, coral 83%, transparent 94%");
  size.set(undefined);
  speed.set(0);
  palette.set("ocean");
  await settle();
  expect([value("size"), value("duration"), value("colors")]).toEqual(["", "120s", ""]);
  expect(beam.dataset.palette).toBe("ocean");
  expect(r.container.querySelector("[data-slot=border-beam]")).toBe(beam);
  r.unmount();
});

test("line, glow and canvas: each comes when it is needed, the ones before stay and hide", async () => {
  const look = signal<"line" | "glow" | "dither">("line");
  const r = render(() => <BorderBeam look={look()} />);
  await settle();
  const state = () =>
    ["line", "glow", "canvas"].map((name) => {
      const layer = r.container.querySelector<HTMLElement>(`[data-slot=border-beam-${name}]`);
      return layer && (layer.dataset.hidden ?? "shows");
    });
  expect(state()).toEqual(["shows", null, null]);
  expect(clock.waiting).toBe(0);
  look.set("glow");
  await settle();
  expect(state()).toEqual(["true", "shows", null]);
  look.set("dither");
  await settle();
  expect(state()).toEqual(["true", "true", "shows"]);
  expect(clock.waiting).toBe(1);
  look.set("line");
  await settle();
  expect(state()).toEqual(["shows", "true", "shows"]);
  r.unmount();
  expect(clock.waiting).toBe(0);
});
