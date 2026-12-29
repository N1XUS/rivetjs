// Grounds (TWEAKS.md TW-337): every ground hands its own grey to what stands on it, fields turn grey on a white ground, an own
// `variant` wins. Plain markup on the compiled stylesheet: the whole thing is css.
import { readFileSync } from "node:fs";
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { chromium, type Browser, type Page } from "playwright";

const css = readFileSync(new URL("../styles/out/all.css", import.meta.url), "utf8");
let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch({ headless: true });
});
afterAll(async () => browser?.close());

/** The grounds of the library and what each of them is made of. */
const GROUNDS = { page: "", surface: "surface surface--default", secondary: "surface surface--secondary", tertiary: "surface surface--tertiary" };

/** One ground after the other, with the same controls on each. */
const markup = Object.entries(GROUNDS)
  .map(
    ([name, className]) => `<div id="${name}" class="${className}">
      <div class="chip chip--secondary" data-part="grey">Chip</div>
      <div class="chip chip--default chip--soft" data-part="soft">Chip</div>
      <div class="badge badge--default badge--soft" data-part="soft-badge">1</div>
      <input class="input" data-part="field">
      <input class="input input--primary" data-part="white">
      <input class="input input--secondary" data-part="quiet">
      <div class="cell-switch__trigger cell-switch__trigger--secondary"><div class="chip chip--secondary" data-part="in-white-cell">Chip</div></div>
    </div>`,
  )
  .join("");

async function openPage(theme: "light" | "dark"): Promise<Page> {
  const page = await browser.newPage();
  await page.setContent(`<html class="${theme}" data-theme="${theme}"><head><style>${css}</style></head><body>${markup}</body></html>`);
  return page;
}

/** Contrast of a part to the ground it stands on, as painted. */
const contrast = (page: Page, ground: string, part: string) =>
  page.evaluate(
    ([groundId, partName]) => {
      const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const light = (colors: string[]) => {
        for (const color of colors) {
          pen.fillStyle = color;
          pen.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((value) => (value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const box = document.getElementById(groundId!)!;
      const under = groundId === "page" ? getComputedStyle(document.documentElement).getPropertyValue("--background") : getComputedStyle(box).backgroundColor;
      const a = light([under]);
      const b = light([under, getComputedStyle(box.querySelector(`[data-part="${partName}"]`)!).backgroundColor]);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    },
    [ground, part] as const,
  );

test("grounds: a grey thing keeps its distance to every ground", async () => {
  for (const [theme, least, most] of [
    ["light", 1.17, 1.21],
    ["dark", 1.25, 1.37],
  ] as const) {
    const page = await openPage(theme);
    for (const ground of Object.keys(GROUNDS)) {
      const ratio = await contrast(page, ground, "grey");
      assert.ok(ratio >= least && ratio <= most, `${theme} ${ground}: ${ratio.toFixed(3)}`);
    }
    await page.close();
  }
});

test("grounds: a field is grey on white, white elsewhere, and an own variant wins", async () => {
  const page = await openPage("light");
  const color = (ground: string, part: string) => page.$eval(`#${ground} [data-part=${part}]`, (el) => getComputedStyle(el).backgroundColor);
  const shadow = (ground: string, part: string) => page.$eval(`#${ground} [data-part=${part}]`, (el) => getComputedStyle(el).boxShadow);
  assert.equal(await color("surface", "field"), await color("surface", "quiet"));
  assert.notEqual(await color("surface", "field"), await color("surface", "white"));
  assert.equal(await shadow("surface", "field"), await shadow("surface", "quiet"));
  for (const ground of ["page", "secondary", "tertiary"]) {
    assert.equal(await color(ground, "field"), await color(ground, "white"), ground);
    assert.notEqual(await color(ground, "field"), await color(ground, "quiet"), ground);
  }
  await page.close();
});

test("grounds: a white cell on a grey ground hands down the grey of white", async () => {
  const page = await openPage("light");
  const color = (ground: string, part: string) => page.$eval(`#${ground} [data-part=${part}]`, (el) => getComputedStyle(el).backgroundColor);
  for (const ground of ["page", "secondary", "tertiary"]) assert.equal(await color(ground, "in-white-cell"), await color("surface", "grey"), ground);
  await page.close();
});

test("grounds: soft chips and badges have a fill on every ground", async () => {
  const page = await openPage("light");
  for (const ground of Object.keys(GROUNDS))
    for (const part of ["soft", "soft-badge"]) assert.ok((await contrast(page, ground, part)) > 1.05, `${ground} ${part}`);
  await page.close();
});
