// DOM-target suite: WaveTransition on the real engine: press, slide off, keyboard, refused and outside changes, the covering
// button, reduced motion, cleanup. The clock is driven by hand (effect-clock.ts); the picture is checked in the browser.
import { afterEach, expect, test, vi } from "vitest";
import { installEffectClock } from "./effect-clock.ts";
import { installOverlayDom } from "./install-overlay-dom.ts";

const win = installOverlayDom();
const clock = installEffectClock(win);
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { WaveTransition, WaveTransitionRoot, waveTransitionVariants } = await import("../src/components/wave-transition/index.ts");
type RootProps = import("../src/components/wave-transition/index.ts").WaveTransitionRootProps;

const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot=wave-transition${name && `-${name}`}]`)!;
const shown = () => (part("from").hasAttribute("inert") ? "to" : "from");
const pointer = (target: EventTarget, type: string, at = { x: 150, y: 180 }) =>
  target.dispatchEvent(
    new (win as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerId: 1,
      pointerType: "mouse",
      clientX: at.x,
      clientY: at.y,
      width: 1,
      height: 1,
      pressure: 0.5,
      detail: 1,
    } as PointerEventInit),
  );
const Card = (props: RootProps) => (
  <WaveTransition id="w" {...props}>
    <WaveTransition.Content>
      <WaveTransition.From>
        <button type="button" id="inside">
          Edit
        </button>
      </WaveTransition.From>
      <WaveTransition.To>Sent</WaveTransition.To>
    </WaveTransition.Content>
    {props.trigger === "content" ? null : <WaveTransition.Trigger>Send</WaveTransition.Trigger>}
  </WaveTransition>
);

let unmount: (() => void) | undefined;
const mount = async (view: () => unknown) => {
  unmount = render(view as never).unmount;
  await settle();
};
afterEach(() => {
  unmount?.();
  unmount = undefined;
  clock.isReduced = false;
});

test("exports and classes", () => {
  expect(WaveTransition.Root).toBe(WaveTransitionRoot);
  expect(waveTransitionVariants().base()).toBe("wave-transition");
  expect(waveTransitionVariants().trigger()).toBe("wave-transition__trigger");
});

test("mouse: the press pulls, the release changes the views once", async () => {
  const onChange = vi.fn();
  await mount(() => <Card onChange={onChange} />);
  pointer(part("trigger"), "pointerdown");
  clock.run(600);
  expect(part("").hasAttribute("data-waving")).toBe(true);
  expect(shown()).toBe("from");
  expect(onChange).not.toHaveBeenCalled();
  pointer(part("trigger"), "pointerup");
  part("trigger").click();
  clock.run(100);
  expect(onChange.mock.calls).toEqual([[true]]);
  expect(shown()).toBe("to");
  clock.run(3000);
  expect(part("").hasAttribute("data-waving")).toBe(false);
  expect(part("").dataset.active).toBe("true");
  expect(clock.pending).toBe(0);
});

test("mouse: letting go beside the button changes nothing", async () => {
  const onChange = vi.fn();
  await mount(() => <Card onChange={onChange} />);
  pointer(part("trigger"), "pointerdown");
  clock.run(300);
  pointer(document, "pointermove", { x: 900, y: 900 });
  pointer(document, "pointerup", { x: 900, y: 900 });
  clock.run(2000);
  expect(onChange).not.toHaveBeenCalled();
  expect(shown()).toBe("from");
  expect(part("").hasAttribute("data-waving")).toBe(false);
});

test("keyboard and assistive tech: one short wave, no hold", async () => {
  const onChange = vi.fn();
  await mount(() => <Card onChange={onChange} />);
  part("trigger").click();
  clock.run(400);
  expect(onChange.mock.calls).toEqual([[true]]);
  expect(shown()).toBe("to");
});

test("controlled and refused: springs back; the later change runs the wave", async () => {
  const isActive = signal(false);
  const onChange = vi.fn();
  await mount(() => <Card isActive={isActive()} onChange={onChange} />);
  part("trigger").click();
  clock.run(2000);
  expect(onChange.mock.calls).toEqual([[true]]);
  expect(shown()).toBe("from");
  isActive.set(true);
  await settle();
  expect(part("").hasAttribute("data-waving")).toBe(true);
  clock.run(400);
  expect(shown()).toBe("to");
  expect(onChange).toHaveBeenCalledTimes(1);
});

test("two-way signal: a press writes it, a write runs the wave", async () => {
  const isActive = signal(false);
  await mount(() => <Card isActive={isActive} />);
  part("trigger").click();
  clock.run(400);
  expect(isActive()).toBe(true);
  clock.run(3000);
  isActive.set(false);
  await settle();
  expect(shown()).toBe("to");
  clock.run(400);
  expect(shown()).toBe("from");
});

test("focus inside the leaving view moves to the arriving one", async () => {
  const isActive = signal(false);
  await mount(() => <Card isActive={isActive} />);
  document.querySelector<HTMLElement>("#inside")!.focus();
  isActive.set(true);
  await settle();
  clock.run(400);
  expect(document.activeElement).toBe(part("to"));
});

test("trigger=content: the covering button works and is named by the shown view", async () => {
  await mount(() => <Card trigger="content" />);
  expect(part("cover").getAttribute("aria-labelledby")).toBe("w-from");
  part("cover").click();
  clock.run(400);
  await settle();
  expect(shown()).toBe("to");
  expect(part("cover").getAttribute("aria-labelledby")).toBe("w-to");
});

test("isDisabled: the press does nothing, a changed state still shows", async () => {
  const isActive = signal(false);
  await mount(() => <Card isActive={isActive} isDisabled />);
  part("trigger").click();
  clock.run(400);
  expect(isActive()).toBe(false);
  isActive.set(true);
  await settle();
  clock.run(400);
  expect(shown()).toBe("to");
});

test("reduced motion: the views change on the press, nothing is drawn", async () => {
  clock.isReduced = true;
  await mount(() => <Card />);
  part("trigger").click();
  expect(shown()).toBe("to");
  expect(document.querySelector("canvas")).toBe(null);
  clock.run(40);
  expect(clock.pending).toBe(0);
});

test("unmount in the middle of a wave stops it", async () => {
  await mount(() => <Card />);
  part("trigger").click();
  clock.run(300);
  expect(clock.pending).toBe(1);
  unmount!();
  unmount = undefined;
  clock.run(40);
  expect(clock.pending).toBe(0);
});
