// DOM suite: which part shows in which state, and that a part stays the same element while it shows.
import { afterEach, expect, test } from "vitest";
import { installEffectClock } from "./effect-clock.ts";
import { installOverlayDom } from "./install-overlay-dom.ts";

const win = installOverlayDom();
installEffectClock(win);
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { GeneratingFrame } = await import("../src/components/generating-frame/index.ts");

const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((done) => setTimeout(done, 0));
};
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot=generating-frame-${name}]`);
let unmount = () => {};
const mount = async (view: () => unknown) => {
  unmount = render(view as never).unmount;
  await settle();
};
afterEach(() => unmount());

test("chip and error take turns; the chip and its bar stay the same elements while the work goes on", async () => {
  const status = signal<"active" | "error">("active");
  const isDone = signal(false);
  const progress = signal(10);
  await mount(() => <GeneratingFrame status={status()} isDone={isDone()} progress={progress()} />);
  const chip = part("chip")!;
  const bar = chip.querySelector("[role=progressbar]")!;
  progress.set(80);
  await settle();
  expect(part("chip")).toBe(chip);
  expect(chip.querySelector("[role=progressbar]")).toBe(bar);
  isDone.set(true);
  await settle();
  expect(part("chip")).toBe(chip);
  expect(chip.textContent).toBe("Done");
  // An error counts more than a result.
  status.set("error");
  await settle();
  expect([part("chip"), part("status")!.textContent]).toEqual([null, ""]);
  expect(part("error")).not.toBe(null);
  status.set("active");
  await settle();
  expect([part("error"), part("chip")!.textContent]).toEqual([null, "Done"]);
});

test("the chip can go and come while the work goes on, never beside an error", async () => {
  const hasChip = signal(true);
  const status = signal<"active" | "error">("active");
  await mount(() => <GeneratingFrame status={status()} chip={hasChip() ? () => "Mine" : null} />);
  expect(part("chip")!.textContent).toBe("Mine");
  hasChip.set(false);
  await settle();
  expect(part("chip")).toBe(null);
  status.set("error");
  hasChip.set(true);
  await settle();
  expect([part("chip"), part("error") !== null]).toEqual([null, true]);
  status.set("active");
  await settle();
  expect(part("chip")!.textContent).toBe("Mine");
});

test("the icon of an error changes between ours, one of the app and none; the text stays the same element", async () => {
  const kind = signal<"ours" | "own" | "none">("ours");
  const icons = { ours: undefined, own: "!", none: null };
  await mount(() => <GeneratingFrame status="error" errorIcon={icons[kind()]} errorLabel="No luck" />);
  const label = part("error")!.querySelector(".generating-frame__error-label")!;
  const signs = () => [part("error")!.querySelectorAll("svg").length, part("error")!.querySelector("span[aria-hidden]")?.textContent];
  expect(signs()).toEqual([1, undefined]);
  kind.set("own");
  await settle();
  expect(signs()).toEqual([0, "!"]);
  kind.set("none");
  await settle();
  expect(signs()).toEqual([0, undefined]);
  kind.set("ours");
  await settle();
  expect(signs()).toEqual([1, undefined]);
  expect(part("error")!.querySelector(".generating-frame__error-label")).toBe(label);
  expect(part("error")!.firstElementChild!.localName).toBe("svg");
});
