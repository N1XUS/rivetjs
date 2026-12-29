// Everything a menu can do beside plain rows, on resumed pages (`/sidebar-extensions`): a tree with its arrow, two menus in one place,
// guide lines always / under the pointer / never, links on top with "More" and pages below a link, a menu of which nothing is left when
// it is shut (glance at the edge, accessor of the app), and `reduceMotion`. No runtime at load.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

/** Ms to wait for something that is about to happen. */
const WAIT = 8000;

/** Opens the page anew, and checks at the end that nothing threw. */
async function onPage(body: (page: Page) => Promise<void>, { part = "", width = 1280 } = {}): Promise<void> {
  const context = await s.browser.newContext({ viewport: { width, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  const seen = watch(page);
  try {
    await page.goto(s.origin + "/sidebar-extensions?part=" + part);
    await page.waitForLoadState("networkidle");
    await body(page);
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
}

const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;
const waitText = (page: Page, sel: string, text: string) =>
  page.waitForFunction(([sel, text]) => document.querySelector(sel!)!.textContent === text, [sel, text]);

test("sidebar tree: open pages can be seen before a script runs; a press folds them and turns the arrow", () =>
  onPage(async (page) => {
    assert.equal(await page.locator("[data-boot]").count(), 0, "no runtime at load");
    assert.ok(await page.locator("#sx-sub").isVisible());
    const turn = () => page.locator("#sx-arrow > svg").evaluate((el) => getComputedStyle(el).rotate);
    assert.equal(await turn(), "90deg");
    await page.click("#sx-tree");
    await page.locator("#sx-sub").waitFor({ state: "hidden" });
    assert.equal(await page.getAttribute("#sx-tree", "aria-expanded"), "false");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#sx-arrow > svg")!).rotate === "none");
    for (const isOpen of [true, false, true]) {
      await page.click("#sx-tree");
      await page.locator("#sx-sub").waitFor({ state: isOpen ? "visible" : "hidden" });
      assert.equal(await page.getAttribute("#sx-tree", "aria-expanded"), String(isOpen));
    }
  }));

test("sidebar pages: a row shows the other menu in the same place, and back", () =>
  onPage(
    async (page) => {
      assert.ok(await page.locator("#sx-to-b").isVisible(), "the server sends the first menu");
      assert.equal(await page.locator("#sx-to-a").isVisible(), false);
      await page.click("#sx-to-b");
      await waitText(page, "#sx-page", "b");
      await page.locator("#sx-to-b").waitFor({ state: "hidden" });
      await page.click("#sx-to-a");
      await waitText(page, "#sx-page", "a");
      await page.locator("#sx-to-a").waitFor({ state: "hidden" });
    },
    { part: "pages" },
  ));

test("sidebar guide lines: always by themselves, only under the pointer with hover, never with false", () =>
  onPage(async (page) => {
    const isDrawn = (id: string) =>
      page.locator(`#${id} [data-slot=sidebar-menu-sub]`).evaluate((sub) => {
        const branch = sub.closest("[data-shell-branch]")!;
        return [sub, branch].some((el) => {
          const line = getComputedStyle(el, "::before");
          return line.content !== "none" && line.display !== "none" && Number(line.opacity) > 0.05;
        });
      });
    await page.mouse.move(900, 20);
    const drawn = { always: await isDrawn("sx-lines-always"), hover: await isDrawn("sx-lines-hover"), never: await isDrawn("sx-lines-never") };
    assert.deepEqual(drawn, { always: true, hover: false, never: false });
    await page.hover("#sx-lines-hover");
    await page.waitForTimeout(400);
    assert.equal(await isDrawn("sx-lines-hover"), true);
  }));

/** The links on top that can be seen, without "More". */
const linksOnTop = (page: Page) =>
  page
    .locator("#sx-top nav > ul > [data-shell-item]:not([data-shell-more]), #sx-top nav > [data-shell-item]:not([data-shell-more])")
    .evaluateAll((items) => items.filter((item) => item.getBoundingClientRect().width > 0).map((item) => item.querySelector("[data-shell-row]")!.textContent));

test("links on top: they stand in the bar, those without room go into More, where they can be reached", () =>
  onPage(
    async (page) => {
      await page.hover("#sx-top-page");
      await page.waitForTimeout(500);
      const crowded = await page
        .locator("#sx-top nav [data-shell-item]:not([data-tucked])")
        .evaluateAll((items) => items.filter((item) => item.clientWidth > 0 && item.scrollWidth > item.clientWidth + 1).map((item) => item.textContent));
      assert.deepEqual(crowded, [], "links that are wider than their place in the bar");
      const more = page.locator("#sx-top [data-shell-more]");
      await more.waitFor({ state: "visible" });
      const [frame, last, bar] = [await box(page, "#sx-top"), (await more.boundingBox())!, await box(page, "#sx-top header")];
      assert.ok(last.x + last.width <= frame.x + frame.width, "More itself has room");
      assert.ok(last.y >= bar.y && last.y + last.height <= bar.y + bar.height, "it stands in the bar");
      const seen = await linksOnTop(page);
      assert.equal(seen[0], "Teams");
      assert.ok(!seen.includes("Settings"), `the last link has no room: ${seen}`);
      await more.locator("button").click();
      await page.locator("#sx-top").getByText("Settings", { exact: true }).filter({ visible: true }).first().waitFor({ timeout: 3000 });
    },
    { part: "top" },
  ));

test("links on top: before a script runs they neither hang out of the frame nor cover the brand", () =>
  onPage(
    async (page) => {
      const frame = await box(page, "#sx-top");
      const hanging = await page.locator("#sx-top nav a").evaluateAll(
        (links, right) =>
          links
            .filter((link) => {
              const { left, width, top } = link.getBoundingClientRect();
              if (!width || left + width <= right + 1) return false;
              return document.elementFromPoint(Math.min(left + width / 2, innerWidth - 1), top + 5) === link;
            })
            .map((link) => link.textContent),
        frame.x + frame.width,
      );
      assert.deepEqual(hanging, []);
      const [brand, first] = [(await page.locator("#sx-top").getByText("Acme").boundingBox())!, await box(page, "#sx-top-tree")];
      assert.ok(first.x >= brand.x + brand.width, `the first link starts at ${first.x}, the brand ends at ${brand.x + brand.width}`);
    },
    { part: "top" },
  ));

test("links on top: a link with pages shows them below it, Escape and a press elsewhere take them away", () =>
  onPage(
    async (page) => {
      const sub = page.locator("#sx-top-sub");
      assert.equal(await sub.isVisible(), false);
      await page.click("#sx-top-tree");
      await sub.waitFor({ state: "visible" });
      const [row, below] = [await box(page, "#sx-top-tree"), await box(page, "#sx-top-sub")];
      assert.ok(below.y >= row.y + row.height, "below the link");
      await page.waitForTimeout(500);
      const [ground, inside] = [await box(page, "#sx-top [data-shell-flyout]"), await box(page, "#sx-top-sub")];
      assert.ok(inside.x >= ground.x && inside.x + inside.width <= ground.x + ground.width, "the pages lie on their panel, across");
      assert.ok(inside.y >= ground.y && inside.y + inside.height <= ground.y + ground.height, "and along");
      const isSeen = await sub.evaluate((link) => {
        const { x, y } = link.getBoundingClientRect();
        return link.contains(document.elementFromPoint(x + 5, y + 5));
      });
      assert.ok(isSeen, "nothing lies over them");
      assert.equal(await page.getAttribute("#sx-top-tree", "aria-expanded"), "true");
      await page.keyboard.press("Escape");
      await sub.waitFor({ state: "hidden" });
      assert.equal(await page.getAttribute("#sx-top-tree", "aria-expanded"), "false");
      await page.click("#sx-top-tree");
      await sub.waitFor({ state: "visible" });
      await page.mouse.click(1000, 20);
      await sub.waitFor({ state: "hidden" });
    },
    { part: "top" },
  ));

test("links on top: a wide page has no menu to open, so its button takes no room and its keys change nothing", () =>
  onPage(
    async (page) => {
      assert.equal(await page.isVisible("#sx-top-trigger"), false);
      const isOpen = () => page.locator("#sx-top").evaluate((layout) => layout.hasAttribute("data-open"));
      const before = await isOpen();
      await page.evaluate(() => (document.querySelector("#sx-top-trigger") as HTMLElement).click());
      await page.waitForTimeout(300);
      assert.equal(await isOpen(), before);
      await page.setViewportSize({ width: 390, height: 800 });
      await page.locator("#sx-top-trigger").waitFor({ state: "visible", timeout: 3000 });
    },
    { part: "top" },
  ));

test("links on top: on a phone they are the menu of the page, with all links in it", () =>
  onPage(
    async (page) => {
      await page.click("#sx-top-trigger");
      const last = page.locator("#sx-top").getByText("Settings", { exact: true });
      await last.waitFor({ state: "visible" });
      assert.equal(await page.locator("#sx-top [data-shell-more]").isVisible(), false);
    },
    { part: "top", width: 390 },
  ));

test("sidebar offcanvas: nothing is left of a shut menu; the app opens it, the button only asks", () =>
  onPage(
    async (page) => {
      const row = page.locator("#sx-away-row");
      const frame = await box(page, "#sx-away");
      assert.equal(await row.isVisible(), false);
      assert.ok(Math.abs((await box(page, "#sx-away-page")).x - frame.x) <= 2, "the page takes all the room");
      await page.click("#sx-away-trigger");
      await waitText(page, "#sx-away-log", "o");
      assert.equal(await row.isVisible(), false, "the app has not said yes");
      await page.click("#sx-away-open");
      await row.waitFor({ state: "visible" });
      await page.waitForFunction((x) => document.querySelector("#sx-away-page")!.getBoundingClientRect().x >= x + 230, frame.x);
    },
    { part: "away" },
  ));

test("reduceMotion: parts change place at once, for everybody", () =>
  onPage(
    async (page) => {
      // The moving side has to be there: without it nothing moves anyway.
      await page.hover("#sx-away-page");
      await page.waitForTimeout(500);
      const places = page.locator("#sx-away-page").evaluate(
        (el) =>
          new Promise<number[]>((done) => {
            const seen = new Set<number>();
            const start = performance.now();
            const look = () => {
              seen.add(Math.round(el.getBoundingClientRect().x));
              if (performance.now() - start > 1500) done([...seen]);
              else requestAnimationFrame(look);
            };
            look();
          }),
      );
      await page.click("#sx-away-open");
      assert.equal((await places).length, 2, `places of the page on its way: ${await places}`);
    },
    { part: "away" },
  ));

test("sidebar offcanvas: a mouse at the edge gets a look at the menu, which goes again with the mouse", () =>
  onPage(
    async (page) => {
      const row = page.locator("#sx-away-row");
      await page.hover("#sx-away-page");
      await page.waitForTimeout(500);
      const frame = await box(page, "#sx-away");
      await page.mouse.move(frame.x + 100, frame.y + 200);
      await page.mouse.move(frame.x + 3, frame.y + 200, { steps: 5 });
      await row.waitFor({ state: "visible" });
      await row.hover();
      await page.waitForTimeout(400);
      assert.ok(await row.isVisible(), "it stays while the mouse is in it");
      assert.ok((await box(page, "#sx-away-row")).width > 180, "the menu has its whole width");
      await page.mouse.move(frame.x + 700, frame.y + 250);
      await row.waitFor({ state: "hidden" });
      assert.equal(await page.textContent("#sx-away-log"), "", "a look opens nothing");
    },
    { part: "away" },
  ));
