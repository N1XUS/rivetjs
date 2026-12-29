// Rating / TrendChip / Kpi / charts on a resumed page (`/data-display-pro`; Rivet additions, feature sets inspired by HeroUI
// Pro's public docs): nothing boots and no component script loads at rest (charts are markup + CSS); chart tooltips
// show on hover and keyboard focus with CSS only; interactive Rating: click selects (two-way signal), hover previews,
// arrow keys move the native radio, stars hop one after the other, a slide tells once; read-only rating fill; figures that change:
// digits, then the chip; 375 px no horizontal scroll.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { nonRuntimeScripts, stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

test("data display: no boot, CSS applied, chart tooltip on hover + focus without JS", async () => {
  const page = await s.browser.newPage({ viewport: { width: 1000, height: 900 } });
  const seen = watch(page);
  await page.goto(s.origin + "/data-display-pro");
  await page.waitForLoadState("networkidle");
  assert.equal(await page.evaluate(() => document.querySelector("[data-boot]") === null), true);
  const scripts = nonRuntimeScripts(seen).filter((u) => /chart|kpi|trend|Sparkline|AreaChart|BarChart|Donut/i.test(u));
  assert.deepEqual(scripts, []);
  // plot height from --chart-height
  assert.equal(await page.evaluate(() => document.querySelector("#area .chart__plot")!.getBoundingClientRect().height), 240);
  const tip = "#area [data-slot=chart-slot]:nth-child(4) .chart__tooltip";
  assert.equal(await page.evaluate((sel) => getComputedStyle(document.querySelector(sel)!).display, tip), "none");
  await page.hover("#area [data-slot=chart-slot]:nth-child(4)");
  await page.waitForFunction((sel) => getComputedStyle(document.querySelector(sel)!).opacity === "1", tip);
  assert.match((await page.textContent(tip))!, /Apr.*Visits.*5,200.*Signups.*690/);
  await page.mouse.move(5, 5);
  // keyboard: focus the first bar group
  const slot = "#bar [data-slot=chart-slot]:nth-child(2)";
  await page.$eval(slot, (el) => ((el as unknown as Record<string, boolean>).__server = true));
  await page.focus(slot);
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#bar [data-slot=chart-slot]:nth-child(2) .chart__tooltip")!).display === "flex");
  // The first focus adopts the page: the chart keeps its server nodes, its tooltips and the focus. Was: the chart's
  // positional-argument helpers (`Frame(…)` / `Tooltip(…)`, capitalised) compiled as boundaries, rendered nothing for the
  // tooltip in the browser, so the frame re-rendered: tooltips gone, focus on <body>.
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  assert.deepEqual(
    await page.evaluate((sel) => {
      const el = document.querySelector(sel)!;
      return {
        server: (el as unknown as Record<string, boolean>).__server === true,
        focused: document.activeElement === el,
        tooltip: getComputedStyle(el.querySelector(".chart__tooltip")!).display,
      };
    }, slot),
    { server: true, focused: true, tooltip: "flex" },
  );
  // bars: stacked heights sum below the plot height
  const h = await page.evaluate(() =>
    [...document.querySelectorAll("#bar [data-slot=chart-slot]:nth-child(5) .chart__bar")].map((b) => b.getBoundingClientRect().height),
  );
  assert.ok(h.length === 2 && h[0]! > h[1]! && h[0]! + h[1]! <= 240, String(h));
  assert.equal(await page.evaluate(() => document.querySelectorAll("#donut .chart__donut-segment").length), 3);
  assert.deepEqual(seen.errors, []);
  await page.close();
});

test("rating: click, hover preview, arrow keys; read-only fill", async () => {
  const page = await s.browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.goto(s.origin + "/data-display-pro");
  await page.waitForLoadState("networkidle");
  const filled = () =>
    page.evaluate(() => [...document.querySelectorAll("#rt .rating__item")].map((el) => getComputedStyle(el).getPropertyValue("--rating-fill").trim()));
  assert.deepEqual(await filled(), ["100%", "100%", "100%", "0%", "0%"]);
  // The preview is pale: what is chosen stays, stars up to the pointer change their empty colour.
  const empty = () =>
    page.evaluate(() => [...document.querySelectorAll("#rt .rating__item")].map((el) => getComputedStyle(el).getPropertyValue("--rating-empty").trim()));
  const rest = (await empty())[0];
  await page.hover("#rt .rating__item:nth-child(4)");
  assert.deepEqual(await filled(), ["100%", "100%", "100%", "0%", "0%"]);
  const pale = await empty();
  assert.notEqual(pale[3], rest);
  assert.equal(pale[4], rest);
  await page.click("#rt .rating__item:nth-child(4)");
  await page.waitForFunction(() => document.getElementById("rt-value")!.textContent === "4");
  await page.mouse.move(5, 500);
  assert.deepEqual(await filled(), ["100%", "100%", "100%", "100%", "0%"]);
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => document.getElementById("rt-value")!.textContent === "3");
  assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).value), "3");
  const ro = await page.evaluate(() =>
    [...document.querySelectorAll("#rt-ro .rating__item")].map((el) => (el as HTMLElement).style.getPropertyValue("--rating-fill")),
  );
  assert.deepEqual(ro, ["100%", "100%", "100%", "100%", "30%"]);
  await page.close();
});

