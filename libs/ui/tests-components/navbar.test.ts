// Navbar alone on a resumed page of 3000 px (`/navbar`): a bar that goes away on the way down and comes back on the
// way up (before any input, and after it), its links as a panel on a phone (scroll lock, page out of reach, Escape, focus back, a press
// on a link), links in the bar of a window, and a first press on a slow network that is no round trip.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
// Fetch-ahead on (`data-fo`): the last check measures what it preloads.
beforeAll(async () => (s = await stories({ preload: {} })));
afterAll(async () => s?.close());

/** Ms to wait for something that is about to happen. */
const WAIT = 8000;

const PHONE = 390;

/** Opens the page anew, and checks at the end that nothing threw. */
async function onPage(body: (page: Page) => Promise<void>, width = 1000): Promise<void> {
  const context = await s.browser.newContext({ viewport: { width, height: 700 } });
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  const seen = watch(page);
  try {
    await page.goto(s.origin + "/navbar");
    await page.waitForLoadState("networkidle");
    await body(page);
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
}

/** Waits until nothing, or all, of the bar can be seen. */
const waitBar = (page: Page, isSeen: boolean) =>
  page.waitForFunction(
    (isSeen) => {
      const { top, bottom } = document.querySelector("#nb")!.getBoundingClientRect();
      return isSeen ? top >= -0.5 : bottom <= 0.5;
    },
    isSeen,
    { timeout: 3000 },
  );

/** Scrolls as a hand does, over the page. */
async function wheel(page: Page, by: number): Promise<void> {
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, by);
  await page.waitForFunction((before) => scrollY !== before, before);
}

const waitMenu = (page: Page, isOpen: boolean) =>
  page.waitForFunction((isOpen) => document.querySelector("[data-lone]")!.hasAttribute("data-phone-open") === isOpen, isOpen);

test("navbar: links stand in the bar of a window, without a button, and only the first scroll is waited for", () =>
  onPage(async (page) => {
    // The scroll of a document wakes nobody by itself: `whenScrolled` listens from the first idle moment. Bars that stay start nothing.
    assert.equal(await page.locator("script[data-boot]").count(), 1, "a bar that moves on scroll listens");
    assert.equal(await page.locator("#nb-trigger").isVisible(), false);
    const bar = (await page.locator("#nb").boundingBox())!;
    const docs = (await page.locator("#nb-docs").boundingBox())!;
    assert.ok(docs.y >= bar.y && docs.y + docs.height <= bar.y + bar.height);
    assert.equal(await page.getAttribute("#nb-docs", "aria-current"), "page");
    await page.click("#nb-action");
    await page.waitForFunction(() => document.querySelector("#nb-pressed")!.textContent === "1");
  }));

test("navbar: goes away on the way down and comes back on the way up, on a page nobody has touched", () =>
  onPage(async (page) => {
    // A pointer that comes to the page from outside and a wheel; no press and no key.
    await page.mouse.move(500, 400);
    await wheel(page, 800);
    await waitBar(page, false);
    await wheel(page, -300);
    await waitBar(page, true);
  }));

test("navbar: goes away and comes back after a press, and comes back for the focus of a keyboard", () =>
  onPage(async (page) => {
    await page.click("#nb-action");
    await page.waitForFunction(() => document.querySelector("#nb-pressed")!.textContent === "1");
    await page.mouse.move(500, 400);
    await page.waitForTimeout(300);
    await wheel(page, 300);
    await wheel(page, 600);
    await waitBar(page, false);
    await wheel(page, -300);
    await waitBar(page, true);
    await wheel(page, 600);
    await waitBar(page, false);
    await page.keyboard.press("Tab");
    await page.focus("#nb-docs", {});
    await waitBar(page, true);
  }));

test("navbar on a phone: its links are a panel over the page; Escape shuts it and gives the focus back", () =>
  onPage(async (page) => {
    assert.equal(await page.locator("#nb-blog").isVisible(), false);
    await page.click("#nb-trigger");
    await waitMenu(page, true);
    await page.locator("#nb-blog").waitFor({ state: "visible" });
    assert.equal(await page.getAttribute("#nb-trigger", "aria-expanded"), "true");
    assert.equal(await page.textContent("#nb-state"), "true", "the signal of the app follows");
    await page.mouse.move(PHONE / 2, 600);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => scrollY), 0, "the page stands");
    await page.focus("#nb-blog");
    await page.keyboard.press("Escape");
    await waitMenu(page, false);
    assert.equal(await page.getAttribute("#nb-trigger", "aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "nb-trigger");
    await wheel(page, 200);
  }, PHONE));

test("navbar on a phone: its links are seen all the way out, not only on the way in", () =>
  onPage(async (page) => {
    for (const isOpen of [true, false, true, false]) {
      if (!isOpen) await page.waitForTimeout(700);
      await page.locator("#nb-blog").evaluate((link) => {
        const seen: number[] = ((window as never as { seen: number[] }).seen = []);
        const look = () => {
          const { right } = link.getBoundingClientRect();
          if (right > 0 && getComputedStyle(link).visibility === "visible") seen.push(Math.round(right));
          requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
      await page.click("#nb-trigger");
      await waitMenu(page, isOpen);
      await page.waitForTimeout(700);
      const places = new Set(await page.evaluate(() => (window as never as { seen: number[] }).seen));
      assert.ok(places.size > 5, `seen on the way ${isOpen ? "in" : "out"} at ${[...places]}`);
    }
    // Hidden once it is out, so no key gets into it.
    await page.locator("#nb-blog").waitFor({ state: "hidden", timeout: 1500 });
  }, PHONE));

test("navbar on a phone: a press on a link or a button shuts the links", () =>
  onPage(async (page) => {
    for (const item of ["#nb-blog", "#nb-action"]) {
      await page.click("#nb-trigger");
      await waitMenu(page, true);
      await page.click(item);
      await waitMenu(page, false);
    }
    assert.equal(await page.textContent("#nb-state"), "false");
    assert.equal(await page.textContent("#nb-pressed"), "1");
    assert.equal(new URL(page.url()).hash, "#blog");
  }, PHONE));

test("navbar: the first press on a slow network is fast (its code was fetched while the bar was seen)", async () => {
  const page = await s.browser.newPage({ viewport: { width: 600, height: 700 } });
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
    await page.goto(s.origin + "/navbar");
    await page.waitForLoadState("networkidle");
    const start = Date.now();
    await page.click("#nb-trigger");
    await waitMenu(page, true);
    const took = Date.now() - start;
    assert.ok(took < 350, `first press took ${took} ms (latency 400 ms)`);
  } finally {
    await page.close();
  }
});
