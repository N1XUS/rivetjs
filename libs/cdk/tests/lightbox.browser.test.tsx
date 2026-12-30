// Behaviour tests (Chromium, client render) for `@rivetjs/cdk/lightbox` core. Cases ported from yet-another-react-lightbox
// (test/unit/Lightbox.spec.ts, v3.32.2, MIT, © Igor Danchenko): open prop, basic controls, index prop, navigation buttons,
// wheel navigation. Rivet: keyboard + RTL, Escape, focus trap + restore, swipe (finish / cancel / finite edge), pull to
// close, backdrop click, preload window, lifecycle callbacks, controlled index, house-motion settle.
import { afterEach, describe, expect, it, vi } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Lightbox, LightboxCarousel, LightboxClose, LightboxNext, LightboxPrevious, LightboxToolbar, type LightboxSlide } from "../lightbox/index.tsx";

afterEach(() => cleanup());

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean, ms = 3000) => {
  const end = performance.now() + ms;
  while (!check()) {
    if (performance.now() > end) throw new Error("timed out");
    await sleep(16);
  }
};
const svg = (label: string, w = 400, h = 300) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#888"/><text x="10" y="40">${label}</text></svg>`)}`;
const slides: LightboxSlide[] = [1, 2, 3, 4, 5].map((i) => ({ src: svg(`image${i}`), alt: `image${i}`, width: 400, height: 300 }));

const q = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const current = () => q<HTMLImageElement>("[data-lightbox-slide][data-current] img")?.alt;
const button = (action: string) => q<HTMLButtonElement>(`[data-action="${action}"]`)!;
const container = () => q<HTMLElement>("[data-lightbox-container]")!;
const transform = () => q<HTMLElement>("[data-lightbox-carousel]")!.style.transform;
const settled = () => until(() => transform() === "");

async function open(props: Record<string, unknown> = {}, children?: () => unknown) {
  const isOpen = signal(true);
  render(() => (
    <Lightbox isOpen={isOpen} slides={slides} {...props}>
      {children as never}
    </Lightbox>
  ));
  for (let i = 0; i < 3; i++) await flush();
  await until(() => !!q("[data-lightbox-container]"));
  return isOpen;
}

const pointer = (target: EventTarget, type: string, x: number, y: number, id = 1) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: id,
      pointerType: "mouse",
      button: 0,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    }),
  );

async function drag(dx: number, dy: number, steps = 6, delay = 16) {
  const el = q("[data-lightbox-slide][data-current]")!;
  const r = container().getBoundingClientRect();
  const x = r.left + r.width / 2,
    y = r.top + r.height / 2;
  pointer(el, "pointerdown", x, y);
  for (let i = 1; i <= steps; i++) {
    pointer(el, "pointermove", x + (dx * i) / steps, y + (dy * i) / steps);
    if (delay) await sleep(delay);
  }
  pointer(el, "pointerup", x + dx, y + dy);
  await flush();
}

describe("Lightbox (YARL Lightbox.spec)", () => {
  it("respects open prop", async () => {
    const isOpen = signal(false);
    render(() => <Lightbox isOpen={isOpen} slides={slides} />);
    await flush();
    expect(q("[data-lightbox-container]")).toBeNull();
    isOpen.set(true);
    for (let i = 0; i < 3; i++) await flush();
    expect(q("[data-lightbox-container]")).not.toBeNull();
    expect(container().getAttribute("role")).toBe("dialog");
    expect(container().getAttribute("aria-label")).toBe("Lightbox");
  });

  it("presents basic controls", async () => {
    await open();
    expect(button("close").getAttribute("aria-label")).toBe("Close");
    expect(button("prev").getAttribute("aria-label")).toBe("Previous");
    expect(button("next").getAttribute("aria-label")).toBe("Next");
    expect(q("[data-lightbox-carousel]")!.getAttribute("aria-roledescription")).toBe("carousel");
  });

  it("respects index prop", async () => {
    for (const index of [0, 2, 4]) {
      await open({ index });
      expect(current()).toBe(`image${index + 1}`);
      cleanup();
    }
  });

  it("provides navigation buttons (wraps around)", async () => {
    await open();
    button("next").click();
    await flush();
    expect(current()).toBe("image2");
    button("prev").click();
    button("prev").click();
    await flush();
    expect(current()).toBe("image5");
  });

  it("supports wheel navigation", async () => {
    await open();
    const wheel = (deltaX: number, deltaY = 0, ctrlKey = false) =>
      container().dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaX, deltaY, ctrlKey }));
    // vertical / ctrl / small intents do nothing
    wheel(0, 100);
    wheel(100, 0, true);
    wheel(10);
    await flush();
    expect(current()).toBe("image1");
    // intent > 30 px starts the swipe, > 20 % of the width finishes it
    wheel(40);
    for (let i = 0; i < 20; i++) wheel(60);
    await flush();
    expect(current()).toBe("image2");
  });
});

