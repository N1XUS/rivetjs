// `ZoomTile`: the overlay and the hook, who holds the state, names, refs. Fingers and motion are covered by
// libs/cdk/tests/zoom-tile.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
globalThis.matchMedia = ((query: string) => ({
  matches: query.includes("reduce"),
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof matchMedia;
Object.assign(window, { matchMedia: globalThis.matchMedia });
// happy-dom measures nothing.
Element.prototype.getBoundingClientRect = function (this: Element) {
  return { left: 10, top: 10, width: 80, height: 40, right: 90, bottom: 50, x: 10, y: 10, toJSON() {} } as DOMRect;
};
const { render, flush } = await import("@rivetjs/runtime/testing");
const { ZoomTile, useZoomTile } = await import("../src/components/zoom-tile/index.ts");

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector<HTMLElement>(selector);

const Way = () => {
  const { isOpen, open } = useZoomTile();
  return (
    <button type="button" id="way" onClick={open}>
      {isOpen() ? "big" : "small"}
    </button>
  );
};

test("zoom tile: the overlay gets the state and closes it; the content opens it; names, layer class, ref", async () => {
  let element: HTMLElement | undefined;
  const log: boolean[] = [];
  const r = render(() => (
    <ZoomTile
      ref={(node) => (element = node)}
      label="Zoom the map"
      closeLabel="Close the map"
      layerClass="serif"
      onOpenChange={(isOpen) => log.push(isOpen)}
      overlay={({ isOpen, close }) => (
        <button type="button" id="done" onClick={close}>
          {isOpen() ? "Done" : "-"}
        </button>
      )}
    >
      <Way />
    </ZoomTile>
  ));
  await flush();
  assert.equal(element, q("[data-slot='zoom-tile']"));
  assert.equal(q("[data-zoom-overlay]")!.hidden, true);
  assert.equal(q("#way")!.textContent, "small");
  const handle = q("[data-zoom-handle]")!;
  assert.equal(handle.getAttribute("aria-label"), "Zoom the map");
  q("#way")!.click();
  await wait();
  assert.equal(handle.getAttribute("aria-label"), "Close the map");
  assert.equal(q("[data-zoom-layer]")!.classList.contains("serif"), true);
  assert.deepEqual([q("[data-zoom-layer] #way")!.textContent, q("[data-zoom-layer] #done")!.textContent], ["big", "Done"]);
  q("#done")!.click();
  await wait();
  assert.deepEqual([q("[data-zoom-layer]"), q("#way")!.textContent, log], [null, "small", [true, false]]);
  assert.equal(q("[data-zoom-tile] [data-zoom-overlay]")!.hidden, true);
  r.unmount();
});

test("zoom tile: a signal opens it and is written; a plain value the app keeps is followed", async () => {
  const isOpen = signal(false);
  const r = render(() => (
    <ZoomTile label="Zoom" isOpen={isOpen}>
      picture
    </ZoomTile>
  ));
  await flush();
  q("[data-zoom-handle]")!.click();
  await wait();
  assert.equal(isOpen(), true);
  isOpen.set(false);
  await wait();
  assert.equal(q("[data-zoom-layer]"), null);
  isOpen.set(true);
  await wait();
  assert.notEqual(q("[data-zoom-layer]"), null);
  // Big when it leaves: nothing stays behind.
  r.unmount();
  await wait();
  assert.equal(q("[data-zoom-layer]"), null);

  const asked: boolean[] = [];
  const refused = render(() => (
    <ZoomTile label="Zoom" isOpen={false} onOpenChange={(next) => asked.push(next)}>
      picture
    </ZoomTile>
  ));
  await flush();
  q("[data-zoom-handle]")!.click();
  await wait();
  assert.deepEqual([asked, q("[data-zoom-layer]")], [[true], null]);
  refused.unmount();
});

test("zoom tile: the hook outside says so", () => {
  assert.throws(() => render(() => <Way />), /useZoomTile\(\) outside ZoomTile/);
});
