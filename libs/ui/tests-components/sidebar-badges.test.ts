// What stands at the end of a row, next to its actions (`/sidebar-badges`). User bug 2026-10-09: a count and a `showOnHover` action were
// drawn on top of each other. A count or chip that always has an action beside it stands before it; an action that comes under the
// pointer or with the focus takes the place of the count; the name never runs under either. Left to right and right to left, sizes sm
// and lg, on a phone (no pointer: every action is there), and shut to icons.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { BrowserContextOptions, Page } from "playwright";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

/** Ms to wait for something that is about to happen. */
const WAIT = 8000;

const WINDOW: BrowserContextOptions = { viewport: { width: 1280, height: 1400 } };
const TOUCH: BrowserContextOptions = { viewport: { width: 390, height: 1400 }, hasTouch: true, isMobile: true };

/** Opens the page anew, and checks at the end that nothing threw. */
async function onPage(body: (page: Page) => Promise<void>, options = WINDOW): Promise<void> {
  const context = await s.browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  const seen = watch(page);
  try {
    await page.goto(s.origin + "/sidebar-badges");
    await page.waitForLoadState("networkidle");
    await body(page);
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
}

const ROWS = ["hover", "always", "chip", "chip-always", "sm", "lg"];
const HOVER_ROWS = ["hover", "chip", "sm", "lg"];
const ROW = "[data-slot=sidebar-menu-button]";

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
interface Layout {
  /** Count or chip, when it can be seen. */
  count: Box | null;
  /** Everything the actions cover, when they can be seen. */
  action: Box | null;
  /** The name of the row as far as it is drawn. */
  name: Box;
}

/** Reads where the parts of a row are, once nothing moves in it any more. */
async function layout(page: Page, id: string): Promise<Layout> {
  await page.waitForFunction((id) => document.getElementById(id)!.getAnimations({ subtree: true }).length === 0, id);
  return page.evaluate(
    ([id, row]) => {
      const item = document.getElementById(id!)!;
      const edges = ({ left, right, top, bottom }: DOMRect) => ({ left, right, top, bottom });
      const isSeen = (element: Element) => {
        const { display, visibility, opacity } = getComputedStyle(element);
        return display !== "none" && visibility !== "hidden" && Number(opacity) > 0.05 && element.getBoundingClientRect().width > 0;
      };
      const count = item.querySelector("[data-slot=sidebar-menu-badge], [data-slot=sidebar-menu-chip]")!;
      const boxes = [...item.querySelectorAll("[data-slot=sidebar-menu-action]")].filter(isSeen).map((action) => action.getBoundingClientRect());
      const first = boxes[0];
      const last = boxes.at(-1);
      return {
        count: isSeen(count) ? edges(count.getBoundingClientRect()) : null,
        action:
          first && last ? { left: Math.min(first.left, last.left), right: Math.max(first.right, last.right), top: first.top, bottom: first.bottom } : null,
        name: edges(item.querySelector(`${row} > span`)!.getBoundingClientRect()),
      };
    },
    [id, ROW],
  );
}

const overlaps = (a: Box, b: Box) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

/** Lists everything that is drawn on top of something else in a row. */
function clashes({ count, action, name }: Layout, label: string): string[] {
  const pairs = [
    ["the count is on the action", count, action],
    ["the name runs under the count", name, count],
    ["the name runs under the action", name, action],
  ] as const;
  return pairs.filter(([, a, b]) => a && b && overlaps(a, b)).map(([what]) => `${label}: ${what}`);
}

for (const layoutId of ["bd", "bd-rtl"]) {
  test(`sidebar badges (${layoutId}): at rest a count can be seen, an action for the pointer cannot, and nothing is on top of anything`, () =>
    onPage(async (page) => {
      const found: string[] = [];
      for (const row of ROWS) {
        const id = `${layoutId}-${row}`;
        const now = await layout(page, id);
        assert.ok(now.count, `${id}: count at rest`);
        assert.equal(now.action !== null, !HOVER_ROWS.includes(row), `${id}: action at rest`);
        found.push(...clashes(now, id));
      }
      assert.deepEqual(found, []);
    }));

  test(`sidebar badges (${layoutId}): under the pointer the action is there and clear of everything`, () =>
    onPage(async (page) => {
      const found: string[] = [];
      for (const row of HOVER_ROWS) {
        const id = `${layoutId}-${row}`;
        await page.hover(`#${id} ${ROW}`);
        const now = await layout(page, id);
        assert.ok(now.action, `${id}: action under the pointer`);
        found.push(...clashes(now, id));
      }
      assert.deepEqual(found, []);
    }));

  test(`sidebar badges (${layoutId}): on a phone every action is there, before it the count`, () =>
    onPage(async (page) => {
      await page.tap(`#${layoutId}-trigger`);
      await page.waitForFunction((id) => document.getElementById(id)!.hasAttribute("data-phone-open"), layoutId);
      await page.waitForTimeout(700);
      const found: string[] = [];
      for (const row of ROWS) {
        const id = `${layoutId}-${row}`;
        const now = await layout(page, id);
        assert.ok(now.count && now.action, `${id}: count and action`);
        found.push(...clashes(now, id));
      }
      assert.deepEqual(found, []);
    }, TOUCH));
}

test("sidebar badges: a row with the focus shows its count or its action, not neither", () =>
  onPage(async (page) => {
    // The key says that a keyboard is used, the focus alone does not.
    await page.keyboard.press("Tab");
    await page.focus(`#bd-hover ${ROW}`);
    const now = await layout(page, "bd-hover");
    assert.ok(now.action, "the action is shown to a keyboard as to a pointer");
  }));

test("sidebar badges: shut to icons, neither the actions nor the label can be seen, and a count is a dot in its corner", () =>
  onPage(async (page) => {
    await layout(page, "bd-icon-item");
    const mark = await page.locator("#bd-icon-item [data-slot=sidebar-menu-badge]").evaluate((badge, row) => {
      const [dot, number] = [...badge.children];
      const [d, r] = [dot!, badge.parentElement!.querySelector(row)!].map((part) => part.getBoundingClientRect());
      const isInRow = d!.left >= r!.left && d!.right <= r!.right && d!.top >= r!.top;
      return { width: d!.width, dot: Number(getComputedStyle(dot!).opacity), number: Number(getComputedStyle(number!).opacity), isInRow };
    }, ROW);
    assert.ok(mark.width > 0 && mark.width <= 10, `a dot, ${mark.width} px`);
    assert.deepEqual({ dot: mark.dot, number: mark.number, isInRow: mark.isInRow }, { dot: 1, number: 0, isInRow: true });
    await page.hover(`#bd-icon-item ${ROW}`);
    assert.equal((await layout(page, "bd-icon-item")).action, null, "no action over the icon");
    const seen = (id: string) =>
      page.locator(`#${id}`).evaluate((el) => {
        const parts = [el, ...el.children].map((part) => Number(getComputedStyle(part).opacity));
        return Math.min(...parts) > 0.05;
      });
    assert.deepEqual([await seen("bd-icon-label"), await seen("bd-icon-add")], [false, false]);
    const row = (await page.locator(`#bd-icon-item ${ROW}`).boundingBox())!;
    const icon = (await page.locator(`#bd-icon-item ${ROW} > svg`).boundingBox())!;
    assert.ok(Math.abs(icon.x + icon.width / 2 - row.x - row.width / 2) <= 1, "the icon is in the middle of its row");
  }));