describe("Lightbox: keyboard, focus, Escape", () => {
  it("ArrowRight / ArrowLeft navigate (throttled), RTL mirrors", async () => {
    await open({ animation: { swipe: 0 } });
    const key = (k: string) => container().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    key("ArrowRight");
    await flush();
    expect(current()).toBe("image2");
    key("ArrowLeft");
    await flush();
    expect(current()).toBe("image1");
    cleanup();
    document.documentElement.dir = "rtl";
    try {
      await open({ animation: { swipe: 0 } });
      key("ArrowLeft");
      await flush();
      expect(current()).toBe("image2");
    } finally {
      document.documentElement.dir = "";
    }
  });

  it("focuses the container, traps Tab and restores focus on close", async () => {
    const trigger = document.createElement("button");
    trigger.textContent = "open";
    document.body.append(trigger);
    trigger.focus();
    const isOpen = signal(false);
    render(() => <Lightbox isOpen={isOpen} slides={slides} />);
    isOpen.set(true);
    for (let i = 0; i < 3; i++) await flush();
    await until(() => document.activeElement === container());
    // everything outside is inert
    expect(trigger.closest("[inert]") !== null || trigger.inert).toBe(true);
    isOpen.set(false);
    await until(() => !q("[data-lightbox-container]"));
    await until(() => document.activeElement === trigger);
    trigger.remove();
  });

  it("Escape closes (closeOnEscape) and calls onOpenChange", async () => {
    const onOpenChange = vi.fn();
    render(() => <Lightbox defaultOpen onOpenChange={onOpenChange} slides={slides} />);
    for (let i = 0; i < 3; i++) await flush();
    await until(() => document.activeElement === container());
    container().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closeOnEscape: false keeps it open", async () => {
    const isOpen = await open({ controller: { closeOnEscape: false } });
    container().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await flush();
    expect(isOpen()).toBe(true);
  });

  it("Close button closes", async () => {
    const isOpen = await open();
    button("close").click();
    await flush();
    expect(isOpen()).toBe(false);
  });
});

