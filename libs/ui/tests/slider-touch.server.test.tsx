// The first touch of a slider thumb, before any script: `touch-action` alone decides, and iOS turns a slanted drag into a scroll.
import assert from "node:assert/strict";
import { it } from "vitest";
import { renderToString } from "@rivetjs/runtime/server";
import { ColorSlider } from "../src/components/color-slider/index.ts";
import { Slider } from "../src/components/slider/index.ts";

const thumbOf = (html: string, slot: string): string => new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`).exec(html)![0];
const slider = (isDisabled = false, orientation: "horizontal" | "vertical" = "horizontal") =>
  renderToString(() => (
    <Slider aria-label="Volume" defaultValue={40} isDisabled={isDisabled} orientation={orientation}>
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  ));
const colorSlider = (isDisabled = false, orientation: "horizontal" | "vertical" = "horizontal") =>
  renderToString(() => (
    <ColorSlider aria-label="Hue" channel="hue" defaultValue="hsl(0, 100%, 50%)" isDisabled={isDisabled} orientation={orientation}>
      <ColorSlider.Track>
        <ColorSlider.Thumb />
      </ColorSlider.Track>
    </ColorSlider>
  ));

it("a thumb from the server takes every touch, a disabled one leaves it to the page", async () => {
  assert.match(thumbOf(await slider(), "slider-thumb"), /touch-action:none/);
  assert.match(thumbOf(await slider(true), "slider-thumb"), /touch-action:pan-y/);
  assert.match(thumbOf(await colorSlider(), "color-slider-thumb"), /touch-action:none/);
  assert.match(thumbOf(await colorSlider(true), "color-slider-thumb"), /touch-action:pan-y/);
});

it("the track keeps the page's way across it", async () => {
  assert.match(thumbOf(await slider(), "slider-track"), /touch-action:pan-y/);
  assert.match(thumbOf(await colorSlider(), "color-slider-track"), /touch-action:pan-y/);
  assert.match(thumbOf(await slider(false, "vertical"), "slider-track"), /touch-action:pan-x/);
  assert.match(thumbOf(await colorSlider(false, "vertical"), "color-slider-track"), /touch-action:pan-x/);
});
