// FloatingToc on a resumed page (`/floating-toc`; Rivet addition, feature set inspired by HeroUI Pro's public Floating TOC
// docs): a cold hover opens the hover TOC after the delay, an item press sets the active section (bar + item data-active);
// the press TOC opens on a click and an item press closes it.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { stories, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

test("floating toc: cold hover open, item press, press mode", async () => {
  const page = await s.browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.goto(s.origin + "/floating-toc");
  await page.waitForLoadState("networkidle");
  // Hover mode is a non-modal popover (no dialog role, so no `id`): select it by class.
  assert.equal(await page.locator(".floating-toc__content").count(), 0);
  await page.hover("#toc-hover");
  await page.waitForSelector(".floating-toc__content");
  await page.click("#h-config");
  await page.waitForFunction(() => document.querySelector("#toc-active")?.textContent === "config");
  assert.equal(await page.locator("#h-config").getAttribute("data-active"), "true");
  assert.equal(await page.locator("#toc-hover .floating-toc__bar:nth-child(3)").getAttribute("data-active"), "true");
  await page.mouse.move(900, 800);
  await page.waitForSelector(".floating-toc__content", { state: "detached" });
  await page.click("#toc-press");
  await page.waitForSelector("#toc-press-content");
  await page.click("#p-usage");
  await page.waitForFunction(() => document.querySelector("#toc-active")?.textContent === "usage");
  await page.waitForSelector("#toc-press-content", { state: "detached" });
  await page.close();
});

test("floating toc: the box and the rows of a Dropdown, one mark that follows the pointer", async () => {
  const page = await s.browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion: "reduce" });
  const look = (panel: string, list: string, row: string) =>
    page.evaluate(
      ([p, l, r]) => {
        const [box, rows, item] = [p, l, r].map((selector) => getComputedStyle(document.querySelector(selector!)!));
        return {
          corner: box!.borderTopLeftRadius,
          shadow: box!.boxShadow,
          padding: rows!.paddingTop,
          gap: rows!.rowGap,
          rowCorner: item!.borderTopLeftRadius,
          rowHeight: document.querySelector<HTMLElement>(r!)!.offsetHeight,
          rowStart: item!.paddingInlineStart,
          rowEnd: item!.paddingInlineEnd,
          font: item!.fontSize,
        };
      },
      [panel, list, row] as const,
    );
  await page.goto(s.origin + "/visual/dropdown", { waitUntil: "networkidle" });
  await page.click("button");
  await page.waitForSelector(".dropdown__popover .menu-item");
  const dropdown = await look(".dropdown__popover", ".dropdown__menu", ".menu-item");
  await page.goto(s.origin + "/floating-toc", { waitUntil: "networkidle" });
  await page.click("#toc-press");
  await page.waitForSelector("#toc-press-content .floating-toc__item");
  assert.deepEqual(await look(".floating-toc__content", ".floating-toc__list", ".floating-toc__item"), dropdown);
  const marked = () =>
    page.evaluate(() => {
      const list = document.querySelector<HTMLElement>(".floating-toc__list")!;
      const row = list.querySelector<HTMLElement>(".floating-toc__item:hover")!;
      const mark = getComputedStyle(list, "::before");
      return { on: list.dataset.rowMark, off: Math.abs(parseFloat(mark.top) - row.offsetTop), own: getComputedStyle(row).backgroundColor };
    });
  for (const row of [0, 2]) {
    await page.locator("#toc-press-content .floating-toc__item").nth(row).hover();
    await page.waitForTimeout(250);
    const mark = await marked();
    assert.equal(mark.on, "on");
    assert.ok(mark.off <= 1, `mark ${mark.off} px off row ${row}`);
    assert.equal(mark.own, "rgba(0, 0, 0, 0)");
  }
  await page.close();
});
