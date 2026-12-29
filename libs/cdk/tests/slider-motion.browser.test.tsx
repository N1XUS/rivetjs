// The motion of a slider under a real finger and mouse (Chromium's own input). The styles the slider writes hold the truth at once;
// what moves is an offset from it, so every test looks at where things are on the screen and at the value side by side.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cdp } from "vitest/browser";
import { signal } from "@rivetjs/reactivity";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { ColorSlider } from "../color-slider/index.tsx";
import { ColorThumb } from "../color-thumb/index.tsx";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import { Slider, SliderFill, sliderMotion, SliderOutput, SliderThumb, SliderTrack, type SliderProps } from "../slider/index.tsx";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);

const MOTION = sliderMotion();

const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- ? requestAnimationFrame(step) : resolve());
    step();
  });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Session {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}
const send = async (method: string, points: [number, number][], params: Record<string, unknown>) => {
  const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
  const scale = box.width / innerWidth;
  const at = points.map(([x, y], id) => ({ x: box.left + x * scale, y: box.top + y * scale, id }));
  await (cdp() as unknown as Session).send(method, method.endsWith("TouchEvent") ? { ...params, touchPoints: at } : { ...params, x: at[0]!.x, y: at[0]!.y });
  await frames(1);
};
const touch = (type: string, ...points: [number, number][]) => send("Input.dispatchTouchEvent", points, { type });
const mouse = (type: string, x: number, y: number, buttons = 1) => send("Input.dispatchMouseEvent", [[x, y]], { type, button: "left", buttons, clickCount: 1 });

const middle = (element: Element) => {
  const at = element.getBoundingClientRect();
  return { x: at.left + at.width / 2, y: at.top + at.height / 2 };
};

function show(
  props: Partial<SliderProps<any>> = {},
  { locale = "en-US", left = 60, top = 200, content }: { locale?: string; left?: number; top?: number; content?: string } = {},
) {
  const isVertical = props.orientation === "vertical";
  const thumbs = Array.isArray(props.defaultValue) ? props.defaultValue.length : 1;
  const { container } = render(() => (
    <I18nProvider locale={locale}>
      <div style={{ position: "relative", width: "1500px", height: "3000px", overflow: "clip" }}>
        <Slider
          aria-label="Light"
          defaultValue={50}
          motion={MOTION}
          style={{ position: "absolute", left: `${left}px`, top: `${top}px`, width: isVertical ? "20px" : "200px" }}
          {...props}
        >
          <SliderOutput style={{ position: "absolute", bottom: "100%", right: "0px" }} />
          <SliderTrack style={isVertical ? { width: "20px", height: "200px" } : { width: "100%", height: "20px" }}>
            <SliderFill />
            {Array.from({ length: thumbs }, (_, index) => (
              <SliderThumb index={index} style={{ width: "20px", height: "20px", [isVertical ? "left" : "top"]: "50%" }}>
                {content}
              </SliderThumb>
            ))}
          </SliderTrack>
        </Slider>
      </div>
    </I18nProvider>
  ));
  const root = container as HTMLElement;
  const inputs = [...root.querySelectorAll("input")];
  const all = [...root.querySelectorAll<HTMLElement>(".rv-SliderThumb")];
  return {
    root,
    thumbs: all,
    thumb: all[0]!,
    fill: root.querySelector<HTMLElement>(".rv-SliderFill")!,
    track: root.querySelector<HTMLElement>(".rv-SliderTrack")!,
    output: root.querySelector("output")!,
    value: () => inputs.map((input) => Number(input.value)),
  };
}
const bubbles = () => [...document.querySelectorAll<HTMLElement>(".rv-SliderBubble")];

beforeEach(() => {
  document.body.style.margin = "0";
  scrollTo(0, 0);
});
afterEach(async () => {
  await touch("touchEnd").catch(() => {});
  await mouse("mouseReleased", 1, 1, 0);
  cleanup();
  scrollTo(0, 0);
});

