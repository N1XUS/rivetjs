// The edge of a menu on resumed pages (`/sidebar-resize`, 200 to 400 px): ARIA in the server's markup, nothing booted before input, a cold
// drag by mouse and by finger, also one that ends before the code has come, callbacks and cookies of the width, both ends, folding by
// pulling, keys, double click, right to left, and no edge on a phone.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { BrowserContext, Page } from "playwright";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

/** Ms to wait for something that is about to happen. */
const WAIT = 8000;

const EDGE = '[data-shell-edge="menu"]';
/** Height at which the edge is taken. */
const Y = 300;

/** Opens the page anew, and checks at the end that nothing threw. */
async function onPage(body: (page: Page) => Promise<void>, width = 1280): Promise<void> {
  const context = await s.browser.newContext({ viewport: { width, height: 720 } });
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  const seen = watch(page);
  try {
    await page.goto(s.origin + "/sidebar-resize");
    await page.waitForLoadState("networkidle");
    await body(page);
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
}

const menuWidth = async (page: Page) => Math.round((await page.locator("#sr-menu").boundingBox())!.width);
const text = (page: Page, sel: string) => page.locator(sel).textContent();
const cookies = (page: Page) => page.evaluate(() => document.cookie);
const isResizing = (page: Page) => page.locator("#sr").evaluate((el) => el.hasAttribute("data-resizing"));
const waitOpen = (page: Page, isOpen: boolean) => page.waitForFunction((isOpen) => document.querySelector("#sr")!.hasAttribute("data-open") === isOpen, isOpen);
const waitWidth = (page: Page, width: number, by = 1) =>
  page.waitForFunction(([width, by]) => Math.abs(document.querySelector("#sr-menu")!.getBoundingClientRect().width - width!) <= by!, [width, by]);
const saysWidth = (page: Page, width: number) =>
  page.waitForFunction(([sel, width]) => document.querySelector(sel!)!.getAttribute("aria-valuenow") === width, [EDGE, String(width)]);

/** Moves the pointer over the page and waits until the moving side has come. */
async function ready(page: Page): Promise<void> {
  await page.hover("#sr-page");
  await page.waitForTimeout(500);
}

/** Where the edge is on the screen. */
async function edgeX(page: Page): Promise<number> {
  const { x, width } = (await page.locator(EDGE).boundingBox())!;
  return x + width / 2;
}

/** Where a hand is when its press has just become a pull: the edge goes along from there. */
const startOf = (from: number, toX: number) => from + 5 * Math.sign(toX - from);

/** Pulls the edge with the mouse; `held` runs before the button is let go. */
async function drag(page: Page, toX: number, held?: () => Promise<void>): Promise<void> {
  const from = await edgeX(page);
  await page.mouse.move(from, Y);
  await page.mouse.down();
  await page.mouse.move(startOf(from, toX), Y);
  await page.mouse.move(toX, Y, { steps: 8 });
  // The first press of a page is cold: its code comes while the edge is held.
  await page.waitForFunction(() => document.querySelector("#sr")!.hasAttribute("data-resizing"));
  await held?.();
  await page.mouse.up();
}

/** Pulls the edge with a finger, from start to end without waiting for anything. */
async function swipe(context: BrowserContext, page: Page, toX: number): Promise<void> {
  const from = await edgeX(page);
  const cdp = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: Y }] });
  await touch("touchStart", from);
  const start = startOf(from, toX);
  for (let step = 0; step <= 8; step++) await touch("touchMove", start + ((toX - start) * step) / 8);
  await touch("touchEnd");
  await cdp.detach();
}

test("sidebar edge: the server says what it is, and nothing boots before input", () =>
  onPage(async (page) => {
    const html = await (await page.request.get(s.origin + "/sidebar-resize")).text();
    const tag = html.match(/<div[^>]*data-shell-edge="menu"[^>]*>/)?.[0] ?? "";
    for (const attr of [
      'role="separator"',
      'aria-orientation="vertical"',
      'aria-valuemin="200"',
      'aria-valuemax="400"',
      'tabindex="0"',
      'aria-label="Resize menu"',
    ])
      assert.ok(tag.includes(attr), `${attr} in ${tag}`);
    assert.equal(await page.locator("[data-boot]").count(), 0);
    assert.equal(await menuWidth(page), 240);
  }));

test("sidebar edge: a cold drag pulls it, tells the app all the way and once at the end, and is remembered", () =>
  onPage(async (page) => {
    let whileHeld: { isResizing: boolean; end: string | null } | undefined;
    await drag(page, 330, async () => {
      whileHeld = { isResizing: await isResizing(page), end: await text(page, "#sr-end") };
    });
    assert.deepEqual(whileHeld, { isResizing: true, end: "" });
    await waitWidth(page, 330, 6);
    const width = await menuWidth(page);
    await page.waitForFunction((width) => document.querySelector("#sr-end")!.textContent === width, String(width));
    assert.equal(await text(page, "#sr-width"), String(width));
    assert.equal(await page.getAttribute(EDGE, "aria-valuenow"), String(width));
    assert.equal(await isResizing(page), false);
    assert.match(await cookies(page), new RegExp(`sidebar_width=${width}`));
    assert.ok(Math.abs((await page.locator("#sr-page").boundingBox())!.x - width) <= 1, "the page goes along");
  }));

