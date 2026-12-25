// WateringZones on a resumed page (`/watering-zones`), what needs the shipped styles: steppers of one width, the pump picture after a change
// of theme, and focus that goes into the settings and back.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { stories, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

async function onPage(body: (page: Page) => Promise<void>): Promise<void> {
  const page = await s.browser.newPage({ viewport: { width: 430, height: 1100 }, reducedMotion: "reduce" });
  try {
    await page.goto(s.origin + "/watering-zones");
    await body(page);
  } finally {
    await page.close();
  }
}

const sides = (page: Page, root: string) =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll(`${selector} .number-stepper__group`)].map((group) => {
        const minus = group.querySelector("[slot=decrement]")!.getBoundingClientRect();
        const plus = group.querySelector("[slot=increment]")!.getBoundingClientRect();
        return { minus: Math.round(minus.x), plus: Math.round(plus.x), isCut: group.scrollWidth > group.clientWidth + 1 };
      }),
    root,
  );

test("watering zones: all steppers are as wide as the widest, whatever they say", () =>
  onPage(async (page) => {
    await page.click("#garden [data-home-map-part=lawn]");
    await page.click("#yard [data-watering-row=lawn]");
    for (const root of ["#garden", "#yard"]) await page.waitForSelector(`${root} .number-stepper__group`);
    for (const font of ["", "Georgia, serif", "Menlo, monospace"]) {
      if (font) await page.addStyleTag({ content: `* { font-family: ${font} !important; }` });
      for (const root of ["#garden", "#yard"]) {
        const all = await sides(page, root);
        assert.equal(all.length, 3, root);
        for (const one of all) assert.deepEqual(one, { ...all[0], isCut: false }, `${root} ${font}`);
      }
    }
  }));

test("watering zones: focus goes into the settings, Escape brings it back", () =>
  onPage(async (page) => {
    await page.click("#garden [data-home-map-part=berries]");
    await page.waitForFunction(() => document.activeElement?.matches("#garden .watering-zones__settings"));
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.matches("#garden [data-home-map-part=berries][aria-expanded=false]"));
  }));

test("watering zones: lanes and pump have a height without being stretched", () =>
  onPage(async (page) => {
    // Chromium sometimes forgets to stretch them after a change of theme: what is drawn in them would be gone.
    await page.addStyleTag({ content: ".watering-zones__lane, .watering-zones__pressure { align-self: start !important; }" });
    const heights = await page.evaluate(() =>
      [...document.querySelectorAll("#garden .watering-zones__lane, #garden .watering-zones__pressure")].map((e) => e.getBoundingClientRect().height),
    );
    assert.deepEqual(heights, [30, 30, 84]);
  }));

test.each([0, 30, 90])("watering zones: the pump is still drawn after a change of theme %i ms after the start", (wait) =>
  onPage(async (page) => {
    await page.waitForTimeout(wait);
    await page.evaluate(() => {
      document.documentElement.classList.add("dark");
      document.documentElement.dataset.theme = "dark";
    });
    await page.waitForTimeout(300);
    const clip = (await page.locator("#garden .watering-zones__pressure").boundingBox())!;
    assert.equal(clip.height, 84);
    const picture = await page.screenshot({ clip });
    await page.addStyleTag({ content: "#garden .watering-zones__pressure use { display: none; }" });
    const empty = await page.screenshot({ clip });
    assert.ok(picture.length > empty.length * 2, `${picture.length} against ${empty.length} bytes`);
  }),
);
