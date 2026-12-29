// `lightboxMotion` (Chromium): a picture comes out of its small version on the page and goes back into the one shown last; the large picture is
// loaded on opening and laid over the small one. Whatever is read or written has a case in "whatever it looks like".
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { signal, type Signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Lightbox, LightboxCarousel, LightboxClose, LightboxImage, LightboxNext, LightboxToolbar, type LightboxSlide } from "../lightbox/index.tsx";
import { _setInteractionModality, addWindowFocusTracking, isFocusVisible, setInteractionModality } from "../interactions/focus-visible.tsx";
import { LightboxCounter } from "../lightbox/counter/index.tsx";
import { LightboxInline } from "../lightbox/inline/index.tsx";
import { LightboxVideo } from "../lightbox/video/index.tsx";
import { LightboxZoom, LightboxZoomIn } from "../lightbox/zoom/index.tsx";
import { lightboxMotion } from "../lightbox/motion.ts";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise(requestAnimationFrame);
const until = async (condition: () => unknown, ms = 4000) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(8);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const $$ = <T extends HTMLElement = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];

/** A picture as a file of its own: `size` says how large, the color which one. */
const files = new Map<string, string>();
const picture = async (name: string, width: number, height: number) => {
  const key = `${name} ${width}x${height}`;
  if (!files.has(key)) {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const context = canvas.getContext("2d")!;
    context.fillStyle = name;
    context.fillRect(0, 0, width, height);
    context.fillStyle = "white";
    context.fillRect(width / 4, height / 4, width / 2, height / 2);
    files.set(key, URL.createObjectURL(await new Promise<Blob>((resolve) => canvas.toBlob((blob) => resolve(blob!)))));
  }
  return files.get(key)!;
};
const COLORS = ["crimson", "seagreen", "royalblue", "goldenrod"];

const overlay = () => $("[data-lightbox-overlay]");
const container = () => $("[data-lightbox-container]")!;
const slide = () => $("[data-lightbox-slide][data-current]")!;
const boxed = () => slide().querySelector<HTMLElement>("[data-lightbox-picture]")!;
const large = () => slide().querySelector<HTMLImageElement>("img:not([data-lightbox-small])")!;
const small = () => slide().querySelector<HTMLImageElement>("[data-lightbox-small]");
const thumb = (index: number) => $(`#thumb-${index}`)!;
const page = () => $("[data-dialog-page]");
const button = (action: string) => $<HTMLButtonElement>(`[data-action="${action}"]`)!;
const frames = () => [...slide().querySelectorAll<HTMLElement>("[data-lightbox-frame]")];
const opacityOf = (element: Element) => Number(getComputedStyle(element).opacity);
const flights = () => document.getAnimations().filter((animation) => !(animation instanceof CSSTransition));
const isFlying = () => !!page();
const untilThere = async () => {
  await until(() => overlay() && !isFlying() && !flights().length);
  await frame();
};
/** Everything that moves, held at `ms`. */
const holdAt = (ms: number) => {
  for (const animation of flights()) {
    animation.pause();
    animation.currentTime = Math.min(ms, Number(animation.effect!.getComputedTiming().endTime) - 0.01);
  }
};
const release = () => flights().forEach((animation) => animation.play());
/** What is seen of the picture: its own box, cut by everything around it. */
const seen = () => {
  let { left, top, right, bottom } = boxed().getBoundingClientRect();
  for (const box of frames()) {
    if (getComputedStyle(box).overflowX !== "clip") continue;
    const cut = box.getBoundingClientRect();
    [left, top, right, bottom] = [Math.max(left, cut.left), Math.max(top, cut.top), Math.min(right, cut.right), Math.min(bottom, cut.bottom)];
  }
  return new DOMRect(left, top, right - left, bottom - top);
};
const isNear = (a: DOMRect, b: DOMRect, by = 1) => {
  for (const side of ["left", "top", "right", "bottom"] as const)
    expect(Math.abs(a[side] - b[side]), `${side}: ${a[side]} and ${b[side]}`).toBeLessThanOrEqual(by);
};
const press = (element: Element) => {
  (element as HTMLElement).focus();
  (element as HTMLElement).click();
};
const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType: "touch",
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    }),
  );
