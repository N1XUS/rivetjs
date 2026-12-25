// Rows that move to their new places, on resumed pages (production build): the very first press on a cold page already moves them, a page
// at rest and a table that never changes do not ask for the code, server rows keep their nodes.
import { afterAll, beforeAll, test } from "vitest";
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { stories, watch, type Stories, type Watch } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

/** The scripts of the page that hold the code (by a word in it: chunk names say nothing). */
async function loaded(page: Page, seen: Watch): Promise<string[]> {
  const found: string[] = [];
  for (const script of new Set(seen.scripts))
    if ((await (await page.request.get(new URL(script, s.origin).href)).text()).includes("data-list-leaving")) found.push(script);
  return found;
}

async function onPage(
  path: string,
  body: (page: Page, seen: Watch) => Promise<void>,
  options: Parameters<Stories["browser"]["newPage"]>[0] = {},
): Promise<void> {
  const page = await s.browser.newPage({ viewport: { width: 900, height: 900 }, ...options });
  const seen = watch(page);
  // Rows and what became of them: every animation that travels.
  await page.addInitScript(() => {
    const moved: string[] = ((window as unknown as { moved: string[] }).moved = []);
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (Array.isArray(frames) && frames.some((frame) => "transform" in frame)) moved.push(this.getAttribute("data-key") ?? this.localName);
      return animate.call(this, frames, options);
    };
  });
  try {
    await page.goto(s.origin + path);
    await page.waitForLoadState("networkidle");
    await body(page, seen);
    assert.deepEqual(seen.errors, []);
  } finally {
    await page.close();
  }
}
const moved = (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as { moved: string[] }).moved);

test("DataGrid: nothing before input, the first sort of a cold page moves the server rows", () =>
  onPage("/data-grid", async (page, seen) => {
    assert.deepEqual(await loaded(page, seen), []);
    await page.click("#dg thead th[data-column=name]");
    await page.waitForFunction(() => document.querySelector("#dg th[data-column=name]")?.getAttribute("aria-sort") === "ascending");
    assert.ok((await loaded(page, seen)).length > 0, "loaded with the press");
    assert.ok((await moved(page)).filter((key) => /^\d+$/.test(key)).length >= 3, `rows moved: ${await moved(page)}`);
    // And comes to rest: no box, no style, no animation is left.
    await page.waitForFunction(
      () =>
        !document.querySelector("[data-list-leaving]") &&
        !document.getAnimations().some((a) => a.effect instanceof KeyframeEffect && a.effect.target?.localName === "tr"),
    );
    assert.equal(await page.$$eval("#dg tbody tr", (rows) => rows.filter((row) => /z-index|transform/.test(row.getAttribute("style") ?? "")).length), 0);
  }));

test("Table: the first sort of a cold page moves the rows", () =>
  onPage("/table", async (page) => {
    await page.click("#tbl-grid thead th[aria-sort]");
    await page.waitForFunction(() => document.querySelector("#tbl-grid thead th[aria-sort]")?.getAttribute("aria-sort") === "descending");
    assert.ok((await moved(page)).length >= 2, `rows moved: ${await moved(page)}`);
  }));

test("virtualized: 10,000 rows, sort moves the rows in view only", () =>
  onPage("/data-grid", async (page) => {
    await page.click("#dg-virtual thead th[aria-sort]");
    await page.waitForFunction(() => document.querySelector("#dg-virtual thead th[aria-sort]:not([aria-sort=none])"));
    await page.click("#dg-virtual thead th[aria-sort]:not([aria-sort=none])");
    await page.waitForFunction(() => document.querySelector("#dg-virtual thead th[aria-sort=descending]"));
    const rows = (await moved(page)).length;
    assert.ok(rows > 0 && rows < 60, String(rows));
  }));

test("reduced motion: no row travels", () =>
  onPage(
    "/data-grid",
    async (page) => {
      await page.click("#dg thead th[data-column=name]");
      await page.waitForFunction(() => document.querySelector("#dg th[data-column=name]")?.getAttribute("aria-sort") === "ascending");
      assert.deepEqual(await moved(page), []);
    },
    { reducedMotion: "reduce" },
  ));

test("a table that never changes does not load it, before or after input", () =>
  onPage("/table-static", async (page, seen) => {
    await page.mouse.click(200, 200);
    await page.waitForLoadState("networkidle");
    assert.deepEqual(await loaded(page, seen), []);
  }));

test("TagGroup and ListBox: the first removed tag of a cold page moves its neighbours, the shelf and the list", () =>
  onPage("/list-motion-lists", async (page, seen) => {
    assert.deepEqual(await loaded(page, seen), []);
    await page.click("#ll-tags [data-key=rome] [data-slot=tag-remove-button]");
    await page.waitForFunction(() => document.querySelector("#ll-shelf [data-key=rome]"));
    const keys = await moved(page);
    assert.ok(keys.includes("oslo") && keys.includes("rome"), `tags moved: ${keys}`);
    await page.waitForFunction(() => !document.querySelector("[data-list-leaving], [data-list-ground]"));
    assert.equal(
      await page.$$eval(
        "#ll-tags [data-key], #ll-box [data-key]",
        (all) => all.filter((el) => /z-index|transform/.test(el.getAttribute("style") ?? "")).length,
      ),
      0,
    );
  }));

