// Sliders under a real finger (Chromium's own touch input, so the browser decides about scrolling): a scroll that starts on a
// slider changes nothing, a drag along the track follows 1:1, a tap acts when the finger lifts. Rivet deviation from React Aria,
// which takes every touch at once (`touch-action: none`).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cdp } from "vitest/browser";
import { signal } from "@rivetjs/reactivity";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { ColorSlider } from "../color-slider/index.tsx";
import { ColorThumb } from "../color-thumb/index.tsx";
import { attachSliderGrab, type SliderGrabOptions } from "../slider/grab.ts";
import { createSliderState, sliderValues, Slider, SliderThumb, SliderTrack, type SliderProps } from "../slider/index.tsx";

const frames = (n = 3) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- ? requestAnimationFrame(step) : resolve());
    step();
  });

interface Session {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}
/** One finger, in the coordinates of this frame. */
const finger = {
  async send(type: string, points: { x: number; y: number }[]) {
    const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
    const scale = box.width / innerWidth;
    await (cdp() as unknown as Session).send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(({ x, y }) => ({ x: box.left + x * scale, y: box.top + y * scale })),
    });
    await frames(2);
  },
  down: (x: number, y: number) => finger.send("touchStart", [{ x, y }]),
  move: (x: number, y: number) => finger.send("touchMove", [{ x, y }]),
  up: () => finger.send("touchEnd", []),
  /** Down, a way in ten steps, still down. */
  async pull(x: number, y: number, dx: number, dy: number) {
    await finger.down(x, y);
    for (let i = 1; i <= 10; i++) await finger.move(x + (dx * i) / 10, y + (dy * i) / 10);
  },
};

const LONG = { position: "relative", width: "1500px", height: "3000px" };
const placeOf = (isVertical: boolean) => ({
  position: "absolute",
  ...(isVertical ? { left: "100px", top: "100px", width: "40px", height: "200px" } : { left: "50px", top: "200px", width: "200px", height: "40px" }),
});
function show(props: Partial<SliderProps<number>> = {}, page = LONG) {
  const isVertical = props.orientation === "vertical";
  const { container } = render(() => (
    <div style={page}>
      <Slider aria-label="Light" defaultValue={50} style={placeOf(isVertical)} {...props}>
        <SliderTrack style={{ width: "100%", height: "100%" }}>
          <SliderThumb style={{ width: "20px", height: "20px", [isVertical ? "left" : "top"]: "50%" }} />
        </SliderTrack>
      </Slider>
    </div>
  ));
  const root = container as HTMLElement;
  const input = root.querySelector("input")!;
  return {
    track: root.querySelector<HTMLElement>(".rv-SliderTrack")!,
    thumb: root.querySelector<HTMLElement>(".rv-SliderThumb")!,
    value: () => Number(input.value),
  };
}

beforeEach(() => {
  document.body.style.margin = "0";
  scrollTo(0, 0);
});
afterEach(async () => {
  await finger.up().catch(() => {});
  cleanup();
  scrollTo(0, 0);
});

it("the track leaves the page its way across a slider, also after the slider was turned", async () => {
  const orientation = signal<"horizontal" | "vertical">("vertical");
  const { container } = render(() => (
    <>
      <Slider aria-label="Light" defaultValue={50} orientation={orientation()}>
        <SliderTrack>
          <SliderThumb />
        </SliderTrack>
      </Slider>
      <ColorSlider aria-label="Hue" defaultValue="hsl(180, 100%, 50%)" channel="hue" orientation="vertical">
        <SliderTrack>
          <ColorThumb />
        </SliderTrack>
      </ColorSlider>
    </>
  ));
  const ways = () => [...container.querySelectorAll<HTMLElement>(".rv-SliderTrack")].map((track) => track.style.touchAction);
  expect(ways()).toEqual(["pan-x", "pan-x"]);
  orientation.set("horizontal");
  await frames();
  expect(ways()).toEqual(["pan-y", "pan-x"]);
});

