// Sidebar on a resumed page (`/sidebar`, a card): rows and their places, the menu shut to its icons and back, person row, names and pages
// beside an icon, a link with pages below, the group at the end, the menu over the page of a phone (Escape, shade, scroll, focus back,
// a press in it), the first press on a slow network.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

/** Ms to wait for something that is about to happen. */
const WAIT = 8000;

const PHONE = { width: 390, height: 800 };

/** Opens the page anew, and checks at the end that nothing threw. */
async function onPage(body: (page: Page) => Promise<void>, viewport = { width: 1280, height: 720 }): Promise<void> {
  const context = await s.browser.newContext({ viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  const seen = watch(page);
  try {
    await page.goto(s.origin + "/sidebar");
    await page.waitForLoadState("networkidle");
    await body(page);
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
}

const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;
const middle = async (page: Page, sel: string) => {
  const { x, width } = await box(page, sel);
  return x + width / 2;
};
const has = (page: Page, name: string) => page.locator("#sb").evaluate((el, name) => el.hasAttribute(name), name);
const waitHas = (page: Page, name: string, isThere: boolean) =>
  page.waitForFunction(([name, isThere]) => document.querySelector("#sb")!.hasAttribute(name) === isThere, [name, isThere] as const);
const opacity = (page: Page, sel: string) => page.locator(sel).evaluate((el) => Number(getComputedStyle(el).opacity));
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const near = (actual: number, wanted: number, what: string, by = 1) => assert.ok(Math.abs(actual - wanted) <= by, `${what}: ${actual}, not ${wanted}`);

/** Waits until an element has stood in one place for ten frames. */
const still = (page: Page, sel: string) =>
  page.locator(sel).evaluate(
    (el) =>
      new Promise<void>((done) => {
        let last = "";
        let frames = 0;
        const look = () => {
          const { x, width } = el.getBoundingClientRect();
          const now = `${Math.round(x)} ${Math.round(width)}`;
          frames = now === last ? frames + 1 : 0;
          last = now;
          if (frames >= 10) done();
          else requestAnimationFrame(look);
        };
        look();
      }),
  );

/** Shuts the menu to its icons, and takes the pointer off it. */
async function shutToIcons(page: Page): Promise<void> {
  await page.click("#sb-trigger");
  await waitHas(page, "data-open", false);
  await page.mouse.move(800, 600);
  await still(page, "#sb-page");
}

/** Opens the menu over the page of a phone. */
async function openOnPhone(page: Page): Promise<void> {
  await page.click("#sb-trigger");
  await waitHas(page, "data-phone-open", true);
  await still(page, "#sb-menu");
}

test("sidebar: rows stand on one line, the page one is on is grey, the group at the end is at the bottom", () =>
  onPage(async (page) => {
    const [home, inbox, badge] = [await box(page, "#sb-home"), await box(page, "#sb-inbox"), await box(page, "#sb-badge")];
    assert.deepEqual([home.x, home.width, home.height], [inbox.x, inbox.width, 36]);
    assert.ok(badge.x > home.x + home.width / 2 && badge.x + badge.width <= home.x + home.width, "the count is at the end of its row");
    const ground = (sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.notEqual(await ground("#sb-home"), await ground("#sb-inbox"));
    const [content, end] = [await box(page, "#sb-content"), await box(page, "#sb-end")];
    near(end.y + end.height, content.y + content.height, "the last group ends where the menu does", 24);
    const line = await box(page, "#sb-separator");
    const menu = await box(page, "#sb-menu");
    assert.ok(line.x > menu.x && line.x + line.width < menu.x + menu.width, "a line has room on both sides");
  }));

test("sidebar: the button shuts it to its icons and opens it again; icons do not move sideways", () =>
  onPage(async (page) => {
    const before = await middle(page, "#sb-home svg");
    const width = (await box(page, "#sb-menu")).width;
    await shutToIcons(page);
    assert.equal(await page.textContent("#sb-log"), "c");
    assert.ok((await box(page, "#sb-menu")).width <= 72, "only icons are left");
    near(await middle(page, "#sb-home svg"), before, "the icon stays where it was");
    assert.equal(await opacity(page, "#sb-home > span"), 0);
    assert.equal(await page.getAttribute("#sb-trigger", "aria-expanded"), "false");
    await page.click("#sb-trigger");
    await waitHas(page, "data-open", true);
    await still(page, "#sb-menu");
    near((await box(page, "#sb-menu")).width, width, "as wide as before");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#sb-home > span")!).opacity === "1");
    assert.equal(await page.textContent("#sb-log"), "co");
  }));

test("sidebar: shut to icons, a person is a face in the middle, and a count is a dot", () =>
  onPage(async (page) => {
    await shutToIcons(page);
    const [face, icon] = [await middle(page, "#sb-face"), await middle(page, "#sb-home svg")];
    near(face, icon, "the face stands over the icons");
    const [person, menu] = [await box(page, "#sb-face"), await box(page, "#sb-menu")];
    assert.ok(person.x >= menu.x && person.x + person.width <= menu.x + menu.width, "the whole face can be seen");
    assert.equal(await opacity(page, "#sb-person-name"), 0);
    assert.ok((await box(page, "#sb-badge > i")).width <= 10, "a count without room is a dot");
  }));

test("sidebar: beside an icon stands its name, with its pages when it has some", () =>
  onPage(async (page) => {
    const card = page.locator("#sb > [data-shell-flyout]");
    await page.hover("#sb-inbox");
    await page.waitForTimeout(300);
    assert.equal(await card.getAttribute("data-on"), null, "an open menu needs no names");
    await shutToIcons(page);
    await page.hover("#sb-inbox");
    const tooltip = page.locator(".tooltip[role=tooltip]");
    await tooltip.waitFor();
    await page.waitForTimeout(400);
    assert.equal(await tooltip.textContent(), "Inbox", "the name comes as our Tooltip");
    assert.equal(await card.getAttribute("data-on"), null, "a row without pages needs no panel");
    const menu = await box(page, "#sb-menu");
    assert.ok((await tooltip.boundingBox())!.x >= menu.x + menu.width - 12, "beside the icons");
    await page.evaluate(() => {
      const seen: unknown[] = ((window as unknown as { seen: unknown[] }).seen = []);
      const [ground, pages] = ["#sb > [data-shell-flyout]", "#sb-people"].map((selector) => document.querySelector(selector)!);
      const note = (): void => {
        const branch = pages!.closest("[data-shell-branch]")!;
        if (ground!.hasAttribute("data-on")) {
          const [box, words] = [ground!, branch].map((element) => element.getBoundingClientRect());
          seen.push([box!.width, Number(getComputedStyle(branch).opacity), words!.bottom - box!.bottom]);
        }
        if (seen.length < 30) requestAnimationFrame(note);
      };
      requestAnimationFrame(note);
    });
    await page.hover("#sb-team");
    await tooltip.waitFor({ state: "detached" });
    const way = await page.waitForFunction(() => {
      const { seen } = window as unknown as { seen: number[][] };
      return seen.length >= 30 && seen;
    });
    const seen = (await way.jsonValue()) as number[][];
    const full = seen.at(-1)![0]!;
    assert.ok(seen[0]![0]! < full * 0.8 && seen[0]![1]! < 0.5, `the panel grows out of its row: ${seen[0]} of ${full}`);
    assert.ok(
      seen.every(([, , below]) => below! < 1),
      "no word below the panel",
    );
    await page.locator("#sb-people").waitFor({ state: "visible" });
    assert.ok((await box(page, "#sb-people")).x >= menu.x + menu.width - 12);
    await page.mouse.move(900, 600);
    await page.locator("#sb-people").waitFor({ state: "hidden" });
    await page.click("#sb-inbox");
    await page.waitForFunction(() => document.querySelector("#sb-pressed")!.textContent === "1");
  }));

test("sidebar: beside an icon stand the pages of that row alone, and every word can be read", () =>
  onPage(async (page) => {
    await shutToIcons(page);
    /** Tells which pages stand out beside the icons and how clear their words are. */
    const seen = () =>
      page.evaluate(() =>
        ["sb-people", "sb-today"].map((id) => {
          const row = document.getElementById(id)!;
          if (!row.closest("[data-flyout]")) return 0;
          let clear = getComputedStyle(row).visibility === "visible" ? 1 : 0;
          for (let part: Element | null = row.querySelector("span") ?? row; part; part = part.parentElement) clear *= Number(getComputedStyle(part).opacity);
          return clear;
        }),
      );
    // From row to row quicker than the pages of the row before have faded.
    for (const [row, wanted] of [
      ["#sb-lists", [0, 1]],
      ["#sb-team", [1, 0]],
      ["#sb-lists", [0, 1]],
    ] as const) {
      await page.hover(row);
      await page.waitForTimeout(450);
      assert.deepEqual(await seen(), wanted, row);
      // A press on the row that has its pages out leaves them there.
      await page.click(row);
      await page.waitForTimeout(250);
      assert.deepEqual(await seen(), wanted, `${row} after a press`);
      await page.mouse.move(900, 600);
      await page.waitForTimeout(210);
    }
  }));

test("sidebar: on the way to icons and back nothing at the end of a row leaves the menu, and a button for the pointer stays hidden", () =>
  onPage(async (page) => {
    /** Looks at every picture of the way, from before the press on. */
    const film = () =>
      page.evaluate(async () => {
        const find = (id: string) => document.getElementById(id)!;
        let [out, shown, moments, worst, name] = [0, 0, 0, "", 1000];
        for (const end = performance.now() + 1500; performance.now() < end;) {
          await new Promise(requestAnimationFrame);
          const edge = find("sb-page").getBoundingClientRect().left;
          for (const part of document.querySelectorAll("#sb-lists-arrow, #sb-team-arrow, #sb-badge > *")) {
            const over = part.getBoundingClientRect().right - edge;
            if (Number(getComputedStyle(part).opacity) <= 0.02 || over <= out) continue;
            out = over;
            worst = `${part.id || part.className} at picture ${moments}, edge ${edge}`;
          }
          shown = Math.max(shown, Number(getComputedStyle(find("sb-notes-more")).opacity));
          // While the name of a row can be seen it keeps its width: it fades, it is not cut off.
          const words = document.querySelector("#sb-team > span")!;
          if (Number(getComputedStyle(words).opacity) > 0.3) name = Math.min(name, words.getBoundingClientRect().width);
          moments++;
        }
        return { out, shown, moments, worst, name };
      });
    for (const way of ["shut", "open"]) {
      const pictures = film();
      await page.click("#sb-trigger");
      const { out, shown, moments, worst, name } = await pictures;
      assert.ok(moments > 40, `${way}: ${moments} pictures`);
      assert.ok(out < 1, `${way}: ${out} px over the page, ${worst}`);
      assert.equal(shown, 0, `${way}: the button is seen`);
      assert.ok(name > 20, `${way}: a name was squeezed to ${name} px`);
    }
  }));

/** Where an element stands in one frame and how clear it is. */
interface Seen {
  x: number;
  y: number;
  clear: number;
}

/** Presses the button of the menu and notes in every frame where elements stand and how clear they are. */
async function wayOf(page: Page, ids: readonly string[]): Promise<Seen[][]> {
  await page.evaluate((ids) => {
    const frames: { x: number; y: number; clear: number }[][] = [];
    const look = () => {
      frames.push(
        ids.map((id) => {
          const element = document.getElementById(id)!;
          let clear = getComputedStyle(element).visibility === "visible" ? 1 : 0;
          for (let part: Element | null = element; part; part = part.parentElement) clear *= Number(getComputedStyle(part).opacity);
          const { x, y } = element.getBoundingClientRect();
          return { x, y, clear: element.checkVisibility() ? clear : 0 };
        }),
      );
      requestAnimationFrame(look);
    };
    look();
    Object.assign(window, { frames });
  }, ids);
  await page.click("#sb-trigger");
  await page.waitForTimeout(900);
  return page.evaluate(() => (window as unknown as { frames: Seen[][] }).frames);
}

test("sidebar: when the menu shuts and opens, words in the bar never jump, and the end of a row stands still", () =>
  onPage(async (page) => {
    for (const way of ["shut", "open"]) {
      const frames = await wayOf(page, ["sb-bar-words", "sb-order", "sb-time"]);
      const end = frames[0]![2]!.x;
      const gaps = frames.map(([words, order]) => words!.x - order!.x);
      const steps = gaps.slice(1).map((gap, i) => Math.abs(gap - gaps[i]!));
      assert.ok(Math.max(...steps) < 30, `${way}: words in the bar jump past the page: ${gaps}`);
      for (const frame of frames) {
        near(frame[2]!.x, end, `${way}: end of a row`, 2);
        assert.ok(
          frame.every(({ clear }) => clear === 1),
          `${way}: something blinked`,
        );
      }
    }
  }));

test("sidebar: pages of a page fade together with the pages around them", () =>
  onPage(async (page) => {
    for (const way of ["shut", "open"]) {
      const clear = (await wayOf(page, ["sb-budget"])).map(([name]) => name!.clear);
      assert.ok(clear.filter((value) => value > 0.02 && value < 0.98).length > 2, `${way} at once: ${clear}`);
      assert.equal(clear.at(-1), way === "shut" ? 0 : 1);
    }
  }));

test("sidebar: the panel beside a narrow menu shows pages of an open page, too", () =>
  onPage(async (page) => {
    await page.click("#sb-trigger");
    await still(page, "#sb-order");
    await page.hover("#sb-work");
    await page.locator("[data-flyout] #sb-budget").waitFor({ state: "visible", timeout: 3000 });
  }));

test("sidebar: nothing lies over the icons of a narrow menu", () =>
  onPage(async (page) => {
    await page.click("#sb-trigger");
    await still(page, "#sb-order");
    const covered = await page.locator(".sidebar [data-shell-row] > svg:first-child").evaluateAll((icons) =>
      icons
        .filter((icon) => icon.checkVisibility({ visibilityProperty: true }) && !icon.closest("[data-disabled], [aria-disabled], [disabled]"))
        .filter((icon) => {
          const { x, y, width, height } = icon.getBoundingClientRect();
          const top = document.elementFromPoint(x + width / 2, y + height / 2);
          return top && !icon.parentElement!.contains(top);
        })
        .map((icon) => icon.parentElement!.textContent),
    );
    assert.deepEqual(covered, []);
  }));

test("sidebar: a group that says nothing without words fades away and cannot be reached in a narrow menu", () =>
  onPage(async (page) => {
    const steps = (frames: Seen[][]) => frames.slice(1).map(([, row], i) => Math.abs(row!.y - frames[i]![1]!.y));
    const shut = await wayOf(page, ["sb-chats", "sb-chat"]);
    assert.ok(Math.max(...steps(shut)) < 24, `a row jumps: ${steps(shut)}`);
    const away = shut.map(([group]) => group!.clear);
    assert.ok(away.filter((clear) => clear > 0.02 && clear < 0.98).length > 2, `no way between: ${away}`);
    assert.equal(away.at(-1), 0);
    await page.focus("#sb-notes");
    await page.keyboard.press("Tab");
    assert.notEqual(await focused(page), "sb-chat");
    const back = (await wayOf(page, ["sb-chats"])).map(([group]) => group!.clear);
    assert.ok(back.filter((clear) => clear > 0.02 && clear < 0.98).length > 2, `no way back: ${back}`);
    assert.equal(back.at(-1), 1);
  }));

test("sidebar: pages on their way out of a row are cut where the next row begins", () =>
  onPage(async (page) => {
    /** Looks at every picture until the pages are on their way. */
    const cutting = page.evaluate(async () => {
      const branch = document.getElementById("sb-team-pages")!.closest("[data-shell-branch]")!;
      for (const end = performance.now() + 3000; performance.now() < end && !branch.hasAttribute("data-moving");) await new Promise(requestAnimationFrame);
      return { isMoving: branch.hasAttribute("data-moving"), overflow: getComputedStyle(branch).overflowY };
    });
    await page.click("#sb-team-arrow");
    const cut = await cutting;
    assert.deepEqual(cut, { isMoving: true, overflow: "clip" });
  }));

test("sidebar: a link with pages below leads to its page, the arrow beside it shows the others", () =>
  onPage(async (page) => {
    const people = page.locator("#sb-people");
    assert.equal(await people.isVisible(), false);
    await page.click("#sb-team-arrow");
    await people.waitFor({ state: "visible" });
    assert.equal(await page.getAttribute("#sb-team-arrow", "aria-expanded"), "true");
    assert.equal(new URL(page.url()).hash, "", "the arrow goes nowhere");
    await page.click("#sb-team-arrow");
    await people.waitFor({ state: "hidden" });
    await page.click("#sb-team");
    await page.waitForURL(/#team$/);
    assert.equal(await people.isVisible(), false);
  }));

test("sidebar: a press on a button of the menu reaches the app, also as the very first thing on the page", () =>
  onPage(async (page) => {
    await page.click("#sb-inbox");
    await page.waitForFunction(() => document.querySelector("#sb-pressed")!.textContent === "1");
    assert.ok(await has(page, "data-open"));
  }));

test("sidebar on a phone: lies over the page, which cannot be reached or scrolled; Escape gives the focus back", () =>
  onPage(async (page) => {
    assert.equal(await page.locator("#sb-home").isVisible(), false);
    await openOnPhone(page);
    const menu = await box(page, "#sb-menu");
    assert.ok(Math.abs(menu.x) < 0.5 && menu.x + menu.width <= PHONE.width && menu.width >= 250, JSON.stringify(menu));
    assert.ok((await box(page, "#sb-home")).height >= 44, "a row is as tall as a finger needs");
    assert.equal(await page.getAttribute("#sb-trigger", "aria-expanded"), "true");
    assert.equal(await page.locator("#sb-page").evaluate((el) => el.closest("[inert]") !== null), true);
    await page.focus("#sb-home");
    await page.keyboard.press("Escape");
    await waitHas(page, "data-phone-open", false);
    assert.equal(await focused(page), "sb-trigger");
    assert.equal(await page.locator("#sb-page").evaluate((el) => el.closest("[inert]") !== null), false);
    await page.locator("#sb-home").waitFor({ state: "hidden" });
    assert.equal(await page.textContent("#sb-log"), "", "the menu of a window is as it was");
  }, PHONE));

test("sidebar on a phone: a press beside the menu shuts it", () =>
  onPage(async (page) => {
    await openOnPhone(page);
    await page.mouse.click(PHONE.width - 10, 500);
    await waitHas(page, "data-phone-open", false);
  }, PHONE));

test("sidebar on a phone: a row does its work and shuts the menu, unfolding pages leaves it open", () =>
  onPage(async (page) => {
    await openOnPhone(page);
    await page.click("#sb-team-arrow");
    await page.locator("#sb-people").waitFor({ state: "visible" });
    assert.ok(await has(page, "data-phone-open"));
    await page.click("#sb-inbox");
    await waitHas(page, "data-phone-open", false);
    assert.equal(await page.textContent("#sb-pressed"), "1");
  }, PHONE));

test("sidebar on a phone: the row of a person opens its menu and leaves the sidebar open", () =>
  onPage(async (page) => {
    await openOnPhone(page);
    await page.click("#sb-person");
    await page.getByRole("menuitem", { name: "Profile" }).waitFor({ state: "visible" });
    await page.waitForTimeout(400);
    assert.ok(await has(page, "data-phone-open"), "the sidebar is still open");
    await page.getByRole("menuitem", { name: "Profile" }).click();
    await page.getByRole("menuitem", { name: "Profile" }).waitFor({ state: "hidden" });
    assert.ok(await has(page, "data-phone-open"), "also after the choice");
  }, PHONE));

test("sidebar on a phone: the menu opens by a pull from the edge of the page", async () => {
  const context = await s.browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  try {
    await page.goto(s.origin + "/sidebar");
    await page.waitForLoadState("networkidle");
    await page.tap("#sb-page-button");
    const cdp = await context.newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: 500 }] });
    await page.waitForTimeout(500);
    await touch("touchStart", 10);
    for (let x = 30; x <= 330; x += 30) await touch("touchMove", x);
    await touch("touchEnd");
    await waitHas(page, "data-phone-open", true);
  } finally {
    await context.close();
  }
});
