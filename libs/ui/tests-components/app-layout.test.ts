// AppLayout and Aside on resumed pages (`/app-layout` scrolls as a document, `/app-layout-sheet` is a frame of 480 px): places and widths
// in a window, nothing booted before input, both panels by their button and by keys, cookies, the edge of the aside, aside over the page
// of a phone (page out of reach) and of a tablet (a card under the bar, page in use), history inside a frame.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { nonRuntimeScripts, stories, watch, type Stories, type Watch } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

/** Ms to wait for something that is about to happen. */
const WAIT = 8000;

const TABLET = 900;
const PHONE = 390;

interface Visit {
  path?: string;
  width?: number;
}

/** Opens a page of its own, and checks at the end that nothing threw. */
async function onPage(body: (page: Page, seen: Watch) => Promise<void>, { path = "/app-layout", width = 1280 }: Visit = {}): Promise<void> {
  const context = await s.browser.newContext({ viewport: { width, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  const seen = watch(page);
  try {
    await page.goto(s.origin + path);
    await page.waitForLoadState("networkidle");
    await body(page, seen);
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
}

const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;
const has = (page: Page, name: string, root = "#al") => page.locator(root).evaluate((el, name) => el.hasAttribute(name), name);
const waitHas = (page: Page, name: string, isThere: boolean, root = "#al") =>
  page.waitForFunction(([root, name, isThere]) => document.querySelector(root)!.hasAttribute(name) === isThere, [root, name, isThere] as const);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const cookies = (page: Page) => page.evaluate(() => document.cookie);
const isInert = (page: Page, sel: string) => page.locator(sel).evaluate((el) => el.closest("[inert]") !== null);

/** Waits until an element has stood in one place for ten frames. */
const still = (page: Page, sel: string) =>
  page.locator(sel).evaluate(
    (el) =>
      new Promise<void>((done) => {
        let last = "";
        let frames = 0;
        const look = () => {
          const { x, y, width, height } = el.getBoundingClientRect();
          const now = [x, y, width, height].map(Math.round).join();
          frames = now === last ? frames + 1 : 0;
          last = now;
          if (frames >= 10) done();
          else requestAnimationFrame(look);
        };
        look();
      }),
  );
/** Moves the pointer over the page and waits until the moving side has come. */
async function ready(page: Page, sel = "#al-main"): Promise<void> {
  await page.hover(sel);
  await page.waitForTimeout(500);
}
const near = (actual: number, wanted: number, what: string, by = 1) => assert.ok(Math.abs(actual - wanted) <= by, `${what}: ${actual}, not ${wanted}`);

test("app-layout: menu, page and aside stand side by side under a bar that stays; nothing boots before input", () =>
  onPage(async (page, seen) => {
    assert.equal(await page.locator("[data-boot]").count(), 0);
    assert.deepEqual(nonRuntimeScripts(seen), [], "no component JS before input");
    const [bar, menu, main, aside] = [await box(page, "#al-bar"), await box(page, "#al-menu"), await box(page, "#al-main"), await box(page, "#al-aside")];
    near(bar.height, 56, "height of the bar");
    near(menu.width, 240, "width of the menu");
    near(aside.width, 272, "width of the aside");
    near(menu.x, 0, "the menu starts at the edge of the window");
    near(aside.x + aside.width, 1280, "the aside ends at the edge of the window");
    assert.ok(main.x >= menu.width - 1 && main.x + main.width <= aside.x + 1, "the page is between them");
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 600);
    await page.waitForFunction(() => scrollY >= 500);
    near((await box(page, "#al-bar")).y, 0, "the bar stays on top");
    assert.ok(await page.locator("#al-home").isVisible(), "the menu stays in sight");
  }));

test("app-layout: the button of the aside shuts and opens it, tells the app and remembers it; its keys do the same", () =>
  onPage(async (page) => {
    const before = await box(page, "#al-main");
    await page.click("#al-aside-trigger");
    await page.waitForFunction(() => document.querySelector("#al-log")!.textContent === "c");
    assert.equal(await has(page, "data-aside"), false);
    assert.equal(await page.getAttribute("#al-aside-trigger", "aria-expanded"), "false");
    assert.match(await cookies(page), /aside_state=false/);
    await still(page, "#al-main");
    near((await box(page, "#al-main")).width, before.width + 272, "the page takes its room");
    await page.locator("#al-fact").waitFor({ state: "hidden" });
    await page.click("#al-page-button");
    await page.keyboard.press("ControlOrMeta+Shift+KeyE");
    await page.waitForFunction(() => document.querySelector("#al-log")!.textContent === "co");
    await still(page, "#al-aside");
    assert.ok(await page.locator("#al-fact").isVisible());
    assert.match(await cookies(page), /aside_state=true/);
  }));

test("app-layout: Mod+B shuts the menu to its icons, also as the first key on the page", () =>
  onPage(async (page) => {
    await page.focus("#al-page-button");
    await page.keyboard.press("ControlOrMeta+KeyB");
    await waitHas(page, "data-open", false);
    await still(page, "#al-main");
    near((await box(page, "#al-main")).x, 56, "icons keep their room");
    assert.ok(await page.locator("#al-home svg").isVisible());
    assert.match(await cookies(page), /sidebar_state=false/);
  }));

test("app-layout: a menu on its way to icons keeps its line at the page and its words whole until they are clear", () =>
  onPage(async (page) => {
    await ready(page);
    const seen = await page.evaluate(async () => {
      const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
      const words = find("#al-home > span").getBoundingClientRect().width;
      find("[data-shell-trigger=menu]").click();
      while (!find("#al-main").getAnimations().length) await new Promise(requestAnimationFrame);
      for (const way of document.getAnimations()) if (way.timeline === document.timeline) way.pause();
      const line = find("#al-menu .sidebar__line").getBoundingClientRect();
      return {
        line: Math.abs(line.right - find("#al-main").getBoundingClientRect().left),
        lost: words - find("#al-home > span").getBoundingClientRect().width,
        clip: getComputedStyle(find("#al-home")).overflowX,
      };
    });
    near(seen.line, 0, "the line goes with the page");
    near(seen.lost, 0, "no word is cut");
    assert.equal(seen.clip, "visible");
  }));

test("app-layout: keys on the edge of the aside pull it the other way than those of the menu, and it keeps its width", () =>
  onPage(async (page) => {
    await ready(page);
    await page.locator('[data-shell-edge="aside"]').focus();
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(() => document.querySelector('[data-shell-edge="aside"]')!.getAttribute("aria-valuenow") === "288");
    await still(page, "#al-aside");
    near((await box(page, "#al-aside")).width, 288, "a step to the left makes it wider");
    await page.keyboard.press("End");
    await still(page, "#al-aside");
    near((await box(page, "#al-aside")).width, 340, "End is its widest");
    assert.match(await cookies(page), /aside_width=340/);
    near((await box(page, "#al-menu")).width, 240, "the menu keeps its own");
  }));

test("aside on a tablet: shut on arrival, then a card under the bar while the page stays in use; Escape shuts it", () =>
  onPage(
    async (page) => {
      assert.equal(await page.locator("#al-fact").isVisible(), false);
      assert.ok(await page.locator("#al-home").isVisible(), "the menu has room beside the page");
      // The stories have a line of links above the layout; a real page starts with its bar.
      await page.evaluate(() => scrollTo(0, 24));
      const before = await box(page, "#al-main");
      await page.click("#al-aside-trigger");
      await waitHas(page, "data-phone-aside", true);
      await still(page, "#al-aside");
      const [aside, bar] = [await box(page, "#al-aside"), await box(page, "#al-bar")];
      assert.ok(aside.y >= bar.y + bar.height - 1, `under the bar: ${JSON.stringify({ aside, bar })}`);
      assert.ok(aside.x + aside.width <= TABLET && aside.x > TABLET / 2, `at its side of the page: ${aside.x}`);
      near((await box(page, "#al-main")).width, before.width, "the page keeps its room");
      assert.equal(await isInert(page, "#al-main"), false);
      await page.click("#al-page-button");
      assert.equal(await focused(page), "al-page-button");
      assert.equal(await has(page, "data-phone-aside"), true, "a press in the page leaves it open");
      await page.focus("#al-fact");
      await page.keyboard.press("Escape");
      await waitHas(page, "data-phone-aside", false);
      assert.equal(await focused(page), "al-aside-trigger");
      assert.equal(await page.textContent("#al-log"), "", "the aside of a window is as it was");
      assert.doesNotMatch(await cookies(page), /aside_state/);
    },
    { width: TABLET },
  ));

test("aside on a phone: lies over the page, which cannot be reached or scrolled; Escape gives the focus back", () =>
  onPage(
    async (page) => {
      assert.equal(await page.locator("#al-fact").isVisible(), false);
      await page.click("#al-aside-trigger");
      await waitHas(page, "data-phone-aside", true);
      await still(page, "#al-aside");
      assert.ok(await page.locator("#al-fact").isVisible());
      await page.waitForFunction(() => document.querySelector("#al-main")!.closest("[inert]") !== null);
      await page.mouse.move(PHONE / 2, 500);
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => scrollY), 0);
      await page.focus("#al-fact");
      await page.keyboard.press("Escape");
      await waitHas(page, "data-phone-aside", false);
      assert.equal(await isInert(page, "#al-main"), false);
      assert.equal(await focused(page), "al-aside-trigger");
    },
    { width: PHONE },
  ));

test("aside shut in a wide window: still comes into sight over the page of a narrow one", () =>
  onPage(async (page) => {
    await page.click("#al-aside-trigger");
    await waitHas(page, "data-aside", false);
    for (const width of [PHONE, TABLET]) {
      await page.setViewportSize({ width, height: 800 });
      await ready(page);
      await page.click("#al-aside-trigger");
      await waitHas(page, "data-phone-aside", true);
      await still(page, "#al-aside");
      await waitHas(page, "data-moving", false, "#al-aside");
      assert.ok(await page.locator("#al-fact").isVisible(), `in sight at ${width}`);
      await page.focus("#al-fact");
      await page.keyboard.press("Escape");
      await waitHas(page, "data-phone-aside", false);
    }
  }));

test("app-layout on a phone: the name of the page takes the place of the name of the app, and gives it back to an open menu", () =>
  onPage(
    async (page) => {
      const clear = (sel: string) => page.locator(sel).evaluate((el) => Number(getComputedStyle(el).opacity));
      const start = await box(page, "#al-app-name");
      assert.equal(await clear("#al-app-name"), 1);
      await page.hover("#al-main");
      await page.mouse.wheel(0, 200);
      await page.waitForFunction(() => getComputedStyle(document.querySelector("#al-app-name")!).opacity === "0");
      assert.equal(await clear("#al-title > *"), 1, "the name of the page is there");
      near((await box(page, "#al-title")).x, start.x, "it begins where the other one began");
      assert.ok(await page.locator("#al-logo").isVisible(), "the logo stays");
      await page.click("#al-menu-trigger");
      await waitHas(page, "data-phone-open", true);
      await still(page, "#al-menu");
      assert.equal(await clear("#al-app-name"), 1, "back while the menu is open");
    },
    { path: "/app-layout-right", width: PHONE },
  ));

/** Lays the menu out as a card on one side and tells the room before and after its first row, from the edges of the card. */
const roomAroundRow = (page: Page, side: "left" | "right") =>
  page.evaluate((side) => {
    const root = document.querySelector<HTMLElement>("#al")!;
    Object.assign(root.dataset, { variant: "cards", side });
    const card = root.querySelector(".app-layout__menu-ground")!.getBoundingClientRect();
    const row = root.querySelector("#al-home")!.getBoundingClientRect();
    return [Math.round(row.left - card.left), Math.round(card.right - row.right)];
  }, side);

for (const width of [1280, PHONE])
  for (const side of ["left", "right"] as const)
    test(`app-layout: a row has the same room on both sides of a card menu on the ${side}, at ${width} px`, () =>
      onPage(
        async (page) => {
          const [before, after] = await roomAroundRow(page, side);
          assert.equal(before, after, `${before} px before, ${after} px after`);
        },
        { path: "/app-layout-right", width },
      ));

test("app-layout on a phone: a menu on the right comes from the right", () =>
  onPage(
    async (page) => {
      await ready(page);
      const places = await placesAfterTap(page, "#al-menu-trigger", "#al-menu");
      assert.ok(places.length > 5, `it travels: ${places}`);
      assert.ok(places[0]! >= PHONE - 1, `from outside: ${places}`);
      near(places.at(-1)!, PHONE - 290, "to its place", 2);
    },
    { path: "/app-layout-right", width: PHONE },
  ));

/** Taps without a hover before it, as a finger does, and lists the places of an element until it rests. */
async function placesAfterTap(page: Page, button: string, sel: string): Promise<number[]> {
  await page.locator(sel).evaluate((el) => {
    const places: number[] = ((window as never as { places: number[] }).places = []);
    const look = () => {
      const x = Math.round(el.getBoundingClientRect().x) || 0;
      if (x !== places.at(-1)) places.push(x);
      requestAnimationFrame(look);
    };
    look();
  });
  await page.click(button);
  await waitHas(page, "data-phone-open", true);
  await still(page, sel);
  return page.evaluate(() => (window as never as { places: number[] }).places);
}

test("app-layout on a phone: the first tap of all already slides the menu in", () =>
  onPage(
    async (page) => {
      const places = await placesAfterTap(page, "#al-menu-trigger", "#al-menu");
      assert.equal(places.at(-1), 0, "the menu ends at the edge of the screen");
      assert.ok(places.length > 5, `it goes there in steps: ${places}`);
    },
    { width: PHONE },
  ));

test("app-layout on a phone: a tap is answered while the moving side is still on its way", () =>
  onPage(
    async (page) => {
      let isThere = false;
      await page.route("**/*.js", async (route) => {
        const response = await route.fetch();
        if ((await response.text()).includes("data-glance")) {
          await new Promise((done) => setTimeout(done, 2500));
          isThere = true;
        }
        await route.fulfill({ response }).catch(() => {});
      });
      await page.reload();
      await page.click("#al-menu-trigger");
      await waitHas(page, "data-phone-open", true);
      assert.equal(isThere, false, "the menu did not wait for the module");
      await page.waitForFunction(() => Math.round(document.querySelector("#al-menu")!.getBoundingClientRect().x) === 0);
    },
    { width: PHONE },
  ));

test("app-layout on a phone: one panel at a time", () =>
  onPage(
    async (page) => {
      await page.click("#al-menu-trigger");
      await waitHas(page, "data-phone-open", true);
      await page.keyboard.press("ControlOrMeta+Shift+KeyE");
      await waitHas(page, "data-phone-aside", true);
      await still(page, "#al-aside");
      assert.equal(await has(page, "data-phone-open"), false, "the menu makes room for the aside");
    },
    { width: PHONE },
  ));

test("aside: 931 px puts it over the page, 932 px beside it, and the button says which is true", () =>
  onPage(
    async (page) => {
      const trigger = page.locator("#al-aside-trigger");
      const saysOpen = (isOpen: boolean) =>
        page.waitForFunction((value) => document.querySelector("#al-aside-trigger")!.getAttribute("aria-expanded") === value, String(isOpen));
      await trigger.hover();
      await saysOpen(false);
      await page.setViewportSize({ width: 932, height: 800 });
      await saysOpen(true);
      assert.ok(await page.locator("#al-fact").isVisible());
      await page.setViewportSize({ width: 931, height: 800 });
      await saysOpen(false);
      await trigger.click();
      await saysOpen(true);
    },
    { width: 931 },
  ));

test("app-layout in a frame: all parts stay inside, the page scrolls by itself, the menu is pulled apart from the aside", () =>
  onPage(
    async (page) => {
      const frame = await box(page, "#sheet");
      assert.ok(frame.x > 0 && frame.y > 0, "the frame stands in the window");
      const [menu, aside] = [await box(page, "#sheet-menu"), await box(page, "#sheet-aside")];
      near(menu.x, frame.x, "the menu starts at the frame", 2);
      for (const part of [menu, aside])
        assert.ok(part.y >= frame.y - 1 && part.y + part.height <= frame.y + frame.height + 1, "a panel is no taller than the frame");
      near(aside.x + aside.width, frame.x + frame.width, "the aside ends at the frame", 2);
      await page.mouse.move(frame.x + frame.width / 2, frame.y + 200);
      await page.mouse.wheel(0, 300);
      await page.waitForFunction((top) => document.querySelector("#sheet-page-button")!.getBoundingClientRect().bottom < top, frame.y);
      assert.equal(await page.evaluate(() => scrollY), 0, "the document stands");
      near((await box(page, "#sheet-bar")).y, frame.y, "the bar stays on top of the frame", 2);
      await ready(page, "#sheet-page");
      await page.getByRole("separator", { name: "Resize menu" }).press("ArrowRight");
      await still(page, "#sheet-menu");
      near((await box(page, "#sheet-menu")).width, menu.width + 16, "one step wider");
      near((await box(page, "#sheet-aside")).width, aside.width, "the aside keeps its width");
    },
    { path: "/app-layout-sheet", width: 1440 },
  ));

test("app-layout in a frame: a block of the page keeps the height it was given", () =>
  onPage(async (page) => assert.equal((await box(page, "#sheet-tall")).height, 600), { path: "/app-layout-sheet", width: 1440 }));

test("app-layout in a frame: its own width decides, and its menu slides in inside the frame", () =>
  onPage(
    async (page) => {
      await page.click("#sheet-menu-trigger");
      await waitHas(page, "data-phone-open", true, "#sheet");
      await still(page, "#sheet-menu");
      const [frame, menu] = [await box(page, "#sheet"), await box(page, "#sheet-menu")];
      assert.ok(menu.x >= frame.x - 1 && menu.y >= frame.y - 1 && menu.y + menu.height <= frame.y + frame.height + 1, JSON.stringify(menu));
      await page.keyboard.press("Escape");
      await waitHas(page, "data-phone-open", false, "#sheet");
    },
    { path: "/app-layout-sheet", width: 600 },
  ));

test("app-layout: a page built once for everybody has its panels as they were left, before the first picture and after the first touch", () =>
  onPage(
    async (page) => {
      await ready(page);
      await page.locator('[data-shell-edge="aside"]').focus();
      await page.keyboard.press("End");
      await still(page, "#al-aside");
      await page.click("#al-menu-trigger");
      await waitHas(page, "data-open", false);
      await still(page, "#al-main");
      await page.addInitScript(() => {
        const seen: unknown[] = ((window as unknown as { seen: unknown[] }).seen = []);
        const note = (): void => {
          const main = document.querySelector("#al-main")?.getBoundingClientRect();
          if (main) seen.push([Math.round(main.left), Math.round(innerWidth - main.right)]);
          if (seen.length < 20) requestAnimationFrame(note);
        };
        requestAnimationFrame(note);
      });
      await page.reload();
      await page.waitForFunction(() => (window as unknown as { seen: unknown[] }).seen.length >= 20);
      const seen = await page.evaluate(() => (window as unknown as { seen: number[][] }).seen);
      assert.deepEqual([...new Set(seen.map(String))], ["56,340"], "no picture shows the panels of the build");
      assert.equal(await page.textContent("#al-log"), "", "the app is not told");
      await page.hover("#al-page-button");
      await page.waitForTimeout(500);
      near((await box(page, "#al-main")).x, 56, "a touch changes nothing");
      near((await box(page, "#al-aside")).width, 340, "nor the width");
      assert.equal(await page.getAttribute('[data-shell-edge="aside"]', "aria-valuenow"), "340");
      await page.click("#al-menu-trigger");
      await waitHas(page, "data-open", true);
      await still(page, "#al-main");
      near((await box(page, "#al-main")).x, 240, "one press opens it");
      await page.reload();
      await page.click("#al-menu-trigger");
      await waitHas(page, "data-open", false);
    },
    { path: "/app-layout-static" },
  ));
