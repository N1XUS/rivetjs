// `@rivetjs/cdk/zoom-tile` in Chromium: where a pinch puts the content, that the element itself leaves and comes back, one finger
// that scrolls, keys, double click, Escape, scrolling, a trackpad.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachZoomTile, bigPose, pinchPose, zoomPose, type ZoomTileController, type ZoomTileOptions } from "../zoom-tile/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let zoom: ZoomTileController | undefined;
afterEach(() => {
  zoom?.destroy();
  host?.remove();
  scrollTo(0, 0);
});
const HOME = { x: 0, y: 0, scale: 1, turn: 0 };
/** Where a point of the content is with a pose. */
const at = (pose: typeof HOME, x: number, y: number) => ({
  x: pose.x + (x * Math.cos(pose.turn) - y * Math.sin(pose.turn)) * pose.scale,
  y: pose.y + (x * Math.sin(pose.turn) + y * Math.cos(pose.turn)) * pose.scale,
});

describe("poses", () => {
  it("what is between the fingers stays between them, turned and scaled", () => {
    const from = [
      { x: 40, y: 50 },
      { x: 80, y: 50 },
    ];
    const to = [
      { x: 60, y: 60 },
      { x: 130, y: 110 },
    ];
    const pose = pinchPose(HOME, from, to, 4);
    const middle = at(pose, 60, 50);
    expect(middle.x).toBeCloseTo(95, 6);
    expect(middle.y).toBeCloseTo(85, 6);
    expect(pose.scale).toBeCloseTo(Math.hypot(70, 50) / 40, 6);
    // And again from there.
    const next = pinchPose(pose, to, from, 4);
    expect(at(next, 60, 50).x).toBeCloseTo(60, 6);
    expect(at(next, 60, 50).y).toBeCloseTo(50, 6);
  });
  it("gives way past the ends, and a wheel stops there", () => {
    const wide = pinchPose(
      HOME,
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
      [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
      ],
      4,
    );
    expect(wide.scale).toBeGreaterThan(4);
    expect(wide.scale).toBeLessThan(4.8);
    expect(zoomPose(HOME, { x: 0, y: 0 }, 99, 4).scale).toBe(4);
    const small = pinchPose(
      HOME,
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
      ],
      4,
    );
    expect(small.scale).toBeGreaterThan(0.7);
  });
  it("big is in the middle of the window and inside it", () => {
    const pose = bigPose({ left: 20, top: 500, width: 100, height: 50 }, { width: 400, height: 800 }, 2.6);
    expect(pose.scale).toBe(2.6);
    expect(20 + pose.x + 130).toBe(200);
    expect(500 + pose.y + 65).toBe(400);
  });
});

function mount(options: ZoomTileOptions = {}) {
  host = document.createElement("div");
  host.innerHTML = `<div style="height:60px"></div><div data-zoom-tile style="position:relative;width:200px;height:150px;margin:20px">
<div data-zoom-content style="height:100%;background:teal"><canvas width="10" height="10"></canvas></div>
<button data-zoom-handle style="position:absolute;inset:0;width:100%;height:100%;opacity:0;touch-action:pan-y"></button></div><div style="height:3000px"></div>`;
  document.body.append(host);
  const tile = host.querySelector<HTMLElement>("[data-zoom-tile]")!;
  const log: string[] = [];
  zoom = attachZoomTile(tile, {
    ...options,
    onOpenChange: (isOpen) => log.push(isOpen ? "open" : "closed"),
    onNearChange: (isNear) => log.push(isNear ? "near" : "far"),
  });
  const content = tile.querySelector<HTMLElement>("[data-zoom-content]")!;
  return {
    tile,
    content,
    handle: tile.querySelector<HTMLElement>("[data-zoom-handle]")!,
    log,
    layer: () => document.querySelector<HTMLElement>("[data-zoom-layer]"),
  };
}
const finger = (target: EventTarget, type: string, id: number, x: number, y: number): void => {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: id,
      isPrimary: id === 1,
      button: 0,
      buttons: 1,
      clientX: x,
      clientY: y,
      pointerType: "touch",
    }),
  );
};