describe("a value from outside", () => {
  it("is there at once; the thumb and the colour travel to it, and nothing is left behind", async () => {
    const value = signal(20);
    const { thumb, fill, value: now } = show({ value });
    await frames();
    value.set(80);
    await frames(1);
    expect(now()).toEqual([80]);
    expect(thumb.style.left).toBe("80%");
    const at = middle(thumb).x;
    expect(at).toBeLessThan(200);
    // The colour ends where the thumb is.
    expect(Math.abs(fill.getBoundingClientRect().right - middle(thumb).x)).toBeLessThan(1.5);
    await wait(450);
    expect(middle(thumb).x).toBeCloseTo(220, 0);
    expect(thumb.style.translate).toBe("");
    expect(fill.getAttribute("style")).not.toMatch(/transform|min-/);
    expect(document.getAnimations()).toHaveLength(0);
  });

  it("goes down to nothing with the colour still ending at the thumb", async () => {
    const value = signal(80);
    const { thumb, fill } = show({ value });
    await frames();
    value.set(0);
    await frames(2);
    const right = fill.getBoundingClientRect().right;
    expect(right).toBeGreaterThan(70);
    expect(Math.abs(right - middle(thumb).x)).toBeLessThan(3);
    await wait(450);
    expect(fill.getBoundingClientRect().width).toBe(0);
  });

  it("turns in flight without a jump", async () => {
    const value = signal(0);
    const { thumb } = show({ value });
    await frames();
    value.set(100);
    await wait(90);
    const from = middle(thumb).x;
    value.set(0);
    await frames(1);
    expect(Math.abs(middle(thumb).x - from)).toBeLessThan(25);
    await wait(450);
    expect(middle(thumb).x).toBeCloseTo(60, 0);
  });

  it.each([
    ["ar-EG", "horizontal"],
    ["en-US", "vertical"],
  ] as const)("travels in %s, %s", async (locale, orientation) => {
    const value = signal(20);
    const { thumb, fill } = show({ value, orientation }, { locale });
    await frames();
    const isVertical = orientation === "vertical";
    value.set(80);
    await frames(1);
    const [at, end] = [middle(thumb), fill.getBoundingClientRect()];
    if (isVertical) {
      expect(at.y).toBeGreaterThan(260);
      expect(Math.abs(end.top - at.y)).toBeLessThan(1.5);
    } else {
      expect(at.x).toBeGreaterThan(120);
      expect(Math.abs(end.left - at.x)).toBeLessThan(1.5);
    }
    await wait(450);
    expect(isVertical ? middle(thumb).y : middle(thumb).x).toBeCloseTo(isVertical ? 240 : 100, 0);
  });

  it("rolls the digits, and the text is the new one all the time", async () => {
    const value = signal([200, 800]);
    const { root, output } = show({ value, defaultValue: [200, 800], minValue: 0, maxValue: 2000 });
    expect(output.textContent).toBe("200–800");
    await frames();
    value.set([200, 1200]);
    await frames(1);
    expect(output.textContent).toBe("200–1,200");
    expect(root.querySelectorAll("[data-text-stage]")).toHaveLength(1);
    await wait(900);
    await vi.waitFor(() => expect(root.querySelector("[data-text-stage]")).toBeNull(), { timeout: 3000 });
    expect(output.style.getPropertyValue("-webkit-text-fill-color")).toBe("");
    expect(root.textContent).toBe("200–1,200");
  });

  it("rolls the digits for every change, from keys too", async () => {
    const { root, thumb, output } = show({ defaultValue: 100, step: 10 });
    await frames();
    for (const text of ["90", "80"]) {
      thumb.querySelector("input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown", bubbles: true, cancelable: true }));
      await frames(1);
      expect(output.textContent).toBe(text);
      expect(root.querySelectorAll("[data-text-stage]"), text).toHaveLength(1);
      await wait(900);
      await vi.waitFor(() => expect(root.querySelector("[data-text-stage]")).toBeNull(), { timeout: 3000 });
    }
  });

  it("runs from keys and from a tap of a finger as well", async () => {
    const { thumb, value } = show({ step: 10 });
    await frames();
    thumb.querySelector("input")!.focus();
    thumb.querySelector("input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true, cancelable: true }));
    await frames(1);
    expect(value()).toEqual([60]);
    expect(middle(thumb).x).toBeLessThan(180);
    await wait(400);
    // Every frame is watched: the way is over before a slow machine has sent the end of the touch.
    const seen: number[] = [];
    let isWatched = true;
    const watch = (): void => {
      seen.push(middle(thumb).x);
      if (isWatched) requestAnimationFrame(watch);
    };
    watch();
    await touch("touchStart", [80, 210]);
    await touch("touchEnd");
    expect(value()).toEqual([10]);
    await wait(400);
    isWatched = false;
    expect(
      seen.some((x) => x > 85 && x < 155),
      seen.join(),
    ).toBe(true);
    expect(middle(thumb).x).toBeCloseTo(80, 0);
    expect(bubbles()).toHaveLength(0);
  });
});

