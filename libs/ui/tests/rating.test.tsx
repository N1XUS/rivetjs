// DOM suite: `Rating` with radios, a finger that slides over the stars, and what the app is told.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Rating } = await import("../src/components/rating/index.ts");

const STAR = 20;
const { PointerEvent } = window as unknown as { PointerEvent: typeof globalThis.PointerEvent };

function mount(view: () => unknown) {
  const mounted = render(view as never);
  document.body.append(mounted.container);
  const root = document.querySelector<HTMLElement>("[data-slot=rating]")!;
  root.querySelectorAll<HTMLElement>("[data-slot=rating-item]").forEach((item, i) => {
    item.getBoundingClientRect = () => ({ left: i * STAR, right: (i + 1) * STAR, top: 0, bottom: STAR, width: STAR, height: STAR }) as DOMRect;
  });
  const radios = [...root.querySelectorAll<HTMLInputElement>("input[type=radio]")];
  const point = (type: string, x: number, target: EventTarget = window as unknown as EventTarget) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerId: 1,
        pointerType: "touch",
        button: 0,
        buttons: 1,
        clientX: x,
        clientY: 5,
      }),
    );
  const end = () => {
    mounted.unmount();
    (mounted.container as Element).remove();
  };
  return { root, radios, point, checked: () => radios.findIndex((radio) => radio.checked) + 1, end };
}

test("rating: a radio that is chosen writes the Signal of the app and calls onChange once", async () => {
  const value = signal(2);
  const told: number[] = [];
  const { radios, checked, end } = mount(() => <Rating value={value} onChange={(next) => told.push(next)} showValue />);
  assert.equal(checked(), 2);
  radios[3]!.checked = true;
  radios[3]!.dispatchEvent(new (window as unknown as { Event: typeof Event }).Event("change", { bubbles: true }));
  await flush();
  assert.deepEqual([value(), told, checked()], [4, [4], 4]);
  assert.equal(document.querySelector("[data-slot=rating-value]")!.textContent, "4.0");
  value.set(1);
  await flush();
  assert.deepEqual([told, checked()], [[4], 1]);
  end();
});

test("rating: a finger slides over the stars and tells the app once, when it lifts", async () => {
  const told: number[] = [];
  const { root, point, checked, end } = mount(() => <Rating defaultValue={1} onChange={(next) => told.push(next)} />);
  point("pointerdown", 5, root);
  point("pointermove", 30);
  point("pointermove", 70);
  assert.equal(root.getAttribute("data-dragging"), "true");
  assert.deepEqual([checked(), told], [4, []]);
  point("pointermove", 50);
  assert.deepEqual([checked(), told], [3, []]);
  point("pointerup", 50);
  await flush();
  assert.equal(root.hasAttribute("data-dragging"), false);
  assert.deepEqual([checked(), told], [3, [3]]);
  // Back to where it began: nothing to tell.
  point("pointerdown", 50, root);
  point("pointermove", 70);
  point("pointermove", 45);
  point("pointerup", 45);
  await flush();
  assert.deepEqual([checked(), told], [3, [3]]);
  end();
});

test("rating: a slide that the browser takes over puts the stars back and tells nothing", async () => {
  const told: number[] = [];
  const { root, point, checked, end } = mount(() => <Rating defaultValue={2} onChange={(next) => told.push(next)} />);
  point("pointerdown", 30, root);
  point("pointermove", 95);
  assert.equal(checked(), 5);
  point("pointercancel", 95);
  await flush();
  assert.deepEqual([checked(), told], [2, []]);
  assert.equal(root.hasAttribute("data-dragging"), false);
  end();
});

test("rating: a disabled one does not follow a finger", async () => {
  const { root, radios, point, checked, end } = mount(() => <Rating defaultValue={2} isDisabled />);
  point("pointerdown", 30, root);
  point("pointermove", 95);
  point("pointerup", 95);
  await flush();
  assert.equal(checked(), 2);
  assert.equal(root.hasAttribute("data-dragging"), false);
  assert.equal(
    radios.every((radio) => radio.disabled),
    true,
  );
  end();
});