/** Milliseconds until each star moves, and how high it goes: read off the animations while they are paused. */
const hopsOf = (selector: string) => {
  return [...document.querySelectorAll(selector)].map((item) => {
    const hop = item.getAnimations().find((animation) => !(animation instanceof CSSTransition));
    if (!hop) return null;
    const frames = (hop.effect as KeyframeEffect).getKeyframes();
    const first = frames.findIndex((frame) => /translateY\(-/.test(String(frame.transform)));
    return Math.round(frames[first - 1]!.computedOffset * Number(hop.effect!.getComputedTiming().duration));
  });
};

test("rating: new stars hop one after the other, on the very first press as well; taking stars away does not hop", async () => {
  const page = await s.browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.goto(s.origin + "/data-display-pro");
  await page.waitForLoadState("networkidle");
  await page.click("#rt .rating__item:nth-child(5)");
  await page.waitForFunction(() => document.querySelector("#rt .rating__item:nth-child(5)")!.getAnimations().length > 0);
  assert.deepEqual(await page.evaluate(hopsOf, "#rt .rating__item"), [null, null, null, 0, 45]);
  await page.waitForTimeout(700);
  await page.click("#rt .rating__item:nth-child(1)");
  await page.waitForFunction(() => document.getElementById("rt-value")!.textContent === "1");
  assert.deepEqual(await page.evaluate(hopsOf, "#rt .rating__item"), [null, null, null, null, null]);
  // The last one empties first.
  await page.waitForTimeout(700);
  assert.deepEqual(
    await page.evaluate(() => [...document.querySelectorAll("#rt .rating__window")].map((el) => (el as HTMLElement).style.cssText)),
    Array(5).fill(""),
  );
  await page.close();
});

test("rating: a finger slides over the stars, the page is told once", async () => {
  const context = await s.browser.newContext({ viewport: { width: 400, height: 900 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(s.origin + "/data-display-pro");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const said: string[] = ((window as unknown as { said: string[] }).said = []);
    new MutationObserver(() => said.push(document.getElementById("rt-value")!.textContent!)).observe(document.getElementById("rt-value")!, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  });
  const boxes = await page.evaluate(() => [...document.querySelectorAll("#rt .rating__item")].map((el) => el.getBoundingClientRect().toJSON() as DOMRect));
  assert.ok(
    boxes.every((box) => box.height >= 44 && box.width >= 44),
    JSON.stringify(boxes),
  );
  const middle = (i: number) => ({ x: boxes[i]!.x + 22, y: boxes[i]!.y + 22 });
  const client = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number }[]) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await touch("touchStart", [middle(0)]);
  for (let x = middle(0).x; x <= middle(4).x; x += 12) await touch("touchMove", [{ x, y: middle(0).y }]);
  const chosen = () => page.evaluate(() => (document.querySelector("#rt input:checked") as HTMLInputElement).value);
  await page.waitForFunction(() => (document.querySelector("#rt input:checked") as HTMLInputElement).value === "5");
  for (let x = middle(4).x; x >= middle(1).x; x -= 12) await touch("touchMove", [{ x, y: middle(0).y }]);
  await touch("touchEnd", []);
  await page.waitForFunction(() => document.getElementById("rt-value")!.textContent === "2");
  assert.equal(await chosen(), "2");
  await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(() => (window as unknown as { said: string[] }).said), ["2"]);
  // Up and down is the page's: nothing is chosen.
  await touch("touchStart", [middle(3)]);
  for (let y = middle(3).y; y >= middle(3).y - 60; y -= 12) await touch("touchMove", [{ x: middle(3).x + 2, y }]);
  await touch("touchEnd", []);
  await page.waitForTimeout(200);
  assert.equal(await chosen(), "2");
  await context.close();
});

test("figures that change: digits roll, the chip follows, the arrow turns over, plain text in the end", async () => {
  const page = await s.browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.goto(s.origin + "/data-display-pro");
  await page.waitForLoadState("networkidle");
  assert.equal(await page.evaluate(() => document.querySelectorAll("#live [data-text-stage]").length), 0);
  await page.click("#turn");
  await page.waitForFunction(() => document.querySelectorAll("#live [data-text-stage]").length === 3);
  const scale = (id: string) => page.evaluate((sel) => getComputedStyle(document.querySelector(sel + " svg")!).scale, id);
  // The page itself holds the new text from the first moment.
  assert.match((await page.evaluate(() => [...document.querySelector("#live-value")!.childNodes].find((node) => node.nodeType === 3)!.textContent))!, /^980$/);
  await page.waitForFunction(() => document.querySelectorAll("#live [data-text-stage]").length === 0);
  assert.equal(await scale("#live-chip"), "1 -1");
  assert.equal(await page.textContent("#live-chip"), "3.1%");
  assert.equal(await page.textContent("#live-trend"), "4.2%");
  assert.equal(await page.getAttribute("#live-value", "style"), null);
  // `isPending`
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("#live-value")!).opacity), "0.5");
  await page.close();

  const still = await s.browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion: "reduce" });
  await still.goto(s.origin + "/data-display-pro");
  await still.waitForLoadState("networkidle");
  await still.click("#turn");
  await still.waitForFunction(() => document.querySelector("#live-value")!.textContent === "980");
  assert.equal(await still.evaluate(() => document.querySelectorAll("#live [data-text-stage]").length), 0);
  await still.close();
});

test("data display: 375 px no horizontal scroll", async () => {
  const page = await s.browser.newPage({ viewport: { width: 375, height: 800 } });
  await page.goto(s.origin + "/data-display-pro");
  await page.waitForLoadState("networkidle");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.close();
});
