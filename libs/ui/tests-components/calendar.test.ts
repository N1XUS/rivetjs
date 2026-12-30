// Calendar — resumed story app (`/calendar`): SSR markup (BEM block, heading, selected day, year picker closed), HeroUI CSS applied,
// resumed day selection + `onChange`, nav buttons page the month, keyboard focus-visible on the focused cell (Tab), year picker on a
// resumed page (opens over the day grid, selected year focused, Arrow keys + Enter pick a year, Escape closes).
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

async function onPage(body: (page: Page) => Promise<void>): Promise<void> {
  const page = await s.browser.newPage();
  try {
    await body(page);
  } finally {
    await page.close();
  }
}

const heading = (page: Page, root: string) =>
  page.$eval(`${root} [data-slot=calendar-heading], ${root} [data-slot=calendar-year-picker-trigger-heading]`, (el) => el.textContent);

test("calendar: SSR markup + HeroUI CSS", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/calendar");
    assert.match((await page.getAttribute("#cal", "class")) ?? "", /^calendar/);
    assert.equal(await page.getAttribute("#cal", "data-slot"), "calendar");
    assert.equal(await heading(page, "#cal"), "August 2026");
    assert.equal(await page.getAttribute("#cal-trigger", "aria-expanded"), "false");
    assert.equal(await page.$eval("#cal td[aria-selected=true]", (el) => el.textContent?.trim()), "15");
    assert.equal(await heading(page, "#cal-plain"), "August 2026");
    // Vendored CSS: grid cells are sized, the selected cell has a background.
    assert.notEqual(
      await page.$eval(
        "#cal [data-selected] [data-slot=calendar-cell], #cal [data-slot=calendar-cell][data-selected]",
        (el) => getComputedStyle(el).backgroundColor,
      ),
      "rgba(0, 0, 0, 0)",
    );
    await page.waitForLoadState("networkidle");
    assert.deepEqual(seen.errors, []);
  }));

test("calendar: the very first press on a resumed page moves the month, the mark of the chosen day, or the range", () =>
  onPage(async (page) => {
    const seen = watch(page);
    const motion: string[] = [];
    page.on("response", async (response) => {
      if (response.url().endsWith(".js") && (await response.text().catch(() => "")).includes("data-mark-away")) motion.push(response.url());
    });
    for (const [press, moving] of [
      ["#rc [data-date='2026-08-20']", "#rc tbody > [inert]"],
      ["#cal-next", "#cal-plain tbody ~ tbody[inert]"],
      ["#cal-next", "#cal-plain [data-slot=calendar-heading] [data-text-stage]"],
      ["#cal [data-date='2026-08-20']", "#cal tbody > [inert]"],
    ] as const) {
      motion.length = 0;
      await page.goto(s.origin + "/calendar");
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      // Nobody touched it: nothing of the motion is loaded. A mouse is over it before it presses.
      assert.deepEqual(motion, []);
      await page.hover(press);
      const late = Date.now() + 5000;
      while (!motion.length && Date.now() < late) await page.waitForTimeout(50);
      assert.ok(motion.length > 0, press);
      // Loaded is not yet run.
      await page.waitForTimeout(200);
      const isSeen = page.evaluate(
        (selector) =>
          new Promise<boolean>((done) => {
            const end = performance.now() + 3000;
            const look = (): void => {
              if (document.querySelector(selector)) done(true);
              else if (performance.now() > end) done(false);
              else requestAnimationFrame(look);
            };
            look();
          }),
        moving,
      );
      await page.click(press);
      assert.equal(await isSeen, true, press);
      // Nothing of it stays.
      await page.waitForFunction((selector) => !document.querySelector(selector) && !document.querySelector("[data-mark-away]"), moving);
    }
    assert.equal(await page.$eval("#cal td[aria-selected=true]", (el) => el.textContent?.trim()), "20");
    assert.deepEqual(seen.errors, []);
  }));