describe("under a finger", () => {
  it("a press beside the thumb brings it to the finger, which may go on", async () => {
    const { thumb, value } = show({ defaultValue: 0 });
    await mouse("mousePressed", 200, 210);
    expect(value()).toEqual([70]);
    expect(middle(thumb).x).toBeLessThan(190);
    await mouse("mouseMoved", 220, 210);
    expect(value()).toEqual([80]);
    await wait(260);
    expect(middle(thumb).x).toBeCloseTo(220, 0);
    await mouse("mouseMoved", 240, 214);
    expect(middle(thumb).x).toBeCloseTo(240, 0);
  });

  it("follows 1:1 between the steps, rests on the nearest one when it is let go", async () => {
    const onChange = vi.fn();
    const { thumb, value } = show({ step: 25, onChange });
    await touch("touchStart", [160, 210]);
    for (let i = 1; i <= 10; i++) await touch("touchMove", [160 + i * 3, 210 + i * 2]);
    expect(middle(thumb).x).toBeCloseTo(190, 0);
    expect(value()).toEqual([75]);
    expect(onChange.mock.calls).toEqual([[75]]);
    expect(scrollY).toBe(0);
    await touch("touchEnd");
    expect(middle(thumb).x).toBeLessThan(209);
    expect(thumb).toHaveAttribute("data-snapping");
    await wait(300);
    expect(middle(thumb).x).toBeCloseTo(210, 0);
    expect(thumb).not.toHaveAttribute("data-snapping");
  });

  it("goes from step to step with snap=drag, and travels between them", async () => {
    const { thumb, value } = show({ step: 25, snap: "drag" });
    await touch("touchStart", [160, 210]);
    await touch("touchMove", [172, 211]);
    await wait(250);
    expect(middle(thumb).x).toBeCloseTo(160, 0);
    await touch("touchMove", [190, 214]);
    expect(value()).toEqual([75]);
    expect(middle(thumb).x).toBeLessThan(209);
    await wait(250);
    expect(middle(thumb).x).toBeCloseTo(210, 0);
  });

  it("the track gives at most 10 px past its end and comes back", async () => {
    const { track, value } = show();
    await touch("touchStart", [160, 210]);
    for (let i = 1; i <= 10; i++) await touch("touchMove", [160 + i * 30, 210 + i * 3]);
    expect(value()).toEqual([100]);
    const { left, right } = track.getBoundingClientRect();
    expect(left).toBeCloseTo(60, 0);
    expect(right).toBeGreaterThan(265);
    expect(right).toBeLessThan(270.5);
    // Back on the track the thumb is under the finger from the first pixel.
    await touch("touchMove", [258, 240]);
    expect(value()).toEqual([99]);
    await touch("touchMove", [460, 240]);
    await touch("touchEnd");
    await wait(400);
    expect(track.getBoundingClientRect().right).toBeCloseTo(260, 1);
  });

  it("marks a thumb that a finger has come down on, until the page scrolls", async () => {
    const { thumb, value } = show();
    await touch("touchStart", [160, 210]);
    expect(thumb).toHaveAttribute("data-touched");
    for (let i = 1; i <= 10; i++) await touch("touchMove", [160 + i, 210 - i * 12]);
    expect(thumb).not.toHaveAttribute("data-touched");
    expect(scrollY).toBeGreaterThan(60);
    expect(value()).toEqual([50]);
    expect(bubbles()).toHaveLength(0);
  });

  it("gives a slanted finger on the thumb the benefit of the doubt", async () => {
    const { value } = show();
    await touch("touchStart", [160, 210]);
    for (let i = 1; i <= 10; i++) await touch("touchMove", [160 + i * 5, 210 + i * 8]);
    expect(value()).toEqual([75]);
    expect(scrollY).toBe(0);
  });
});

