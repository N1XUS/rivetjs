// Toggle components — resumed story app (`/toggles`): the upstream checkbox / checkbox-group / radio / switch cases that need a
// real browser: Tab focus + focus-visible on the Content label, Space toggles, arrow keys select radios, hover state (not when
// disabled), clicks on the label toggle the two-way signals; the switch thumb eases into the selected state (same node).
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

const attr = (sel: string, name: string, value: string | null) => [sel, name, value] as const;
const waitAttr = (page: Page, [sel, name, value]: readonly [string, string, string | null]) =>
  page.waitForFunction(([s, n, v]) => document.querySelector(s!)?.getAttribute(n!) === v, [sel, name, value] as const);
const waitText = (page: Page, sel: string, value: string) =>
  page.waitForFunction(([s, v]) => document.querySelector(s!)?.textContent === v, [sel, value] as const);

test("toggles: SSR markup = HeroUI classes + data-slots", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    assert.equal(await page.getAttribute("[data-testid=cb]", "data-slot"), "checkbox");
    assert.equal(await page.getAttribute("#cb-input", "type"), "checkbox");
    assert.equal(await page.getAttribute("[data-testid=cbg]", "role"), "group");
    assert.equal(await page.getAttribute("[data-testid=rg]", "role"), "radiogroup");
    assert.equal(await page.getAttribute("#sw-input", "role"), "switch");
    assert.match((await page.getAttribute("[data-testid=sw]", "class"))!, /\bswitch\b/);
    await page.waitForLoadState("networkidle");
    assert.deepEqual(seen.errors, []);
  }));

test("checkbox (upstream): Space toggles after Tab; focus-visible on the content; label click toggles", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    await page.focus("#before");
    await page.keyboard.press("Tab");
    await page.waitForFunction(() => document.activeElement?.id === "cb-input");
    await waitAttr(page, attr("[data-testid=cb] [data-slot=checkbox-content]", "data-focus-visible", "true"));
    await page.keyboard.press(" ");
    await waitText(page, "#cb-state", "on");
    await waitAttr(page, attr("[data-testid=cb]", "data-selected", "true"));
    await page.click("[data-testid=cb] [data-slot=checkbox-content]");
    await waitText(page, "#cb-state", "off");
    assert.deepEqual(seen.errors, []);
  }));

test("checkbox-group (upstream): mouse + keyboard toggles update the value array", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    await page.click("label:has(#cbg-coding)");
    await waitText(page, "#cbg-state", "coding");
    await page.focus("#cbg-design");
    await page.keyboard.press(" ");
    await waitText(page, "#cbg-state", "coding,design");
    assert.deepEqual(seen.errors, []);
  }));

test("radio (upstream): arrow keys select; click selects", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    await page.focus("#rg-a");
    await page.keyboard.press("ArrowDown");
    await waitText(page, "#rg-state", "b");
    await page.waitForFunction(() => document.activeElement?.id === "rg-b");
    await page.keyboard.press("ArrowUp");
    await waitText(page, "#rg-state", "a");
    await page.click("label:has(#rg-b)");
    await waitText(page, "#rg-state", "b");
    assert.deepEqual(seen.errors, []);
  }));

test("switch (upstream): Space toggles; hover on the content; no hover when disabled", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    await page.focus("#sw-input");
    await page.keyboard.press(" ");
    await waitText(page, "#sw-state", "on");
    await waitAttr(page, attr("[data-testid=sw]", "data-selected", "true"));
    const content = "[data-testid=sw] [data-slot=switch-content]";
    await page.hover(content);
    await waitAttr(page, attr(content, "data-hovered", "true"));
    await page.mouse.move(0, 0);
    await waitAttr(page, attr(content, "data-hovered", null));
    // A disabled label never settles for Playwright's actionability check (`hover`): move the mouse onto its box instead.
    const box = (await page.locator("[data-testid=sw-off] [data-slot=switch-content]").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(100);
    assert.equal(await page.getAttribute("[data-testid=sw-off] [data-slot=switch-content]", "data-hovered"), null);
    assert.equal(await page.getAttribute("#sw-off-input", "disabled"), "");
    assert.deepEqual(seen.errors, []);
  }));