/** Every frame of the next `ms`: how large the days are and how much of them and of the other view is seen. */
const watchViews = (page: Page, root: string, layer: string, ms: number) =>
  page.evaluate(
    ([root, layer, ms]) =>
      new Promise<{ size: number; days: number; far: number; band: number }[]>((done) => {
        const seen: { size: number; days: number; far: number; band: number }[] = [];
        const grid = document.querySelector<HTMLElement>(`${root} [role=grid]`)!;
        const far = document.querySelector<HTMLElement>(`${root} [data-calendar-layer=${layer}]`)!;
        const shown = (element: HTMLElement): number => {
          const { opacity, visibility } = getComputedStyle(element);
          return visibility === "hidden" ? 0 : Number(opacity);
        };
        const start = performance.now();
        const look = (): void => {
          const size = grid.getBoundingClientRect().width / grid.offsetWidth;
          const chosen = grid.querySelector<HTMLElement>("[data-selected=true]")!;
          seen.push({ size, days: shown(grid), far: shown(far), band: chosen.getBoundingClientRect().width / chosen.offsetWidth });
          if (performance.now() - start < Number(ms)) requestAnimationFrame(look);
          else done(seen);
        };
        requestAnimationFrame(look);
      }),
    [root, layer, ms] as const,
  );

for (const [name, root, trigger, layer] of [
  ["calendar: days and years", "#cal", "#cal-trigger", "list"],
  ["range-calendar: days and years", "#rc-far", "#rc-far-trigger", "list"],
  ["calendar: days and months", "#cal-views", "#cal-views-title", "months"],
] as const)
  test(`${name} go into each other, from the first touch on`, async () => {
    const context = await s.browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const seen = watch(page);
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    const isOpen = (is: boolean): Promise<unknown> =>
      page.waitForFunction(([root, layer, is]) => document.querySelector(`${root} [data-calendar-layer=${layer}]`)!.hasAttribute("data-open") === is, [
        root,
        layer,
        is,
      ] as const);
    if (layer === "months") {
      // A calendar of one week opens to its month first.
      await page.tap("#cal-views-more");
      await page.waitForTimeout(900);
    }
    const out = watchViews(page, root, layer, 1500);
    await page.tap(trigger);
    await isOpen(true);
    const there = await out;
    // Days get small while they can still be seen, with what is chosen in them.
    assert.ok(
      there.some(({ size, days }) => size < 0.85 && days > 0.1),
      JSON.stringify(there),
    );
    for (const { size, band } of there) assert.ok(Math.abs(size - band) < 0.05, JSON.stringify({ size, band }));
    // Never nothing at all, and the other view alone at the end.
    for (const { days, far } of there) assert.ok(days + far > 0.3, JSON.stringify(there));
    assert.deepEqual([there.at(-1)!.days, there.at(-1)!.far], [0, 1]);

    const home = watchViews(page, root, layer, 1500);
    await page.keyboard.press("Escape");
    await isOpen(false);
    const back = await home;
    // The other view does not vanish with the first frame: the days come out of it.
    assert.ok(
      back.some(({ size, days, far }) => size < 0.85 && days > 0.05 && far > 0.05),
      JSON.stringify(back),
    );
    for (const { days, far } of back) assert.ok(days + far > 0.3, JSON.stringify(back));
    assert.deepEqual([back.at(-1)!.days, back.at(-1)!.far, back.at(-1)!.size], [1, 0, 1]);
    assert.equal(await page.$eval(`${root} [role=grid]`, (grid) => grid.getAttribute("style") ?? ""), "");
    assert.deepEqual(seen.errors, []);
    await context.close();
  });

test("range-calendar: two days beside each other are one pill", () =>
  onPage(async (page) => {
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    const cell = (day: number): string => `#rc-far [data-date='2026-08-${day}']`;
    const ground = (day: number): Promise<string> => page.$eval(cell(day), (el) => getComputedStyle(el).backgroundColor);
    const accent = await page.$eval(`${cell(12)} [data-slot=range-calendar-cell-button]`, (el) => getComputedStyle(el).backgroundColor);
    assert.deepEqual([await ground(12), await ground(13)], [accent, accent]);
    await page.click(cell(18));
    await page.click(cell(20));
    await page.waitForFunction(() => !document.querySelector("#rc-far [data-mark-away]"));
    assert.notEqual(await ground(18), accent);
  }));