describe("the bubble", () => {
  it("says the value above the finger while it pulls, hidden from screen readers", async () => {
    const { thumb } = show({ formatOptions: { style: "percent" }, maxValue: 1, step: 0.01, defaultValue: 0.5 });
    await touch("touchStart", [160, 210]);
    for (let i = 1; i <= 5; i++) await touch("touchMove", [160 + i * 4, 210 + i * 2]);
    const [bubble] = bubbles();
    expect(bubble).toHaveTextContent("60%");
    expect(bubble!.closest("[aria-hidden=true]")).not.toBeNull();
    await wait(250);
    expect(bubble!.getBoundingClientRect().bottom).toBeCloseTo(thumb.getBoundingClientRect().top - 8, 0);
    expect(middle(bubble!).x).toBeCloseTo(180, 0);
    await touch("touchEnd");
    await vi.waitFor(() => expect(bubbles()).toHaveLength(0), { timeout: 3000 });
    expect(thumb.childElementCount).toBe(1);
  });

  it("stays inside the screen, and goes below without room above", async () => {
    show({ minValue: 0, maxValue: 1e9, defaultValue: 0, step: 1e6 }, { left: 12, top: 4 });
    await mouse("mousePressed", 12, 14);
    await mouse("mouseMoved", 14, 14);
    await wait(250);
    const at = bubbles()[0]!.getBoundingClientRect();
    expect(at.left).toBeGreaterThanOrEqual(7.5);
    expect(at.top).toBeGreaterThan(24);
  });

  it("two of them do not cover each other", async () => {
    show({ defaultValue: [40, 60], minValue: 0, maxValue: 100, formatOptions: { minimumFractionDigits: 4 } });
    const y = 210;
    await touch("touchStart", [140, y]);
    await touch("touchMove", [150, y + 2]);
    await touch("touchStart", [150, y + 2], [180, y]);
    await touch("touchMove", [150, y + 2], [168, y + 2]);
    await touch("touchMove", [154, y + 2], [164, y + 2]);
    await wait(250);
    const [a, b] = bubbles().map((bubble) => bubble.getBoundingClientRect());
    expect(b, "two fingers, two bubbles").toBeDefined();
    expect(Math.max(a!.left, b!.left)).toBeGreaterThanOrEqual(Math.min(a!.right, b!.right) + 3);
  });

  it("is not for a thumb that has content of its own", async () => {
    show({}, { content: "50" });
    await mouse("mousePressed", 160, 210);
    await mouse("mouseMoved", 180, 210);
    expect(bubbles()).toHaveLength(0);
  });
});

describe("less and none", () => {
  it("does not move with reduced motion; a finger still drags freely", async () => {
    const real = window.matchMedia.bind(window);
    const spy = vi
      .spyOn(window, "matchMedia")
      .mockImplementation((query) => (query.includes("reduced-motion") ? ({ matches: true } as MediaQueryList) : real(query)));
    const value = signal(20);
    const { thumb, root } = show({ value, step: 20 });
    await frames();
    value.set(80);
    await frames(1);
    expect(middle(thumb).x).toBeCloseTo(220, 0);
    expect(root.querySelector("[data-text-stage]")).toBeNull();
    await touch("touchStart", [220, 210]);
    await touch("touchMove", [206, 212]);
    expect(middle(thumb).x).toBeCloseTo(206, 0);
    await touch("touchEnd");
    expect(middle(thumb).x).toBeCloseTo(220, 0);
    spy.mockRestore();
  });

  it("without `motion` nothing travels", async () => {
    const value = signal(20);
    const { thumb } = show({ value, motion: undefined });
    await frames();
    value.set(80);
    await frames(1);
    expect(middle(thumb).x).toBeCloseTo(220, 0);
    await mouse("mousePressed", 100, 210);
    expect(middle(thumb).x).toBeCloseTo(100, 0);
    expect(bubbles()).toHaveLength(0);
  });
});

it("a color slider travels the same way", async () => {
  const value = signal("hsl(0, 100%, 50%)");
  const { container } = render(() => (
    <div style={{ position: "relative", width: "300px", height: "300px" }}>
      <ColorSlider channel="hue" colorSpace="hsl" value={value} motion={MOTION} style={{ position: "absolute", left: "60px", top: "100px", width: "180px" }}>
        <SliderOutput />
        <SliderTrack style={{ width: "100%", height: "20px" }}>
          <ColorThumb style={{ width: "20px", height: "20px", top: "50%" }} />
        </SliderTrack>
      </ColorSlider>
    </div>
  ));
  const thumb = container.querySelector<HTMLElement>(".rv-ColorThumb")!;
  await frames();
  value.set("hsl(180, 100%, 50%)");
  await frames(1);
  expect(middle(thumb).x).toBeLessThan(145);
  expect(container.querySelector("output + [aria-hidden] [data-text-stage]")).not.toBeNull();
  await wait(450);
  expect(middle(thumb).x).toBeCloseTo(150, 0);
});