describe("Lightbox: swipe + pull (house motion)", () => {
  it("a long drag finishes the swipe and the track settles", async () => {
    await open();
    await drag(-300, 0);
    expect(current()).toBe("image2");
    await settled();
  });

  it("settles like the gallery of a phone: half the way in 0.11 s, a soft end", async () => {
    await open();
    const el = q("[data-lightbox-slide][data-current]")!;
    const { left, width, top, height } = container().getBoundingClientRect();
    const x = left + width / 2,
      y = top + height / 2;
    pointer(el, "pointerdown", x, y);
    for (let i = 1; i <= 6; i++) pointer(el, "pointermove", x - 50 * i, y);
    // Held still, so it starts without speed.
    await sleep(120);
    pointer(el, "pointermove", x - 300, y);
    pointer(el, "pointerup", x - 300, y);
    await flush();
    expect(current()).toBe("image2");
    const [way] = q("[data-lightbox-carousel]")!.getAnimations();
    way!.pause();
    const at = (ms: number) => {
      way!.currentTime = ms;
      return new DOMMatrixReadOnly(getComputedStyle(q("[data-lightbox-carousel]")!).transform).e;
    };
    const all = at(0);
    // Measured in the Photos app: 0.56 of the way is left after 100 ms, 0.2 after 200, 0.06 after 300.
    expect(at(100) / all).toBeCloseTo(0.56, 1);
    expect(at(200) / all).toBeCloseTo(0.2, 1);
    expect(at(300) / all).toBeGreaterThan(0.04);
    // 40 px of black to the next picture; the slides are 16 px away from both sides of the screen.
    expect(all).toBeCloseTo(width - 32 + 40 - (300 - 8), 0);
    way!.play();
    await settled();
  });

  for (const pause of [0, 60, 130, 220]) {
    it(`every quick swipe is a page, also when it catches the one before (${pause} ms between them)`, async () => {
      await open();
      const seen: (string | undefined)[] = [];
      for (let i = 0; i < 4; i++) {
        await drag(-130, 0, 5, 14);
        seen.push(current());
        await sleep(pause);
      }
      expect(seen).toEqual(["image2", "image3", "image4", "image5"]);
      await settled();
      expect(current()).toBe("image5");
    });
  }

  it("shows pictures all the way, also when quick swipes leave the track pages behind", async () => {
    await open();
    const { left, width } = container().getBoundingClientRect();
    let isLooking = true;
    let empty = 0;
    let far = 0;
    const look = () => {
      const boxes = [...document.querySelectorAll("[data-lightbox-slide]")].map((slide) => slide.getBoundingClientRect());
      // The black between two pictures is 40 px: one of these points is always on a picture.
      const seen = [-60, 0, 60].some((x) => boxes.some((box) => box.left <= left + width / 2 + x && box.right >= left + width / 2 + x));
      if (!seen) empty++;
      if (isLooking) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    // Both clocks are ours, or a busy machine swipes too slowly to leave anything behind: 4 ms from one event to the
    // next, 20 from swipe to swipe.
    let time = performance.now();
    const clock = vi.spyOn(performance, "now").mockImplementation(() => time);
    const send = (type: string, x: number) => {
      const event = new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: "mouse",
        buttons: type === "pointerup" ? 0 : 1,
        clientX: x,
        clientY: 200,
      });
      Object.defineProperty(event, "timeStamp", { value: (time += 4) });
      q("[data-lightbox-slide][data-current]")!.dispatchEvent(event);
    };
    try {
      for (let i = 0; i < 12; i++) {
        const x = left + width / 2;
        send("pointerdown", x);
        for (const way of [70, 140]) send("pointermove", x - way);
        // Where the track is can be read while a finger holds it.
        far = Math.max(far, Math.abs(Number(/translate3d\((-?[\d.]+)px/.exec(transform())?.[1] ?? 0)) / width);
        await new Promise(requestAnimationFrame);
        send("pointerup", x - 140);
        time += 4;
        await flush();
      }
    } finally {
      clock.mockRestore();
    }
    await settled();
    isLooking = false;
    expect(far).toBeGreaterThan(2.6);
    expect(empty).toBe(0);
    // At rest only the ones close by.
    expect(document.querySelectorAll("[data-lightbox-slide]").length).toBeLessThanOrEqual(5);
  });

  it("a page that is caught never steps back: it stops where the next frame would show it", async () => {
    await open();
    const { width } = container().getBoundingClientRect();
    // A clock of its own: Safari shows a running animation ahead of `performance.now()`, Chrome does not.
    const start = performance.now();
    const clock = vi.spyOn(performance, "now").mockReturnValue(start);
    try {
      await drag(-130, 0, 5, 14);
      const track = q("[data-lightbox-carousel]")!;
      const way = (track.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes().map((frame) => new DOMMatrixReadOnly(String(frame.transform)).m41);
      // Keyframes begin with the next picture. Here that is this moment of the clock.
      for (const animation of track.getAnimations()) animation.startTime = start;
      clock.mockReturnValue(start + 100);
      const el = q("[data-lightbox-slide][data-current]")!;
      pointer(el, "pointerdown", width / 2, 200);
      // 100 ms are six frames.
      expect(way[6]! - way[7]!).toBeGreaterThan(10);
      expect(new DOMMatrixReadOnly(transform()).m41).toBeCloseTo(way[7]!, 0);
      pointer(el, "pointerup", width / 2, 200);
    } finally {
      clock.mockRestore();
    }
    await settled();
  });

  it("a quick swipe back catches a page on its way and brings back the one before", async () => {
    await open();
    await drag(-130, 0, 5, 14);
    expect(current()).toBe("image2");
    await sleep(60);
    await drag(130, 0, 5, 14);
    expect(current()).toBe("image1");
    await settled();
  });

  for (const pause of [10, 60, 110])
    it(`a page that was caught and is put down slowly goes where it is nearest (caught after ${pause} ms)`, async () => {
      await open();
      const { width } = container().getBoundingClientRect();
      await drag(-130, 0, 5, 14);
      await sleep(pause);
      const el = q("[data-lightbox-slide][data-current]")!;
      pointer(el, "pointerdown", width / 2, 200);
      for (let i = 1; i <= 6; i++) {
        pointer(el, "pointermove", width / 2 - i, 200);
        await sleep(20);
      }
      const x = Number(/translate3d\((-?[\d.]+)px/.exec(transform())![1]);
      pointer(el, "pointerup", width / 2 - 6, 200);
      await flush();
      expect(current()).toBe(x > (width - 32 + 40) / 2 ? "image1" : "image2");
      await settled();
    });

  it("the last pixels of a swipe do not take the next gesture", async () => {
    const isOpen = await open({ controller: { closeOnPullDown: true } });
    await drag(-300, 0);
    const left = () => Math.abs(new DOMMatrixReadOnly(getComputedStyle(q("[data-lightbox-carousel]")!).transform).e);
    await until(() => left() < 7);
    expect(left()).toBeGreaterThan(0);
    await drag(0, 200);
    expect(isOpen()).toBe(false);
  });

  it("a short slow drag cancels and springs back", async () => {
    await open({ animation: { swipe: 50 } });
    await drag(-60, 0, 6, 30);
    expect(current()).toBe("image1");
    await settled();
  });

  it("a finite carousel does not swipe past its ends; Previous is disabled at the start", async () => {
    await open({ carousel: { finite: true } });
    expect(button("prev").disabled).toBe(true);
    await drag(300, 0);
    expect(current()).toBe("image1");
    await drag(-300, 0);
    expect(current()).toBe("image2");
    expect(button("prev").disabled).toBe(false);
  });

  it("disableSwipeNavigation ignores drags", async () => {
    await open({ controller: { disableSwipeNavigation: true } });
    await drag(-300, 0);
    expect(current()).toBe("image1");
  });

  it("pull down closes past 110 px, speed included (closeOnPullDown); a short pull springs back", async () => {
    const isOpen = await open({ controller: { closeOnPullDown: true } });
    await drag(0, 40);
    expect(isOpen()).toBe(true);
    await drag(0, 200);
    expect(isOpen()).toBe(false);
  });

  it("closeOnBackdropClick closes on a slide-box click, not on the image", async () => {
    const isOpen = await open({ controller: { closeOnBackdropClick: true } });
    const img = q("[data-lightbox-slide][data-current] img")!;
    pointer(img, "pointerdown", 1, 1);
    pointer(img, "pointerup", 1, 1);
    expect(isOpen()).toBe(true);
    const box = q("[data-lightbox-slide][data-current]")!;
    pointer(box, "pointerdown", 1, 1);
    pointer(box, "pointerup", 1, 1);
    await flush();
    expect(isOpen()).toBe(false);
  });
});

describe("Lightbox: carousel window + callbacks", () => {
  it("renders 2 × preload + 1 slides, offscreen slides are inert and labelled k of N", async () => {
    await open();
    const boxes = [...document.querySelectorAll("[data-lightbox-slide]")];
    expect(boxes.length).toBe(5);
    expect(boxes.filter((b) => (b as HTMLElement).inert).length).toBe(4);
    expect(q("[data-lightbox-slide][data-current]")!.getAttribute("aria-label")).toBe("1 of 5");
    cleanup();
    await open({ carousel: { preload: 1 } });
    expect(document.querySelectorAll("[data-lightbox-slide]").length).toBe(3);
    cleanup();
    await open({ carousel: { finite: true } });
    // finite at index 0: no slides before the first
    expect(document.querySelectorAll("[data-lightbox-slide]").length).toBe(3);
  });

  it("keeps slide nodes across navigation (keyed by position)", async () => {
    await open();
    const second = q("[data-lightbox-slide][data-index='1']");
    button("next").click();
    await flush();
    expect(q("[data-lightbox-slide][data-current]") === second).toBe(true);
  });

  it("onView on open + every change; onClick on the current image; onEntering / onEntered / onExiting / onExited", async () => {
    const onView = vi.fn(),
      onClick = vi.fn(),
      onEntering = vi.fn(),
      onEntered = vi.fn(),
      onExiting = vi.fn(),
      onExited = vi.fn();
    const isOpen = await open({ onView, onClick, onEntering, onEntered, onExiting, onExited });
    await until(() => onEntered.mock.calls.length === 1);
    expect(onEntering).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenLastCalledWith({ index: 0 });
    button("next").click();
    await flush();
    expect(onView).toHaveBeenLastCalledWith({ index: 1 });
    q<HTMLImageElement>("[data-lightbox-slide][data-current] img")!.click();
    expect(onClick).toHaveBeenCalledWith({ index: 1 });
    isOpen.set(false);
    await until(() => onExited.mock.calls.length === 1);
    expect(onExiting).toHaveBeenCalledTimes(1);
  });

  it("controlled index: external changes jump, navigation writes the signal", async () => {
    const index = signal(1);
    await open({ index });
    expect(current()).toBe("image2");
    button("next").click();
    await flush();
    expect(index()).toBe(2);
    index.set(4);
    for (let i = 0; i < 3; i++) await flush();
    expect(current()).toBe("image5");
  });

  it("custom parts and render function (YARL render.slide)", async () => {
    await open({}, () => (
      <>
        <LightboxCarousel>{(slide, info) => <div class="custom">{`${(slide as { alt?: string }).alt}:${info.index}`}</div>}</LightboxCarousel>
        <LightboxToolbar>
          <LightboxClose label="Dismiss" />
        </LightboxToolbar>
        <LightboxPrevious />
        <LightboxNext />
      </>
    ));
    expect(q("[data-lightbox-slide][data-current] .custom")!.textContent).toBe("image1:0");
    expect(button("close").getAttribute("aria-label")).toBe("Dismiss");
  });
});
