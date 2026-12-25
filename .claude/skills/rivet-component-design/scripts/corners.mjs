#!/usr/bin/env node
// Finds corners that do not nest: a painted box lying in the corner of another one, whose distance to it is not the same around the
// corner as along the edges. Opens every popup of the page as well.
//   node corners.mjs <base url, or folder of a built site> <path…>      paths, or one file with a path per line: @paths.txt
// Options: --width 1280  --off 0.9 (px the gap may differ)  --json out.json
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { parseArgs } from "node:util";

const { chromium } = createRequire(`${process.cwd()}/package.json`)("playwright");
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { width: { type: "string", default: "1280" }, off: { type: "string", default: "0.9" }, json: { type: "string" } },
});
const [from, ...rest] = positionals;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
/** A folder is served from here, so nothing has to be started before. */
const server = /^https?:/.test(from)
  ? undefined
  : createServer((request, answer) => {
      const path = normalize(decodeURIComponent(new URL(request.url, "http://a").pathname));
      const file = join(from, path.endsWith("/") ? `${path}index.html` : path);
      try {
        const body = readFileSync(file);
        answer.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
      } catch {
        answer.writeHead(404).end();
      }
    });
if (server) await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = server ? `http://127.0.0.1:${server.address().port}` : from;
const paths = rest.flatMap((path) => (path.startsWith("@") ? readFileSync(path.slice(1), "utf8").split("\n").filter(Boolean) : [path]));

function measure(most) {
  const SIDES = [
    ["TopLeft", 0, 0],
    ["TopRight", 1, 0],
    ["BottomLeft", 0, 1],
    ["BottomRight", 1, 1],
  ];
  const paintOf = (css) => css.backgroundImage !== "none" || !/rgba\(.*, 0\)|transparent|\/ 0\)/.test(css.backgroundColor) || css.boxShadow !== "none" || parseFloat(css.borderTopWidth) > 0;
  const ROWS = "[role=option], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=row], [role=tab], button, a[class], input, [data-slot$=item]";
  const nameOf = (el) => el.dataset.slot || el.classList[0] || el.localName;
  const boxes = new Map();
  const read = (el) => {
    if (boxes.has(el)) return boxes.get(el);
    const css = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const radii = SIDES.map(([side]) => {
      const [x] = css[`border${side}Radius`].split(" ");
      const r = x.endsWith("%") ? (parseFloat(x) / 100) * box.width : parseFloat(x);
      return Math.min(r, box.width / 2, box.height / 2);
    });
    const isSeen = box.width > 6 && box.height > 6 && css.visibility !== "hidden" && Number(css.opacity) > 0.05 && el.getClientRects().length > 0;
    const it = { box, radii, isPainted: isSeen && paintOf(css), isSeen, raw: parseFloat(css.borderTopLeftRadius) };
    boxes.set(el, it);
    return it;
  };
  const found = new Map();
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("svg") && el.localName !== "svg") continue;
    const child = read(el);
    if (!child.isSeen || (!child.isPainted && !el.matches(ROWS))) continue;
    // The next painted box around it.
    let up = el.parentElement;
    while (up && up !== document.body && !(read(up).isPainted && read(up).radii.some((r) => r > 2))) up = up.parentElement;
    if (!up || up === document.body) continue;
    const parent = read(up);
    SIDES.forEach(([side, right, bottom], i) => {
      const dx = right ? parent.box.right - child.box.right : child.box.left - parent.box.left;
      const dy = bottom ? parent.box.bottom - child.box.bottom : child.box.top - parent.box.top;
      const [R, r] = [parent.radii[i], child.radii[i]];
      // Out of the corner, over the edge, or as good as in place of it.
      if (dx < 0.5 || dy < 0.5 || dx >= R || dy >= R || Math.abs(dx - dy) > 2) return;
      const edge = (dx + dy) / 2;
      // Where both arcs cross the diagonal.
      const gap = Math.hypot(dx, dy) + (r - R) * (Math.SQRT2 - 1);
      const isRound = r >= Math.min(child.box.width, child.box.height) / 2 - 0.5;
      const want = Math.max(R - edge, 0);
      // As round as it can be, and that is not enough: nothing to do.
      if (isRound && r <= want) return;
      if (Math.abs(gap - edge) < most) return;
      const key = `${nameOf(up)} > ${nameOf(el)}`;
      if (!found.has(key)) found.set(key, { key, side, outer: +R.toFixed(1), inset: +edge.toFixed(1), has: +r.toFixed(1), wants: +want.toFixed(1), isRound, off: +(gap - edge).toFixed(1) });
    });
  }
  return [...found.values()];
}

const browser = await chromium.launch();
/** What opens something. A page that has not started yet may say so only by its slot. */
const OPENERS = "[aria-haspopup]:visible, button[aria-expanded=false]:visible, button[data-slot$=trigger]:visible";
const all = new Map();
const add = (path, list) => {
  for (const it of list) {
    const key = `${it.key} ${it.outer}/${it.inset}/${it.has}`;
    if (!all.has(key)) all.set(key, { ...it, on: [] });
    const { on } = all.get(key);
    if (!on.includes(path)) on.push(path);
  }
};
async function look(path) {
  const page = await browser.newPage({ viewport: { width: Number(values.width), height: 900 }, reducedMotion: "reduce" });
  try {
    const answer = await page.goto(new URL(path, base).href, { waitUntil: "load", timeout: 15000 });
    if (!answer?.ok()) throw new Error(`answer ${answer?.status()}`);
    await page.waitForTimeout(150);
    add(path, await page.evaluate(measure, Number(values.off)));
    const count = Math.min(4, await page.locator(OPENERS).count());
    for (let i = 0; i < count; i++) {
      await page.locator(OPENERS).nth(i).click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(350);
      add(path, await page.evaluate(measure, Number(values.off)));
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
    }
  } catch (error) {
    console.error(`${path}: ${String(error).split("\n")[0]}`);
    process.exitCode = 1;
  }
  await page.close();
}
const queue = [...paths];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await look(queue.shift());
  }),
);
await browser.close();
server?.close();
const list = [...all.values()].sort((a, b) => b.on.length - a.on.length);
if (values.json) writeFileSync(values.json, JSON.stringify(list, null, 1));
for (const it of list)
  console.log(`${it.isRound ? "pill " : "     "}${it.key}: corner ${it.outer}, inset ${it.inset}, has ${it.has}, wants ${it.wants} (${it.on.length}: ${it.on.slice(0, 2).join(", ")})`);
console.log(`${list.length} corners that do not nest on ${paths.length} pages`);