test("switch: thumb and track ease into the selected state in one movement, on the same nodes", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    await page.waitForLoadState("networkidle");
    const thumb = "[data-testid=sw] [data-slot=switch-thumb]";
    const props = await page.locator(thumb).evaluate((el) => getComputedStyle(el).transitionProperty);
    for (const p of ["background-color", "box-shadow"]) assert.match(props, new RegExp(`\\b${p}\\b`), props);
    await page.locator(thumb).evaluate((el) => ((el as HTMLElement & { mark?: number }).mark = 1));
    await page.click("[data-testid=sw] [data-slot=switch-content]");
    await page.waitForFunction(
      (s) =>
        document
          .getAnimations()
          .some(
            (a) => a instanceof CSSTransition && a.transitionProperty === "box-shadow" && (a.effect as KeyframeEffect).target === document.querySelector(s),
          ),
      thumb,
    );
    assert.equal(await page.locator(thumb).evaluate((el) => (el as HTMLElement & { mark?: number }).mark), 1);
    // Halfway, the thumb and the colour of the track are equally far.
    const far = await page.locator(thumb).evaluate((el) => {
      const track = el.parentElement!;
      const run = document
        .getAnimations()
        .find((a) => a instanceof CSSTransition && a.transitionProperty === "--switch-at" && (a.effect as KeyframeEffect).target === track)!;
      run.pause();
      const look = (ms: number) => {
        run.currentTime = ms;
        const place = Number.parseFloat(getComputedStyle(el).translate);
        const [lightness] = getComputedStyle(track)
          .backgroundColor.match(/[\d.]+/g)!
          .map(Number);
        return { place, lightness: lightness! };
      };
      const [first, middle, last] = [look(0), look(40), look(180 - 0.01)];
      return {
        place: (middle.place - first.place) / (last.place - first.place),
        colour: (middle.lightness - first.lightness) / (last.lightness - first.lightness),
      };
    });
    assert.ok(far.place > 0.2 && far.place < 0.9, JSON.stringify(far));
    assert.ok(Math.abs(far.place - far.colour) < 0.12, JSON.stringify(far));
    assert.deepEqual(seen.errors, []);
  }));

test("shorthand (T21): label / description / items forms render the compound markup and toggle on a resumed page", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    // Same parts as the compound form; descriptions are named by the inputs (no IDREF to a missing part).
    for (const slot of ["checkbox-content", "checkbox-control", "checkbox-indicator"])
      assert.equal(await page.locator(`[data-testid=sh-cb] [data-slot=${slot}]`).count(), 1, slot);
    const described = (await page.getAttribute("#sh-cb-input", "aria-describedby"))!;
    assert.equal(await page.locator(`[id="${described}"]`).textContent(), "Once a month, read one");
    assert.equal(await page.locator("[data-testid=sh-cbg] [data-slot=checkbox]").count(), 3);
    assert.equal(await page.locator("[data-testid=sh-rg] [data-slot=radio]").count(), 2);
    for (const [group, label] of [
      ["sh-cbg", "Topics"],
      ["sh-rg", "Tier"],
    ] as const) {
      const by = (await page.getAttribute(`[data-testid=${group}]`, "aria-labelledby"))!;
      assert.equal(await page.locator(`[id="${by}"]`).textContent(), label);
    }
    await page.click("[data-testid=sh-cb] [data-slot=checkbox-content]");
    await waitText(page, "#sh-cb-state", "on");
    await page.click("[data-testid=sh-cbg] [data-slot=checkbox]:nth-of-type(2) [data-slot=checkbox-content]");
    await waitText(page, "#sh-cbg-state", "wasm");
    assert.equal(await page.locator("[data-testid=sh-cbg] input[value=ssr]").isDisabled(), true);
    await page.click("[data-testid=sh-rg] [data-slot=radio]:nth-of-type(2) [data-slot=radio-content]");
    await waitText(page, "#sh-rg-state", "pro");
    await page.keyboard.press("ArrowUp");
    await waitText(page, "#sh-rg-state", "free");
    await page.click("[data-testid=sh-sw] [data-slot=switch-content]");
    await waitText(page, "#sh-sw-state", "on");
    assert.deepEqual(seen.errors, []);
  }));