describe("a finger on a horizontal slider", () => {
  it.each([
    ["track", 90],
    ["thumb", 150],
  ])("scrolls the page from the %s and changes nothing", async (_, x) => {
    const [onChange, onChangeEnd] = [vi.fn(), vi.fn()];
    const { thumb, value } = show({ onChange, onChangeEnd });
    await finger.pull(x, 220, 8, -150);
    expect(scrollY).toBeGreaterThan(80);
    expect(thumb).not.toHaveAttribute("data-dragging");
    await finger.up();
    expect(value()).toBe(50);
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it("changes nothing on a page that has nowhere to scroll either", async () => {
    const onChange = vi.fn();
    const { thumb, value } = show({ onChange }, { position: "relative", width: "300px", height: "300px" });
    await finger.pull(90, 220, 8, -130);
    // Even when it turns along the track later: it was a scroll.
    await finger.move(200, 90);
    expect(thumb).not.toHaveAttribute("data-dragging");
    await finger.up();
    expect(value()).toBe(50);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("drags from the track once the way is clear, the thumb under the finger, the page still", async () => {
    const [onChange, onChangeEnd] = [vi.fn(), vi.fn()];
    const { thumb, value } = show({ onChange, onChangeEnd });
    await finger.down(90, 220);
    await finger.move(93, 220);
    expect(value()).toBe(50);
    expect(thumb).not.toHaveAttribute("data-dragging");
    await finger.move(110, 221);
    expect(value()).toBe(30);
    expect(thumb).toHaveAttribute("data-dragging");
    // Down the page now: still the slider's.
    await finger.move(210, 320);
    expect(value()).toBe(80);
    expect(scrollY).toBe(0);
    expect(onChangeEnd).not.toHaveBeenCalled();
    await finger.up();
    expect(value()).toBe(80);
    expect(thumb).not.toHaveAttribute("data-dragging");
    expect(onChangeEnd.mock.calls).toEqual([[80]]);
  });

  // iOS takes a finger back for scrolling when it drifts, whatever `touch-action` says: only a prevented `touchmove` keeps it.
  it.each([
    ["track", 90],
    ["thumb", 150],
  ])("keeps a finger that drifts down while it drags the %s", async (_, x) => {
    const { value } = show();
    const seen: string[] = [];
    // Chromium may send the first one as not cancelable: it asked for listeners before the press.
    const watch = (e: Event) => (e.type !== "touchmove" || e.cancelable) && seen.push(`${e.type} ${e.defaultPrevented ? "prevented" : "free"}`);
    for (const type of ["touchmove", "pointercancel"]) window.addEventListener(type, watch);
    await finger.down(x, 220);
    for (const [dx, dy] of [
      [4, 4],
      [15, 12],
      [30, 24],
      [45, 40],
      [60, 90],
    ] as const)
      await finger.move(x + dx, 220 + dy);
    await finger.up();
    for (const type of ["touchmove", "pointercancel"]) window.removeEventListener(type, watch);
    expect(seen.length, seen.join(", ")).toBeGreaterThan(2);
    expect([...new Set(seen)]).toEqual(["touchmove prevented"]);
    expect(value()).toBe(x === 150 ? 80 : 50);
    expect(scrollY).toBe(0);
  });

  it("holds nothing while it is disabled", async () => {
    const { value } = show({ isDisabled: true });
    const prevented: boolean[] = [];
    const watch = (e: Event) => prevented.push(e.defaultPrevented);
    window.addEventListener("touchmove", watch);
    await finger.pull(150, 220, 80, 6);
    await finger.up();
    window.removeEventListener("touchmove", watch);
    expect(prevented).not.toContain(true);
    expect(value()).toBe(50);
  });

  it("leaves the page its scroll and lets go of the next touch", async () => {
    show();
    const prevented: boolean[] = [];
    const watch = (e: Event) => prevented.push(e.defaultPrevented);
    window.addEventListener("touchmove", watch);
    await finger.pull(150, 220, 6, -120);
    await finger.up();
    window.removeEventListener("touchmove", watch);
    expect(prevented.length).toBeGreaterThan(0);
    expect(prevented).not.toContain(true);
  });

  it("drags the thumb from where it was grabbed", async () => {
    const { value } = show();
    // The thumb's middle is at 150: 6 px beside it.
    await finger.pull(156, 220, 60, 0);
    expect(value()).toBe(80);
    await finger.up();
    expect(value()).toBe(80);
  });

  it("takes a tap when the finger lifts, once", async () => {
    const [onChange, onChangeEnd] = [vi.fn(), vi.fn()];
    const { thumb, value } = show({ onChange, onChangeEnd });
    await finger.down(90, 220);
    await frames(10);
    expect(value()).toBe(50);
    await finger.up();
    expect(value()).toBe(20);
    expect(thumb).not.toHaveAttribute("data-dragging");
    expect(onChange.mock.calls).toEqual([[20]]);
    expect(onChangeEnd.mock.calls).toEqual([[20]]);
    expect(document.activeElement).toBe(thumb.querySelector("input"));
  });

  it("still works after a scroll that began on it", async () => {
    const { value } = show();
    await finger.pull(90, 220, 0, -100);
    await finger.up();
    await frames(30);
    const moved = scrollY;
    await finger.pull(90, 220 - moved, 60, 0);
    await finger.up();
    expect(value()).toBe(50);
    await finger.pull(150, 220 - moved, 40, 0);
    await finger.up();
    expect(value()).toBe(70);
  });
});

describe("a finger on a vertical slider", () => {
  it("scrolls the page sideways and changes nothing", async () => {
    const onChange = vi.fn();
    const { value } = show({ orientation: "vertical", onChange });
    await finger.pull(120, 150, -110, 6);
    expect(scrollX).toBeGreaterThan(50);
    await finger.up();
    expect(value()).toBe(50);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("drags up and down with the page still", async () => {
    const { value } = show({ orientation: "vertical" });
    await finger.pull(120, 260, 0, -100);
    expect(value()).toBe(70);
    expect(scrollY).toBe(0);
    await finger.up();
    expect(value()).toBe(70);
  });
});

describe("ColorSlider", () => {
  const showColor = (orientation: "horizontal" | "vertical") => {
    const onChange = vi.fn();
    const { container } = render(() => (
      <div style={LONG}>
        <ColorSlider defaultValue="hsl(180, 100%, 50%)" channel="hue" orientation={orientation} onChange={onChange} style={placeOf(orientation === "vertical")}>
          <SliderTrack style={{ width: "100%", height: "100%" }}>
            <ColorThumb style={{ width: "20px", height: "20px" }} />
          </SliderTrack>
        </ColorSlider>
      </div>
    ));
    return { onChange, value: () => Number((container as HTMLElement).querySelector("input")!.value) };
  };

  it("leaves a scroll to the page and drags along the track", async () => {
    const { onChange, value } = showColor("horizontal");
    await finger.pull(100, 220, 6, -150);
    await finger.up();
    expect(scrollY).toBeGreaterThan(80);
    expect(onChange).not.toHaveBeenCalled();
    expect(value()).toBe(180);
    await frames(30);
    await finger.pull(100, 220 - scrollY, 50, 0);
    await finger.up();
    expect(value()).toBe(180);
    await finger.pull(100, 220 - scrollY, 100, 0);
    await finger.up();
    expect(value()).toBe(270);
  });

  it("keeps a finger that drifts down while it drags", async () => {
    const { value } = showColor("horizontal");
    const prevented: boolean[] = [];
    const watch = (e: Event) => e.cancelable && prevented.push(e.defaultPrevented);
    window.addEventListener("touchmove", watch);
    await finger.down(100, 220);
    for (const [dx, dy] of [
      [6, 5],
      [30, 25],
      [60, 60],
      [100, 90],
    ] as const)
      await finger.move(100 + dx, 220 + dy);
    await finger.up();
    window.removeEventListener("touchmove", watch);
    expect(prevented.length).toBeGreaterThan(1);
    expect(prevented).not.toContain(false);
    expect(value()).toBe(270);
  });

  it("vertical: sideways is the page's", async () => {
    const { onChange } = showColor("vertical");
    await finger.pull(120, 150, -110, 4);
    await finger.up();
    expect(scrollX).toBeGreaterThan(50);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("mouse and pen", () => {
  const point = (type: string, target: EventTarget, pointerType: string, clientX: number, clientY = 220) =>
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType, isPrimary: true, clientX, clientY }));

  it.each(["mouse", "pen"])("%s: the value changes with the press", (pointerType) => {
    const { track, thumb, value } = show();
    point("pointerdown", track, pointerType, 90);
    expect(value()).toBe(20);
    expect(thumb).toHaveAttribute("data-dragging");
    point("pointerup", window, pointerType, 90);
    expect(thumb).not.toHaveAttribute("data-dragging");
  });

  it("a press that is taken away leaves the value and nothing pressed", () => {
    const { track, thumb, value } = show();
    point("pointerdown", track, "pen", 90);
    point("pointercancel", window, "pen", 90);
    expect(value()).toBe(20);
    expect(thumb).not.toHaveAttribute("data-dragging");
    point("pointerdown", thumb, "pen", 90);
    point("pointercancel", window, "pen", 90);
    expect(thumb).not.toHaveAttribute("data-dragging");
  });
});

describe("a tile that is its own slider (attachSliderGrab)", () => {
  const tile = (options: SliderGrabOptions = {}, dir: "ltr" | "rtl" = "ltr") => {
    const [onChange, onChangeEnd] = [vi.fn(), vi.fn()];
    const { container } = render(() => (
      <div style={LONG} dir={dir}>
        <div data-tile="" style={{ position: "absolute", left: "50px", top: "200px", width: "200px", height: "80px", touchAction: "pan-y" }} />
      </div>
    ));
    const element = (container as HTMLElement).querySelector<HTMLElement>("[data-tile]")!;
    const state = createSliderState<number>({ defaultValue: 50, onChange, onChangeEnd });
    attachSliderGrab(element, state, { body: element, ...options });
    return { element, onChange, onChangeEnd, value: () => sliderValues(state)[0] };
  };

  it("moves from where it stands, wherever it is taken", async () => {
    const { onChange, onChangeEnd, value } = tile();
    await finger.pull(80, 240, 46, 0);
    // 46 px less the way until it was clear, on 200 px.
    expect(value()).toBeGreaterThanOrEqual(68);
    expect(value()).toBeLessThanOrEqual(71);
    expect(onChangeEnd).not.toHaveBeenCalled();
    await finger.up();
    expect(onChange.mock.lastCall).toEqual([value()]);
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
  });

  it("runs the other way in a text from right to left", async () => {
    const { value } = tile({}, "rtl");
    await finger.pull(200, 240, -46, 0);
    expect(value()).toBeGreaterThanOrEqual(68);
    await finger.up();
  });

  it("scrolls the page and changes nothing, a tap is a tap", async () => {
    const onTap = vi.fn();
    const { onChange, value } = tile({ onTap });
    await finger.pull(90, 240, 8, -150);
    await finger.up();
    expect(scrollY).toBeGreaterThan(80);
    expect(onChange).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    scrollTo(0, 0);
    await frames();
    await finger.down(90, 240);
    await finger.up();
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(value()).toBe(50);
  });

  it("gives way a little past the end and comes back", async () => {
    const { element, value } = tile();
    await finger.pull(60, 240, 190, 0);
    expect(value()).toBe(100);
    const past = new DOMMatrix(getComputedStyle(element).transform).e;
    expect(past).toBeGreaterThan(3);
    expect(past).toBeLessThan(9);
    await finger.up();
    await vi.waitFor(() => expect(element.style.transform).toBe(""));
  });

  it("let go next to nothing is nothing; taken away, it stays where it is", async () => {
    const { value } = tile({ startsBelow: 0.04 });
    await finger.pull(200, 240, -104, 0);
    expect(value()).toBeGreaterThan(0);
    expect(value()).toBeLessThan(4);
    await finger.up();
    expect(value()).toBe(0);
    await finger.pull(60, 240, 12, 0);
    const now = value();
    expect(now).toBeGreaterThan(0);
    await finger.send("touchCancel", []);
    expect(value()).toBe(now);
  });
});