async function drag(dx: number, dy: number, { steps = 6, isLetGo = true } = {}) {
  const { left, top, width, height } = container().getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  const target = slide();
  pointer(target, "pointerdown", x, y);
  for (let i = 1; i <= steps; i++) {
    await frame();
    pointer(target, "pointermove", x + (dx * i) / steps, y + (dy * i) / steps);
  }
  if (isLetGo) pointer(target, "pointerup", x + dx, y + dy);
  await flush();
}

interface Options {
  /** Styles of the gallery, its buttons, its pictures and the overlay. */
  gallery?: string;
  tile?: string;
  img?: string;
  overlayStyle?: Record<string, string>;
  /** Sizes of the large picture, and of the small one. */
  width?: number;
  height?: number;
  smallWidth?: number;
  smallHeight?: number;
  slide?: (slide: LightboxSlide, index: number) => LightboxSlide;
  props?: Record<string, unknown>;
  children?: () => unknown;
  thumbs?: (index: number) => string;
}
async function gallery(options: Options = {}): Promise<{ isOpen: Signal<boolean>; index: Signal<number>; slides: LightboxSlide[] }> {
  const { width = 900, height = 600, smallWidth = 90, smallHeight = 60 } = options;
  const slides: LightboxSlide[] = [];
  const thumbs: string[] = [];
  for (const [i, color] of COLORS.entries()) {
    const thumbnail = await picture(color, smallWidth, smallHeight);
    thumbs.push(options.thumbs?.(i) ?? thumbnail);
    const made: LightboxSlide = { src: await picture(color, width, height), thumbnail, alt: color, width, height };
    slides.push(options.slide?.(made, i) ?? made);
  }
  const isOpen = signal(false);
  const index = signal(0);
  const open = (i: number) => {
    index.set(i);
    isOpen.set(true);
  };
  const css = (text = "") =>
    Object.fromEntries(
      text
        .split(";")
        .filter(Boolean)
        .map((part) => part.split(/:(.*)/s).slice(0, 2)),
    );
  render(() => (
    <main style={{ padding: "20px" }}>
      <div style={css(`display:grid;grid-template-columns:repeat(2, 90px);gap:12px;${options.gallery ?? ""}`)}>
        {thumbs.map((src, i) => (
          <button type="button" id={`tile-${i}`} style={css(`padding:0;border:0;display:block;height:90px;${options.tile ?? ""}`)} onClick={() => open(i)}>
            <img id={`thumb-${i}`} src={src} alt="" style={css(`display:block;width:100%;height:100%;object-fit:cover;${options.img ?? ""}`)} />
          </button>
        ))}
      </div>
      <Lightbox
        isOpen={isOpen}
        index={index}
        slides={slides}
        motion={lightboxMotion}
        controller={{ closeOnPullDown: true }}
        overlayStyle={{ backgroundColor: "rgb(0 0 0 / 0.9)", ...options.overlayStyle }}
        {...options.props}
      >
        {options.children as never}
      </Lightbox>
    </main>
  ));
  await flush();
  await until(() => $$<HTMLImageElement>("main img").every((image) => image.complete));
  return { isOpen, index, slides };
}

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await flush();
  document.body.replaceChildren();
  document.documentElement.removeAttribute("dir");
  scrollTo(0, 0);
});

/** Nothing of the motion is left. */
const isClean = () => {
  expect(page()).toBeNull();
  expect(frames().map((box) => box.style.cssText)).toEqual(Array(4).fill("display: contents;"));
  expect(boxed().style.transform + boxed().style.left + boxed().style.opacity).toBe("");
  expect(overlay()!.style.opacity).toBe("");
  expect([...container().children].map((element) => (element as HTMLElement).style.opacity).join("")).toBe("");
};

