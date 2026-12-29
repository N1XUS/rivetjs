// DOM suite: what a ripple does with several presses, where it starts, and which presses the layers leave alone.
import { afterEach, expect, test } from "vitest";
import { installOverlayDom } from "./install-overlay-dom.ts";

const win = installOverlayDom() as unknown as Window & typeof globalThis;
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { PressableFeedback } = await import("../src/components/pressable-feedback/index.ts");

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const pointer = (element: Element, type: string, at: object = {}) =>
  element.dispatchEvent(
    new win.PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      width: 1,
      height: 1,
      isPrimary: true,
      clientX: 5,
      clientY: 5,
      ...at,
    }),
  );
const down = (element: Element, at?: object) => pointer(element, "pointerdown", at);
const up = (element: Element) => {
  pointer(element, "pointerup");
  element.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const key = (element: Element, type: string, name: string) =>
  element.dispatchEvent(new win.KeyboardEvent(type, { key: name, bubbles: true, cancelable: true }));
/** Gives an element a box, and counts how often somebody measures it. */
const box = (element: Element, left: number, top: number, width: number, height: number) => {
  const reads = { count: 0 };
  element.getBoundingClientRect = () => (reads.count++, { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;
  return reads;
};
const ripplePlace = (ripple: HTMLElement) => ["x", "y", "size"].map((name) => ripple.style.getPropertyValue(`--pressable-feedback-ripple-${name}`));

let unmount = () => {};
afterEach(() => unmount());
const mount = async (view: () => unknown) => {
  const r = render(view as never);
  unmount = () => (r.unmount(), (unmount = () => {}));
  await wait(10);
  return r.container;
};

test("a second press during the shortest time keeps its circle: the first one does not release it", async () => {
  const container = await mount(() => (
    <PressableFeedback>
      <PressableFeedback.Ripple minimumPressDuration={60} />
      Go
    </PressableFeedback>
  ));
  const root = container.querySelector("button")!;
  const ripple = container.querySelector(".pressable-feedback__ripple")!;
  down(root);
  up(root);
  await wait(20);
  expect(ripple.hasAttribute("data-released")).toBe(false);
  down(root);
  await wait(80);
  expect(ripple.hasAttribute("data-released")).toBe(false);
  up(root);
  await wait(20);
  expect(ripple.getAttribute("data-released")).toBe("true");
});

test("the circle starts at the finger, in the middle for a key; one press measures twice, a move never", async () => {
  const container = await mount(() => (
    <button id="host">
      <PressableFeedback.Ripple minimumPressDuration={0} />
      Go
    </button>
  ));
  const host = container.querySelector<HTMLElement>("#host")!;
  const ripple = host.querySelector<HTMLElement>("[data-slot=pressable-feedback-ripple]")!;
  const hostReads = box(host, 100, 50, 80, 60);
  const rippleReads = box(ripple, 100, 50, 80, 60);
  down(host, { clientX: 110, clientY: 90 });
  // From (10, 40) the farthest corner is 70 to the right and 40 up.
  expect(ripplePlace(ripple)).toEqual(["10px", "40px", `${2 * Math.hypot(70, 40)}px`]);
  expect([hostReads.count, rippleReads.count]).toEqual([2, 1]);
  for (let i = 0; i < 10; i++) pointer(host, "pointermove", { clientX: 110 + i });
  expect([hostReads.count, rippleReads.count]).toEqual([2, 1]);
  up(host);
  key(host, "keydown", "Enter");
  expect(ripplePlace(ripple)).toEqual(["40px", "30px", "100px"]);
  // Enter is over at once.
  await wait(20);
  expect(ripple.getAttribute("data-released")).toBe("true");
});

test("without a root: the focus that leaves ends a key press; a ripple that has left its element is quiet", async () => {
  const container = await mount(() => (
    <div>
      <button id="host">
        <PressableFeedback.Ripple minimumPressDuration={0} />
        Go
      </button>
      <p id="elsewhere" />
    </div>
  ));
  const host = container.querySelector("#host")!;
  const ripple = host.querySelector("[data-slot=pressable-feedback-ripple]")!;
  key(host, "keydown", " ");
  expect(ripple.getAttribute("data-pressed")).toBe("true");
  // A pointer that goes up somewhere does not end the press of a key.
  pointer(host.parentElement!, "pointerup");
  await wait(20);
  expect(ripple.hasAttribute("data-released")).toBe(false);
  host.dispatchEvent(new win.FocusEvent("focusout", { bubbles: true }));
  await wait(20);
  expect(ripple.getAttribute("data-released")).toBe("true");

  ripple.removeAttribute("data-pressed");
  container.querySelector("#elsewhere")!.append(ripple);
  down(host);
  expect(ripple.hasAttribute("data-pressed")).toBe(false);
});

test("layers answer before the app; a layer that is disabled rests; a press during a progress does not start it again", async () => {
  const log: string[] = [];
  const isOff = signal(true);
  const container = await mount(() => (
    <PressableFeedback onPressStart={() => log.push(`app ${hold.hasAttribute("data-holding")}`)} onPress={() => log.push("press")}>
      <PressableFeedback.HoldConfirm duration={1000} />
      <PressableFeedback.Ripple isDisabled={isOff()} />
      <PressableFeedback.ProgressFeedback duration={60} autoReset={false} onComplete={() => log.push("complete")} />
      Go
    </PressableFeedback>
  ));
  const root = container.querySelector("button")!;
  const hold = container.querySelector(".pressable-feedback__hold-confirm")!;
  const ripple = container.querySelector(".pressable-feedback__ripple")!;
  const progress = container.querySelector(".pressable-feedback__progress-feedback")!;
  down(root);
  up(root);
  expect(log).toEqual(["app true", "press"]);
  expect(ripple.hasAttribute("data-pressed")).toBe(false);
  isOff.set(false);
  await wait(30);
  down(root);
  up(root);
  expect(ripple.getAttribute("data-pressed")).toBe("true");
  await wait(45);
  expect(progress.getAttribute("data-complete")).toBe("true");
  down(root);
  up(root);
  await wait(90);
  expect(log.filter((entry) => entry === "complete")).toHaveLength(1);
  expect(progress.hasAttribute("data-progressing")).toBe(false);
});