test("the help text belongs to the control: a click on it toggles, a link in it stays a link", () =>
  onPage(async (page) => {
    const seen = watch(page);
    await page.goto(s.origin + "/toggles");
    const text = (part: string): Promise<void> => page.click(`[data-testid=${part}] [data-slot=description]`, { position: { x: 60, y: 6 }, force: true });
    await text("sh-cb");
    await waitText(page, "#sh-cb-state", "on");
    await text("sh-cb");
    await waitText(page, "#sh-cb-state", "off");
    await text("sh-sw");
    await waitText(page, "#sh-sw-state", "on");
    await text("sh-rg] [data-slot=radio");
    await waitText(page, "#sh-rg-state", "pro");
    await page.click("[data-testid=sh-cb] a");
    await page.waitForFunction(() => location.hash === "#sample");
    assert.equal(await page.textContent("#sh-cb-state"), "off");
    assert.deepEqual(seen.errors, []);
  }));

test("a switch follows the finger both ways, in the css of a build", () =>
  onPage(async (page) => {
    await page.goto(s.origin + "/toggles");
    const place = () =>
      page.evaluate(() => {
        const track = document.querySelector("[data-testid=sw] [data-switch-track]")!;
        const thumb = track.querySelector("[data-switch-thumb]")!.getBoundingClientRect();
        const box = track.getBoundingClientRect();
        return { before: thumb.left - box.left, after: box.right - thumb.right };
      });
    const box = (await page.locator("[data-testid=sw] [data-switch-track]").boundingBox())!;
    const pull = async (from: number, to: number) => {
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + from, y);
      await page.mouse.down();
      await page.waitForTimeout(400);
      await page.mouse.move(box.x + to, y, { steps: 8 });
      await page.waitForTimeout(300);
    };
    const rest = await place();
    await pull(10, 40);
    const right = await place();
    assert.ok(right.after < 3 && right.before > 10, JSON.stringify(right));
    await page.mouse.up();
    await waitText(page, "#sw-state", "on");
    await page.waitForTimeout(600);
    await pull(30, 0);
    const left = await place();
    assert.ok(left.before < 3 && left.after > 10, JSON.stringify(left));
    await page.mouse.up();
    await waitText(page, "#sw-state", "off");
    await page.waitForTimeout(600);
    assert.deepEqual(await place(), rest);
    assert.equal(await page.getAttribute("[data-testid=sw] [data-switch-thumb]", "style"), null);
  }));

// A phone goes on matching `:active` for a while after a tap: the thumb slid at its pressed width and got short in a second movement.
test("a tap with a finger: the thumb gets its length back on the way, not after it", async () => {
  const context = await s.browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  try {
    const page = await context.newPage();
    await page.goto(s.origin + "/toggles");
    const track = page.locator("[data-testid=sw] [data-switch-track]");
    await track.scrollIntoViewIfNeeded();
    const box = (await track.boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const finger = (type: "touchStart" | "touchEnd") =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: box.x + 10, y: box.y + box.height / 2 }] });
    // The first one wakes the page
    await finger("touchStart");
    await finger("touchEnd");
    await waitText(page, "#sw-state", "on");
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const track = document.querySelector("[data-testid=sw] [data-switch-track]")!;
      const thumb = track.querySelector("[data-switch-thumb]")!;
      const seen: number[][] = ((globalThis as { seen?: number[][] }).seen = []);
      const look = (): void => {
        const box = thumb.getBoundingClientRect();
        seen.push([box.left - track.getBoundingClientRect().left, box.width]);
        requestAnimationFrame(look);
      };
      look();
    });
    await finger("touchStart");
    await page.waitForTimeout(400);
    await finger("touchEnd");
    await waitText(page, "#sw-state", "off");
    await page.waitForTimeout(600);
    const seen = await page.evaluate(() => (globalThis as { seen?: number[][] }).seen!);
    const [end, width] = seen.at(-1)!;
    const pressed = Math.max(...seen.map(([, w]) => w!));
    const from = seen.findLast(([, w]) => w === pressed)![0]!;
    // Nearly there: most of the extra length is gone.
    const near = seen.find(([left]) => (from - left!) / (from - end!) > 0.85)!;
    assert.ok(pressed > width! + 2, "the thumb gets longer under the finger");
    assert.ok(near[1]! - width! < (pressed - width!) * 0.5, JSON.stringify({ near, pressed, width, from, end }));
  } finally {
    await context.close();
  }
});