test("ComboBox: what is typed closes the options that do not fit, and lets them in again", () =>
  onPage("/list-motion-lists", async (page) => {
    await page.click("[data-slot=combo-box] input");
    await page.keyboard.type("li");
    await page.waitForFunction(() => document.querySelectorAll("[role=listbox] [role=option]").length > 0);
    await page.waitForTimeout(600);
    await page.evaluate(() => ((window as unknown as { moved: string[] }).moved.length = 0));
    await page.keyboard.type("s");
    await page.waitForFunction(() => (window as unknown as { moved: string[] }).moved.length > 0);
    await page.keyboard.press("Backspace");
    await page.waitForFunction(() => !document.querySelector("[data-list-leaving], [data-list-ground]"));
  }));

test("Autocomplete: options hide themselves in the open popover, and move", () =>
  onPage("/list-motion-lists", async (page) => {
    await page.click("[data-slot=autocomplete-trigger]");
    await page.waitForSelector("[data-slot=autocomplete-popover] input, [role=dialog] input");
    await page.waitForTimeout(600);
    await page.evaluate(() => ((window as unknown as { moved: string[] }).moved.length = 0));
    await page.keyboard.type("li");
    await page.waitForFunction(() => (window as unknown as { moved: string[] }).moved.length > 0);
    await page.waitForFunction(() => !document.querySelector("[data-list-leaving], [data-list-ground]"));
    assert.equal(
      await page.$$eval("[role=listbox] [role=option]", (all) => all.filter((el) => el.closest("[data-list-motion]")?.id !== "ll-box").length > 0),
      true,
    );
  }));

test("ListBox: one mark under a real mouse, gone with the pointer", () =>
  onPage("/list-motion-lists", async (page) => {
    const place = async (text: string): Promise<{ x: number; y: number }> => {
      const box = (await page.getByRole("option", { name: text }).boundingBox())!;
      return { x: box.x + 40, y: box.y + box.height / 2 };
    };
    for (const text of ["First", "Second", "First", "Second"]) {
      const { x, y } = await place(text);
      await page.mouse.move(x, y, { steps: 4 });
      await page.waitForTimeout(160);
    }
    const state = await page.$eval("#ll-written", (list) => {
      const row = list.querySelector<HTMLElement>("[data-key=b]")!;
      return {
        mark: list.getAttribute("data-row-mark"),
        height: getComputedStyle(list, "::before").height,
        row: `${row.offsetHeight}px`,
        own: getComputedStyle(row).backgroundColor,
      };
    });
    assert.equal(state.mark, "on");
    assert.equal(state.height, state.row);
    assert.match(state.own, /, 0\)$|transparent/);
    await page.mouse.move(890, 890);
    await page.waitForFunction(() => document.querySelector("#ll-written")!.getAttribute("data-row-mark") === "");
  }));

test("FileTree: the first folder that opens on a cold page moves the rows below it, and comes to rest", () =>
  onPage("/file-tree", async (page, seen) => {
    assert.deepEqual(await loaded(page, seen), []);
    const top = (key: string) => page.$eval(`#ft [role=row][data-key="${key}"]`, (row) => row.getBoundingClientRect().top);
    const before = await top("components");
    await page.evaluate(() => {
      new MutationObserver(() => document.querySelector("#ft [data-icon-was]") && (document.body.dataset.faded = "")).observe(document.body, {
        childList: true,
        subtree: true,
      });
    });
    await page.click('#ft [role=row][data-key="components"] [slot=chevron]');
    await page.waitForFunction(() => document.querySelector('#ft [role=row][data-key="button"]') !== null);
    assert.ok((await loaded(page, seen)).length > 0, "loaded with the press");
    assert.ok((await moved(page)).includes("index"), `rows moved: ${await moved(page)}`);
    assert.equal(await top("components"), before, "what was pressed stays");
    await page.waitForFunction(() => !document.querySelector("[data-list-leaving], [data-icon-was]"));
    assert.equal(await page.getAttribute("body", "data-faded"), "", "the closed folder fades into the open one");
    assert.equal(await page.getAttribute("#ft", "data-row-mark"), "on", "the pointer is on the folder");
    await page.mouse.move(890, 890);
    await page.waitForFunction(() => document.querySelector("#ft")?.getAttribute("data-row-mark") === "");
  }));

test("FileTree: 36 px rows for a mouse, 44 for a finger, the guide line under the middle of the chevron", async () => {
  for (const [hasTouch, height] of [
    [false, 36],
    [true, 44],
  ] as const)
    await onPage(
      "/file-tree",
      async (page) => {
        const at = await page.evaluate(() => {
          const find = (key: string, part: string) => document.querySelector(`#ft [role=row][data-key="${key}"] ${part}`)!.getBoundingClientRect();
          const [chevron, indent] = [find("src", "[slot=chevron]"), find("components", "[data-slot=file-tree-indent]")];
          return { height: document.querySelector("#ft [role=row]")!.clientHeight, off: chevron.left + chevron.width / 2 - (indent.left + indent.width / 2) };
        });
        assert.equal(at.height, height);
        assert.ok(Math.abs(at.off) < 0.6, `${at.off} px beside it`);
      },
      { hasTouch, isMobile: hasTouch },
    );
});
