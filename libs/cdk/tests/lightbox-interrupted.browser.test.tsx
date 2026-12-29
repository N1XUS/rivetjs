// `lightboxMotion` (Chromium), interrupted: opened again while the picture lands, a window that is turned, a small picture that goes away,
// taken off the page in flight, and what a pulled picture may cost.
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Lightbox, type LightboxSlide } from "../lightbox/index.tsx";
import { lightboxMotion } from "../lightbox/motion.ts";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await flush();
  document.body.replaceChildren();
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise(requestAnimationFrame);
const until = async (condition: () => unknown, ms = 4000) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(4);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const overlay = () => $("[data-lightbox-overlay]");
const slide = () => $("[data-lightbox-slide][data-current]")!;
const page = () => $("[data-dialog-page]");
const outer = () => slide().querySelector<HTMLElement>("[data-lightbox-frame]")!;
const flights = () => document.getAnimations().filter((animation) => !(animation instanceof CSSTransition));
const untilOpen = () => until(() => overlay() && !page() && !flights().length && !overlay()!.inert);

const file = (color: string, width: number, height: number) => {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const context = canvas.getContext("2d")!;
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);
  return canvas.toDataURL();
};
async function gallery(props: Record<string, unknown> = {}) {
  const slides: LightboxSlide[] = ["crimson", "seagreen"].map((color) => ({
    src: file(color, 600, 400),
    thumbnail: file(color, 90, 60),
    alt: color,
    width: 600,
    height: 400,
  }));
  const isOpen = signal(false);
  const index = signal(0);
  render(() => (
    <main style={{ padding: "20px" }}>
      {slides.map((each, i) => (
        <button type="button" id={`tile-${i}`} style={{ padding: "0", border: "0" }} onClick={() => isOpen.set(true)}>
          <img src={(each as { thumbnail: string }).thumbnail} alt="" style={{ display: "block", width: "90px", height: "60px" }} />
        </button>
      ))}
      <Lightbox isOpen={isOpen} index={index} slides={slides} motion={lightboxMotion} overlayStyle={{ backgroundColor: "rgb(0 0 0 / 0.9)" }} {...props} />
    </main>
  ));
  await flush();
  return { isOpen, index };
}
const press = async () => {
  $("#tile-0")!.focus();
  $("#tile-0")!.click();
  await until(page);
};
const isClean = () => {
  expect(page()).toBeNull();
  expect([...slide().querySelectorAll<HTMLElement>("[data-lightbox-frame]")].map((box) => box.style.cssText)).toEqual(Array(4).fill("display: contents;"));
  expect(overlay()!.style.opacity).toBe("");
};
const turnWindow = (width: number) => {
  vi.spyOn(window, "innerWidth", "get").mockReturnValue(width);
  dispatchEvent(new Event("resize"));
};

describe("lightbox motion, interrupted", () => {
  it("opened again while the picture lands: it opens and stays", async () => {
    const { isOpen } = await gallery();
    await press();
    await untilOpen();
    isOpen.set(false);
    // On the small one again: only the last fade is left.
    await until(() => overlay() && outer().style.opacity === "0");
    isOpen.set(true);
    await untilOpen();
    isClean();
    await wait(200);
    expect([isOpen(), overlay()!.inert, slide().getBoundingClientRect().width > 100]).toEqual([true, false, true]);
  });

  it("the window gets another width on the way: open at once, and gone at once", async () => {
    const { isOpen } = await gallery();
    await press();
    await wait(60);
    // Another height is a bar of the browser that goes: nothing happens.
    dispatchEvent(new Event("resize"));
    expect(page()).not.toBeNull();
    turnWindow(innerWidth - 40);
    isClean();
    // Only the large picture still comes in over the small one, that is not part of the flight.
    const targets = flights().map((animation) => (animation.effect as KeyframeEffect).target as HTMLElement);
    expect(targets.filter((element) => !element.dataset.status)).toEqual([]);
    isOpen.set(false);
    await until(page);
    await wait(40);
    turnWindow(innerWidth - 40);
    await until(() => !overlay(), 200);
    expect([page(), isOpen()]).toEqual([null, false]);
  });

  it("the small picture is gone when it closes: everything fades where it is, and the page can be used", async () => {
    const { isOpen } = await gallery();
    await press();
    await untilOpen();
    const { top } = slide().getBoundingClientRect();
    $("#tile-0")!.remove();
    isOpen.set(false);
    await until(page);
    await wait(60);
    const carousel = $("[data-lightbox-carousel]")!;
    expect(Number(getComputedStyle(carousel).opacity)).toBeLessThan(1);
    expect(Math.abs(slide().getBoundingClientRect().top - top)).toBeLessThan(1);
    await until(() => !overlay());
    expect([page(), document.querySelector("[inert]")]).toEqual([null, null]);
  });

  it("taken off the page in flight, opening or closing: nothing is left", async () => {
    await gallery();
    await press();
    await wait(50);
    cleanup();
    await wait(400);
    expect([page(), overlay(), flights().length]).toEqual([null, null, 0]);
    const { isOpen } = await gallery();
    await press();
    await untilOpen();
    isOpen.set(false);
    await until(page);
    cleanup();
    await wait(400);
    expect([page(), overlay(), flights().length]).toEqual([null, null, 0]);
  });

  it("closed and opened again in one go: it stays open", async () => {
    const { isOpen } = await gallery();
    await press();
    await wait(80);
    isOpen.set(false);
    await flush();
    isOpen.set(true);
    await flush();
    await untilOpen();
    isClean();
    expect(document.querySelectorAll("[data-lightbox-overlay]")).toHaveLength(1);
  });

  it("a pulled picture reads no layout and no styles per move", async () => {
    await gallery();
    await press();
    await untilOpen();
    const target = slide();
    const { left, top, width, height } = $("[data-lightbox-container]")!.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const send = (type: string, dy: number) =>
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: "touch",
          buttons: type === "pointerup" ? 0 : 1,
          clientX: x,
          clientY: y + dy,
        }),
      );
    send("pointerdown", 0);
    for (let i = 1; i <= 4; i++) {
      await frame();
      send("pointermove", i * 12);
    }
    const styles = vi.spyOn(window, "getComputedStyle");
    const boxes = vi.spyOn(Element.prototype, "getBoundingClientRect");
    for (let i = 5; i <= 24; i++) {
      await frame();
      send("pointermove", i * 4);
    }
    const reads = [styles.mock.calls.length, boxes.mock.calls.length];
    vi.restoreAllMocks();
    send("pointermove", 20);
    send("pointerup", 20);
    expect(reads).toEqual([0, 0]);
  });
});
