// UI-POLISH (2026-10-08): the FIRST selection change of Tabs / Segment moves the mark from the previous item (since 2026-12-24
// `@rivetjs/cdk/selection-mark`, before a CSS transition of the indicator), on the
// resumed page (server-rendered indicator) and on a client-created pair (`#si-mount`), in the production story build and on
// the dev server (`vite serve`, development condition). Was (dev only): the old indicator was dropped without a snapshot
// and the new one "entered" (no movement).
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium, type Browser, type Page } from "playwright";
import { stories, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

const INDICATOR = "[data-slot=tabs-indicator], [data-slot=segment-indicator]";

/** What the first change of a list did: the CSS transitions of its indicator, and where the indicator set off. */
interface FirstChange {
  run: string[];
  way: null | { from: number; start: number; end: number };
}

/** Clicks the `index`-th item of `root`: its indicator sets off at the previous item, and CSS does not move it too. */
async function firstChange(page: Page, root: string, item: string, index: number): Promise<void> {
  const target = `${root} ${item}:nth-of-type(${index})`;
  await page.evaluate(
    ([root, target, selector, item]) => {
      const record: FirstChange = { run: [], way: null };
      (window as unknown as { si: FirstChange }).si = record;
      const host = document.querySelector(root)!;
      const from = host.querySelector(`${item}[data-selected=true]`)!.getBoundingClientRect();
      host.addEventListener(
        "transitionrun",
        (event) => (event.target as Element).matches(selector) && record.run.push((event as TransitionEvent).propertyName),
        true,
      );
      const look = (): void => {
        const indicator = document.querySelector(target)!.querySelector(selector);
        const motion = indicator?.getAnimations()[0];
        if (!indicator || !motion) return void requestAnimationFrame(look);
        // Back to its first moment for a look, however late this frame came.
        const now = motion.currentTime;
        motion.currentTime = 0;
        const box = indicator.getBoundingClientRect();
        motion.currentTime = now;
        record.way = { from: from.left, start: box.left, end: from.right - box.right };
      };
      look();
    },
    [root, target, INDICATOR, item] as const,
  );
  await page.click(target);
  await page.waitForFunction(() => (window as unknown as { si: FirstChange }).si.way, undefined, { timeout: 3000 }).catch(() => {});
  const record = await page.evaluate(() => (window as unknown as { si: FirstChange }).si);
  assert.ok(record.way, `${root}: the first change moves the indicator`);
  assert.ok(
    Math.abs(record.way.start - record.way.from) < 12 && Math.abs(record.way.end) < 12,
    `${root}: starts at the previous item (${JSON.stringify(record)})`,
  );
  assert.deepEqual(record.run, [], `${root}: no CSS transition of the indicator`);
  await page.waitForFunction(([target, selector]) => !document.querySelector(target)!.querySelector(selector)!.getAnimations().length, [
    target,
    INDICATOR,
  ] as const);
  assert.equal(await page.locator(`${root} :is(${INDICATOR})`).count(), 1, `${root}: one indicator`);
}

async function checkPage(browser: Browser, origin: string): Promise<string[]> {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(origin + "/selection-indicator");
    await page.waitForLoadState("networkidle");
    // Resumed: indicators server-rendered under the first item.
    assert.equal(await page.locator("#si-tabs [role=tab]:nth-of-type(1) [data-slot=tabs-indicator]").count(), 1);
    assert.equal(await page.locator("#si-seg [role=radio]:nth-of-type(1) [data-slot=segment-indicator]").count(), 1);
    await firstChange(page, "#si-tabs", "[role=tab]", 2);
    await firstChange(page, "#si-seg", "[role=radio]", 3);
    // Client-created pair.
    await page.click("#si-mount");
    await page.waitForSelector("#si-tabs-c [role=tab]:nth-of-type(1) [data-slot=tabs-indicator]", { state: "attached" });
    await page.waitForSelector("#si-seg-c [role=radio]:nth-of-type(1) [data-slot=segment-indicator]", { state: "attached" });
    await firstChange(page, "#si-tabs-c", "[role=tab]", 3);
    await firstChange(page, "#si-seg-c", "[role=radio]", 2);
  } finally {
    await page.close();
  }
  return errors;
}

test("production: first Tabs / Segment change animates the indicator (resumed + client-created)", async () => {
  assert.deepEqual(await checkPage(s.browser, s.origin), []);
});

test("dev server: first Tabs / Segment change animates the indicator (resumed + client-created)", async () => {
  const root = new URL("./app/", import.meta.url).pathname;
  const saved = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  const server = await createServer({ root, configFile: root + "vite.config.ts", logLevel: "silent", server: { port: 0 } });
  await server.listen();
  const origin = server.resolvedUrls!.local[0]!.replace(/\/$/, "");
  const browser = await chromium.launch({ headless: true });
  try {
    assert.deepEqual(await checkPage(browser, origin), []);
  } finally {
    await browser.close();
    await server.close();
    if (saved === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = saved;
  }
});
