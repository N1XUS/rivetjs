// Motion of Tabs and Segment on a resumed page: nothing is loaded before the first input, and the very first press or swipe already moves.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { BrowserContextOptions, Page } from "playwright";
import { stories, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

async function onPage(path: string, options: BrowserContextOptions, run: (page: Page) => Promise<void>): Promise<void> {
  const context = await s.browser.newContext({ viewport: { width: 1000, height: 900 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(s.origin + path);
    await page.waitForLoadState("networkidle");
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const TOUCH = { hasTouch: true, isMobile: true };
const chosen = (page: Page) => page.locator("#tabs [role=tab][aria-selected=true]").innerText();
/** What `usePress` leaves on every pressed element. */
const PRESS = "touch-action: pan-x pan-y pinch-zoom;";
const LEFT = `[data-selection-mark], [role=tab][style]:not([style="${PRESS}"]), .tabs__panel[style]`;
const rested = (page: Page, root = "#tabs") =>
  page
    .waitForFunction(([root, left]) => !document.querySelector(root!)!.querySelector(left!), [root, LEFT])
    .catch(async () => {
      const found = await page.locator(root).evaluate((element, left) => [...element.querySelectorAll(left)].map((one) => one.outerHTML.slice(0, 300)), LEFT);
      assert.fail(`not at rest: ${found.join(" | ")}`);
    });

/** Moves a real finger over the first panel, in steps of 16 ms; `up: false` leaves it on the screen. */
async function finger(page: Page, dx: number, { dy = 0, up = true } = {}): Promise<() => Promise<unknown>> {
  const session = await page.context().newCDPSession(page);
  const box = (await page.locator("#tabs .tabs__panel").first().boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const send = (type: "touchStart" | "touchMove" | "touchEnd", dx = 0, dy = 0) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y: y + dy }] });
  await send("touchStart");
  for (let i = 1; i <= 12; i++) {
    await send("touchMove", (dx * i) / 12, (dy * i) / 12);
    await page.waitForTimeout(16);
  }
  if (up) await send("touchEnd");
  return () => send("touchEnd");
}

test("tabs: no code before the first input; the first press already moves", () =>
  onPage("/tabs", {}, async (page) => {
    const loaded: string[] = [];
    page.on("request", (request) => loaded.push(request.url()));
    await page.waitForTimeout(400);
    assert.deepEqual(loaded, []);
    assert.equal(await page.getAttribute("#tabs", "data-tabs-motion"), "swipe");
    const seen = page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          const look = (): void => {
            const indicator = document.querySelector("#tabs [role=tab]:nth-of-type(2) [data-slot=tabs-indicator]");
            if (indicator?.getAnimations().length) resolve(true);
            else requestAnimationFrame(look);
          };
          look();
          setTimeout(() => resolve(false), 4000);
        }),
    );
    await page.click("#tabs [role=tab]:nth-of-type(2)");
    assert.equal(await seen, true, "the mark sets off");
    await rested(page);
    assert.equal(await page.locator("#tabs [role=tabpanel]").count(), 1);
    assert.equal(await page.locator("#tabs .tabs__panel").count(), 1);
  }));

test("tabs: the first swipe of a cold page brings the next content along and chooses it", () =>
  onPage("/tabs", TOUCH, async (page) => {
    await finger(page, -260);
    await page.waitForFunction(() => document.querySelector("#tabs-key")?.textContent === "analytics");
    await rested(page);
    assert.equal(await chosen(page), "Analytics");
    assert.match(await page.locator("#tabs .tabs__panel").innerText(), /Track your metrics/);
    // The disabled tab after it is not reached.
    await finger(page, -260);
    await rested(page);
    assert.equal(await chosen(page), "Analytics");
    // And back.
    await finger(page, 260);
    await page.waitForFunction(() => document.querySelector("#tabs-key")?.textContent === "overview");
    await rested(page);
  }));

test("tabs: the content stays under the finger, slanted too; little way: nothing is chosen", () =>
  onPage("/tabs", TOUCH, async (page) => {
    await finger(page, -260);
    await page.waitForFunction(() => document.querySelector("#tabs-key")?.textContent === "analytics");
    await rested(page);
    const at = () => page.locator("#tabs .tabs__panel", { hasText: "Track your metrics" }).evaluate((panel) => panel.getBoundingClientRect().left);
    const rest = await at();
    const release = await finger(page, 90, { dy: 30, up: false });
    const moved = (await at()) - rest;
    assert.ok(moved > 78 && moved <= 91, `moved ${moved} of 90`);
    // Held still: no speed left.
    await page.waitForTimeout(200);
    await release();
    await rested(page);
    assert.equal(await chosen(page), "Analytics");
  }));

test("tabs: a mouse does not swipe; vertical tabs do not either", () =>
  onPage("/tabs", {}, async (page) => {
    const box = (await page.locator("#tabs .tabs__panel").first().boundingBox())!;
    await page.mouse.move(box.x + 300, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 10, { steps: 8 });
    await page.mouse.up();
    assert.equal(await chosen(page), "Overview");
    const touch = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((panel) => getComputedStyle(panel).touchAction);
    assert.equal(await touch("#tabs .tabs__panel"), "pan-y pinch-zoom");
    assert.equal(await touch("#tabs-vertical .tabs__panel"), "auto");
  }));

test("reduced motion: the mark jumps, the content fades", () =>
  onPage("/tabs", { reducedMotion: "reduce" }, async (page) => {
    await page.click("#tabs [role=tab]:nth-of-type(2)");
    await page.waitForFunction(() => document.querySelector("#tabs-key")?.textContent === "analytics");
    assert.equal(await page.locator("#tabs [data-selection-mark]").count(), 0);
    await page.waitForFunction(() => !document.querySelector("#tabs .tabs__panel")!.getAnimations().length);
  }));

test("touch sizes: 36 px in a track of 44, all of it to hit; line tabs 44", () =>
  onPage("/tabs", TOUCH, async (page) => {
    const size = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => element.getBoundingClientRect().height);
    assert.equal(await size("#tabs [role=tab]"), 36);
    assert.equal(await size("#tabs [role=tablist]"), 44);
    assert.equal(await size("#tabs-vertical [role=tab]"), 44);
    const hit = await page
      .locator("#tabs [role=tab]")
      .nth(1)
      .evaluate((tab) => {
        const box = tab.getBoundingClientRect();
        return [-3, box.height + 3].every((y) => document.elementFromPoint(box.left + box.width / 2, box.top + y)?.closest("[role=tab]") === tab);
      });
    assert.equal(hit, true);
  }));