describe("zoom tile", () => {
  it("two fingers take the element itself off the page, and it comes back into its place", async () => {
    const { tile, content, handle, log, layer } = mount();
    const canvas = content.querySelector("canvas");
    const box = content.getBoundingClientRect();
    finger(handle, "pointerdown", 1, 80, 120);
    expect(layer()).toBeNull();
    finger(window, "pointermove", 1, 80, 122);
    expect(layer()).toBeNull();
    finger(document.body, "pointerdown", 2, 120, 122);
    expect(layer()!.contains(content)).toBe(true);
    // Nothing jumps when it is lifted.
    expect(content.getBoundingClientRect().left).toBeCloseTo(box.left, 3);
    expect(content.getBoundingClientRect().top).toBeCloseTo(box.top, 3);
    finger(window, "pointermove", 2, 160, 122);
    expect(content.getBoundingClientRect().width).toBeCloseTo(box.width * 2, 0);
    expect(tile.getBoundingClientRect().height).toBe(150);
    expect(log).toEqual(["near"]);
    finger(window, "pointerup", 2, 160, 122);
    finger(window, "pointerup", 1, 80, 122);
    await sleep(700);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect(tile.contains(content)).toBe(true);
    expect(content.querySelector("canvas")).toBe(canvas);
    expect(content.getAttribute("style")).toBe("height:100%;background:teal");
    expect(content.nextElementSibling).toBe(handle);
    expect(log).toEqual(["near", "far"]);
  });

  it("caught on its way back it goes on from where it is", async () => {
    const { content, handle } = mount();
    finger(handle, "pointerdown", 1, 80, 120);
    finger(handle, "pointerdown", 2, 120, 120);
    finger(window, "pointermove", 2, 200, 120);
    finger(window, "pointerup", 2, 200, 120);
    finger(window, "pointerup", 1, 80, 120);
    // Held still, so a slow machine cannot make a step of it.
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 90;
    }
    const width = content.getBoundingClientRect().width;
    expect(width).toBeGreaterThan(210);
    finger(handle, "pointerdown", 1, 80, 120);
    finger(handle, "pointerdown", 2, 120, 120);
    expect(Math.abs(content.getBoundingClientRect().width - width)).toBeLessThan(2);
    finger(window, "pointerup", 2, 120, 120);
    finger(window, "pointerup", 1, 80, 120);
    await sleep(600);
  });

  it("a key makes it big and small, Escape and a click beside it too", async () => {
    const { handle, log, layer, content } = mount();
    handle.focus();
    handle.click();
    await sleep(500);
    const box = content.getBoundingClientRect();
    expect(box.left + box.width / 2).toBeCloseTo(document.documentElement.clientWidth / 2, 0);
    expect(document.activeElement).toBe(handle);
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await sleep(600);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    handle.click();
    layer()!.querySelector<HTMLElement>("[data-zoom-backdrop]")!.click();
    await sleep(600);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect(log.filter((each) => each === "open" || each === "closed")).toEqual(["open", "closed", "open", "closed"]);
  });

  it("a size the app wrote on the tile is there again afterwards", async () => {
    const { tile, layer } = mount();
    zoom!.open();
    await sleep(100);
    zoom!.close();
    await sleep(600);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect([tile.style.width, tile.style.height]).toEqual(["200px", "150px"]);
  });

  it("an overlay of the app lies over the big one: its buttons work, a press beside it closes, Tab reaches it", async () => {
    const { tile, handle, layer } = mount();
    handle.insertAdjacentHTML(
      "afterend",
      '<div data-zoom-overlay hidden style="position:absolute;inset:0;pointer-events:none"><button id="save" style="pointer-events:auto">Save</button></div>',
    );
    const overlay = tile.querySelector<HTMLElement>("[data-zoom-overlay]")!;
    const save = overlay.querySelector<HTMLElement>("#save")!;
    let saved = 0;
    save.addEventListener("click", () => saved++);
    handle.focus();
    handle.click();
    await sleep(400);
    expect(overlay.parentElement).toBe(layer());
    expect(getComputedStyle(overlay).opacity).toBe("1");
    finger(save, "pointerdown", 1, 10, 10);
    finger(save, "pointerup", 1, 10, 10);
    save.click();
    expect([saved, zoom!.isOpen]).toEqual([1, true]);
    const tab = (shiftKey = false) =>
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true }));
    tab();
    expect(document.activeElement).toBe(save);
    expect(zoom!.isOpen).toBe(true);
    tab();
    expect(document.activeElement).toBe(handle);
    tab(true);
    expect(document.activeElement).toBe(save);
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(handle);
    await sleep(600);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect([overlay.parentElement, overlay.hidden, overlay.previousElementSibling]).toEqual([tile, true, handle]);
    handle.click();
    await sleep(300);
    layer()!.querySelector<HTMLElement>("[data-zoom-backdrop]")!.click();
    expect(zoom!.isOpen).toBe(false);
  });

  it("two clicks open it, one does not; two slow ones do not either", async () => {
    const { handle } = mount();
    const click = () => handle.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    click();
    await sleep(400);
    click();
    expect(zoom!.isOpen).toBe(false);
    click();
    expect(zoom!.isOpen).toBe(true);
  });

  it("two taps open it, also when Safari sends no click for the first; a finger that moved is no tap", async () => {
    const { handle, log } = mount();
    const tap = (isMoving = false) => {
      finger(handle, "pointerdown", 1, 60, 120);
      if (isMoving) finger(handle, "pointermove", 1, 60, 150);
      finger(handle, "pointerup", 1, 60, isMoving ? 150 : 120);
    };
    const click = () => handle.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    tap(true);
    tap();
    click();
    expect(log).toEqual([]);
    await sleep(400);
    tap();
    // Only the second one gets a click.
    tap();
    click();
    expect(log).toContain("open");
    zoom!.close();
    await sleep(900);
    // The click of one tap is not one more.
    tap();
    click();
    expect(zoom!.isOpen).toBe(false);
  });
  it("the page scrolls: a big one goes home, to where the tile is now", async () => {
    const { tile, content, layer } = mount();
    zoom!.open();
    await sleep(300);
    scrollTo(0, 50);
    await sleep(60);
    expect(zoom!.isOpen).toBe(false);
    scrollTo(0, 70);
    await sleep(700);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect(content.getBoundingClientRect().top).toBeCloseTo(tile.getBoundingClientRect().top, 3);
  });

  it("stays big when the page tells late about a scroll that ended before it opened", async () => {
    mount();
    scrollTo(0, 50);
    zoom!.open();
    dispatchEvent(new Event("scroll"));
    document.dispatchEvent(new Event("scroll"));
    await sleep(300);
    expect(zoom!.isOpen).toBe(true);
    scrollTo(0, 90);
    await sleep(60);
    expect(zoom!.isOpen).toBe(false);
  });

  it("stays big when the page still scrolls to it while it opens, and goes home to the right place", async () => {
    const { tile, content, layer } = mount();
    zoom!.open();
    scrollTo(0, 50);
    await sleep(300);
    expect(zoom!.isOpen).toBe(true);
    zoom!.close();
    await sleep(700);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect(content.getBoundingClientRect().top).toBeCloseTo(tile.getBoundingClientRect().top, 3);
  });

  it("a trackpad pinch zooms around the pointer and goes back by itself", async () => {
    const { handle, content, layer } = mount();
    const box = content.getBoundingClientRect();
    for (let i = 0; i < 5; i++)
      handle.dispatchEvent(new WheelEvent("wheel", { ctrlKey: true, deltaY: -10, clientX: box.left, clientY: box.top, bubbles: true, cancelable: true }));
    expect(content.getBoundingClientRect().left).toBeCloseTo(box.left, 3);
    expect(content.getBoundingClientRect().width).toBeGreaterThan(box.width * 1.7);
    await sleep(900);
    await vi.waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
  });

  it("taken away while it is off the page, it leaves nothing behind", () => {
    const { content, tile } = mount();
    zoom!.open();
    zoom!.destroy();
    expect(document.querySelector("[data-zoom-layer]")).toBeNull();
    expect(tile.contains(content)).toBe(true);
  });
});
