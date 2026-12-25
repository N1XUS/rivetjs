// Of two quick taps on two buttons Safari on iPhone sends the first one no `click`: a native `onClick` never hears of it. The press of the
// cdk `Button` waits for the click for a moment and then sends it itself. Every button here is tapped without a click after it.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
Element.prototype.getBoundingClientRect = function (this: Element) {
  return { left: 10, top: 10, width: 80, height: 40, right: 90, bottom: 50, x: 10, y: 10, toJSON() {} } as DOMRect;
};
const { render } = await import("@rivetjs/runtime/testing");
const { UndoBar } = await import("../src/components/undo-bar/index.ts");
const { SceneButton } = await import("../src/components/scene-button/index.ts");
const { StoryViewer } = await import("../src/components/story-viewer/index.ts");
const { PromoCode } = await import("../src/components/promo-code/index.ts");
const { PriceRange } = await import("../src/components/price-range/index.ts");

const wait = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));
const q = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  assert.ok(element, selector);
  return element;
};
/** A finger that comes and goes. No `click`. */
const tap = async (selector: string) => {
  const target = q(selector);
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    isPrimary: true,
    pointerType: "touch",
    button: 0,
    clientX: 20,
    clientY: 20,
    width: 20,
    height: 20,
  };
  const Pointer = (window as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent;
  target.dispatchEvent(new Pointer("pointerdown", { ...init, buttons: 1 }));
  target.dispatchEvent(new Pointer("pointerup", { ...init, buttons: 0 }));
  await wait();
};
let unmount: (() => void) | undefined;
const show = (ui: () => unknown) => (unmount = render(ui as Parameters<typeof render>[0]).unmount);
afterEach(() => {
  unmount?.();
  unmount = undefined;
});

test("undo bar: Undo", async () => {
  let undone = 0;
  show(() => (
    <UndoBar label="Deleted" duration={Infinity} onUndo={() => undone++}>
      <UndoBar.Content>
        Photo
        <UndoBar.Trigger aria-label="Delete" />
      </UndoBar.Content>
    </UndoBar>
  ));
  q("[data-undo-trigger]").click();
  await wait(30);
  assert.equal(q("[data-undo-bar]").dataset["state"], "pending");
  await tap("[data-undo-button]");
  assert.equal(undone, 1);
});

test("scene button: the scene", async () => {
  let pressed = 0;
  show(() => <SceneButton onPress={() => pressed++}>Movie night</SceneButton>);
  await tap("[data-slot=scene-button]");
  assert.equal(pressed, 1);
});

test("story viewer: Pause and Close", async () => {
  let isClosed = false;
  show(() => (
    <StoryViewer
      stories={[{ id: "a", name: "Mia", image: "/mia.jpg", items: [{ src: "/a.jpg" }] }]}
      onOpenChange={(id: string | undefined) => (isClosed = id === undefined)}
    />
  ));
  q("[data-story-trigger]").click();
  await wait();
  await tap("[data-slot=story-viewer-pause]");
  assert.equal(q("[data-slot=story-viewer-pause]").getAttribute("aria-label"), "Go on");
  await tap("[data-slot=story-viewer-close]");
  assert.equal(isClosed, true);
});

test("promo code: Apply and Remove", async () => {
  const log: string[] = [];
  show(() => (
    <PromoCode
      onApply={(code) => {
        log.push(code);
        return { status: "accepted" as const, amount: 500 };
      }}
      onRemove={(code) => void log.push(`-${code}`)}
    />
  ));
  const input = q<HTMLInputElement>("[data-promo-input]");
  input.focus();
  input.value = "TEN";
  input.dispatchEvent(new (window as unknown as { InputEvent: typeof InputEvent }).InputEvent("input", { bubbles: true }));
  await wait(30);
  await tap("[data-promo-apply]");
  await wait(500);
  assert.deepEqual(log, ["TEN"]);
  await tap("[data-promo-remove]");
  assert.deepEqual(log, ["TEN", "-TEN"]);
});

test("price range: any price", async () => {
  const log: unknown[] = [];
  show(() => <PriceRange values={[10, 20, 30, 40]} max={50} defaultValue={[15, 25]} onChange={(next: unknown) => log.push(next)} />);
  await tap("[data-price-clear]");
  assert.deepEqual(log.at(-1), [null, null]);
});
