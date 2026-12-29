// SlideToConfirm around its parts: pictures that change, events that the app takes first, and answers from a component inside.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { SlideToConfirm, useSlideToConfirm } = await import("../src/components/slide-to-confirm/index.ts");
type Slide = import("../src/components/slide-to-confirm/index.ts").SlideToConfirmSlide;

const wait = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const thumb = () => q("[data-slide-thumb]")!;
const key = (name: string, more: KeyboardEventInit = {}) =>
  thumb().dispatchEvent(
    new (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...more }),
  );
const percent = () => thumb().getAttribute("aria-valuenow");

let shown: { unmount(): void } | undefined;
afterEach(() => {
  shown?.unmount();
  shown = undefined;
});

test("pictures: ours, none, and those of the app, also when they change", async () => {
  const icon = signal<string | null | undefined>(undefined);
  shown = render(() => <SlideToConfirm label="Pay" doneIcon={icon()} icon={icon()} waitingIcon={icon()} />);
  const [end, result] = [q("[data-slot=slide-to-confirm-end]")!, q("[data-slide-result]")!];
  const count = () => [thumb(), end.firstElementChild!, result].map((box) => box.querySelectorAll("svg").length);
  assert.deepEqual(count().slice(0, 1).concat(count()[2]!), [1, 1]);
  icon.set(null);
  await wait();
  assert.deepEqual(count(), [0, 0, 0]);
  assert.equal(result.children.length, 1);
  icon.set("A");
  await wait();
  assert.deepEqual([thumb().textContent, end.firstElementChild!.textContent, result.firstElementChild!.textContent], ["A", "A", "A"]);
  icon.set(undefined);
  await wait();
  assert.equal(thumb().querySelectorAll("svg").length, 1);
});

test("the app hears keys first and can keep them, leaving goes back, disabled takes none", async () => {
  const isOff = signal(false);
  const log: string[] = [];
  shown = render(() => (
    <SlideToConfirm
      isDisabled={isOff()}
      label="Pay"
      onFocusOut={() => log.push(`out ${percent()}`)}
      onKeyDown={(event) => event.key === "End" && event.preventDefault()}
    />
  ));
  key("End");
  assert.equal(percent(), "0");
  key("ArrowUp");
  key("ArrowRight");
  key("ArrowUp", { metaKey: true });
  assert.equal(percent(), "40");
  thumb().dispatchEvent(new (window as unknown as { Event: typeof Event }).Event("focusout", { bubbles: true }));
  assert.deepEqual([log, percent()], [["out 40"], "0"]);
  isOff.set(true);
  await wait();
  key("ArrowUp");
  assert.deepEqual([percent(), thumb().tabIndex, thumb().getAttribute("aria-disabled")], ["0", -1, "true"]);
});

test("a component inside confirms and starts again, and the app hears each state once", async () => {
  const log: unknown[] = [];
  let slide!: Slide;
  let isBroken = true;
  const Spy = () => {
    slide = useSlideToConfirm();
    return null;
  };
  shown = render(() => (
    <SlideToConfirm
      label="Pay"
      onConfirm={async () => {
        if (isBroken) throw new Error("offline");
      }}
      onStateChange={(state, error) => log.push(error ? `${state} ${(error as Error).message}` : state)}
      resetAfter={60}
    >
      <SlideToConfirm.Content />
      <SlideToConfirm.Result>{(it) => <b>{it.state()}</b>}</SlideToConfirm.Result>
      <Spy />
    </SlideToConfirm>
  ));
  slide.confirm();
  assert.deepEqual([slide.state(), q("[data-slide-result] b")!.textContent], ["waiting", "waiting"]);
  await wait(560);
  assert.deepEqual([slide.state(), slide.error(), q("[data-slide-text]")!.textContent], ["idle", "Failed. Slide to retry", "Failed. Slide to retry"]);
  isBroken = false;
  slide.confirm();
  assert.equal(slide.error(), "");
  await wait(700);
  assert.deepEqual(log, ["waiting", "idle offline", "waiting", "done", "idle"]);
  slide.confirm();
  slide.reset();
  await wait(560);
  assert.deepEqual([slide.state(), log.slice(5)], ["idle", ["waiting", "idle"]]);
});