test("calendar: a month change stays cheap in style and layout", () =>
  onPage(async (page) => {
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");
    const counts = async (): Promise<[layouts: number, recalcs: number]> => {
      const { metrics } = await cdp.send("Performance.getMetrics");
      const of = (name: string): number => metrics.find((metric) => metric.name === name)!.value;
      return [of("LayoutCount"), of("RecalcStyleCount")];
    };
    const press = async (): Promise<{ layouts: number; recalcs: number; weeks: string }> => {
      const weeks = (): Promise<number> => page.$$eval("#cal-plain tbody:not([inert]) tr", (rows) => rows.length);
      const was = await weeks();
      const before = await counts();
      await page.evaluate(() => document.querySelector<HTMLElement>("#cal-next")!.click());
      await page.waitForTimeout(900);
      const after = await counts();
      return { layouts: after[0] - before[0], recalcs: after[1] - before[1], weeks: `${was}-${await weeks()}` };
    };
    // The first press wakes the page, and each new number of weeks is looked at once.
    for (let i = 0; i < 6; i++) await press();
    const seen = [];
    for (let i = 0; i < 8; i++) seen.push(await press());
    // Both kinds: a month as tall as the last one, and one with another number of weeks.
    assert.ok(seen.some(({ weeks }) => weeks[0] === weeks[2]) && seen.some(({ weeks }) => weeks[0] !== weeks[2]), JSON.stringify(seen));
    // A layout per frame would be 25 and more. The title takes most of what is left.
    for (const { layouts } of seen) assert.ok(layouts <= 16, JSON.stringify(seen));
    // Styles follow the frames drawn, so one press may have a few more: the usual press counts.
    const recalcs = seen.map((press) => press.recalcs).sort((a, b) => a - b);
    assert.ok(recalcs[4]! <= 34 && recalcs.at(-1)! <= 40, JSON.stringify(seen));
  }));

test("calendar: works without its motion when that code does not arrive", () =>
  onPage(async (page) => {
    const seen = watch(page);
    let dropped = 0;
    await page.route("**/*.js", async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (!body.includes("data-mark-away")) return route.fulfill({ response, body });
      dropped++;
      return route.abort();
    });
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    await page.click("#cal-next");
    await page.waitForFunction(() => document.querySelector("#cal-plain [data-slot=calendar-heading]")?.textContent === "September 2026");
    await page.click("#cal [data-date='2026-08-20']");
    await page.waitForFunction(() => document.querySelector("#cal-value")?.textContent === "2026-08-20");
    assert.ok(dropped > 0);
    assert.deepEqual(seen.errors, []);
  }));

// What comes waits a moment for the code of the motion. It is transparent then, never hidden: the browser puts no focus on hidden things.
test("calendar: the focus goes along into years and months while the code of the motion is missing", () =>
  onPage(async (page) => {
    let dropped = 0;
    await page.route("**/*.js", async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (!body.includes("data-calendar-tile][tabindex")) return route.fulfill({ response, body });
      dropped++;
      return route.abort();
    });
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    await page.click("#cal-views-more");
    for (const [root, trigger, layer] of [
      ["#cal", "#cal-trigger", "list"],
      ["#cal-views", "#cal-views-title", "months"],
    ] as const) {
      await page.click(trigger);
      await page.waitForFunction(
        ([root, layer]) => document.querySelector(`${root} [data-calendar-layer=${layer}]`)!.contains(document.activeElement),
        [root, layer] as const,
        { timeout: 3000 },
      );
    }
    assert.ok(dropped > 0);
  }));

test("calendar: resumed day selection + onChange, nav buttons page the month", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    await page.click("#cal [data-slot=calendar-cell]:text-is('20')");
    await page.waitForFunction(() => document.querySelector("#cal-value")?.textContent === "2026-08-20");
    assert.equal(await page.$eval("#cal td[aria-selected=true]", (el) => el.textContent?.trim()), "20");
    await page.click("#cal-next");
    await page.waitForFunction(() => document.querySelector("#cal-plain [data-slot=calendar-heading]")?.textContent === "September 2026");
    await page.click("#cal-prev");
    await page.click("#cal-prev");
    await page.waitForFunction(() => document.querySelector("#cal-plain [data-slot=calendar-heading]")?.textContent === "July 2026");
    assert.deepEqual(seen.errors, []);
  }));

test("calendar: keyboard focus on the focused cell shows data-focus-visible", () =>
  onPage(async (page) => {
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    await page.focus("#cal-next");
    await page.keyboard.press("Tab");
    await page.waitForFunction(() => document.activeElement?.closest("#cal-plain [data-slot=calendar-grid]") != null);
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "1");
    await page.waitForFunction(() => document.activeElement?.hasAttribute("data-focus-visible"));
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "2");
  }));

