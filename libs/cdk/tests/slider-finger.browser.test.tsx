// The thumb stays exactly under the finger. A track may have borders that make room for the thumb at both ends (`@rivetjs/ui`):
// places are shares of what is between them, so pixels have to be counted there as well, not over the whole track.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { ColorSlider } from "../color-slider/index.tsx";
import { ColorThumb } from "../color-thumb/index.tsx";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import { Slider, sliderMotion, SliderThumb, SliderTrack } from "../slider/index.tsx";

const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- ? requestAnimationFrame(step) : resolve());
    step();
  });

interface Session {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}
async function touch(type: string, at?: readonly [number, number]): Promise<void> {
  const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
  const scale = box.width / innerWidth;
  const touchPoints = at ? [{ x: box.left + at[0] * scale, y: box.top + at[1] * scale }] : [];
  await (cdp() as unknown as Session).send("Input.dispatchTouchEvent", { type, touchPoints });
  await frames();
}

type Way = "horizontal" | "vertical";
const BORDER = 12;
const LONG = 224;

function show(kind: "slider" | "color", way: Way, locale: string, isAnimated: boolean) {
  const isVertical = way === "vertical";
  const bordered = isVertical ? { borderBlock: `${BORDER}px solid transparent` } : { borderInline: `${BORDER}px solid transparent` };
  const track = { boxSizing: "border-box", ...bordered, ...(isVertical ? { width: "20px", height: `${LONG}px` } : { width: `${LONG}px`, height: "20px" }) };
  const thumb = { width: "28px", height: "20px", [isVertical ? "left" : "top"]: "50%" };
  const place = { position: "absolute", left: "60px", top: "150px" };
  const motion = isAnimated ? sliderMotion() : undefined;
  const { container } = render(() => (
    <I18nProvider locale={locale}>
      <div style={{ position: "relative", width: "1500px", height: "3000px" }}>
        {kind === "slider" ? (
          <Slider aria-label="Light" defaultValue={50} step={0.1} orientation={way} motion={motion} style={place}>
            <SliderTrack style={track}>
              <SliderThumb style={thumb} />
            </SliderTrack>
          </Slider>
        ) : (
          <ColorSlider channel="hue" defaultValue="hsl(180, 100%, 50%)" orientation={way} motion={motion} style={place}>
            <SliderTrack style={track}>
              <ColorThumb style={thumb} />
            </SliderTrack>
          </ColorSlider>
        )}
      </div>
    </I18nProvider>
  ));
  const element = container.querySelector<HTMLElement>(".rv-SliderThumb, .rv-ColorThumb")!;
  return () => {
    const at = element.getBoundingClientRect();
    return isVertical ? at.top + at.height / 2 : at.left + at.width / 2;
  };
}

beforeEach(() => {
  document.body.style.margin = "0";
  scrollTo(0, 0);
});
afterEach(async () => {
  await touch("touchEnd").catch(() => {});
  cleanup();
});

const CASES = (["slider", "color"] as const).flatMap((kind) =>
  (
    [
      ["horizontal", "en-US"],
      ["horizontal", "ar-EG"],
      ["vertical", "en-US"],
    ] as const
  ).flatMap(([way, locale]) => [true, false].map((isAnimated) => [kind, way, locale, isAnimated] as const)),
);

describe.each(CASES)("%s, %s, %s, motion: %s", (kind, way, locale, isAnimated) => {
  const isVertical = way === "vertical";
  // A slanted way: 1 px across for 4 px along.
  const at = (start: number, along: number): [number, number] => (isVertical ? [70 + along / 4, start + along] : [start + along, 160 + along / 4]);

  it("keeps the distance between thumb and finger at which it was grabbed", async () => {
    const thumb = show(kind, way, locale, isAnimated);
    const middle = thumb();
    const grabbed = middle + 6;
    await touch("touchStart", at(grabbed, 0));
    for (const along of [10, 30, 60, 80, 40, -20, -70]) {
      await touch("touchMove", at(grabbed, along));
      expect(Math.abs(thumb() - (middle + along)), `${along} px along`).toBeLessThan(0.75);
    }
  });

  it("brings the middle of the thumb under a finger that began beside it", async () => {
    const thumb = show(kind, way, locale, isAnimated);
    const start = thumb() - 60;
    await touch("touchStart", at(start, 0));
    await touch("touchMove", at(start, -8));
    await new Promise((resolve) => setTimeout(resolve, 260));
    for (const along of [-20, 10, 70, 120]) {
      await touch("touchMove", at(start, along));
      expect(Math.abs(thumb() - (start + along)), `${along} px along`).toBeLessThan(0.75);
    }
  });
});