for (const input of ["mouse", "touch"] as const)
  test(`sidebar edge: a whole cold drag by ${input} counts, though the code comes after it`, async () => {
    const context = await s.browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: input === "touch" });
    const page = await context.newPage();
    const seen = watch(page);
    let release!: () => void;
    const code = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\.m?js(\?|$)/, async (route) => {
      await code;
      await route.continue();
    });
    try {
      await page.goto(s.origin + "/sidebar-resize", { waitUntil: "domcontentloaded" });
      if (input === "touch") await swipe(context, page, 330);
      else {
        const from = await edgeX(page);
        await page.mouse.move(from, Y);
        await page.mouse.down();
        await page.mouse.move(startOf(from, 330), Y);
        await page.mouse.move(330, Y, { steps: 8 });
        await page.mouse.up();
      }
      assert.equal(await text(page, "#sr-width"), "", "the hand has let go before the code came");
      release();
      await waitWidth(page, 330, 6);
      await page.waitForFunction(() => document.querySelector("#sr-end")!.textContent !== "");
      assert.equal(await isResizing(page), false);
      assert.deepEqual(seen.errors, []);
    } finally {
      release();
      await context.close();
    }
  });

test("sidebar edge: a finger pulls it on a page that is ready", async () => {
  const context = await s.browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto(s.origin + "/sidebar-resize");
    await page.waitForLoadState("networkidle");
    await page.tap("#sr-page");
    await page.waitForTimeout(500);
    await swipe(context, page, 330);
    await waitWidth(page, 330, 6);
  } finally {
    await context.close();
  }
});

test("sidebar edge: stops at the widest and at the narrowest", () =>
  onPage(async (page) => {
    await ready(page);
    await drag(page, 900);
    await waitWidth(page, 400);
    // A hand that stops before it lets go: a flick this way shuts the menu.
    await drag(page, 185, () => page.waitForTimeout(150));
    await waitWidth(page, 200);
    await waitOpen(page, true);
    // Past the narrowest width it is already on its way to the icons, and the app hears of both.
    assert.equal(await text(page, "#sr-log"), "co");
  }));

test("sidebar edge: pulled further it folds to the icons, pulled out it opens again", () =>
  onPage(async (page) => {
    await ready(page);
    await drag(page, 40);
    await waitOpen(page, false);
    await waitWidth(page, 56);
    assert.equal(await text(page, "#sr-log"), "c");
    assert.match(await cookies(page), /sidebar_state=false/);
    await drag(page, 260);
    await waitOpen(page, true);
    await waitWidth(page, 260, 6);
    assert.equal(await text(page, "#sr-log"), "co");
  }));

test("sidebar edge: folded by pulling, it comes back as wide as it was", () =>
  onPage(async (page) => {
    await ready(page);
    await drag(page, 320);
    await waitWidth(page, 320, 6);
    const width = await menuWidth(page);
    await drag(page, 30);
    await waitWidth(page, 56);
    await page.click("#sr-trigger");
    await waitWidth(page, width);
  }));

test("sidebar edge: the first key on the page counts", () =>
  onPage(async (page) => {
    await page.focus(EDGE);
    await page.keyboard.press("ArrowRight");
    await saysWidth(page, 256);
  }));

test("sidebar edge: arrows, Shift, Home, End, and Enter that folds and unfolds", () =>
  onPage(async (page) => {
    await ready(page);
    await page.focus(EDGE);
    await page.keyboard.press("ArrowRight");
    await saysWidth(page, 256);
    await page.keyboard.press("Shift+ArrowRight");
    await saysWidth(page, 320);
    await page.keyboard.press("ArrowLeft");
    await saysWidth(page, 304);
    await page.keyboard.press("End");
    await saysWidth(page, 400);
    await waitWidth(page, 400);
    await page.keyboard.press("Home");
    await saysWidth(page, 200);
    assert.equal(await text(page, "#sr-end"), "200");
    assert.match(await cookies(page), /sidebar_width=200/);
    await page.keyboard.press("Enter");
    await waitOpen(page, false);
    await waitWidth(page, 56);
    await page.keyboard.press("Enter");
    await waitOpen(page, true);
    await waitWidth(page, 200);
    assert.ok(await page.locator(EDGE).evaluate((el) => el.matches(":focus-visible")), "the focus stays on the edge");
  }));

test("sidebar edge: a double click brings the usual width back", () =>
  onPage(async (page) => {
    await ready(page);
    await drag(page, 380);
    await waitWidth(page, 380, 6);
    await page.locator(EDGE).dblclick();
    await waitWidth(page, 240);
  }));

test("sidebar edge: right to left, the menu is on the right and is pulled to the left", () =>
  onPage(async (page) => {
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await ready(page);
    const menu = (await page.locator("#sr-menu").boundingBox())!;
    assert.ok(Math.abs(menu.x + menu.width - 1280) <= 1);
    await drag(page, 1280 - 320);
    await waitWidth(page, 320, 6);
  }));

test("sidebar edge: not there on a phone", () => onPage(async (page) => assert.equal(await page.locator(EDGE).isVisible(), false), 600));