test("calendar: year picker on a resumed page (open, focus selected year, arrows + Enter, Escape)", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/calendar");
    await page.waitForLoadState("networkidle");
    await page.click("#cal-trigger");
    await page.waitForFunction(() => document.querySelector("#cal-trigger")?.getAttribute("aria-expanded") === "true");
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-year") === "2026");
    assert.equal(await page.getAttribute("#cal-years [data-year='2026']", "aria-selected"), "true");
    // Grid covers the day grid (positioned by the client effect).
    // The days are inside their year on the way there.
    await page.waitForFunction(() => !document.querySelector("#cal [data-moving]"));
    const grid = await page.$eval("#cal [data-slot=calendar-grid]", (el) => el.getBoundingClientRect().top);
    const years = await page.$eval("#cal-years", (el) => el.getBoundingClientRect().top);
    assert.ok(Math.abs(grid - years) < 2, `years top ${years} vs grid top ${grid}`);
    await page.keyboard.press("ArrowDown");
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-year") === "2029");
    // Years fade out at both edges; the focused one, and the last one at the very end, stand clear of the fade.
    const rooms = await page.$eval("#cal-years", async (list) => {
      const frame = (): Promise<unknown> => new Promise(requestAnimationFrame);
      const room = (year: Element): number => {
        const [outer, inner] = [list.getBoundingClientRect(), year.getBoundingClientRect()];
        return Math.min(inner.top - outer.top, outer.bottom - inner.bottom);
      };
      const fade = parseFloat(getComputedStyle(list).paddingTop);
      const focused = room(document.activeElement!);
      const before = list.scrollTop;
      list.scrollTop = list.scrollHeight;
      await frame();
      const last = room([...list.querySelectorAll("[data-year]")].at(-1)!);
      list.scrollTop = before;
      return { fade, focused, last, mask: getComputedStyle(list).maskImage };
    });
    assert.ok(rooms.fade > 8 && rooms.focused >= rooms.fade - 1 && rooms.last >= rooms.fade - 1, JSON.stringify(rooms));
    assert.match(rooms.mask, /linear-gradient/);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("#cal-trigger")?.getAttribute("aria-expanded") === "false");
    // The focus is not left on a year that nobody sees any more.
    await page.waitForFunction(() => document.activeElement?.id === "cal-trigger");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#cal-years")!).visibility === "hidden");
    // React Aria useCalendarYearPicker: items run from the clamped max (default 2099-12-31) backwards, so every item is Dec 31 and the
    // focused date moves to December (same in HeroUI).
    // The title turns to its new words.
    await page.waitForFunction(() => document.querySelector("#cal [data-slot=calendar-year-picker-trigger-heading]")?.textContent === "December 2029");
    await page.click("#cal-trigger");
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-year") === "2029");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("#cal-trigger")?.getAttribute("aria-expanded") === "false");
    // The focus is not left on a year that nobody sees any more.
    await page.waitForFunction(() => document.activeElement?.id === "cal-trigger");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#cal-years")!).visibility === "hidden");
    assert.deepEqual(seen.errors, []);
  }));

const rcCell = (day: number) => `#rc [data-slot=range-calendar-cell]:has([data-slot=range-calendar-cell-button]:text-is('${day}'))`;

test("range-calendar: SSR range attributes + CSS; resumed range selection, cell button data-*, paging", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/calendar");
    assert.equal(await page.getAttribute("#rc", "class"), "range-calendar");
    assert.equal(await page.getAttribute(rcCell(3), "data-selection-start"), "true");
    assert.equal(await page.getAttribute(rcCell(7), "data-selection-end"), "true");
    assert.equal(await page.getAttribute(`${rcCell(3)} [data-slot=range-calendar-cell-button]`, "data-selected"), "true");
    // Vendored CSS: the in-range cell gets the range background, the start button the accent fill.
    const bg = (sel: string) => page.$eval(sel, (el) => getComputedStyle(el).backgroundColor);
    assert.notEqual(await bg(`${rcCell(3)} [data-slot=range-calendar-cell-button]`), "rgba(0, 0, 0, 0)");
    await page.waitForLoadState("networkidle");
    await page.click(rcCell(10));
    await page.hover(rcCell(14));
    await page.waitForFunction(() => document.querySelector("#rc [data-hovered=true][data-slot=range-calendar-cell-button]") != null);
    await page.click(rcCell(14));
    await page.waitForFunction(() => document.querySelector("#rc-value")?.textContent === "2026-08-10/2026-08-14");
    // The band and its ends are on their way.
    await page.waitForFunction(() => !document.querySelector("#rc [data-mark-away]"));
    assert.equal(await page.getAttribute(rcCell(10), "data-selection-start"), "true");
    assert.equal(await page.getAttribute(`${rcCell(14)} [data-slot=range-calendar-cell-button]`, "data-selected"), "true");
    await page.click("#rc-next");
    await page.waitForFunction(() => document.querySelector("#rc [data-slot=range-calendar-heading]")?.textContent === "September 2026");
    assert.deepEqual(seen.errors, []);
  }));