describe("a picture out of its small one", () => {
  it("begins exactly where the small one is, cut like it, and ends where the slide has it", async () => {
    await gallery();
    press($("#tile-1")!);
    await until(isFlying);
    holdAt(0);
    isNear(seen(), thumb(1).getBoundingClientRect());
    // The same picture at the same size: the middle of both lies in one place, the small one is as high as its tile.
    expect(Math.abs(boxed().getBoundingClientRect().height - 90)).toBeLessThan(1);
    expect(opacityOf(page()!)).toBe(0);
    release();
    await untilThere();
    isClean();
    const { width, height } = boxed().getBoundingClientRect();
    expect(width / height).toBeCloseTo(1.5, 1);
    expect(container().dataset.gesture).toBeUndefined();
  });

  it("leaves every small picture alone, the pressed one included", async () => {
    const { isOpen } = await gallery();
    const looks = () =>
      $$("main button, main button img").map((element) => `${element.style.cssText}|${opacityOf(element)}|${getComputedStyle(element).visibility}`);
    const before = looks();
    press($("#tile-0")!);
    await until(isFlying);
    expect(looks()).toEqual(before);
    await untilThere();
    expect(looks()).toEqual(before);
    isOpen.set(false);
    await wait(60);
    expect(looks()).toEqual(before);
    await until(() => !overlay());
    expect(looks()).toEqual(before);
  });

  it("goes back into the small one of the picture shown last and gives it the focus", async () => {
    const { isOpen } = await gallery();
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    button("next").click();
    await flush();
    button("next").click();
    await untilThere();
    await until(() => $("[data-lightbox-carousel]")!.style.transform === "");
    isOpen.set(false);
    await until(isFlying);
    await flush();
    expect(document.activeElement?.id).toBe("tile-2");
    holdAt(10_000);
    isNear(seen(), thumb(2).getBoundingClientRect());
    release();
    await until(() => !overlay());
    expect(document.activeElement?.id).toBe("tile-2");
  });

  it("gives the focus back to a button without a picture that opened it", async () => {
    const { isOpen } = await gallery();
    const all = document.body.appendChild(document.createElement("button"));
    all.id = "view-all";
    all.onclick = () => isOpen.set(true);
    try {
      press(all);
      await until(isFlying);
      await untilThere();
      button("next").click();
      await untilThere();
      isOpen.set(false);
      await until(() => !overlay());
      await frame();
      expect(document.activeElement?.id).toBe("view-all");
    } finally {
      all.remove();
    }
  });

  it("knows that a finger opened it when nothing else on the page asks for that", async () => {
    addWindowFocusTracking()();
    _setInteractionModality(null);
    const loader = window as Window & { __rvIM?: string };
    loader.__rvIM = "touch";
    const { isOpen } = await gallery();
    $("#tile-0")!.click();
    await until(isFlying);
    await untilThere();
    delete loader.__rvIM;
    expect(isFocusVisible()).toBe(false);
    isOpen.set(false);
    await until(() => !overlay());
  });

  it("shows a focus ring there only to somebody with a keyboard", async () => {
    for (const modality of ["pointer", "keyboard"] as const) {
      const { isOpen } = await gallery();
      press($("#tile-0")!);
      await until(isFlying);
      await untilThere();
      const options: (FocusOptions | undefined)[] = [];
      const tile = $("#tile-1")!;
      tile.focus = function (this: HTMLElement, given?: FocusOptions) {
        options.push(given);
        HTMLElement.prototype.focus.call(this, given);
      };
      button("next").click();
      await untilThere();
      setInteractionModality(modality);
      isOpen.set(false);
      await until(() => !overlay());
      expect(document.activeElement).toBe(tile);
      expect(options[0]).toMatchObject({ focusVisible: modality === "keyboard" });
      cleanup();
    }
  });

  it("scrolls the small one into view first", async () => {
    const { isOpen, index } = await gallery({ gallery: "gap:900px 12px" });
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    index.set(3);
    await flush();
    expect(thumb(3).getBoundingClientRect().top).toBeGreaterThan(innerHeight);
    isOpen.set(false);
    await until(isFlying);
    expect(thumb(3).getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight + 1);
    holdAt(10_000);
    isNear(seen(), thumb(3).getBoundingClientRect());
    release();
    await until(() => !overlay());
  });

  it("only gets lighter while it closes, and is gone at once", async () => {
    const { isOpen } = await gallery();
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    isOpen.set(false);
    const lights: number[] = [];
    while (overlay()) {
      const layer = page();
      if (layer) lights.push(opacityOf(layer));
      // The overlay itself never paints the page again.
      if (layer) expect(getComputedStyle(overlay()!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
      await frame();
    }
    expect(lights.length).toBeGreaterThan(5);
    for (let i = 1; i < lights.length; i++) expect(lights[i]!).toBeLessThanOrEqual(lights[i - 1]! + 0.001);
    expect(lights.at(-1)).toBe(0);
    expect(page()).toBeNull();
  });

  for (const ground of ["rgb(0, 0, 0)", "rgb(40, 20, 0)", "rgb(0 0 0 / 0.5)"])
    it(`the ground comes and goes with the picture, whatever its colour (${ground})`, async () => {
      const { isOpen } = await gallery({ overlayStyle: { backgroundColor: ground } });
      const lights = async (isDone: () => boolean): Promise<number[]> => {
        const seen: number[] = [];
        while (!isDone()) {
          const layer = page();
          if (overlay() && (layer || isFlying())) {
            expect(getComputedStyle(overlay()!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
            seen.push(opacityOf(layer!));
          }
          await frame();
        }
        return seen;
      };
      press($("#tile-0")!);
      await until(isFlying);
      const coming = await lights(() => !isFlying());
      expect(coming.filter((light) => light > 0.05 && light < 0.95).length).toBeGreaterThan(3);
      isOpen.set(false);
      const going = await lights(() => !overlay());
      expect(going.filter((light) => light > 0.05 && light < 0.95).length).toBeGreaterThan(3);
      expect(going.at(-1)).toBe(0);
    });

  it("turns round where it is", async () => {
    const { isOpen } = await gallery();
    press($("#tile-0")!);
    await until(isFlying);
    await wait(90);
    const before = seen();
    isOpen.set(false);
    await flush();
    const after = seen();
    expect(Math.abs(after.width - before.width)).toBeLessThan(before.width * 0.35);
    expect(after.width).toBeGreaterThan(95);
    await wait(40);
    isOpen.set(true);
    await untilThere();
    isClean();
    expect(overlay()!.inert).toBe(false);
  });

  it("another small picture pressed while the first one closes opens that one", async () => {
    const { isOpen } = await gallery();
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    isOpen.set(false);
    await wait(60);
    const light = opacityOf(page()!);
    press($("#tile-3")!);
    await until(() => slide().dataset.index === "3" && isFlying());
    expect(opacityOf(page()!)).toBeGreaterThan(light * 0.5);
    holdAt(0);
    isNear(seen(), thumb(3).getBoundingClientRect(), 1.5);
    release();
    await untilThere();
    isClean();
    expect(large().alt).toBe("goldenrod");
  });

  it("fades when there is no small one", async () => {
    const { isOpen } = await gallery({ props: { origin: () => null } });
    isOpen.set(true);
    await until(isFlying);
    holdAt(0);
    expect(opacityOf($("[data-lightbox-carousel]")!)).toBe(0);
    release();
    await untilThere();
    isClean();
    isOpen.set(false);
    await until(() => !overlay());
  });

  it("does not move when it is open from the start, and nothing moves at rest", async () => {
    await gallery({ props: { isOpen: undefined, defaultOpen: true } });
    await until(overlay);
    expect(isFlying()).toBe(false);
    // Only the large picture is laid over the small one.
    await until(() => !small());
    await frame();
    expect(flights()).toEqual([]);
    isClean();
  });

  it("is over at once with less motion", async () => {
    const real = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query) =>
      query.includes("reduced-motion") ? ({ matches: true, addEventListener() {}, removeEventListener() {} } as never) : real(query),
    );
    const { isOpen } = await gallery();
    press($("#tile-0")!);
    await until(() => overlay() && flights().length);
    expect(page()).toBeNull();
    expect(flights().every((animation) => Number(animation.effect!.getTiming().duration) <= 100)).toBe(true);
    await untilThere();
    isOpen.set(false);
    await until(() => !overlay(), 600);
  });

  it("leaves it to an animation of the app", async () => {
    const style = document.head.appendChild(document.createElement("style"));
    style.textContent = "@keyframes own { from { opacity: 0 } } .own[data-entering] { animation: own 50ms }";
    await gallery({ props: { overlayClass: "own" } });
    press($("#tile-0")!);
    await until(overlay);
    await flush();
    expect(page()).toBeNull();
    expect(overlay()!.hasAttribute("data-motion")).toBe(false);
    await untilThere();
    style.remove();
  });

  it("a video comes out of the place of its poster and is not loaded again", async () => {
    const poster = await picture("crimson", 90, 60);
    const { isOpen } = await gallery({
      slide: (made, i) => (i === 0 ? { type: "video", poster, sources: [], width: 900, height: 600 } : made),
      children: () => <LightboxCarousel>{(item) => (item.type === "video" ? <LightboxVideo /> : <LightboxImage />)}</LightboxCarousel>,
    });
    press($("#tile-0")!);
    await until(isFlying);
    const video = slide().querySelector("video")!;
    const parent = video.parentElement;
    holdAt(0);
    const [from, to] = [video.getBoundingClientRect(), thumb(0).getBoundingClientRect()];
    expect(Math.abs(from.left + from.width / 2 - to.left - to.width / 2)).toBeLessThan(1);
    expect(opacityOf(video)).toBe(0);
    release();
    await untilThere();
    expect(video.style.transform + video.style.opacity).toBe("");
    expect(video.parentElement === parent).toBe(true);
    isOpen.set(false);
    await until(() => !overlay());
  });

  it("goes back from a zoom", async () => {
    const { isOpen } = await gallery({
      width: 3000,
      height: 2000,
      props: { animation: { zoom: 0 } },
      children: () => (
        <>
          <LightboxCarousel />
          <LightboxZoom />
          <LightboxToolbar>
            <LightboxZoomIn />
            <LightboxClose />
          </LightboxToolbar>
        </>
      ),
    });
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    await until(() => !button("zoom-in").disabled);
    button("zoom-in").click();
    await flush();
    const before = boxed().getBoundingClientRect();
    isOpen.set(false);
    await until(isFlying);
    holdAt(0);
    isNear(boxed().getBoundingClientRect(), before);
    holdAt(10_000);
    isNear(seen(), thumb(0).getBoundingClientRect());
    release();
    await until(() => !overlay());
  });
});

describe("the large picture", () => {
  const started = () =>
    $$<HTMLImageElement>("[data-lightbox-slide]").map((element) => !!element.querySelector("img:not([data-lightbox-small])")!.getAttribute("src"));
  /** Decoding is the last thing a picture waits for. */
  const slowDown = () => {
    const waiting: (() => void)[] = [];
    vi.spyOn(HTMLImageElement.prototype, "decode").mockImplementation(() => new Promise<void>((resolve) => waiting.push(resolve)));
    return () => waiting.splice(0).forEach((resolve) => resolve());
  };

  it("is not asked for before the slide is open; then the current one, then the ones next to it", async () => {
    const go = slowDown();
    await gallery({ props: { carousel: { finite: true } } });
    expect($("[data-lightbox-slide]")).toBeNull();
    press($("#tile-1")!);
    await until(overlay);
    await wait(80);
    expect(started()).toEqual([false, true, false, false]);
    expect(small()!.src).toBe((thumb(1) as HTMLImageElement).src);
    await until(() => large().complete);
    go();
    await until(() => started()[0]);
    // The one after the next is not near yet.
    expect(started()).toEqual([true, true, true, false]);
  });

  it("is laid over the small one when nothing moves any more", async () => {
    const go = slowDown();
    await gallery();
    press($("#tile-0")!);
    await until(() => overlay() && large().complete && large().naturalWidth);
    await wait(20);
    expect(isFlying()).toBe(true);
    go();
    await wait(30);
    expect(isFlying()).toBe(true);
    expect(opacityOf(large())).toBe(0);
    expect(opacityOf(small()!)).toBe(1);
    await until(() => !small());
    expect(isFlying()).toBe(false);
    expect(opacityOf(large())).toBe(1);
  });

  it("shows a circle after half a second, beside the counter when there is one", async () => {
    const go = slowDown();
    await gallery({
      children: () => (
        <>
          <LightboxCarousel>{() => <LightboxImage loading={<i id="own-circle" />} />}</LightboxCarousel>
          <LightboxCounter loading={<i id="circle" />} />
        </>
      ),
    });
    press($("#tile-0")!);
    await until(overlay);
    await wait(300);
    expect($("#circle")).toBeNull();
    await until(() => $("#circle"));
    expect($("#own-circle")).toBeNull();
    go();
    await until(() => !$("#circle"));
    await until(() => !small());
  });

  it("the small one stays when the large one fails, with a mark; looked at again, it is tried again", async () => {
    let isBroken = true;
    const { slides } = await gallery({
      slide: (made, i) => (i === 0 ? { ...made, src: "/nothing-here.png" } : made),
      children: () => (
        <>
          <LightboxCarousel>{() => <LightboxImage error={<i id="broken" />} />}</LightboxCarousel>
          <LightboxNext />
        </>
      ),
    });
    press($("#tile-0")!);
    await until(() => $("#broken"));
    expect(slide().contains($("#broken"))).toBe(true);
    expect(small()).not.toBeNull();
    expect(opacityOf(small()!)).toBe(1);
    await untilThere();
    const broken = large();
    const tries = vi.fn();
    new MutationObserver(() => broken.getAttribute("src") && tries()).observe(broken, { attributes: true, attributeFilter: ["src"] });
    button("next").click();
    await untilThere();
    container().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await until(() => tries.mock.calls.length);
    isBroken = false;
    expect(isBroken || slides.length).toBe(4);
  });

  it("one file for both is one picture", async () => {
    await gallery({ smallWidth: 900, smallHeight: 600 });
    press($("#tile-0")!);
    await until(isFlying);
    expect(small()).toBeNull();
    expect(opacityOf(large())).toBe(1);
    await untilThere();
  });

  it("one that was seen already is there at once when a lightbox in the page is drawn again", async () => {
    const src = await picture("crimson", 900, 600);
    const seenBefore = document.body.appendChild(Object.assign(new Image(), { src }));
    await seenBefore.decode();
    const slides = [{ src, thumbnail: await picture("crimson", 90, 60), alt: "crimson", width: 900, height: 600 }];
    render(() => <LightboxInline slides={slides} style={{ height: "300px" }} />);
    await flush();
    expect(small()).toBeNull();
    expect(opacityOf(large())).toBe(1);
  });

  it("without a size it takes the shape of the small one", async () => {
    await gallery({ slide: (made) => ({ ...made, width: undefined, height: undefined }) });
    press($("#tile-0")!);
    await until(isFlying);
    holdAt(0);
    isNear(seen(), thumb(0).getBoundingClientRect());
    release();
    await untilThere();
    const { width, height } = boxed().getBoundingClientRect();
    expect(width / height).toBeCloseTo(1.5, 1);
  });
});

describe("in the hand", () => {
  it("follows the finger without a jump and lets the page through", async () => {
    await gallery();
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    const before = boxed().getBoundingClientRect();
    await drag(0, 100, { isLetGo: false, steps: 10 });
    const now = boxed().getBoundingClientRect();
    expect(now.top + now.height / 2 - before.top - before.height / 2).toBeCloseTo(92, 0);
    expect(opacityOf(page()!)).toBeLessThan(0.9);
    // Back to where it was: open as before.
    const { left, top, width, height } = container().getBoundingClientRect();
    await wait(120);
    pointer(slide(), "pointermove", left + width / 2, top + height / 2 + 60);
    pointer(slide(), "pointerup", left + width / 2, top + height / 2 + 60);
    await untilThere();
    await until(() => slide().style.transform === "");
    isClean();
  });

  it("thrown down it goes from the finger into the small one", async () => {
    const { isOpen } = await gallery();
    press($("#tile-2")!);
    await until(isFlying);
    await untilThere();
    await drag(20, 200, { isLetGo: false });
    const held = seen();
    const light = opacityOf(page()!);
    const { left, top, width, height } = container().getBoundingClientRect();
    pointer(slide(), "pointerup", left + width / 2 + 20, top + height / 2 + 200);
    await flush();
    expect(isOpen()).toBe(false);
    const after = seen();
    expect(Math.abs(after.left - held.left) + Math.abs(after.top - held.top)).toBeLessThan(60);
    expect(opacityOf(page()!)).toBeLessThanOrEqual(light + 0.001);
    let last = after;
    while (overlay() && slide()) {
      last = seen();
      await frame();
    }
    isNear(last, thumb(2).getBoundingClientRect(), 2);
  });

  it("stays open when the app says so", async () => {
    await gallery({ props: { isOpen: () => true, controller: { closeOnPullDown: true } } });
    await until(overlay);
    await drag(0, 220);
    await until(() => slide().style.transform === "" && !page());
    isClean();
  });

  /** Where the middle of a slide is from the middle of the lightbox. */
  const offsetOf = (element: Element) => {
    const [box, room] = [element.getBoundingClientRect(), container().getBoundingClientRect()];
    return box.left + box.width / 2 - room.left - room.width / 2;
  };
  const opened = async (options?: Parameters<typeof gallery>[0]) => {
    const all = await gallery(options);
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    return all;
  };
  /** Every frame until nothing moves: where the slide that comes and the one that leaves are, and how visible. */
  const watch = async (into: () => Element, out: Element) => {
    const seen: { into: number; out: number; came: number; left: number }[] = [];
    do {
      await frame();
      seen.push({ into: offsetOf(into()), out: offsetOf(out), came: opacityOf(into()), left: opacityOf(out) });
    } while (flights().length && seen.length < 200);
    return seen;
  };
  const noStyles = () => $$("[data-lightbox-carousel], [data-lightbox-carousel] > *").every((element) => !element.style.transform && !element.style.opacity);

  for (const dir of ["ltr", "rtl"] as const)
    it(`a button turns the page the short way, one picture after the other, ${dir}`, async () => {
      document.documentElement.dir = dir;
      await opened();
      const out = slide();
      button("next").click();
      await flush();
      expect(slide()).not.toBe(out);
      const seen = await watch(slide, out);
      const side = dir === "rtl" ? -1 : 1;
      expect(seen[0]!.into * side).toBeGreaterThan(20);
      for (const { into, out: gone, came, left } of seen) {
        expect(into * side).toBeGreaterThan(-1);
        expect(into * side).toBeLessThan(161);
        // Two pictures through each other are none.
        if (Math.abs(gone) < 170) expect(Math.min(came, left)).toBeLessThan(0.3);
      }
      expect(seen.some(({ out: x, left }) => left > 0.1 && x * side < -1)).toBe(true);
      await until(noStyles);
      expect(offsetOf(slide())).toBeCloseTo(0, 0);
      expect(container().dataset.gesture ?? "").toBe("");
    });

  it("a page that turns can be turned back, from where it is", async () => {
    await opened();
    const first = slide();
    button("next").click();
    await flush();
    await wait(170);
    const second = slide();
    const [x, opacity] = [offsetOf(second), opacityOf(second)];
    button("prev").click();
    await flush();
    expect(slide()).toBe(first);
    expect(Math.abs(offsetOf(second) - x)).toBeLessThan(25);
    expect(opacityOf(second)).toBeLessThan(opacity + 0.25);
    await until(noStyles);
    expect(offsetOf(first)).toBeCloseTo(0, 0);
  });

  it("two presses in one go turn once, by two pages", async () => {
    await opened();
    button("next").click();
    button("next").click();
    await flush();
    await until(noStyles);
    expect(slide().dataset.index).toBe("2");
    expect(offsetOf(slide())).toBeCloseTo(0, 0);
  });

  it("a page that is no longer drawn is seen until it has faded", async () => {
    await opened({ props: { carousel: { preload: 0 } } });
    const out = slide();
    button("next").click();
    await flush();
    await frame();
    expect(out.isConnected).toBe(true);
    expect(out.inert).toBe(true);
    expect($$("[data-lightbox-slide]")).toHaveLength(1);
    await until(() => !out.isConnected);
    await until(noStyles);
  });

  it("closed on the way, nothing is left", async () => {
    const { isOpen } = await opened();
    button("next").click();
    await flush();
    await wait(50);
    isOpen.set(false);
    await until(() => !overlay());
    expect(page()).toBeNull();
  });

  it("is over at once without time", async () => {
    await opened({ props: { animation: { navigation: 0 } } });
    button("next").click();
    await flush();
    expect(flights()).toHaveLength(0);
    expect(noStyles()).toBe(true);
    expect(offsetOf(slide())).toBeCloseTo(0, 0);
  });

  it("a page that turns can be caught", async () => {
    await opened();
    button("next").click();
    await flush();
    await wait(60);
    const track = $("[data-lightbox-carousel]")!;
    const at = () => offsetOf(slide());
    const { left, top, width, height } = container().getBoundingClientRect();
    pointer(slide(), "pointerdown", left + width / 2, top + height / 2);
    pointer(slide(), "pointermove", left + width / 2 - 9, top + height / 2);
    const caught = at();
    expect(caught).toBeGreaterThan(5);
    expect(flights()).toHaveLength(0);
    await wait(80);
    expect(at()).toBeCloseTo(caught, 0);
    pointer(slide(), "pointermove", left + width / 2 - 19, top + height / 2);
    expect(at()).toBeCloseTo(caught - 10, 0);
    pointer(slide(), "pointerup", left + width / 2 - 19, top + height / 2);
    await until(() => track.style.transform === "");
  });

  it("the end of a finite carousel gives way less and less", async () => {
    await gallery({ props: { carousel: { finite: true } } });
    press($("#tile-0")!);
    await until(isFlying);
    await untilThere();
    await drag(200, 0, { isLetGo: false });
    const { m41 } = new DOMMatrixReadOnly(getComputedStyle($("[data-lightbox-carousel]")!).transform);
    expect(m41).toBeGreaterThan(20);
    expect(m41).toBeLessThan(150);
  });
});

describe("whatever it looks like", () => {
  const STYLES: Record<string, Options> = {
    "round tiles": { img: "border-radius:50%" },
    "a tile that cuts": { tile: "overflow:hidden;border-radius:24px" },
    "a border and paddings": { tile: "border:5px solid red", img: "padding:6px;border:2px solid blue;box-sizing:border-box" },
    "another part of the picture": { img: "object-position:10% 80%" },
    "a whole small picture": { img: "object-fit:contain" },
    "a high picture": { width: 500, height: 1100, smallWidth: 50, smallHeight: 110 },
    "a wide one": { width: 2000, height: 300, smallWidth: 200, smallHeight: 30 },
    "a square small one of a wide picture": { smallWidth: 80, smallHeight: 80 },
    "a page with zoom": { gallery: "zoom:1.4" },
    "an overlay with zoom": { overlayStyle: { zoom: "1.25" } },
    "paddings and gaps of its own": { props: { carousel: { padding: "60px", spacing: "10px" } } },
    "a picture that fills the slide": { props: { carousel: { imageFit: "cover", padding: 0 } }, width: 900, height: 700 },
    "a corner of its own": { children: () => <LightboxCarousel>{() => <LightboxImage style={{ borderRadius: "30px" }} />}</LightboxCarousel> },
    "a transformed gallery": { gallery: "transform:scale(0.8) translate(30px, 10px)" },
    "a scrolled list": { gallery: "height:120px;overflow:auto;width:210px" },
  };
  for (const dir of ["ltr", "rtl"])
    for (const [name, options] of Object.entries(STYLES))
      it(`${name}, ${dir}`, async () => {
        document.documentElement.dir = dir;
        const { isOpen } = await gallery(options);
        press($("#tile-1")!);
        await until(isFlying);
        holdAt(0);
        const image = thumb(1).getBoundingClientRect();
        const now = seen();
        // Within the small one, and as large as what is seen of it.
        expect(now.left).toBeGreaterThanOrEqual(image.left - 1);
        expect(now.top).toBeGreaterThanOrEqual(image.top - 1);
        expect(now.right).toBeLessThanOrEqual(image.right + 1);
        expect(now.bottom).toBeLessThanOrEqual(image.bottom + 1);
        if (name !== "a whole small picture" && name !== "a border and paddings") isNear(now, image);
        holdAt(10_000);
        const end = boxed().getBoundingClientRect();
        release();
        await untilThere();
        isClean();
        isNear(boxed().getBoundingClientRect(), end);
        isOpen.set(false);
        await until(isFlying);
        holdAt(0);
        isNear(boxed().getBoundingClientRect(), end);
        holdAt(10_000);
        isNear(seen(), now, 1.5);
        release();
        await until(() => !overlay());
      });
});
