// DatePicker opening keeps the page scroll (`/date-picker-scroll`, UI-BUGS 2026-10-27: ui-docs home "Book a demo" tile). The
// unpositioned popover was a static block: moved into a `PortalProvider` container above the viewport, it grew that container
// and scroll anchoring scrolled the page by the popover's height, cold (first click resumes the picker) and warm (second open).
// The body-portal picker on the same page is the control.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

for (const id of ["dps-portal", "dps-body"])
  test(`date picker: opening keeps scrollY, cold and warm (#${id})`, async () => {
    const page = await s.browser.newPage({ viewport: { width: 1200, height: 800 } });
    try {
      const seen = watch(page);
      await page.goto(s.origin + "/date-picker-scroll");
      await page.waitForLoadState("networkidle");
      await page.evaluate((id) => scrollBy(0, document.getElementById(id)!.getBoundingClientRect().top - 150), id);
      const trigger = `#${id} [data-slot=date-picker-trigger]`;
      for (const round of ["cold", "warm"]) {
        const before = await page.evaluate(() => scrollY);
        await page.click(trigger);
        await page.waitForSelector("[data-slot=date-picker-popover] [data-slot=calendar-cell]:focus");
        // Positioned below the trigger, in view (not scrolled to).
        await page.waitForFunction(() => (document.querySelector("[data-slot=date-picker-popover]") as HTMLElement).style.top !== "");
        assert.equal(await page.evaluate(() => scrollY), before, `${round} open scrolled the page`);
        const top = await page.$eval("[data-slot=date-picker-popover]", (el) => el.getBoundingClientRect().top);
        assert.ok(top > 150 && top < 800, `${round} popover in view (${top})`);
        await page.keyboard.press("Escape");
        await page.waitForFunction(() => document.querySelector("[data-slot=date-picker-popover]") === null);
        assert.equal(await page.evaluate(() => scrollY), before, `${round} close scrolled the page`);
      }
      assert.deepEqual(seen.errors, []);
    } finally {
      await page.close();
    }
  });

// The closed list of 200 years lies in the panel with its full height: a wheel turn scrolled the month away into 2400 px of nothing.
test("date picker: in a low window the whole month is seen, and there is nothing to scroll", async () => {
  const page = await s.browser.newPage({ viewport: { width: 390, height: 560 } });
  try {
    await page.goto(s.origin + "/date-picker-scroll");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => scrollBy(0, document.getElementById("dps-body")!.getBoundingClientRect().top - 250));
    await page.click("#dps-body [data-slot=date-picker-trigger]");
    await page.waitForSelector("[data-slot=date-picker-popover] [data-slot=calendar-cell]:focus");
    await page.waitForFunction(() => !document.getAnimations().some((animation) => animation.playState === "running"));
    const panel = await page.$eval("[data-slot=date-picker-popover]", (el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return { top, bottom, hidden: el.scrollHeight - el.clientHeight };
    });
    assert.ok(panel.top >= 11.5 && panel.bottom <= 548.5, `in the window: ${JSON.stringify(panel)}`);
    assert.ok(panel.hidden <= 1, `${panel.hidden} px to scroll`);
    // The list still takes the focus, and does not lose it when a year is picked.
    const list = "[data-slot=date-picker-popover] .calendar-year-picker__year-grid";
    assert.equal(await page.$eval(list, (el) => getComputedStyle(el).visibility), "hidden");
    await page.click("[data-slot=date-picker-popover] .calendar-year-picker__trigger");
    await page.waitForSelector(`${list} [data-year="2026"]:focus`);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await page.waitForSelector(`${list}:not([data-open="true"])`, { state: "attached" });
    await page.waitForTimeout(300);
    assert.ok(await page.$eval("[data-slot=date-picker-popover]", (el) => el.contains(document.activeElement)), "the focus is lost");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("[data-slot=date-picker-popover]") === null);
  } finally {
    await page.close();
  }
});
